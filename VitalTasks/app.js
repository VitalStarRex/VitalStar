/* =========================================
   VITALTASKS: THE WHOLE APP IN ONE FILE
   index.html loads this file and nothing else.
   Order: names -> shared pieces -> pages -> router.
   Your helpers stay in VitalTasks/helpers.js.
========================================= */

import {
  CATEGORIES,
  RULES,
  auth,
  calcCost,
  categoryLabel,
  checkProofFile,
  db,
  escapeHtml,
  formatDateTime,
  formatNaira,
  friendlyError,
  isAdmin,
  isValidTaskId,
  newRequestId,
  proofThumbUrl,
  safeHttpsUrl,
  setBusy,
  showToast,
  slotsLeft,
  submissionBadge,
  supabaseRequest,
  taskBadge,
  timeAgo,
  timeLeft,
  uploadProof,
  validateTaskForm,
} from "./helpers.js";
import {
  collection, doc, getDoc, getDocs, query, where, orderBy, limit,
  runTransaction, serverTimestamp, increment, Timestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  onAuthStateChanged, signOut, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

/* =========================================
   NAMES (change here if your project differs)
========================================= */

/* =========================================
   VITALTASKS: NAMES IN ONE PLACE
   If a Supabase function or a Firestore collection has a different
   name in your project, change it here. Nothing else needs editing.
========================================= */




// Firestore collections
const COL = {
  tasks: "tasks",
  submissions: "submissions",
  appeals: "appeals",
};

// Supabase edge functions (each is called with supabaseRequest)
const FN = {
  createTask: "create-task",
  cancelTask: "cancel-task",
  submitProof: "submit-proof",
  reviewSubmission: "review-submission",
  appeal: "appeal-submission",
  getWallet: "get-wallet",
  adminReviewTask: "admin-review-task",
  adminResolveAppeal: "admin-resolve-appeal",
  adminCredit: "admin-credit-wallet",
};

// Turns a Firestore result into a plain list: [{ id, ...fields }]
function docsToList(snapshot, direction = "desc") {
  const time = (item) => {
    const t = item.createdAt;
    return t && typeof t.toMillis === "function" ? t.toMillis() : Infinity; // not saved yet = newest
  };

  const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  list.sort((a, b) => (direction === "asc" ? time(a) - time(b) : time(b) - time(a)));
  return list;
}

/* =========================================
   SHARED PAGE PIECES
========================================= */

/* =========================================
   VITALTASKS: SHARED PAGE PIECES
   Loading spinner, empty and error boxes, the task card,
   a text dialog, and the extra styles the pages use.
========================================= */


/* ---------- styles ---------- */

const CSS = `
.vt-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.vt-task{display:block;color:inherit}
.vt-task h3{font-size:16px;margin:8px 0;line-height:1.35}
.vt-cat{font-size:12px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.5px}
.vt-reward{color:var(--green);font-size:18px}
.vt-tabs{display:flex;gap:8px;margin-bottom:14px;overflow-x:auto;padding-bottom:2px}
.vt-chip{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.vt-chip[aria-pressed="true"]{color:var(--cyan);background:rgba(83,228,239,.12);border-color:rgba(83,228,239,.4)}
.vt-btn.vt-sm{min-height:38px;padding:0 14px;font-size:14px}
.vt-btn.vt-danger{background:linear-gradient(135deg,#ff7188,#d94560)}
.vt-btn.vt-block{width:100%;margin-top:16px}
.vt-link{background:none;border:0;color:var(--blue);font:inherit;font-weight:700;cursor:pointer;padding:0}
.vt-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.vt-pre{white-space:pre-wrap;word-break:break-word}
.vt-empty{text-align:center;padding:36px 12px;color:var(--muted)}
.vt-proof{display:block;width:100%;max-height:260px;object-fit:contain;border-radius:12px;background:var(--bg-2);margin-top:10px}
.vt-cost{margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--bg-2);border:1px dashed var(--line);font-size:14px}
.vt-cost .vt-row{margin:4px 0}
.vt-big{font-size:34px;font-weight:800;color:var(--green)}
.vt-note{font-size:13px;color:var(--muted);margin-top:8px}
progress.vt-progress{width:100%;height:8px;margin-top:10px;accent-color:var(--cyan)}
.vt-dialog{width:min(92vw,420px);padding:18px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--text)}
.vt-dialog::backdrop{background:rgba(0,0,0,.6)}
.vt-dialog h3{margin-bottom:4px}
.vt-ver{margin-left:8px;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;color:var(--muted);border:1px solid var(--line);vertical-align:middle}
#post-form [hidden]{display:none!important}
.vt-chips{display:flex;gap:8px;flex-wrap:wrap}
.vt-steprow{display:flex;gap:8px}
.vt-steprow input{flex:1;min-width:0}
.vt-steps{padding-left:22px}
.vt-steps li{margin:6px 0;word-break:break-word}
.vt-steps li button{margin-left:10px;font-size:18px}
#f-groups{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#f-groups .vt-chip{min-height:56px;border-radius:14px;white-space:normal}
.vt-pick summary{display:flex;align-items:center;justify-content:space-between;cursor:pointer;list-style:none}
.vt-pick summary::-webkit-details-marker{display:none}
.vt-pick summary::after{content:"▾";color:var(--muted)}
.vt-pick[open] summary::after{content:"▴"}
.vt-pick .vt-chips{margin-top:8px}
/* Post page look, from the create-task design */
#post-form,#post-preview .vt-card{border-radius:20px;background:linear-gradient(160deg,#ffffff12,#ffffff05);border-color:#ffffff1c;box-shadow:0 20px 50px #00000055,inset 0 1px 0 #ffffff18}
#post-heading{letter-spacing:-.4px;background:linear-gradient(100deg,#fff 30%,#a9c8ff 70%,#d6b8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
#post-form .vt-label{font-size:11px;text-transform:uppercase;letter-spacing:.7px;color:#9db6d6}
#post-form .vt-input{background:#020306;border-color:#ffffff1f}
#post-form .vt-input:focus,.vt-pick[open] summary{border-color:#35d0ff;box-shadow:0 0 0 3px #35d0ff26}
#post-form .vt-chip{background:#ffffff0c;border-color:#ffffff1c;color:#c3d4ea}
#post-form .vt-chip[aria-pressed="true"]{color:#fff;border-color:transparent;background:linear-gradient(120deg,#35d0ff,#7c5cff);box-shadow:0 6px 18px #5a7cff55}
#post-form .vt-btn:not(.vt-ghost),#publish-task{border-radius:14px;background:linear-gradient(120deg,#35d0ff,#7c5cff);box-shadow:0 10px 28px #6a5cff55}
#reward-box{background:linear-gradient(120deg,#ffcf5a1f,#ff9a5a12);border:1px solid #ffcf5a40}
#reward-box .vt-reward{color:#ffc965;font-size:22px}
#slots-total{color:#ffc965;font-weight:700}
.vt-steps{list-style:none;padding:0;counter-reset:s}
.vt-steps li{counter-increment:s;display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border-radius:13px;background:#ffffff0a;border:1px solid #ffffff18}
.vt-steps li::before{content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;background:linear-gradient(135deg,#35d0ff,#7c5cff)}
.vt-steps li span{flex:1;min-width:0}
`;

if (typeof document !== "undefined" && !document.getElementById("vt-ui-styles")) {
  const style = document.createElement("style");
  style.id = "vt-ui-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

/* ---------- small pieces (return HTML strings) ---------- */

function spinner(text = "Loading...") {
  return `<div class="vt-loading" role="status"><div class="vt-spinner"></div><div>${escapeHtml(text)}</div></div>`;
}

function emptyState(text) {
  return `<div class="vt-empty">${escapeHtml(text)}</div>`;
}

function errorBox(error) {
  return `<div class="vt-card"><div class="vt-error" role="alert">${escapeHtml(friendlyError(error))}</div><div class="vt-actions"><a class="vt-btn vt-ghost vt-sm" href="#/">Back to tasks</a></div></div>`;
}

// The poster sees their price. Everyone else sees what the worker gets.
function shownKobo(task) {
  const own = task.posterId === auth.currentUser?.uid;
  return own ? costPerSlot(task) : Math.round(Number(task.rewardNaira || 0) * 100);
}

function taskCard(task) {
  return `
    <a class="vt-card vt-task" href="#/task/${escapeHtml(task.id)}">
      <div class="vt-row">
        <span class="vt-cat">${escapeHtml(task.taskType || categoryLabel(task.category))}</span>
        ${taskBadge(task)}
      </div>
      <h3>${escapeHtml(task.title)}</h3>
      <div class="vt-row">
        <strong class="vt-reward">${escapeHtml(formatNaira(shownKobo(task)))}</strong>
        <span class="vt-muted">${slotsLeft(task)} of ${Number(task.slots || 0)} left</span>
      </div>
    </a>`;
}

/* ---------- text dialog ----------
   Resolves with the typed text, or null if the person cancels. */

function askText({
  title,
  label,
  min = 1,
  max = 300,
  confirmText = "Confirm",
}) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "vt-dialog";
    dialog.innerHTML = `
      <form novalidate>
        <h3>${escapeHtml(title)}</h3>
        <label class="vt-label" for="vt-ask">${escapeHtml(label)}</label>
        <textarea id="vt-ask" class="vt-textarea" maxlength="${Number(max)}"></textarea>
        <div class="vt-error" role="alert"></div>
        <div class="vt-actions">
          <button type="button" class="vt-btn vt-ghost vt-sm" data-cancel>Cancel</button>
          <button type="submit" class="vt-btn vt-sm">${escapeHtml(confirmText)}</button>
        </div>
      </form>`;

    const form = dialog.querySelector("form");
    const box = dialog.querySelector("textarea");
    const error = dialog.querySelector(".vt-error");
    let result = null;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = box.value.trim();

      if (value.length < min || value.length > max) {
        error.textContent = `Please write ${min} to ${max} characters.`;
        return;
      }

      result = value;
      dialog.close();
    });

    dialog.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());

    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(result);
    });

    document.body.appendChild(dialog);
    dialog.showModal();
    box.focus();
  });
}


