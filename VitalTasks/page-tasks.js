import { CATEGORIES, RULES, categoryLabel, checkProofFile, db, escapeHtml, formatDateTime, formatNaira, friendlyError, isValidTaskId, newRequestId, safeHttpsUrl, setBusy, showToast, slotsLeft, submissionBadge, taskBadge, timeLeft, uploadProof } from "./helpers.js";
import { collection, doc, getDoc, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COL, FN, docsToList, spinner, emptyState, errorBox, shownKobo, taskCard, MAX_SHOTS, PROOF_TYPES, EXTRA, app } from "./core.js";
import { callServer } from "./server.js";

/* =========================================
   PAGE: tasks
========================================= */

/* =========================================
   VITALTASKS: TASK LIST (home page)
   Shows every live task, newest first, with a category filter.
========================================= */


const CSS = `
.vtt,.vtd{animation:vtt-in .25s ease-out}
@keyframes vtt-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

/* home: greeting and stats */
.vtt .vt-hero{padding:20px 16px;border-radius:24px;box-shadow:var(--glass-shadow)}
.vtt .vt-hero h1{font-size:24px;letter-spacing:-.02em}
.vtt .vt-stats div{padding:13px 6px;border:1px solid var(--glass-line);border-radius:16px}
.vtt .vt-stats strong{font-size:19px;font-weight:800;font-variant-numeric:tabular-nums}

/* home: category pills and sort switch */
.vtt .vt-tabs{margin-bottom:12px;scrollbar-width:none}
.vtt .vt-tabs::-webkit-scrollbar{display:none}
.vtt .vt-chip{flex:none;min-height:40px;padding:0 16px;background:var(--track);border-color:var(--glass-line)}
.vtt .vt-chip[aria-pressed="true"]{color:#fff;border-color:transparent;background:linear-gradient(120deg,#1769d1,#6d45d9)}
.vtt .vt-tabs.vtt-sort{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;margin-bottom:16px;border-radius:14px;background:var(--track)}
.vtt .vtt-sort .vt-chip{min-height:38px;border:0;border-radius:11px;background:transparent}
.vtt .vtt-sort .vt-chip[aria-pressed="true"]{color:var(--text);background:var(--active);box-shadow:0 2px 8px #0002}
.vtt .vt-task{padding:18px;margin-bottom:14px}

/* one task */
.vtd>.vt-link{display:inline-flex;align-items:center;min-height:40px}
.vtd .vt-card{padding:18px;margin-bottom:14px;border-radius:22px;background:var(--glass);border-color:var(--glass-line);box-shadow:var(--glass-shadow);overflow-wrap:anywhere}
.vtd .vt-h1{font-size:23px;line-height:1.3;letter-spacing:-.02em}
.vtd .vtt-pay{margin-top:12px;padding:12px 14px;border-radius:16px;background:var(--track)}
.vtd .vtt-pay .vt-reward{font-size:26px;font-weight:800}
.vtd .vt-label{margin:18px 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.vtd .vt-label+.vt-pre{padding:12px 14px;border-radius:14px;background:var(--track);line-height:1.6}
.vtd .vt-actions{margin-top:18px}
.vtd .vt-actions .vt-btn{width:100%;min-height:48px;border-radius:14px}
.vtd .vtd-title{font-size:19px;letter-spacing:-.01em;margin-bottom:2px}
.vtd .vtd-drop{display:block;position:relative;padding:10px;border:1.5px dashed var(--blue);border-radius:18px;background:var(--track);cursor:pointer;text-align:center}
.vtd .vtd-drop:focus-within{outline:2px solid var(--blue);outline-offset:2px}
.vtd .vtd-file{position:absolute;width:1px;height:1px;opacity:0}
.vtd .vtd-drop img{margin:0;background:transparent}
.vtd .vtd-drop img[hidden]{display:none}
.vtd .vtd-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 8px}
.vtd .vtd-empty svg{width:44px;height:44px;padding:10px;border-radius:50%;background:var(--active);fill:none;stroke:var(--blue);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.vtd .vtd-empty b{max-width:100%;overflow-wrap:anywhere}
.vtd .vtd-empty small{color:var(--muted);font-size:12px}
.vtd .vtd-change{display:block;padding-top:8px;color:var(--blue);font-size:13px;font-weight:700}
.vtd .vtd-drop img:not([hidden])~.vtd-empty,.vtd .vtd-drop img[hidden]~.vtd-change{display:none}
.vtd #proof-form .vt-textarea,.vtd #proof-form .vt-input{border-radius:16px;padding:13px 14px;background:var(--track);border-color:var(--line)}
.vtd .vt-input:focus,.vtd .vt-textarea:focus{outline:2px solid var(--blue);outline-offset:1px}
.vtd .vt-btn.vt-block{min-height:52px;border-radius:16px;font-size:16px}

.vtt .vt-chip,.vtd .vt-btn{transition:transform .12s}
.vtt .vt-chip:active,.vtd .vt-btn:active{transform:scale(.97)}
@media (prefers-reduced-motion:reduce){.vtt,.vtd,.vtt *,.vtd *{animation:none!important;transition:none!important}}
`;

