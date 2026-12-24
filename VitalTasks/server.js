import { RULES, auth, calcCost, db, formatNaira, isAdmin, isValidTaskId, safeHttpsUrl, validateTaskForm } from "./helpers.js";
import { collection, doc, getDoc, getDocs, query, orderBy, limit, runTransaction, serverTimestamp, increment, where, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COL, FN, docsToList, CUSTOM_MIN_REWARD, MIN_WORKERS, MAX_SHOTS, PROOF_TYPES, EXTRA, costPerSlot } from "./core.js";

export const USE_EDGE_FUNCTIONS = true;

export const fail = (message) => {
  throw new Error(message);
};

export function me() {
  const user = auth.currentUser;
  if (!user) fail("Please sign in first.");
  return user;
}

export async function mustBeAdmin() {
  const user = me();
  if (!(await isAdmin(user.uid))) fail("Admins only.");
  return user;
}

// The main Vitalstar wallet: users/{userId}
export const walletRef = (uid) => doc(db, "users", uid);

// Reads a money field as kobo: nameKobo first, then the naira field.
export const fieldKobo = (data, name) =>
  Number(data[`${name}Kobo`] ?? Math.round(Number(data[name] || 0) * 100));

export const walletBalance = (snap) => (snap.exists() ? fieldKobo(snap.data(), "walletBalance") : 0);

// Writes only the field(s) the profile already uses, so both apps agree.
export function moneyFields(data, name, kobo) {
  const out = {};
  if (data[`${name}Kobo`] !== undefined || data[name] === undefined) out[`${name}Kobo`] = kobo;
  if (data[name] !== undefined) out[name] = kobo / 100;
  return out;
}

// Call inside a transaction, after tx.get(walletRef(uid)).
export function moveMoney(tx, uid, snap, deltaKobo, description, ref = "") {
  if (!snap.exists()) fail("Wallet profile not found.");
  const data = snap.data();
  const earning = description.startsWith("Paid");
  const changes = moneyFields(data, "walletBalance", walletBalance(snap) + deltaKobo);
  if (earning) Object.assign(changes, moneyFields(data, "totalEarned", fieldKobo(data, "totalEarned") + deltaKobo));
  tx.update(walletRef(uid), changes);
  tx.set(doc(collection(db, "users", uid, "transactions")), {
    amountKobo: Math.abs(deltaKobo),
    direction: deltaKobo < 0 ? "debit" : "credit",
    type: earning ? "task_earning" : deltaKobo < 0 ? "task_payment" : "credit",
    status: "completed",
    description,
    ref,
    createdAt: serverTimestamp(),
  });
}

// The fee comes OUT of the task price, so the worker gets the price minus the fee.
// Post views: 5 naira, no fee.
export const VIEW_TASKS = ["Post View", "Channel Post View", "Video View", "Reel View", "Story View", "Status View"];
export const workerKobo = (price, taskType) =>
  Math.floor(Number(price) * (100 - (VIEW_TASKS.includes(taskType) ? 0 : RULES.FEE_PERCENT)));

// New tasks store costPerSlotKobo. Older tasks paid the fee on top.

export function postCost(price, slots, taskType) {
  const check = calcCost(price, slots);
  if (!check.valid) return check;
  const totalKobo = Number(price) * 100 * Number(slots);
  const totalRewardKobo = workerKobo(price, taskType) * Number(slots);
  return { valid: true, totalKobo, totalRewardKobo, totalFeeKobo: totalKobo - totalRewardKobo };
}

export const TASK_HOURS = 96;

// Closes the signed-in poster's expired tasks and refunds unfilled places.
async function refundExpired(uid) {
  const mine = await getDocs(query(collection(db, COL.tasks), where("posterId", "==", uid)));
  const expired = (t) => t.status === "open" && t.deadline && t.deadline.toDate().getTime() < Date.now();

  for (const item of mine.docs.filter((d) => expired(d.data()))) {
    await runTransaction(db, async (tx) => {
      const taskSnap = await tx.get(item.ref);
      if (!taskSnap.exists() || !expired(taskSnap.data())) return; // already refunded

      const task = taskSnap.data();
      const walletSnap = await tx.get(walletRef(uid));
      const unused = Math.max(0, Number(task.slots) - Number(task.slotsTaken || 0));
      const refund = unused * costPerSlot(task);

      if (refund > 0) moveMoney(tx, uid, walletSnap, refund, `Refund (expired): ${task.title}`, taskSnap.id);
      tx.update(item.ref, { status: "closed" });
    });
  }
}

export const APPEAL_HOURS = 48;

const appealClosed = (sub) => !!sub.reviewedAt && Date.now() - sub.reviewedAt.toDate().getTime() > APPEAL_HOURS * 3600000;