/* =========================================
   SERVER LOGIC, RUNNING IN THE BROWSER FOR NOW
   Every money step is one Firestore transaction.
   Later, set USE_EDGE_FUNCTIONS = true and the same calls go to
   Supabase instead. No page needs to change.
   NOT SAFE FOR REAL MONEY: anyone can call this code from the
   browser console. Use it for building and testing only.
========================================= */

const USE_EDGE_FUNCTIONS = false; // Wallet deposits use the shared VitalStar Paystack function below.

const fail = (message) => {
  throw new Error(message);
};

function me() {
  const user = auth.currentUser;
  if (!user) fail("Please sign in first.");
  return user;
}

async function mustBeAdmin() {
  const user = me();
  if (!(await isAdmin(user.uid))) fail("Admins only.");
  return user;
}

// Shared VitalStar wallet: users/{uid}.walletBalanceKobo and users/{uid}/transactions.
const walletRef = (uid) => doc(db, "users", uid);
const walletTransactionsRef = (uid) => collection(db, "users", uid, "transactions");
const walletBalance = (snap) => {
  if (!snap.exists()) return 0;
  const data = snap.data();
  // Support older VitalStar profiles whose walletBalance was stored in naira.
  return Number(data.walletBalanceKobo ?? (Number(data.walletBalance || 0) * 100));
};

// Call this AFTER all reads. Adds (or removes) money and writes a history line.
function moveMoney(tx, uid, balanceBefore, deltaKobo, description, ref = "") {
  const isEarning = deltaKobo > 0 && /paid:|paid \(appeal\)/i.test(description);
  tx.set(walletRef(uid), {
    walletBalanceKobo: balanceBefore + deltaKobo,
    ...(isEarning ? { totalEarnedKobo: increment(deltaKobo) } : {}),
    walletUpdatedAt: serverTimestamp(),
  }, { merge: true });
  tx.set(doc(walletTransactionsRef(uid)), {
    amountKobo: deltaKobo,
    direction: deltaKobo >= 0 ? "credit" : "debit",
    type: isEarning ? "task_earning" : (deltaKobo < 0 ? "task_payment" : "wallet_credit"),
    status: "success",
    description,
    ref,
    currency: "NGN",
    createdAt: serverTimestamp(),
  });
}

// The fee comes OUT of the task price, so the worker gets the price minus the fee.
const workerKobo = (price) => Math.floor(Number(price) * (100 - RULES.FEE_PERCENT));

// New tasks store costPerSlotKobo. Older tasks paid the fee on top.
const costPerSlot = (task) => task.costPerSlotKobo || calcCost(task.rewardNaira, 1).costPerSlotKobo;

function postCost(price, slots) {
  const check = calcCost(price, slots);
  if (!check.valid) return check;
  const totalKobo = Number(price) * 100 * Number(slots);
  const totalRewardKobo = workerKobo(price) * Number(slots);
  return { valid: true, totalKobo, totalRewardKobo, totalFeeKobo: totalKobo - totalRewardKobo };
}

const LOCAL = {
  /* ----- poster pays and posts ----- */
  async [FN.createTask](body) {
    const user = me();
    const cost = postCost(body.rewardNaira, body.slots);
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

      moveMoney(tx, user.uid, balance, -cost.totalKobo, `Posted task: ${check.clean.title}`, taskId);

      tx.set(taskRef, {
        ...check.clean,
        rewardNaira: workerKobo(body.rewardNaira) / 100, // what each worker gets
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
      if (task.status !== "pending_review" && task.status !== "open") fail("This task cannot be cancelled now.");

      const walletSnap = await tx.get(walletRef(user.uid));
      const unused = Math.max(0, Number(task.slots) - Number(task.slotsTaken || 0));
      const refund = unused * costPerSlot(task);

      if (refund > 0) moveMoney(tx, user.uid, walletBalance(walletSnap), refund, `Refund: ${task.title}`, taskSnap.id);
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
        moveMoney(tx, sub.workerId, walletBalance(workerWallet), Math.round(Number(sub.rewardNaira) * 100), `Paid: ${sub.taskTitle}`, subSnap.id);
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
    const snap = await getDoc(walletRef(user.uid));
    const list = await getDocs(
      query(walletTransactionsRef(user.uid), orderBy("createdAt", "desc"), limit(30))
    );

    return { balanceKobo: walletBalance(snap), transactions: docsToList(list) };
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
        tx.update(taskRef, { status: "open", approvedAt: serverTimestamp() });
      } else if (body.decision === "reject") {
        const reason = String(body.reason || "").trim();
        if (reason.length < RULES.REASON_MIN) fail("Please give a reason.");

        const walletSnap = await tx.get(walletRef(task.posterId));
        const refund = Number(task.slots) * costPerSlot(task);
        moveMoney(tx, task.posterId, walletBalance(walletSnap), refund, `Refund (rejected): ${task.title}`, taskSnap.id);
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
        moveMoney(tx, sub.workerId, walletBalance(workerWallet), Math.round(Number(sub.rewardNaira) * 100), `Paid (appeal): ${sub.taskTitle}`, subSnap.id);
        tx.update(subRef, { status: "approved" });
        tx.update(appealRef, { status: "upheld", resolvedAt: serverTimestamp() });
      } else if (body.decision === "deny") {
        const posterWallet = await tx.get(walletRef(sub.posterId));
        const refund = costPerSlot(sub);
        moveMoney(tx, sub.posterId, walletBalance(posterWallet), refund, `Refund (appeal denied): ${sub.taskTitle}`, subSnap.id);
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
    const uid = String(body.uid || "").trim();
    const naira = Number(body.amountNaira);

    if (!uid) fail("Enter the user ID.");
    if (!Number.isInteger(naira) || naira < 1 || naira > 1000000) fail("Amount must be a whole number from 1 to 1,000,000.");

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(walletRef(uid));
      moveMoney(tx, uid, walletBalance(snap), naira * 100, "Credited by admin");
    });

    return {};
  },
};

async function callServer(fn, body = {}) {
  if (USE_EDGE_FUNCTIONS) return supabaseRequest(fn, body);

  const handler = LOCAL[fn];
  if (!handler) fail("This is not available yet.");

  try {
    return await handler(body);
  } catch (error) {
    if (error && error.code === "permission-denied") fail("Not allowed. Check your Firestore rules.");
    throw error;
  }
}

/* =========================================
   PAGE: auth
========================================= */

/* =========================================
   VITALTASKS: SIGN IN / CREATE ACCOUNT
   Shown whenever nobody is signed in. After a successful sign-in the
   router notices on its own and opens the tasks page.
========================================= */


function authMessage(error) {
  switch (error && error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Wrong email or password.";
    case "auth/invalid-email":
      return "That email does not look right.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in.";
    case "auth/weak-password":
      return "Choose a password with at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Cannot reach the server. Check your internet.";
    default:
      return "Something went wrong. Please try again.";
  }
}

async function renderAuth(ctx) {
  const { app } = ctx;
  let mode = "signin";

  function draw() {
    const isSignIn = mode === "signin";

    app.innerHTML = `
      <div class="vt-card">
        <h1 class="vt-h1">${isSignIn ? "Welcome back" : "Create your account"}</h1>
        <p class="vt-muted">Post small tasks, complete them and get paid.</p>

        <form id="auth-form" novalidate>
          <label class="vt-label" for="auth-email">Email</label>
          <input class="vt-input" id="auth-email" type="email" autocomplete="email" inputmode="email" required>

          <label class="vt-label" for="auth-pass">Password</label>
          <input class="vt-input" id="auth-pass" type="password"
                 autocomplete="${isSignIn ? "current-password" : "new-password"}" required>

          <div class="vt-error" id="auth-error" role="alert"></div>

          <button class="vt-btn vt-block" type="submit">${isSignIn ? "Sign in" : "Create account"}</button>
        </form>

        <div class="vt-actions">
          <button class="vt-link" type="button" id="auth-switch">
            ${isSignIn ? "New here? Create an account" : "Have an account? Sign in"}
          </button>
          ${isSignIn ? `<button class="vt-link" type="button" id="auth-reset">Forgot password?</button>` : ""}
        </div>
      </div>`;

    const form = app.querySelector("#auth-form");
    const email = app.querySelector("#auth-email");
    const pass = app.querySelector("#auth-pass");
    const error = app.querySelector("#auth-error");
    const button = form.querySelector("button[type=submit]");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      error.textContent = "";

      const emailValue = email.value.trim();

      if (!emailValue || !pass.value) {
        error.textContent = "Enter your email and password.";
        return;
      }

      setBusy(button, true, isSignIn ? "Signing in..." : "Creating...");

      try {
        if (isSignIn) {
          await signInWithEmailAndPassword(auth, emailValue, pass.value);
        } else {
          await createUserWithEmailAndPassword(auth, emailValue, pass.value);
        }
        // The router reacts to the new sign-in by itself.
      } catch (err) {
        error.textContent = authMessage(err);
        setBusy(button, false);
      }
    });

    app.querySelector("#auth-switch").addEventListener("click", () => {
      mode = isSignIn ? "signup" : "signin";
      draw();
    });

    const reset = app.querySelector("#auth-reset");

    if (reset) {
      reset.addEventListener("click", async () => {
        const emailValue = email.value.trim();
        error.style.color = "";

        if (!emailValue) {
          error.textContent = "Type your email above first.";
          return;
        }

        try {
          await sendPasswordResetEmail(auth, emailValue);
          error.style.color = "var(--green)";
          error.textContent = `If ${emailValue} has an account, a reset link is on its way.`;
        } catch (err) {
          error.textContent = authMessage(err);
        }
      });
    }
  }

  draw();
}