if (!document.getElementById("vt-tasks-styles")) {
  const style = document.createElement("style");
  style.id = "vt-tasks-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

export async function renderTasks(ctx) {
  const { app, user } = ctx;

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
  let sort = "new";
  const stats = { earned: "…", done: "…", pending: "…" };
  const firstName = (user?.displayName || "").trim().split(/\s+/)[0];

  const chip = (kind, key, label, on) =>
    `<button type="button" class="vt-chip" data-${kind}="${escapeHtml(key)}" aria-pressed="${on}">${escapeHtml(label)}</button>`;

  const stat = (key, label) =>
    `<div><strong data-stat="${key}">${escapeHtml(String(stats[key]))}</strong><span>${label}</span></div>`;

  function draw() {
    const shown = filter === "all" ? [...tasks] : tasks.filter((t) => t.category === filter);
    if (sort === "pay") shown.sort((a, b) => shownKobo(b) - shownKobo(a));

    const hidden = /survey|review/i; // filter buttons not shown
    const chips = [["all", "All"], ...Object.entries(CATEGORIES).filter(([key, label]) => !hidden.test(`${key} ${label}`))]
      .map(([key, label]) => chip("filter", key, label, key === filter))
      .join("");

    app.innerHTML = `<div class="vtt">
      <div class="vt-hero">
        <h1 class="vt-h1">Hi${firstName ? " " + escapeHtml(firstName) : ""} 👋</h1>
        <div class="vt-stats">
          ${stat("earned", "Earned")}
          ${stat("done", "Approved")}
          ${stat("pending", "Pending")}
        </div>
      </div>
      <div class="vt-tabs" role="group" aria-label="Filter by category">${chips}</div>
      <div class="vt-tabs vtt-sort" role="group" aria-label="Sort tasks">
        ${chip("sort", "new", "Newest", sort === "new")}
        ${chip("sort", "pay", "Highest pay", sort === "pay")}
      </div>
      ${shown.length ? shown.map(taskCard).join("") : emptyState("No tasks here yet. Check back soon.")}</div>`;

    app.querySelectorAll("[data-filter], [data-sort]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.filter) filter = button.dataset.filter;
        else sort = button.dataset.sort;
        draw();
      });
    });
  }

  // Fills the three boxes after the list is already on screen
  async function loadStats() {
    try {
      const snap = await getDocs(
        query(collection(db, COL.submissions), where("workerId", "==", user.uid), limit(300))
      );
      const mine = docsToList(snap);
      const approved = mine.filter((s) => s.status === "approved" || s.status === "paid");

      const rewards = await Promise.all(
        approved.map(async (s) => {
          let task = tasks.find((t) => t.id === s.taskId);
          if (!task) {
            const found = await getDoc(doc(db, COL.tasks, s.taskId));
            task = found.data();
          }
          return Math.round(Number(task?.rewardNaira || 0) * 100);
        })
      );

      stats.earned = formatNaira(rewards.reduce((sum, kobo) => sum + kobo, 0));
      stats.done = approved.length;
      stats.pending = mine.filter((s) => s.status === "pending").length;
    } catch (error) {
      console.warn("Could not load earnings", error);
      stats.earned = stats.done = stats.pending = "–";
    }

    if (!ctx.isCurrent()) return;
    for (const key of Object.keys(stats)) {
      const box = app.querySelector(`[data-stat="${key}"]`);
      if (box) box.textContent = stats[key];
    }
  }

  draw();
  loadStats();
}