// Refunds the poster for rejected work that was not appealed in time.
async function refundRejected(uid) {
  const mine = await getDocs(query(collection(db, COL.submissions), where("posterId", "==", uid)));
  const due = (s) => s.status === "rejected" && appealClosed(s);

  for (const item of mine.docs.filter((d) => due(d.data()))) {
    await runTransaction(db, async (tx) => {
      const subSnap = await tx.get(item.ref);
      if (!subSnap.exists() || !due(subSnap.data())) return; // already settled

      const sub = subSnap.data();
      const walletSnap = await tx.get(walletRef(uid));

      moveMoney(tx, uid, walletSnap, costPerSlot(sub), `Refund (rejected work): ${sub.taskTitle}`, subSnap.id);
      tx.update(item.ref, { status: "rejected_final" });
    });
  }
}

export const LOCAL = {
  /* ----- poster pays and posts ----- */
  async [FN.createTask](body) {
    const user = me();
    const cost = postCost(body.rewardNaira, body.slots, body.taskType);
    if (VIEW_TASKS.includes(body.taskType) && Number(body.rewardNaira) !== 5) fail("Views cost ₦5.");
    if (!cost.valid) fail(cost.error);

    if (!/^[a-f0-9]{32}$/i.test(String(body.requestId || ""))) fail("Please reload the page and try again.");

    if (Number(body.slots) < MIN_WORKERS) fail(`You need at least ${MIN_WORKERS} workers.`);
    if (body.taskType === "Custom" && Number(body.rewardNaira) < CUSTOM_MIN_REWARD) fail(`Reward must be at least ₦${CUSTOM_MIN_REWARD}.`);

    const check = validateTaskForm({ ...body, category: body.category });
    if (check.error) fail(check.error);

    if (!PROOF_TYPES[body.proofType]) fail("Please choose the proof required.");

    const taskId = "T-" + String(body.requestId).toLowerCase();
    const taskRef = doc(db, COL.tasks, taskId);
    const wallet = walletRef(user.uid);

    await runTransaction(db, async (tx) => {
      const taskSnap = await tx.get(taskRef);
      const walletSnap = await tx.get(wallet);

      if (taskSnap.exists()) return; // a double tap: already posted

      const balance = walletBalance(walletSnap);

      if (balance < cost.totalKobo) {
        fail(`Not enough money. You need ${formatNaira(cost.totalKobo)} but your wallet has ${formatNaira(balance)}.`);
      }

      moveMoney(tx, user.uid, walletSnap, -cost.totalKobo, `Posted task: ${check.clean.title}`, taskId);

      tx.set(taskRef, {
        ...check.clean,
        rewardNaira: workerKobo(body.rewardNaira, body.taskType) / 100, // what each worker gets
        costPerSlotKobo: Number(body.rewardNaira) * 100, // what the poster paid per worker
        platform: String(body.platform || ""),
        taskType: String(body.taskType || ""),
        proofType: body.proofType,
        screenshotCount: Math.min(MAX_SHOTS, Math.max(1, Number(body.screenshotCount) || 1)),
        submitInstructions: String(body.submitInstructions || "").slice(0, EXTRA.SUBMIT_MAX),
        slotsTaken: 0,
        status: "pending_review",
        posterId: user.uid,
        createdAt: serverTimestamp(),
      });
    });

    return { taskId };
  },

  /* ----- poster cancels: unused slots are refunded ----- */
  async [FN.cancelTask](body) {
    const user = me();
    const taskRef = doc(db, COL.tasks, String(body.taskId));

    await runTransaction(db, async (tx) => {
      const taskSnap = await tx.get(taskRef);
      if (!taskSnap.exists()) fail("Task not found.");

      const task = taskSnap.data();
      if (task.posterId !== user.uid) fail("This is not your task.");
      if (task.status !== "pending_review") fail("Published tasks cannot be cancelled.");

      const walletSnap = await tx.get(walletRef(user.uid));
      const unused = Math.max(0, Number(task.slots) - Number(task.slotsTaken || 0));
      const refund = unused * costPerSlot(task);

      if (refund > 0) moveMoney(tx, user.uid, walletSnap, refund, `Refund: ${task.title}`, taskSnap.id);
      tx.update(taskRef, { status: "cancelled" });
    });

    return {};
  },

  /* ----- worker sends proof ----- */
  async [FN.submitProof](body) {
    const user = me();
    const taskId = String(body.taskId);
    if (!isValidTaskId(taskId)) fail("That task link is not valid.");

    const taskRef = doc(db, COL.tasks, taskId);
    const subRef = doc(db, COL.submissions, `${taskId}_${user.uid}`); // one per worker

    await runTransaction(db, async (tx) => {
      const taskSnap = await tx.get(taskRef);
      const subSnap = await tx.get(subRef);

      if (!taskSnap.exists()) fail("Task not found.");
      if (subSnap.exists()) return; // a double tap or retry: already sent

      const task = taskSnap.data();

      if (task.posterId === user.uid) fail("You cannot do your own task.");
      if (task.status !== "open") fail("This task is not taking submissions.");
      if (task.deadline && task.deadline.toDate().getTime() < Date.now()) fail("The deadline has passed.");
      if (Number(task.slotsTaken || 0) >= Number(task.slots)) fail("No slots left.");

      const type = PROOF_TYPES[task.proofType] ? task.proofType : "screenshot";
      if (body.proofType !== type) fail("Wrong proof type for this task.");

      let proofUrl = "";
      let proofText = "";
      let proofUrls = [];

      if (type === "text") {
        proofText = String(body.proofText || "").trim();
        if (proofText.length < EXTRA.PROOF_TEXT_MIN || proofText.length > EXTRA.PROOF_TEXT_MAX) fail("Your answer is too short or too long.");
      } else {
        const needed = type === "screenshot" ? Number(task.screenshotCount || 1) : 1;
        proofUrls = (Array.isArray(body.proofUrls) ? body.proofUrls : [body.proofUrl]).map((u) => safeHttpsUrl(u));
        if (proofUrls.length !== needed || proofUrls.some((u) => !u)) fail("The proof link is not valid.");
        proofUrl = proofUrls[0];
      }

      tx.update(taskRef, { slotsTaken: increment(1) });

      tx.set(subRef, {
        taskId,
        taskTitle: task.title,
        posterId: task.posterId,
        workerId: user.uid,
        rewardNaira: task.rewardNaira,
        costPerSlotKobo: costPerSlot(task),
        proofType: type,
        proofUrl,
        proofUrls,
        proofText,
        note: String(body.note || "").slice(0, RULES.NOTE_MAX),
        status: "pending",
        createdAt: serverTimestamp(),
      });
    });

    return {};
  },

  /* ----- poster approves (pays the worker) or rejects ----- */
  async [FN.reviewSubmission](body) {
    const user = me();
    const subRef = doc(db, COL.submissions, String(body.submissionId));

    await runTransaction(db, async (tx) => {
      const subSnap = await tx.get(subRef);
      if (!subSnap.exists()) fail("Submission not found.");

      const sub = subSnap.data();
      if (sub.posterId !== user.uid) fail("This is not your task.");
      if (sub.status !== "pending") fail("This was already reviewed.");

      if (body.decision === "approve") {
        const workerWallet = await tx.get(walletRef(sub.workerId));
        moveMoney(tx, sub.workerId, workerWallet, Math.round(Number(sub.rewardNaira) * 100), `Paid: ${sub.taskTitle}`, subSnap.id);
        tx.update(subRef, { status: "approved", reviewedAt: serverTimestamp() });
      } else if (body.decision === "reject") {
        const reason = String(body.reason || "").trim();
        if (reason.length < RULES.REASON_MIN || reason.length > RULES.REASON_MAX) fail("Please give a reason.");
        tx.update(subRef, { status: "rejected", rejectReason: reason, reviewedAt: serverTimestamp() });
      } else {
        fail("Unknown decision.");
      }
    });

    return {};
  },

  /* ----- worker appeals a rejection ----- */
  async [FN.appeal](body) {
    const user = me();
    const reason = String(body.reason || "").trim();
    if (reason.length < RULES.APPEAL_MIN || reason.length > RULES.APPEAL_MAX) fail("Please explain your appeal.");

    const subRef = doc(db, COL.submissions, String(body.submissionId));
    const appealRef = doc(db, COL.appeals, String(body.submissionId));

    await runTransaction(db, async (tx) => {
      const subSnap = await tx.get(subRef);
      if (!subSnap.exists()) fail("Submission not found.");

      const sub = subSnap.data();
      if (sub.workerId !== user.uid) fail("This is not your submission.");
      if (sub.status !== "rejected") fail("Only a rejected submission can be appealed.");
      if (appealClosed(sub)) fail("The 48-hour appeal period has ended.");

      tx.update(subRef, { status: "appealed" });
      tx.set(appealRef, {
        submissionId: subSnap.id,
        taskId: sub.taskId,
        workerId: user.uid,
        posterId: sub.posterId,
        reason,
        status: "open",
        createdAt: serverTimestamp(),
      });
    });

    return {};
  },

  /* ----- wallet ----- */
  async [FN.getWallet]() {
    const user = me();
    await refundExpired(user.uid).catch((error) => console.warn("Refund check failed", error));
    await refundRejected(user.uid).catch((error) => console.warn("Refund check failed", error));
    const snap = await getDoc(walletRef(user.uid));
    const list = await getDocs(
      query(collection(db, "users", user.uid, "transactions"), orderBy("createdAt", "desc"), limit(30))
    );

    return { balanceKobo: walletBalance(snap), transactions: docsToList(list).map((t) => {
      const kobo = Math.abs(Number(t.amountKobo ?? Number(t.amountNaira ?? t.amount ?? 0) * 100));
      return { ...t, amountKobo: t.direction === "debit" ? -kobo : kobo };
    }) };
  },

  /* ----- admin: approve or reject a new task ----- */
  async [FN.adminReviewTask](body) {
    await mustBeAdmin();
    const taskRef = doc(db, COL.tasks, String(body.taskId));

    await runTransaction(db, async (tx) => {
      const taskSnap = await tx.get(taskRef);
      if (!taskSnap.exists()) fail("Task not found.");

      const task = taskSnap.data();
      if (task.status !== "pending_review") fail("This task was already reviewed.");

      if (body.decision === "approve") {
        tx.update(taskRef, { status: "open", approvedAt: serverTimestamp(), deadline: Timestamp.fromMillis(Date.now() + TASK_HOURS * 3600000) });
      } else if (body.decision === "reject") {
        const reason = String(body.reason || "").trim();
        if (reason.length < RULES.REASON_MIN) fail("Please give a reason.");

        const walletSnap = await tx.get(walletRef(task.posterId));
        const refund = Number(task.slots) * costPerSlot(task);
        moveMoney(tx, task.posterId, walletSnap, refund, `Refund (rejected): ${task.title}`, taskSnap.id);
        tx.update(taskRef, { status: "rejected", rejectReason: reason });
      } else {
        fail("Unknown decision.");
      }
    });

    return {};
  },

  /* ----- admin: settle an appeal ----- */
  async [FN.adminResolveAppeal](body) {
    await mustBeAdmin();
    const appealRef = doc(db, COL.appeals, String(body.appealId));

    await runTransaction(db, async (tx) => {
      const appealSnap = await tx.get(appealRef);
      if (!appealSnap.exists()) fail("Appeal not found.");

      const appeal = appealSnap.data();
      if (appeal.status !== "open") fail("This appeal was already settled.");

      const subRef = doc(db, COL.submissions, appeal.submissionId);
      const subSnap = await tx.get(subRef);
      if (!subSnap.exists()) fail("Submission not found.");

      const sub = subSnap.data();

      if (body.decision === "uphold") {
        const workerWallet = await tx.get(walletRef(sub.workerId));
        moveMoney(tx, sub.workerId, workerWallet, Math.round(Number(sub.rewardNaira) * 100), `Paid (appeal): ${sub.taskTitle}`, subSnap.id);
        tx.update(subRef, { status: "approved" });
        tx.update(appealRef, { status: "upheld", resolvedAt: serverTimestamp() });
      } else if (body.decision === "deny") {
        const posterWallet = await tx.get(walletRef(sub.posterId));
        const refund = costPerSlot(sub);
        moveMoney(tx, sub.posterId, posterWallet, refund, `Refund (appeal denied): ${sub.taskTitle}`, subSnap.id);
        tx.update(subRef, { status: "rejected_final" });
        tx.update(appealRef, { status: "denied", adminNote: String(body.note || ""), resolvedAt: serverTimestamp() });
      } else {
        fail("Unknown decision.");
      }
    });

    return {};
  },

  /* ----- admin: put money in someone's wallet (for testing) ----- */
  async [FN.adminCredit](body) {
    await mustBeAdmin();
    fail("Test crediting is off: this is now the real Vitalstar wallet.");
    const uid = String(body.uid || "").trim();
    const naira = Number(body.amountNaira);

    if (!uid) fail("Enter the user ID.");
    if (!Number.isInteger(naira) || naira < 1 || naira > 1000000) fail("Amount must be a whole number from 1 to 1,000,000.");

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(walletRef(uid));
      moveMoney(tx, uid, snap, naira * 100, "Credited by admin");
    });

    return {};
  },
};

const VITALTASKS_URL = "https://dianyuelopltzxpqhofb.supabase.co/functions/v1/vitaltasks";

async function vitalTasksRequest(body) {
  const idToken = await me().getIdToken();
  let res;

  try {
    res = await fetch(VITALTASKS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Firebase-ID-Token": idToken },
      body: JSON.stringify(body),
    });
  } catch {
    fail("Cannot reach the server. If you were paying or posting, check before trying again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) fail(data.error || data.message || "The server could not do that.");
  return data;
}

export async function callServer(fn, body = {}) {
  if (USE_EDGE_FUNCTIONS) return vitalTasksRequest({ ...body, fn });

  const handler = LOCAL[fn];
  if (!handler) fail("This is not available yet.");

  try {
    return await handler(body);
  } catch (error) {
    if (error && error.code === "permission-denied") fail("Not allowed. Check your Firestore rules.");
    throw error;
  }
}