/* =========================================
   TASK TYPES, PROOF TYPES AND SMALL EXTRAS
   Rewards come from your price list. Edit the numbers here.
   (Snapchat "Story View" had no price, so it is set to 20.)
========================================= */

// Price lists: "Task name:reward in naira", separated by |
const prices = (text) => Object.fromEntries(text.split("|").map((x) => {
  const [name, reward] = x.split(":");
  return [name, Number(reward)];
}));

const SOCIAL = {
  "YouTube": prices("Video View:10|Video Like:20|Video Comment:30|Channel Subscribe:50|Video Share:50"),
  "Facebook": prices("Post Like:20|Post Comment:30|Page Follow:50|Group Join:40|Video View:10|Video Like:20|Post Share:50"),
  "Instagram": prices("Post Like:20|Post Comment:30|Account Follow:50|Reel View:10|Reel Like:20|Story View:10"),
  "TikTok": prices("Video View:10|Video Like:20|Video Comment:30|Account Follow:50|Video Share:50"),
  "X (Twitter)": prices("Post Like:20|Post Comment:30|Account Follow:50|Post Repost:50"),
  "Telegram": prices("Channel Join:40|Group Join:40|Post View:10"),
  "WhatsApp": prices("Channel Follow:40|Group Join:40|Status View:10|Status Like:20|Channel Post View:10|Channel Post Reaction:20"),
  "Snapchat": prices("Account Follow:50|Story View:10"),
};

const APPS_AND_SITES = {
  "Apps": prices("App Download:50|App Installation:50|App Sign Up:100|App Login:30|App Testing:200|App Feedback:150|App Review:100|App Referral:100"),
  "Websites": prices("Website Visit:30|Website Sign Up:100|Website Login:30|Website Testing:200|Website Feedback:150|Website Review:100|Newsletter Subscription:50|Website Registration:100"),
};

// "category" must be a key of CATEGORIES in helpers.js
const POST_GROUPS = {
  social: { label: "📱 Social Media", category: "social", platforms: SOCIAL },
  apps: { label: "🧩 Apps & Websites", category: "app", platforms: APPS_AND_SITES },
  referral: { label: "🔗 Referral", category: "other", tasks: prices("Referral Link:100") },
  custom: { label: "✨ Custom Task", category: "other" },
};

const CUSTOM_MIN_REWARD = 200;
const MIN_WORKERS = 5;
const MAX_STEPS = 10;
const MAX_SHOTS = 4;
const DEFAULT_DEADLINE_DAYS = 7;

const PROOF_TYPES = {
  screenshot: "Screenshot",
  link: "Link",
  text: "Written response",
};

const EXTRA = {
  PROOF_TEXT_MIN: 5,
  PROOF_TEXT_MAX: 500,
  SUBMIT_MIN: 5,
  SUBMIT_MAX: 300,
  MAX_DEADLINE_DAYS: 90,
};

// Shows a worker's proof, whatever type it is.
function proofHtml(s) {
  const type = PROOF_TYPES[s.proofType] ? s.proofType : "screenshot";

  if (type === "text") {
    return s.proofText
      ? `<p class="vt-pre" style="margin-top:8px">${escapeHtml(s.proofText)}</p>`
      : `<p class="vt-note">No answer.</p>`;
  }

  const url = safeHttpsUrl(s.proofUrl);

  if (!url) return `<p class="vt-note">No proof.</p>`;

  if (type === "link") {
    return `<p class="vt-note">Link: <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a></p>`;
  }

  const all = Array.isArray(s.proofUrls) && s.proofUrls.length ? s.proofUrls : [url];

  return all
    .map((u) => safeHttpsUrl(u))
    .filter(Boolean)
    .map((u, i) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer"><img class="vt-proof" src="${escapeHtml(proofThumbUrl(u, 800))}" alt="Proof screenshot ${i + 1}" loading="lazy"></a>`)
    .join("");
}

function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/* =========================================
   PAGE: tasks
========================================= */

/* =========================================
   VITALTASKS: TASK LIST (home page)
   Shows every live task, newest first, with a category filter.
========================================= */


async function renderTasks(ctx) {
  const { app } = ctx;

  app.innerHTML = spinner("Loading tasks...");

  let tasks;

  try {
    const snap = await getDocs(
      query(
        collection(db, COL.tasks),
        where("status", "==", "open"),
          limit(300)
      )
    );
    tasks = docsToList(snap);
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = errorBox(error);
    return;
  }

  if (!ctx.isCurrent()) return;

  let filter = "all";

  function draw() {
    const shown = filter === "all" ? tasks : tasks.filter((t) => t.category === filter);

    const chips = [["all", "All"], ...Object.entries(CATEGORIES)]
      .map(
        ([key, label]) =>
          `<button type="button" class="vt-chip" data-filter="${escapeHtml(key)}" aria-pressed="${key === filter}">${escapeHtml(label)}</button>`
      )
      .join("");

    app.innerHTML = `
      <h1 class="vt-h1">Available tasks</h1>
      <div class="vt-tabs" role="group" aria-label="Filter by category">${chips}</div>
      ${shown.length ? shown.map(taskCard).join("") : emptyState("No tasks here yet. Check back soon.")}`;

    app.querySelectorAll("[data-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        filter = button.dataset.filter;
        draw();
      });
    });
  }

  draw();
}

/* =========================================
   PAGE: task
========================================= */

/* =========================================
   VITALTASKS: ONE TASK
   Shows the details. A worker can upload a screenshot as proof.
   The poster sees a link to review submissions instead.
========================================= */