/* =========================================
   PAGE: task
========================================= */

/* =========================================
   VITALTASKS: ONE TASK
   Shows the details. A worker can upload a screenshot as proof.
   The poster sees a link to review submissions instead.
========================================= */


export async function renderTask(ctx) {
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
      <span class="vt-label">Screenshot${shots > 1 ? " " + (i + 1) : ""}</span>
      <label class="vtd-drop">
        <input class="vtd-file" id="proof-file-${i}" type="file" data-shot accept="image/jpeg,image/png,image/webp">
        <img class="vt-proof" alt="Preview of your screenshot" hidden>
        <span class="vtd-empty">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5m-4 4 4-4 4 4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>
          <b>Tap to add screenshot</b>
          <small>JPG, PNG or WEBP, up to 5 MB</small>
        </span>
        <span class="vtd-change">Tap to change</span>
      </label>`).join("");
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
        <h2 class="vtd-title">Submit your proof</h2>
        <p class="vt-muted">Finish the task first, then send your ${escapeHtml(PROOF_TYPES[proofType].toLowerCase())}.</p>

        ${proofField}

        ${
          proofType === "text"
            ? ""
            : `<label class="vt-label" for="proof-note">Note (optional)</label>
               <textarea class="vt-textarea" id="proof-note" maxlength="${RULES.NOTE_MAX}" style="min-height:84px" placeholder="Anything the poster should know?"></textarea>`
        }

        <progress class="vt-progress" id="proof-bar" max="100" value="0" hidden></progress>
        <div class="vt-error" id="proof-error" role="alert"></div>

        <button class="vt-btn vt-block" type="submit">Submit proof</button>
      </form>`;
  } else {
    action = `<div class="vt-card"><p class="vt-muted">${
      expired ? "The deadline for this task has passed." : "This task is not taking submissions right now."
    }</p></div>`;
  }

  app.innerHTML = `<div class="vtd">
    <a class="vt-link" href="#/">← All tasks</a>

    <div class="vt-card" style="margin-top:12px">
      <div class="vt-row">
        <span class="vt-cat">${escapeHtml(task.taskType || categoryLabel(task.category))}</span>
        ${taskBadge(task)}
      </div>
      <h1 class="vt-h1" style="margin-top:8px">${escapeHtml(task.title)}</h1>
      <div class="vt-row vtt-pay">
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

    ${action}</div>`;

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

  fileInputs.forEach((fileInput) => {
    const preview = fileInput.nextElementSibling;
    const title = fileInput.parentElement.querySelector(".vtd-empty b");

    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      const problem = file ? checkProofFile(file) : "";

      error.textContent = problem || "";
      preview.hidden = true;
      preview.removeAttribute("src");
      title.textContent = file && !problem ? file.name : "Tap to add screenshot";

      if (!file || problem) return;

      // If the picture cannot be shown, the box keeps showing the file name.
      const reader = new FileReader();

      reader.onload = () => {
        if (fileInput.files[0] !== file) return;
        preview.onload = () => (preview.hidden = false);
        preview.onerror = () => (preview.hidden = true);
        preview.src = reader.result;
      };

      reader.onerror = () => {
        error.textContent = "Could not read that picture. Please choose it again.";
      };

      reader.readAsDataURL(file);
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
}