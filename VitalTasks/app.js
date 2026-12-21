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
} from "./VitalTasks/helpers.js";
import {
  collection, doc, getDoc, getDocs, query, where, orderBy, limit,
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
};

// Turns a Firestore result into a plain list: [{ id, ...fields }]
function docsToList(snapshot) {
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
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

function taskCard(task) {
  return `
    <a class="vt-card vt-task" href="#/task/${escapeHtml(task.id)}">
      <div class="vt-row">
        <span class="vt-cat">${escapeHtml(categoryLabel(task.category))}</span>
        ${taskBadge(task)}
      </div>
      <h3>${escapeHtml(task.title)}</h3>
      <div class="vt-row">
        <strong class="vt-reward">${escapeHtml(formatNaira(Number(task.rewardNaira || 0) * 100))}</strong>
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
        orderBy("createdAt", "desc"),
        limit(60)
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
  const canSubmit = !isPoster && !mine && task.status === "open" && slotsLeft(task) > 0;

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
        <strong>Send your proof</strong>

        <label class="vt-label" for="proof-file">Screenshot (JPG, PNG or WEBP, up to 5 MB)</label>
        <input class="vt-input" id="proof-file" type="file" accept="image/jpeg,image/png,image/webp">
        <img class="vt-proof" id="proof-preview" alt="Preview of your screenshot" hidden>

        <label class="vt-label" for="proof-note">Note (optional)</label>
        <textarea class="vt-textarea" id="proof-note" maxlength="${RULES.NOTE_MAX}" style="min-height:70px"></textarea>

        <progress class="vt-progress" id="proof-bar" max="100" value="0" hidden></progress>
        <div class="vt-error" id="proof-error" role="alert"></div>

        <button class="vt-btn vt-block" type="submit">Submit proof</button>
      </form>`;
  } else {
    action = `<div class="vt-card"><p class="vt-muted">This task is not taking submissions right now.</p></div>`;
  }

  app.innerHTML = `
    <a class="vt-link" href="#/">← All tasks</a>

    <div class="vt-card" style="margin-top:12px">
      <div class="vt-row">
        <span class="vt-cat">${escapeHtml(categoryLabel(task.category))}</span>
        ${taskBadge(task)}
      </div>
      <h1 class="vt-h1" style="margin-top:8px">${escapeHtml(task.title)}</h1>
      <div class="vt-row">
        <strong class="vt-reward">${escapeHtml(formatNaira(Number(task.rewardNaira || 0) * 100))}</strong>
        <span class="vt-muted">${slotsLeft(task)} of ${Number(task.slots || 0)} left</span>
      </div>

      <label class="vt-label">Instructions</label>
      <p class="vt-pre">${escapeHtml(task.instructions)}</p>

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
  const fileInput = app.querySelector("#proof-file");
  const preview = app.querySelector("#proof-preview");
  const noteBox = app.querySelector("#proof-note");
  const bar = app.querySelector("#proof-bar");
  const error = app.querySelector("#proof-error");
  const button = form.querySelector("button[type=submit]");
  const requestId = newRequestId(); // same id on a retry, so nobody is paid twice
  let previewUrl = "";

  fileInput.addEventListener("change", () => {
    error.textContent = "";
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";

    const file = fileInput.files[0];
    if (!file) {
      preview.hidden = true;
      return;
    }

    const problem = checkProofFile(file);
    if (problem) {
      error.textContent = problem;
      preview.hidden = true;
      return;
    }

    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
    preview.hidden = false;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.textContent = "";

    const file = fileInput.files[0];
    const problem = checkProofFile(file);

    if (problem) {
      error.textContent = problem;
      return;
    }

    setBusy(button, true, "Uploading...");

    try {
      const proofUrl = await uploadProof(file, (percent) => {
        bar.hidden = false;
        bar.value = percent;
      });

      setBusy(button, true, "Sending...");

      await supabaseRequest(FN.submitProof, {
        taskId: id,
        proofUrl,
        note: noteBox.value.trim().slice(0, RULES.NOTE_MAX),
        requestId,
      });

      showToast("Proof sent. The poster will review it.", "success");
      ctx.go("/my-tasks?tab=submitted");
    } catch (err) {
      error.textContent = friendlyError(err);
      bar.hidden = true;
      setBusy(button, false);
    }
  });

  return () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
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

  const options = Object.entries(CATEGORIES)
    .map(([key, label]) => `<option value="${escapeHtml(key)}">${escapeHtml(label)}</option>`)
    .join("");

  app.innerHTML = `
    <h1 class="vt-h1">Post a task</h1>

    <form class="vt-card" id="post-form" novalidate>
      <label class="vt-label" for="f-title">Title</label>
      <input class="vt-input" id="f-title" name="title" maxlength="${RULES.TITLE_MAX}" placeholder="e.g. Follow our page and send a screenshot">

      <label class="vt-label" for="f-category">Category</label>
      <select class="vt-select" id="f-category" name="category">
        <option value="">Choose one...</option>
        ${options}
      </select>

      <label class="vt-label" for="f-instructions">Instructions</label>
      <textarea class="vt-textarea" id="f-instructions" name="instructions" maxlength="${RULES.INSTRUCTIONS_MAX}"
        placeholder="Tell people exactly what to do and what proof to send."></textarea>

      <label class="vt-label" for="f-link">Link (optional, must start with https://)</label>
      <input class="vt-input" id="f-link" name="link" type="url" inputmode="url" placeholder="https://">

      <label class="vt-label" for="f-reward">Reward per person (₦, whole number)</label>
      <input class="vt-input" id="f-reward" name="rewardNaira" type="number" inputmode="numeric"
             min="${RULES.MIN_REWARD_NAIRA}" max="${RULES.MAX_REWARD_NAIRA}" step="1">

      <label class="vt-label" for="f-slots">Number of people</label>
      <input class="vt-input" id="f-slots" name="slots" type="number" inputmode="numeric"
             min="${RULES.MIN_SLOTS}" max="${RULES.MAX_SLOTS}" step="1">

      <div class="vt-cost" id="cost-box" aria-live="polite"></div>
      <p class="vt-note">Every new task is checked by an admin before it goes live.</p>

      <div class="vt-error" id="post-error" role="alert"></div>
      <button class="vt-btn vt-block" type="submit">Post task</button>
    </form>`;

  const form = app.querySelector("#post-form");
  const costBox = app.querySelector("#cost-box");
  const error = app.querySelector("#post-error");
  const button = form.querySelector("button[type=submit]");
  const requestId = newRequestId(); // one per form, so a double tap cannot charge twice
  const field = (name) => form.elements[name];

  function updateCost() {
    const cost = calcCost(field("rewardNaira").value, field("slots").value);

    if (!cost.valid) {
      costBox.innerHTML = `<span class="vt-muted">${escapeHtml(
        field("rewardNaira").value || field("slots").value
          ? cost.error
          : "Enter a reward and number of people to see the cost."
      )}</span>`;
      return;
    }

    costBox.innerHTML = `
      <div class="vt-row"><span>Rewards</span><span>${escapeHtml(formatNaira(cost.totalRewardKobo))}</span></div>
      <div class="vt-row"><span>Fee (${RULES.FEE_PERCENT}%)</span><span>${escapeHtml(formatNaira(cost.totalFeeKobo))}</span></div>
      <div class="vt-row"><strong>You pay</strong><strong>${escapeHtml(formatNaira(cost.totalKobo))}</strong></div>`;
  }

  form.addEventListener("input", updateCost);
  updateCost();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.textContent = "";

    const result = validateTaskForm({
      title: field("title").value,
      instructions: field("instructions").value,
      link: field("link").value,
      category: field("category").value,
      rewardNaira: field("rewardNaira").value,
      slots: field("slots").value,
    });

    if (result.error) {
      error.textContent = result.error;
      return;
    }

    setBusy(button, true, "Posting...");

    try {
      await supabaseRequest(FN.createTask, { ...result.clean, requestId });
      showToast("Task sent for review.", "success");
      ctx.go("/my-tasks");
    } catch (err) {
      error.textContent = friendlyError(err);
      setBusy(button, false);
    }
  });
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
          orderBy("createdAt", "desc"),
          limit(50)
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
          await supabaseRequest(FN.cancelTask, { taskId: button.dataset.cancel });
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
        orderBy("createdAt", "desc"),
        limit(50)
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
          const proof = safeHttpsUrl(s.proofUrl);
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
              ${
                proof
                  ? `<a href="${escapeHtml(proof)}" target="_blank" rel="noopener noreferrer"><img class="vt-proof" src="${escapeHtml(proofThumbUrl(proof))}" alt="Your proof" loading="lazy"></a>`
                  : ""
              }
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
        await supabaseRequest(FN.appeal, { submissionId: button.dataset.appeal, reason });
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
        orderBy("createdAt", "desc"),
        limit(100)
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
          const proof = safeHttpsUrl(s.proofUrl);
          const waiting = s.status === "pending";
          const left = waiting && s.autoApproveAt ? timeLeft(s.autoApproveAt) : null;

          return `
            <div class="vt-card">
              <div class="vt-row">
                <span class="vt-muted">${escapeHtml(timeAgo(s.createdAt))}</span>
                ${submissionBadge(s.status)}
              </div>
              ${s.note ? `<p class="vt-pre" style="margin-top:8px">${escapeHtml(s.note)}</p>` : ""}
              ${
                proof
                  ? `<a href="${escapeHtml(proof)}" target="_blank" rel="noopener noreferrer"><img class="vt-proof" src="${escapeHtml(proofThumbUrl(proof, 800))}" alt="Proof screenshot" loading="lazy"></a>`
                  : `<p class="vt-note">No picture.</p>`
              }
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
      await supabaseRequest(FN.reviewSubmission, body);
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
    data = await supabaseRequest(FN.getWallet, {});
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
    </div>

    <div class="vt-card">
      <strong>History</strong>
      <div style="margin-top:8px">${history}</div>
    </div>`;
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

  const tab = ctx.query.get("tab") === "appeals" ? "appeals" : "tasks";

  const tabs = `
    <div class="vt-tabs" role="group" aria-label="Admin">
      <a class="vt-chip" href="#/admin" aria-pressed="${tab === "tasks"}" style="display:inline-flex;align-items:center">New tasks</a>
      <a class="vt-chip" href="#/admin?tab=appeals" aria-pressed="${tab === "appeals"}" style="display:inline-flex;align-items:center">Appeals</a>
    </div>`;

  app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${spinner()}`;

  async function act(button, fn, body, doneMessage) {
    setBusy(button, true, "Please wait...");

    try {
      await supabaseRequest(fn, body);
      showToast(doneMessage, "success");
      renderAdmin(ctx);
    } catch (error) {
      showToast(friendlyError(error), "error");
      setBusy(button, false);
    }
  }

  /* ---------- tasks waiting for approval ---------- */

  if (tab === "tasks") {
    let tasks;

    try {
      const snap = await getDocs(
        query(
          collection(db, COL.tasks),
          where("status", "==", "pending_review"),
          orderBy("createdAt", "asc"),
          limit(50)
        )
      );
      tasks = docsToList(snap);
    } catch (error) {
      if (ctx.isCurrent()) app.innerHTML = `<h1 class="vt-h1">Admin</h1>${tabs}${errorBox(error)}`;
      return;
    }

    if (!ctx.isCurrent()) return;

    const cards = tasks.length
      ? tasks
          .map((t) => {
            const link = safeHttpsUrl(t.link);
            const cost = calcCost(t.rewardNaira, t.slots);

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
                  ${cost.valid ? `· poster paid ${escapeHtml(formatNaira(cost.totalKobo))}` : ""}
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
        orderBy("createdAt", "asc"),
        limit(50)
      )
    );
    appeals = docsToList(snap);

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
          const proof = safeHttpsUrl(s.proofUrl);

          return `
            <div class="vt-card">
              <div class="vt-row">
                <strong>${escapeHtml(s.taskTitle || "Task")}</strong>
                <span class="vt-muted">${escapeHtml(timeAgo(a.createdAt))}</span>
              </div>
              ${s.rejectReason ? `<p class="vt-note">Poster said: ${escapeHtml(s.rejectReason)}</p>` : ""}
              <p class="vt-pre" style="margin-top:8px"><strong>Worker says:</strong> ${escapeHtml(a.reason)}</p>
              ${
                proof
                  ? `<a href="${escapeHtml(proof)}" target="_blank" rel="noopener noreferrer"><img class="vt-proof" src="${escapeHtml(proofThumbUrl(proof, 800))}" alt="Proof screenshot" loading="lazy"></a>`
                  : ""
              }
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