async function renderTask(ctx) {
  const { app, user, params } = ctx;
  const id = params.id;

  if (!isValidTaskId(id)) {
    app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">Task not found</h1><p class="vt-muted">That link is not valid.</p><a href="#/">Back to tasks</a></div>`;
    return;
  }

  app.innerHTML = spinner();

  let task;
  let mine = null;

  try {
    const snap = await getDoc(doc(db, COL.tasks, id));

    if (!snap.exists()) {
      if (ctx.isCurrent()) {
        app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">Task not found</h1><p class="vt-muted">It may have been removed.</p><a href="#/">Back to tasks</a></div>`;
      }
      return;
    }

    task = { id: snap.id, ...snap.data() };

    if (task.posterId !== user.uid) {
      const found = await getDocs(
        query(
          collection(db, COL.submissions),
          where("taskId", "==", id),
          where("workerId", "==", user.uid),
          limit(1)
        )
      );
      mine = docsToList(found)[0] || null;
    }
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = errorBox(error);
    return;
  }

  if (!ctx.isCurrent()) return;

  const isPoster = task.posterId === user.uid;
  const link = safeHttpsUrl(task.link);
  const proofType = PROOF_TYPES[task.proofType] ? task.proofType : "screenshot";
  const left = task.deadline ? timeLeft(task.deadline) : null;
  const expired = !!(left && left.ended);
  const canSubmit =
    !isPoster && !mine && task.status === "open" && slotsLeft(task) > 0 && !expired;

  let proofField = "";

  if (proofType === "screenshot") {
    const shots = Math.min(MAX_SHOTS, Number(task.screenshotCount || 1));
    proofField = Array.from({ length: shots }, (_, i) => `
      <label class="vt-label" for="proof-file-${i}">Screenshot ${shots > 1 ? i + 1 : ""} (JPG, PNG or WEBP, up to 5 MB)</label>
      <input class="vt-input" id="proof-file-${i}" type="file" data-shot accept="image/jpeg,image/png,image/webp">
      <img class="vt-proof" alt="Preview of your screenshot" hidden>`).join("");
  } else if (proofType === "link") {
    proofField = `
      <label class="vt-label" for="proof-link">Link to your proof (must start with https://)</label>
      <input class="vt-input" id="proof-link" type="url" inputmode="url" placeholder="https://">`;
  } else {
    proofField = `
      <label class="vt-label" for="proof-text">Your answer</label>
      <textarea class="vt-textarea" id="proof-text" maxlength="${EXTRA.PROOF_TEXT_MAX}"></textarea>`;
  }

  let action = "";

  if (isPoster) {
    action = `
      <div class="vt-card">
        <p class="vt-muted">This is your task.</p>
        <div class="vt-actions">
          <a class="vt-btn vt-sm" href="#/review/${escapeHtml(task.id)}">Review submissions</a>
        </div>
      </div>`;
  } else if (mine) {
    action = `
      <div class="vt-card">
        <div class="vt-row"><strong>Your submission</strong>${submissionBadge(mine.status)}</div>
        <p class="vt-muted" style="margin-top:8px">Follow it in <a href="#/my-tasks?tab=submitted">Mine</a>.</p>
      </div>`;
  } else if (canSubmit) {
    action = `
      <form class="vt-card" id="proof-form" novalidate>
        <strong>Send your proof (${escapeHtml(PROOF_TYPES[proofType].toLowerCase())})</strong>

        ${proofField}

        ${
          proofType === "text"
            ? ""
            : `<label class="vt-label" for="proof-note">Note (optional)</label>
               <textarea class="vt-textarea" id="proof-note" maxlength="${RULES.NOTE_MAX}" style="min-height:70px"></textarea>`
        }

        <progress class="vt-progress" id="proof-bar" max="100" value="0" hidden></progress>
        <div class="vt-error" id="proof-error" role="alert"></div>

        <button class="vt-btn vt-block" type="submit">Submit</button>
      </form>`;
  } else {
    action = `<div class="vt-card"><p class="vt-muted">${
      expired ? "The deadline for this task has passed." : "This task is not taking submissions right now."
    }</p></div>`;
  }

  app.innerHTML = `
    <a class="vt-link" href="#/">← All tasks</a>

    <div class="vt-card" style="margin-top:12px">
      <div class="vt-row">
        <span class="vt-cat">${escapeHtml(task.taskType || categoryLabel(task.category))}</span>
        ${taskBadge(task)}
      </div>
      <h1 class="vt-h1" style="margin-top:8px">${escapeHtml(task.title)}</h1>
      <div class="vt-row">
        <strong class="vt-reward">${escapeHtml(formatNaira(shownKobo(task)))}</strong>
        <span class="vt-muted">${slotsLeft(task)} of ${Number(task.slots || 0)} left</span>
      </div>

      <label class="vt-label">What to do</label>
      <p class="vt-pre">${escapeHtml(task.instructions)}</p>

      ${
        task.submitInstructions
          ? `<label class="vt-label">How to submit</label><p class="vt-pre">${escapeHtml(task.submitInstructions)}</p>`
          : ""
      }

      <label class="vt-label">Proof required</label>
      <p>${escapeHtml(PROOF_TYPES[proofType])}</p>

      ${
        task.deadline
          ? `<label class="vt-label">Deadline</label><p>${escapeHtml(formatDateTime(task.deadline))} <span class="vt-muted">(${expired ? "ended" : escapeHtml(left.text) + " left"})</span></p>`
          : ""
      }

      ${
        link
          ? `<div class="vt-actions"><a class="vt-btn vt-ghost vt-sm" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">Open task link</a></div>`
          : ""
      }
    </div>

    ${action}`;

  if (!canSubmit) return;

  /* ----- proof form ----- */

  const form = app.querySelector("#proof-form");
  const fileInputs = [...app.querySelectorAll("[data-shot]")];
  const linkInput = app.querySelector("#proof-link");
  const textBox = app.querySelector("#proof-text");
  const noteBox = app.querySelector("#proof-note");
  const bar = app.querySelector("#proof-bar");
  const error = app.querySelector("#proof-error");
  const button = form.querySelector("button[type=submit]");
  const requestId = newRequestId(); // same id on a retry, so nobody is paid twice
  const previewUrls = [];

  fileInputs.forEach((fileInput, i) => {
    const preview = fileInput.nextElementSibling;

    fileInput.addEventListener("change", () => {
      error.textContent = "";
      if (previewUrls[i]) URL.revokeObjectURL(previewUrls[i]);
      previewUrls[i] = "";

      const file = fileInput.files[0];
      const problem = file ? checkProofFile(file) : "";

      if (!file || problem) {
        error.textContent = problem || "";
        preview.hidden = true;
        return;
      }

      previewUrls[i] = URL.createObjectURL(file);
      preview.src = previewUrls[i];
      preview.hidden = false;
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.textContent = "";

    let proofUrl = "";
    let proofText = "";
    let files = [];
    let proofUrls = [];

    if (proofType === "screenshot") {
      files = fileInputs.map((input) => input.files[0]);
      const problem = files.map((f) => checkProofFile(f)).find(Boolean);

      if (problem) {
        error.textContent = problem;
        return;
      }
    } else if (proofType === "link") {
      proofUrl = safeHttpsUrl(linkInput.value);

      if (!proofUrl) {
        error.textContent = "Please paste a link that starts with https://";
        return;
      }
    } else {
      proofText = textBox.value.trim();

      if (proofText.length < EXTRA.PROOF_TEXT_MIN || proofText.length > EXTRA.PROOF_TEXT_MAX) {
        error.textContent = `Your answer must be ${EXTRA.PROOF_TEXT_MIN} to ${EXTRA.PROOF_TEXT_MAX} characters.`;
        return;
      }
    }

    setBusy(button, true, files.length ? "Uploading..." : "Sending...");

    try {
      if (files.length) {
        for (let i = 0; i < files.length; i++) {
          proofUrls.push(await uploadProof(files[i], (percent) => {
            bar.hidden = false;
            bar.value = (i * 100 + percent) / files.length;
          }));
        }
        proofUrl = proofUrls[0];
        setBusy(button, true, "Sending...");
      } else if (proofUrl) {
        proofUrls = [proofUrl];
      }

      await callServer(FN.submitProof, {
        taskId: id,
        proofType,
        proofUrl,
        proofUrls,
        proofText,
        note: noteBox ? noteBox.value.trim().slice(0, RULES.NOTE_MAX) : "",
        requestId,
      });

      showToast("Sent. The poster will review it.", "success");
      ctx.go("/my-tasks?tab=submitted");
    } catch (err) {
      error.textContent = friendlyError(err);
      bar.hidden = true;
      setBusy(button, false);
    }
  });

  return () => {
    previewUrls.filter(Boolean).forEach((u) => URL.revokeObjectURL(u));
  };
}

/* =========================================
   PAGE: post
========================================= */

/* =========================================
   VITALTASKS: POST A TASK
   Shows the exact cost while the poster types. The server
   checks everything again and takes the money.
========================================= */


async function renderPost(ctx) {
  const { app } = ctx;


  const state = { group: "social", platform: "", task: "", proof: "screenshot", shots: 1, steps: [] };
  const requestId = newRequestId(); // one per form, so a double tap cannot charge twice
  let draft = null;

  const chip = (kind, value, label, on) =>
    `<button type="button" class="vt-chip" data-${kind}="${escapeHtml(value)}" aria-pressed="${on}">${escapeHtml(label)}</button>`;

  app.innerHTML = `
    <h1 class="vt-h1" id="post-heading">Create a task</h1>

    <form class="vt-card" id="post-form" novalidate>
      <label class="vt-label">Task category</label>
      <div class="vt-chips" id="f-groups"></div>

      <div id="platform-wrap">
        <label class="vt-label">Platform</label>
        <details class="vt-pick"><summary class="vt-input" id="s-platform"></summary><div class="vt-chips" id="f-platforms"></div></details>
      </div>

      <div id="task-wrap">
        <label class="vt-label">Task</label>
        <details class="vt-pick"><summary class="vt-input" id="s-task"></summary><div class="vt-chips" id="f-tasks"></div></details>
      </div>

      <div data-custom>
        <label class="vt-label" for="f-title">Task title</label>
        <input class="vt-input" id="f-title" maxlength="${RULES.TITLE_MAX}" placeholder="e.g. Like a YouTube video">

        <label class="vt-label" for="f-step">Steps to follow</label>
        <div class="vt-steprow">
          <input class="vt-input" id="f-step" maxlength="300" placeholder="Type a step, then tap Add">
          <button type="button" class="vt-btn vt-sm" id="add-step">Add</button>
        </div>
        <p class="vt-note" id="step-count"></p>
        <ol class="vt-steps" id="step-list"></ol>
      </div>

      <div id="details-wrap">
        <label class="vt-label" for="f-link" id="link-label">Task link</label>
        <input class="vt-input" id="f-link" type="url" inputmode="url" maxlength="300" placeholder="https://">

        <div data-custom>
          <label class="vt-label" for="f-reward">Price per worker (₦)</label>
          <input class="vt-input" id="f-reward" type="number" inputmode="numeric" step="1"
                 min="${CUSTOM_MIN_REWARD}" max="${RULES.MAX_REWARD_NAIRA}" placeholder="Minimum ₦${CUSTOM_MIN_REWARD}">
          <p class="vt-error" id="reward-error" hidden>Reward must be at least ₦${CUSTOM_MIN_REWARD}.</p>
        </div>

        <label class="vt-label" for="f-slots">Workers needed (minimum ${MIN_WORKERS})</label>
        <input class="vt-input" id="f-slots" type="number" inputmode="numeric" step="1"
               min="${MIN_WORKERS}" max="${RULES.MAX_SLOTS}" value="${MIN_WORKERS}">
        <p class="vt-note" id="slots-total" aria-live="polite"></p>

        <div class="vt-cost vt-row" id="reward-box"><span>Price per worker</span><strong class="vt-reward" id="reward-show"></strong></div>

        <div data-custom>
          <label class="vt-label">Proof required</label>
        <details class="vt-pick"><summary class="vt-input" id="s-proof"></summary><div class="vt-chips" id="f-proofs"></div></details>

          <div id="shots-wrap">
            <label class="vt-label">How many screenshots?</label>
            <div class="vt-chips" id="f-shots"></div>
          </div>

          <label class="vt-label">What to submit</label>
          <div id="f-wants"></div>
        </div>

        <div class="vt-cost" id="cost-box" aria-live="polite"></div>
      </div>

      <div class="vt-error" id="post-error" role="alert"></div>
      <div class="vt-actions">
        <button type="button" class="vt-btn vt-ghost" id="clear-task">Clear</button>
        <button class="vt-btn" type="submit" style="flex:1">Preview task</button>
      </div>
    </form>

    <div id="post-preview" hidden></div>`;

  const $ = (selector) => app.querySelector(selector);
  const form = $("#post-form");
  const preview = $("#post-preview");
  const error = $("#post-error");

  const group = () => POST_GROUPS[state.group];
  const isCustom = () => state.group === "custom";

  function taskList() {
    const g = group();
    if (g.platforms) return state.platform ? g.platforms[state.platform] : {};
    return g.tasks || {};
  }

  const reward = () => (isCustom() ? Number($("#f-reward").value) : taskList()[state.task] || 0);

  function drawChoices() {
    $("#f-groups").innerHTML = Object.entries(POST_GROUPS)
      .map(([key, g]) => chip("group", key, g.label, key === state.group)).join("");

    $("#f-platforms").innerHTML = Object.keys(group().platforms || {})
      .map((name) => chip("platform", name, name, name === state.platform)).join("");

    $("#f-tasks").innerHTML = Object.entries(taskList())
      .map(([name, price]) => chip("task", name, `${name} · ${formatNaira(price * 100)}`, name === state.task)).join("");

    $("#f-proofs").innerHTML = ["screenshot", "text"]
      .map((key) => chip("proof", key, key === "text" ? "Text only" : "Screenshot", key === state.proof)).join("");

    $("#s-platform").textContent = state.platform || "Choose platform";
    $("#s-task").textContent = state.task ? `${state.task} · ${formatNaira(reward() * 100)}` : "Choose task";
    $("#s-proof").textContent = state.proof === "text" ? "Text only" : "Screenshot";

    $("#f-shots").innerHTML = Array.from({ length: MAX_SHOTS }, (_, i) =>
      chip("shots", String(i + 1), String(i + 1), i + 1 === state.shots)).join("");

    const ready = isCustom() || !!state.task;
    $("#platform-wrap").hidden = !group().platforms;
    $("#reward-box").hidden = isCustom();
    $("#reward-show").textContent = formatNaira(reward() * 100);
    $("#task-wrap").hidden = isCustom() || state.group === "referral" || (!!group().platforms && !state.platform);
    $("#details-wrap").hidden = !ready;
    $("#shots-wrap").hidden = state.proof !== "screenshot";
    form.querySelectorAll("[data-custom]").forEach((el) => (el.hidden = !isCustom()));
    $("#link-label").textContent = isCustom()
      ? "Task link (optional)"
      : state.group === "referral" ? "Referral link" : "Task link";

    updateCost();
  }

  function drawWants() {
    const old = [...app.querySelectorAll("#f-wants input")].map((el) => el.value);
    const isText = state.proof === "text";
    const count = isText ? 1 : state.shots;

    // Short limit, so four answers still fit in the submission instructions
    $("#f-wants").innerHTML = Array.from({ length: count }, (_, i) =>
      `<input class="vt-input" style="margin-bottom:8px" maxlength="${isText ? 250 : 55}" value="${escapeHtml(old[i] || "")}"
         placeholder="${isText ? "What text should workers send?" : `Screenshot ${i + 1}: what should it show?`}">`
    ).join("");
  }

  function drawSteps() {
    const full = state.steps.length >= MAX_STEPS;
    $("#step-count").textContent = `${state.steps.length} of ${MAX_STEPS} steps added`;
    $("#f-step").disabled = full;
    $("#add-step").disabled = full;
    $("#step-list").innerHTML = state.steps.map((text, i) =>
      `<li><span>${escapeHtml(text)}</span><button type="button" class="vt-link" data-remove="${i}" aria-label="Remove step ${i + 1}">×</button></li>`
    ).join("");
  }

  function addStep() {
    const text = $("#f-step").value.trim();
    if (!text || state.steps.length >= MAX_STEPS) return;
    state.steps.push(text);
    $("#f-step").value = "";
    drawSteps();
  }

  function costRows(cost) {
    return `<div class="vt-row"><strong>You pay</strong><strong>${escapeHtml(formatNaira(cost.totalKobo))}</strong></div>`;
  }

  function updateHeading() {
    const name = state.platform && state.group === "social" ? `${state.platform} ${state.task}` : state.task;
    $("#post-heading").textContent = (isCustom() ? $("#f-title").value.trim() : state.task && name) || "Create a task";
  }

  function updateCost() {
    updateHeading();

    const slots = Number($("#f-slots").value);
    const each = reward();
    const enough = each >= (isCustom() ? CUSTOM_MIN_REWARD : 1);
    $("#slots-total").textContent = enough && slots >= MIN_WORKERS
      ? `${slots} workers × ${formatNaira(each * 100)} = ${formatNaira(each * slots * 100)} total`
      : "";
    $("#reward-error").hidden = !$("#f-reward").value || enough || !isCustom();

    const cost = postCost(reward(), $("#f-slots").value);
    $("#cost-box").innerHTML = reward() && cost.valid
      ? costRows(cost)
      : `<span class="vt-muted">Enter a reward and number of workers to see the cost.</span>`;
  }

  /* Turns the form into what the server expects, or returns { error } */
  function readForm() {
    const custom = isCustom();

    if (group().platforms && !state.platform) return { error: "Please choose a platform." };
    if (!custom && !state.task) return { error: "Please choose a task." };

    if (custom) addStep(); // keep a step typed but not yet added

    const link = $("#f-link").value.trim();
    const slots = Number($("#f-slots").value);
    const wants = [...app.querySelectorAll("#f-wants input")].map((el) => el.value.trim());

    if (!custom && !safeHttpsUrl(link)) return { error: "Please paste a link that starts with https://" };
    if (custom && !state.steps.length) return { error: "Add at least one step to follow." };
    if (custom && (!Number.isInteger(reward()) || reward() < CUSTOM_MIN_REWARD)) {
      return { error: `Reward must be at least ₦${CUSTOM_MIN_REWARD}.` };
    }
    if (!Number.isInteger(slots) || slots < MIN_WORKERS) return { error: `You need at least ${MIN_WORKERS} workers.` };
    if (custom && wants.some((w) => !w)) return { error: "Say what workers should submit." };

    const name = state.platform && state.group === "social" ? `${state.platform} ${state.task}` : state.task;

    const result = validateTaskForm({
      title: custom ? $("#f-title").value : name,
      instructions: custom
        ? state.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")
        : `Open the task link and complete this task: ${name}. Then take a screenshot that shows you did it.`,
      link,
      category: group().category,
      rewardNaira: String(reward()),
      slots: String(slots),
    });

    if (result.error) return { error: result.error };

    const proofType = custom ? state.proof : "screenshot";
    const screenshotCount = custom && proofType === "screenshot" ? state.shots : 1;

    let submitInstructions = `Upload a screenshot showing the completed task: ${name}.`;
    if (custom) {
      submitInstructions = proofType === "text"
        ? wants[0]
        : wants.map((w, i) => `Screenshot ${i + 1}: ${w}`).join("\n");
    }

    if (submitInstructions.length < EXTRA.SUBMIT_MIN) return { error: "Please describe what to submit in a few more words." };

    return {
      body: {
        ...result.clean,
        platform: state.platform,
        taskType: custom ? "Custom" : state.task,
        proofType,
        screenshotCount,
        submitInstructions,
        requestId,
      },
    };
  }

  function showForm() {
    preview.hidden = true;
    form.hidden = false;
    updateHeading();
  }

  function showPreview() {
    const cost = postCost(draft.rewardNaira, draft.slots);
    const row = (label, value) =>
      value ? `<label class="vt-label">${label}</label><p class="vt-pre">${escapeHtml(value)}</p>` : "";

    preview.innerHTML = `
      <div class="vt-card">
        ${row("Task", draft.title)}
        ${row("Platform", draft.platform)}
        ${row("What to do", draft.instructions)}
        ${row("Task link", draft.link)}
        ${row("Price per worker", formatNaira(Number(draft.rewardNaira) * 100))}
        ${row("Workers needed", String(draft.slots))}
        ${row("What to submit", draft.submitInstructions)}
        <div class="vt-cost">${costRows(cost)}</div>
        <p class="vt-note">Every new task is checked by an admin before it goes live.</p>
        <div class="vt-error" id="publish-error" role="alert"></div>
        <div class="vt-actions">
          <button type="button" class="vt-btn vt-ghost vt-sm" id="edit-task">Edit task</button>
          <button type="button" class="vt-btn vt-sm" id="publish-task">Publish task</button>
        </div>
      </div>`;

    form.hidden = true;
    preview.hidden = false;
    $("#post-heading").textContent = "Review your task";
    window.scrollTo(0, 0);

    $("#edit-task").addEventListener("click", showForm);
    $("#publish-task").addEventListener("click", publish);
  }

  async function publish() {
    const button = $("#publish-task");
    const edit = $("#edit-task");
    setBusy(button, true, "Posting...");
    edit.disabled = true;

    try {
      await callServer(FN.createTask, draft);
      showToast("Task sent for review.", "success");
      ctx.go("/my-tasks");
    } catch (err) {
      $("#publish-error").textContent = friendlyError(err);
      setBusy(button, false);
      edit.disabled = false;
    }
  }

  form.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const data = button.dataset;

    if (button.id === "clear-task") { renderPost(ctx); return; }
    if (button.id === "add-step") { addStep(); return; }
    if (data.remove !== undefined) { state.steps.splice(Number(data.remove), 1); drawSteps(); return; }

    if (data.group) $("#f-link").value = "";
    if (data.group) Object.assign(state, { group: data.group, platform: "", task: data.group === "referral" ? "Referral Link" : "" });
    else if (data.platform) Object.assign(state, { platform: data.platform, task: "" });
    else if (data.task) state.task = data.task;
    else if (data.proof) state.proof = data.proof;
    else if (data.shots) state.shots = Number(data.shots);
    else return;

    const picker = button.closest("details");
    if (picker) picker.open = false;

    error.textContent = "";
    drawWants();
    drawChoices();
  });

  $("#f-step").addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addStep();
  });

  form.addEventListener("input", updateCost);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    error.textContent = "";

    const result = readForm();

    if (result.error) {
      error.textContent = result.error;
      return;
    }

    draft = result.body;
    showPreview();
  });

  drawWants();
  drawSteps();
  drawChoices();
}

/* =========================================
   PAGE: my-tasks
========================================= */

/* =========================================
   VITALTASKS: MINE
   Two tabs: tasks I posted, and tasks I did (my submissions).
========================================= */


async function renderMyTasks(ctx) {
  const { app, user } = ctx;
  const tab = ctx.query.get("tab") === "submitted" ? "submitted" : "posted";

  const tabs = `
    <div class="vt-tabs" role="group" aria-label="My tasks">
      <a class="vt-chip" href="#/my-tasks" aria-pressed="${tab === "posted"}" style="display:inline-flex;align-items:center">Posted by me</a>
      <a class="vt-chip" href="#/my-tasks?tab=submitted" aria-pressed="${tab === "submitted"}" style="display:inline-flex;align-items:center">Done by me</a>
    </div>`;

  app.innerHTML = `<h1 class="vt-h1">Mine</h1>${tabs}${spinner()}`;

  const reload = () => renderMyTasks(ctx);

  /* ---------- tasks I posted ---------- */

  if (tab === "posted") {
    let tasks;

    try {
      const snap = await getDocs(
        query(
          collection(db, COL.tasks),
          where("posterId", "==", user.uid),
          limit(300)
        )
      );
      tasks = docsToList(snap);
    } catch (error) {
      if (ctx.isCurrent()) app.innerHTML = `<h1 class="vt-h1">Mine</h1>${tabs}${errorBox(error)}`;
      return;
    }

    if (!ctx.isCurrent()) return;

    const list = tasks.length
      ? tasks
          .map((task) => {
            const canCancel = task.status === "pending_review" || task.status === "open";

            return `
              <div>
                ${taskCard(task)}
                <div class="vt-actions" style="margin:-4px 0 14px">
                  <a class="vt-btn vt-ghost vt-sm" href="#/review/${escapeHtml(task.id)}">Review submissions</a>
                  ${
                    canCancel
                      ? `<button type="button" class="vt-btn vt-danger vt-sm" data-cancel="${escapeHtml(task.id)}">Cancel task</button>`
                      : ""
                  }
                </div>
              </div>`;
          })
          .join("")
      : emptyState("You have not posted any tasks yet.");

    app.innerHTML = `<h1 class="vt-h1">Mine</h1>${tabs}${list}`;

    app.querySelectorAll("[data-cancel]").forEach((button) => {
      button.addEventListener("click", async () => {
        if (!window.confirm("Cancel this task? Money for unused slots goes back to your wallet.")) return;

        setBusy(button, true, "Cancelling...");

        try {
          await callServer(FN.cancelTask, { taskId: button.dataset.cancel });
          showToast("Task cancelled.", "success");
          reload();
        } catch (error) {
          showToast(friendlyError(error), "error");
          setBusy(button, false);
        }
      });
    });

    return;
  }

  /* ---------- tasks I did ---------- */

  let subs;

  try {
    const snap = await getDocs(
      query(
        collection(db, COL.submissions),
        where("workerId", "==", user.uid),
          limit(300)
      )
    );
    subs = docsToList(snap);
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = `<h1 class="vt-h1">Mine</h1>${tabs}${errorBox(error)}`;
    return;
  }

  if (!ctx.isCurrent()) return;

  const cards = subs.length
    ? subs
        .map((s) => {
                    const left = s.status === "pending" && s.autoApproveAt ? timeLeft(s.autoApproveAt) : null;

          return `
            <div class="vt-card">
              <div class="vt-row">
                <strong>${escapeHtml(s.taskTitle || "Task")}</strong>
                ${submissionBadge(s.status)}
              </div>
              <div class="vt-row" style="margin-top:6px">
                ${s.rewardNaira ? `<span class="vt-reward">${escapeHtml(formatNaira(Number(s.rewardNaira) * 100))}</span>` : "<span></span>"}
                <span class="vt-muted">${escapeHtml(timeAgo(s.createdAt))}</span>
              </div>
              ${left && !left.ended ? `<p class="vt-note">Auto-approves in ${escapeHtml(left.text)} if the poster does nothing.</p>` : ""}
              ${s.rejectReason ? `<p class="vt-note">Reason: ${escapeHtml(s.rejectReason)}</p>` : ""}
              ${proofHtml(s)}
              <div class="vt-actions">
                <a class="vt-btn vt-ghost vt-sm" href="#/task/${escapeHtml(s.taskId)}">View task</a>
                ${
                  s.status === "rejected"
                    ? `<button type="button" class="vt-btn vt-sm" data-appeal="${escapeHtml(s.id)}">Appeal</button>`
                    : ""
                }
              </div>
            </div>`;
        })
        .join("")
    : emptyState("You have not done any tasks yet.");

  app.innerHTML = `<h1 class="vt-h1">Mine</h1>${tabs}${cards}`;

  app.querySelectorAll("[data-appeal]").forEach((button) => {
    button.addEventListener("click", async () => {
      const reason = await askText({
        title: "Appeal this rejection",
        label: "Why should it be approved?",
        min: RULES.APPEAL_MIN,
        max: RULES.APPEAL_MAX,
        confirmText: "Send appeal",
      });

      if (!reason) return;

      setBusy(button, true, "Sending...");

      try {
        await callServer(FN.appeal, { submissionId: button.dataset.appeal, reason });
        showToast("Appeal sent. An admin will look at it.", "success");
        reload();
      } catch (error) {
        showToast(friendlyError(error), "error");
        setBusy(button, false);
      }
    });
  });
}

/* =========================================
   PAGE: review
========================================= */

/* =========================================
   VITALTASKS: REVIEW SUBMISSIONS (for the poster)
   Approve pays the worker. Reject needs a reason, and the worker
   may appeal to an admin.
========================================= */


async function renderReview(ctx) {
  const { app, user, params } = ctx;
  const id = params.id;

  if (!isValidTaskId(id)) {
    app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">Task not found</h1><a href="#/my-tasks">Back</a></div>`;
    return;
  }

  app.innerHTML = spinner();

  let task;
  let subs;

  try {
    const snap = await getDoc(doc(db, COL.tasks, id));

    if (!snap.exists() || snap.data().posterId !== user.uid) {
      if (ctx.isCurrent()) {
        app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">Not available</h1><p class="vt-muted">Only the person who posted a task can review it.</p><a href="#/my-tasks">Back</a></div>`;
      }
      return;
    }

    task = { id: snap.id, ...snap.data() };

    const found = await getDocs(
      query(
        collection(db, COL.submissions),
        where("taskId", "==", id),
          limit(300)
      )
    );
    subs = docsToList(found);
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = errorBox(error);
    return;
  }

  if (!ctx.isCurrent()) return;

  const cards = subs.length
    ? subs
        .map((s) => {
                    const waiting = s.status === "pending";
          const left = waiting && s.autoApproveAt ? timeLeft(s.autoApproveAt) : null;

          return `
            <div class="vt-card">
              <div class="vt-row">
                <span class="vt-muted">${escapeHtml(timeAgo(s.createdAt))}</span>
                ${submissionBadge(s.status)}
              </div>
              ${s.note ? `<p class="vt-pre" style="margin-top:8px">${escapeHtml(s.note)}</p>` : ""}
              ${proofHtml(s)}
              ${left && !left.ended ? `<p class="vt-note">Auto-approves in ${escapeHtml(left.text)}.</p>` : ""}
              ${s.rejectReason ? `<p class="vt-note">Your reason: ${escapeHtml(s.rejectReason)}</p>` : ""}
              ${
                waiting
                  ? `<div class="vt-actions">
                       <button type="button" class="vt-btn vt-sm" data-approve="${escapeHtml(s.id)}">Approve and pay</button>
                       <button type="button" class="vt-btn vt-danger vt-sm" data-reject="${escapeHtml(s.id)}">Reject</button>
                     </div>`
                  : ""
              }
            </div>`;
        })
        .join("")
    : emptyState("No submissions yet.");

  app.innerHTML = `
    <a class="vt-link" href="#/my-tasks">← Mine</a>
    <h1 class="vt-h1" style="margin-top:10px">${escapeHtml(task.title)}</h1>
    <p class="vt-muted" style="margin-bottom:14px">${subs.length} submission${subs.length === 1 ? "" : "s"}</p>
    ${cards}`;

  async function decide(button, body, doneMessage) {
    setBusy(button, true, "Please wait...");

    try {
      await callServer(FN.reviewSubmission, body);
      showToast(doneMessage, "success");
      renderReview(ctx);
    } catch (error) {
      showToast(friendlyError(error), "error");
      setBusy(button, false);
    }
  }

  app.querySelectorAll("[data-approve]").forEach((button) => {
    button.addEventListener("click", () =>
      decide(
        button,
        { submissionId: button.dataset.approve, decision: "approve" },
        "Approved. The worker has been paid."
      )
    );
  });

  app.querySelectorAll("[data-reject]").forEach((button) => {
    button.addEventListener("click", async () => {
      const reason = await askText({
        title: "Reject this submission",
        label: "Tell the worker why",
        min: RULES.REASON_MIN,
        max: RULES.REASON_MAX,
        confirmText: "Reject",
      });

      if (!reason) return;

      decide(
        button,
        { submissionId: button.dataset.reject, decision: "reject", reason },
        "Rejected."
      );
    });
  });
}

/* =========================================
   PAGE: wallet
========================================= */

/* =========================================
   VITALTASKS: WALLET
   Asks the server for the balance. Change FN.getWallet in api.js
   if your function has another name. It should answer with:
     { balanceKobo: 123400,
       transactions: [ { description, amountKobo, createdAt }, ... ] }
   "transactions" is optional.
========================================= */


async function renderWallet(ctx) {
  const { app } = ctx;

  app.innerHTML = spinner("Loading wallet...");

  let data;

  try {
    data = await callServer(FN.getWallet, {});
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = errorBox(error);
    return;
  }

  if (!ctx.isCurrent()) return;

  const rows = Array.isArray(data.transactions) ? data.transactions : [];

  const history = rows.length
    ? rows
        .map((t) => {
          const amount = Number(t.amountKobo) || 0;

          return `
            <div class="vt-row" style="padding:10px 0;border-top:1px solid var(--line)">
              <div>
                <div>${escapeHtml(t.description || "Transaction")}</div>
                <div class="vt-muted">${escapeHtml(timeAgo(t.createdAt))}</div>
              </div>
              <strong style="color:${amount < 0 ? "var(--red)" : "var(--green)"}">${escapeHtml(formatNaira(amount))}</strong>
            </div>`;
        })
        .join("")
    : `<p class="vt-muted">No transactions yet.</p>`;

  app.innerHTML = `
    <h1 class="vt-h1">Wallet</h1>

    <div class="vt-card">
      <div class="vt-muted">Available balance</div>
      <div class="vt-big">${escapeHtml(formatNaira(data.balanceKobo))}</div>
      <p class="vt-muted">Your VitalStar Wallet is shared with task payments and earnings.</p>
      <button class="vt-btn vt-btn-primary" id="vt-deposit">Add money with Paystack</button>
    </div>

    <div class="vt-card" id="vt-deposit-panel" hidden>
      <strong>Fund your wallet</strong>
      <label class="vt-label" for="vt-deposit-amount">Amount (₦100–₦15,000)</label>
      <input class="vt-input" id="vt-deposit-amount" type="number" min="100" max="15000" step="1" inputmode="numeric" placeholder="Enter amount in naira">
      <div class="vt-row" style="margin-top:10px">
        <button class="vt-btn" id="vt-deposit-cancel" type="button">Cancel</button>
        <button class="vt-btn vt-btn-primary" id="vt-deposit-pay" type="button">Continue to Paystack</button>
      </div>
      <p class="vt-muted" id="vt-deposit-status" aria-live="polite"></p>
    </div>

    <div class="vt-card">
      <div class="vt-muted">Your user ID</div>
      <div class="vt-pre" style="margin-top:6px;font-family:monospace;font-size:13px">${escapeHtml(ctx.user.uid)}</div>
    </div>

    <div class="vt-card">
      <strong>Wallet history</strong>
      <div style="margin-top:8px">${history}</div>
    </div>`;

  const depositPanel = app.querySelector("#vt-deposit-panel");
  app.querySelector("#vt-deposit").addEventListener("click", () => {
    depositPanel.hidden = false;
    app.querySelector("#vt-deposit-amount").focus();
  });
  app.querySelector("#vt-deposit-cancel").addEventListener("click", () => { depositPanel.hidden = true; });
  app.querySelector("#vt-deposit-pay").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const amountNaira = Number(app.querySelector("#vt-deposit-amount").value);
    const status = app.querySelector("#vt-deposit-status");
    if (!Number.isSafeInteger(amountNaira) || amountNaira < 100 || amountNaira > 15000) {
      status.textContent = "Enter a whole amount between ₦100 and ₦15,000.";
      return;
    }
    button.disabled = true;
    button.textContent = "Preparing secure checkout…";
    status.textContent = "Connecting to Paystack…";
    try {
      // Uses the existing helpers.js Supabase request wrapper, which attaches the signed-in Firebase ID token.
      const result = await supabaseRequest("create-deposit", { amountNaira, currency: "NGN" });
      const checkoutUrl = result?.authorization_url || result?.checkoutUrl || result?.data?.authorization_url;
      if (!checkoutUrl || !/^https:\/\/checkout\.paystack\.com\//i.test(checkoutUrl)) {
        throw new Error("The payment service did not return a valid Paystack checkout link.");
      }
      window.location.assign(checkoutUrl);
    } catch (error) {
      status.textContent = error?.message || "Unable to start your deposit. Please try again.";
      button.disabled = false;
      button.textContent = "Continue to Paystack";
    }
  });
}

/* =========================================
   PAGE: admin
========================================= */

/* =========================================
   VITALTASKS: ADMIN
   Two lists: new tasks waiting for approval, and open appeals.
   The page is hidden for non-admins, and the server checks again.
========================================= */


async function renderAdmin(ctx) {
  const { app } = ctx;

  if (!ctx.isAdmin) {
    app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">No access</h1><p class="vt-muted">This page is for admins only.</p><a href="#/">Back to tasks</a></div>`;
    return;
  }

  const tabParam = ctx.query.get("tab");
  const tab = tabParam === "appeals" || tabParam === "credit" ? tabParam : "tasks";

  const tabs = `
    <div class="vt-tabs" role="group" aria-label="Admin">
      <a class="vt-chip" href="#/admin" aria-pressed="${tab === "tasks"}" style="display:inline-flex;align-items:center">New tasks</a>
      <a class="vt-chip" href="#/admin?tab=appeals" aria-pressed="${tab === "appeals"}" style="display:inline-flex;align-items:center">Appeals</a>
      <a class="vt-chip" href="#/admin?tab=credit" aria-pressed="${tab === "credit"}" style="display:inline-flex;align-items:center">Credit wallet</a>
    </div>`;

  app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${spinner()}`;

  async function act(button, fn, body, doneMessage) {
    setBusy(button, true, "Please wait...");

    try {
      await callServer(fn, body);
      showToast(doneMessage, "success");
      renderAdmin(ctx);
    } catch (error) {
      showToast(friendlyError(error), "error");
      setBusy(button, false);
    }
  }

  /* ---------- credit a wallet (testing) ---------- */

  if (tab === "credit") {
    app.innerHTML = `
      <h1 class="vt-h1">Admin</h1>${tabs}
      <form class="vt-card" id="credit-form" novalidate>
        <strong>Credit a wallet</strong>
        <p class="vt-note">For testing. The person finds their user ID on the Wallet page.</p>
        <label class="vt-label" for="c-uid">User ID</label>
        <input class="vt-input" id="c-uid" autocomplete="off">
        <label class="vt-label" for="c-amount">Amount (₦)</label>
        <input class="vt-input" id="c-amount" type="number" inputmode="numeric" min="1" step="1">
        <div class="vt-error" id="c-error" role="alert"></div>
        <button class="vt-btn vt-block" type="submit">Add money</button>
      </form>`;

    const form = app.querySelector("#credit-form");
    const button = form.querySelector("button[type=submit]");
    const error = app.querySelector("#c-error");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      error.textContent = "";
      setBusy(button, true, "Adding...");

      try {
        await callServer(FN.adminCredit, {
          uid: app.querySelector("#c-uid").value,
          amountNaira: app.querySelector("#c-amount").value,
        });
        showToast("Money added.", "success");
        form.reset();
      } catch (err) {
        error.textContent = friendlyError(err);
      }

      setBusy(button, false);
    });

    return;
  }

  /* ---------- tasks waiting for approval ---------- */

  if (tab === "tasks") {
    let tasks;

    try {
      const snap = await getDocs(
        query(
          collection(db, COL.tasks),
          where("status", "==", "pending_review"),
          limit(300)
        )
      );
      tasks = docsToList(snap, "asc");
    } catch (error) {
      if (ctx.isCurrent()) app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${errorBox(error)}`;
      return;
    }

    if (!ctx.isCurrent()) return;

    const cards = tasks.length
      ? tasks
          .map((t) => {
            const link = safeHttpsUrl(t.link);
            const paidKobo = costPerSlot(t) * Number(t.slots || 0);

            return `
              <div class="vt-card">
                <div class="vt-row">
                  <span class="vt-cat">${escapeHtml(categoryLabel(t.category))}</span>
                  <span class="vt-muted">${escapeHtml(timeAgo(t.createdAt))}</span>
                </div>
                <h3 style="margin:8px 0">${escapeHtml(t.title)}</h3>
                <p class="vt-pre">${escapeHtml(t.instructions)}</p>
                ${link ? `<p class="vt-note">Link: <a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link)}</a></p>` : ""}
                <p class="vt-note">
                  ${escapeHtml(formatNaira(Number(t.rewardNaira || 0) * 100))} x ${Number(t.slots || 0)} people
                  ${paidKobo ? `· poster paid ${escapeHtml(formatNaira(paidKobo))}` : ""}
                </p>
                <div class="vt-actions">
                  <button type="button" class="vt-btn vt-sm" data-approve-task="${escapeHtml(t.id)}">Approve</button>
                  <button type="button" class="vt-btn vt-danger vt-sm" data-reject-task="${escapeHtml(t.id)}">Reject</button>
                </div>
              </div>`;
          })
          .join("")
      : emptyState("Nothing waiting for review.");

    app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${cards}`;

    app.querySelectorAll("[data-approve-task]").forEach((button) => {
      button.addEventListener("click", () =>
        act(
          button,
          FN.adminReviewTask,
          { taskId: button.dataset.approveTask, decision: "approve" },
          "Task is now live."
        )
      );
    });

    app.querySelectorAll("[data-reject-task]").forEach((button) => {
      button.addEventListener("click", async () => {
        const reason = await askText({
          title: "Reject this task",
          label: "Reason (the poster will see it)",
          min: RULES.REASON_MIN,
          max: RULES.REASON_MAX,
          confirmText: "Reject",
        });

        if (!reason) return;

        act(
          button,
          FN.adminReviewTask,
          { taskId: button.dataset.rejectTask, decision: "reject", reason },
          "Task rejected. The poster was refunded."
        );
      });
    });

    return;
  }

  /* ---------- open appeals ---------- */

  let appeals;

  try {
    const snap = await getDocs(
      query(
        collection(db, COL.appeals),
        where("status", "==", "open"),
          limit(300)
      )
    );
    appeals = docsToList(snap, "asc");

    // Load the submission behind each appeal (proof picture, reject reason).
    const subs = await Promise.all(
      appeals.map((a) =>
        getDoc(doc(db, COL.submissions, String(a.submissionId || "x"))).catch(() => null)
      )
    );

    appeals.forEach((a, i) => {
      a.submission = subs[i] && subs[i].exists() ? subs[i].data() : null;
    });
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${errorBox(error)}`;
    return;
  }

  if (!ctx.isCurrent()) return;

  const cards = appeals.length
    ? appeals
        .map((a) => {
          const s = a.submission || {};
          
          return `
            <div class="vt-card">
              <div class="vt-row">
                <strong>${escapeHtml(s.taskTitle || "Task")}</strong>
                <span class="vt-muted">${escapeHtml(timeAgo(a.createdAt))}</span>
              </div>
              ${s.rejectReason ? `<p class="vt-note">Poster said: ${escapeHtml(s.rejectReason)}</p>` : ""}
              <p class="vt-pre" style="margin-top:8px"><strong>Worker says:</strong> ${escapeHtml(a.reason)}</p>
              ${proofHtml(s)}
              <div class="vt-actions">
                <button type="button" class="vt-btn vt-sm" data-uphold="${escapeHtml(a.id)}">Uphold (pay worker)</button>
                <button type="button" class="vt-btn vt-danger vt-sm" data-deny="${escapeHtml(a.id)}">Deny</button>
              </div>
            </div>`;
        })
        .join("")
    : emptyState("No open appeals.");

  app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${cards}`;

  app.querySelectorAll("[data-uphold]").forEach((button) => {
    button.addEventListener("click", () =>
      act(
        button,
        FN.adminResolveAppeal,
        { appealId: button.dataset.uphold, decision: "uphold" },
        "Appeal upheld. The worker was paid."
      )
    );
  });

  app.querySelectorAll("[data-deny]").forEach((button) => {
    button.addEventListener("click", async () => {
      const note = await askText({
        title: "Deny this appeal",
        label: "Reason (both people will see it)",
        min: RULES.REASON_MIN,
        max: RULES.REASON_MAX,
        confirmText: "Deny",
      });

      if (!note) return;

      act(
        button,
        FN.adminResolveAppeal,
        { appealId: button.dataset.deny, decision: "deny", note },
        "Appeal denied."
      );
    });
  });
}

/* =========================================
   ROUTER
========================================= */

/* =========================================
   VITALTASKS: ROUTER
   The only script index.html loads. It watches the sign-in state and
   the #hash in the address bar, then draws the right page into <main>.

   Each page is a function above (renderTasks, renderPost, ...).
   It receives ctx = { app, user, params, query, isAdmin, go(path), isCurrent() }
   and may return a function that is called when leaving the page.
========================================= */


const app = document.getElementById("app");
const userLabel = document.getElementById("vt-user");
const adminLink = document.getElementById("nav-admin");
const nav = document.querySelector(".vt-nav");

// Page names come from this table only, never from the address bar.
const ROUTES = [
  { re: /^\/$/, page: "tasks", nav: "/" },
  { re: /^\/task\/([^/]+)$/, page: "task", nav: "/", keys: ["id"] },
  { re: /^\/post$/, page: "post", nav: "/post" },
  { re: /^\/my-tasks$/, page: "my-tasks", nav: "/my-tasks" },
  { re: /^\/review\/([^/]+)$/, page: "review", nav: "/my-tasks", keys: ["id"] },
  { re: /^\/wallet$/, page: "wallet", nav: "/wallet" },
  { re: /^\/admin$/, page: "admin", nav: "/admin" },
];

const PAGES = {
  auth: renderAuth,
  tasks: renderTasks,
  task: renderTask,
  post: renderPost,
  "my-tasks": renderMyTasks,
  review: renderReview,
  wallet: renderWallet,
  admin: renderAdmin,
};

// Change this number each time you update the app.
const APP_VERSION = "9";

const brand = document.querySelector(".vt-brand");
if (brand) {
  const tag = document.createElement("span");
  tag.className = "vt-ver";
  tag.textContent = "v" + APP_VERSION;
  brand.appendChild(tag);
}

const session = { user: null, admin: false, ready: false };

let routeToken = 0;
let cleanup = null;

/* ---------- helpers ---------- */

function parseHash() {
  const raw = location.hash.slice(1) || "/";
  const [path, queryString = ""] = raw.split("?");
  return { path: path || "/", query: new URLSearchParams(queryString) };
}

function go(path) {
  const target = "#" + path;

  if (location.hash === target) {
    route();
  } else {
    location.hash = target;
  }
}

function markNav(active) {
  document.querySelectorAll(".vt-nav a").forEach((link) => {
    if (link.dataset.route === active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function drawHeader() {
  const user = session.user;

  if (nav) nav.style.display = user ? "" : "none";
  if (adminLink) adminLink.hidden = !session.admin;

  if (!user) {
    userLabel.textContent = "";
    return;
  }

  const name = user.email || "Signed in";
  userLabel.innerHTML =
    `${escapeHtml(name)} · <button type="button" class="vt-link" id="vt-signout">Sign out</button>`;

  document.getElementById("vt-signout").addEventListener("click", async () => {
    try {
      await signOut(auth);
      location.hash = "#/";
    } catch {
      /* ignore */
    }
  });
}

function runCleanup() {
  if (typeof cleanup === "function") {
    try {
      cleanup();
    } catch {
      /* ignore */
    }
  }
  cleanup = null;
}

/* ---------- the router ---------- */

async function route() {
  if (!session.ready) return;

  const token = ++routeToken;
  runCleanup();

  const isCurrent = () => token === routeToken;
  const { path, query } = parseHash();

  app.innerHTML = spinner();

  try {
    let pageName;
    let params = {};
    let activeNav = null;

    if (!session.user) {
      pageName = "auth";
    } else {
      const match = ROUTES.map((r) => ({ r, m: path.match(r.re) })).find((x) => x.m);

      if (!match) {
        app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">Page not found</h1><a href="#/">Go to tasks</a></div>`;
        markNav(null);
        return;
      }

      pageName = match.r.page;
      activeNav = match.r.nav;

      (match.r.keys || []).forEach((key, i) => {
        try {
          params[key] = decodeURIComponent(match.m[i + 1]);
        } catch {
          params[key] = "";
        }
      });
    }

    markNav(activeNav);

    const mod = { render: PAGES[pageName] };
    if (!isCurrent()) return;

    const result = await mod.render({
      app,
      user: session.user,
      params,
      query,
      isAdmin: session.admin,
      go,
      isCurrent,
    });

    if (typeof result === "function") {
      if (isCurrent()) cleanup = result;
      else result();
    }

    if (isCurrent()) {
      window.scrollTo(0, 0);
      app.focus({ preventScroll: true });
    }
  } catch (error) {
    if (isCurrent()) app.innerHTML = errorBox(error);
  }
}

/* ---------- start ---------- */

window.addEventListener("hashchange", route);

onAuthStateChanged(auth, async (user) => {
  session.user = user;
  session.admin = false;
  drawHeader();

  if (user) {
    session.admin = await isAdmin(user.uid);
    drawHeader();
  }

  session.ready = true;
  route();
});
