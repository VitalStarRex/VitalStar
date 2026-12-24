import { RULES, db, escapeHtml, formatNaira, friendlyError, isValidTaskId, setBusy, showToast, submissionBadge, timeAgo, timeLeft } from "./helpers.js";
import { collection, doc, getDoc, getDocs, getCountFromServer, query, where, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COL, FN, docsToList, spinner, emptyState, errorBox, taskCard, askText, proofHtml, app } from "./core.js";
import { me, callServer } from "./server.js";

/* =========================================
   PAGE: my-tasks
========================================= */

/* =========================================
   VITALTASKS: MINE
   Two tabs: tasks I posted, and tasks I did (my submissions).
========================================= */


const CSS = `
/* colours follow the VitalStar theme switch (theme.js sets data-theme on <html>) */
.vtm{--vtm-text:#eef0fa;--vtm-muted:#a5abc4;--vtm-card:#111528;--vtm-line:#ffffff1a;--vtm-track:#ffffff0d;--vtm-active:#ffffff1f;--vtm-shadow:0 8px 24px #0005;--vtm-note:#ffc14d1f}
html[data-theme="light"] .vtm{--vtm-text:#141a2e;--vtm-muted:#5a6280;--vtm-card:#ffffff;--vtm-line:#141a2e1a;--vtm-track:#141a2e0d;--vtm-active:#ffffff;--vtm-shadow:0 6px 18px #1f2a5214;--vtm-note:#ffb0202b}
.vtm{color:var(--vtm-text)}
.vtm .vt-h1,.vtm .vt-card,.vtm .vt-card strong,.vtm .vt-card .vt-pre,.vtm .vt-link{color:var(--vtm-text)}
.vtm .vt-muted{color:var(--vtm-muted)}
.vtm .vt-card{background:var(--vtm-card)}
.vtm .vt-ghost{color:var(--vtm-text);border:1px solid var(--vtm-line);background:var(--vtm-track)}
.vtm{animation:vtm-in .25s ease-out}
@keyframes vtm-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.vtm .vt-h1{margin-bottom:16px;font-size:26px;font-weight:800;letter-spacing:-.02em}

/* tabs and status filters */
.vtm .vt-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin:0 0 14px;padding:4px;border-radius:16px;background:var(--vtm-track);border:1px solid var(--vtm-line)}
.vtm .vt-tabs .vt-chip{justify-content:center;text-align:center;width:100%;min-height:42px;padding:6px 4px;border:0;border-radius:12px;background:transparent;color:inherit;font-size:13px;font-weight:600;opacity:.65;transition:background .18s,opacity .18s,transform .12s}
.vtm .vt-tabs .vt-chip[aria-pressed="true"]{opacity:1;background:var(--vtm-active);box-shadow:0 2px 10px #0002}

/* cards */
.vtm .vt-card{padding:18px;margin-bottom:14px;border-radius:20px;border:1px solid var(--vtm-line);box-shadow:var(--vtm-shadow);overflow-wrap:anywhere}
.vtm .vt-card .vt-row{flex-wrap:nowrap;align-items:flex-start;justify-content:space-between;gap:10px}
.vtm .vt-card strong{line-height:1.4}
.vtm .vt-reward{font-size:17px;font-weight:800;font-variant-numeric:tabular-nums}
.vtm .vt-muted{font-size:12.5px}
.vtm .vt-note{margin:12px 0 0;padding:9px 12px;border-radius:12px;background:var(--vtm-note);font-size:12.5px;line-height:1.5}

/* buttons */
.vtm .vt-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-top:14px}
.vtm .vt-actions>*{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;border-radius:14px;font-weight:700;text-align:center;transition:transform .12s,filter .18s}
.vtm .vt-actions>*:active,.vtm .vt-tabs .vt-chip:active{transform:scale(.97)}
.vtm a:focus-visible,.vtm button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media (hover:hover){.vtm .vt-actions>*:hover{filter:brightness(1.15)}}

/* posted tasks: card and its buttons read as one group */
.vtm-item{margin-bottom:26px}
.vtm-item .vt-card{margin-bottom:0}
.vtm-item .vt-actions{margin-top:10px}

.vtm-count{display:inline-block;min-width:22px;margin-left:8px;padding:0 6px;border-radius:11px;background:var(--red);color:#fff;font-size:12px;font-weight:800;line-height:22px;text-align:center;box-shadow:0 0 0 3px #ff5d7a33}
.vtm-count[hidden]{display:none}
.vtm-reason{margin:10px 0 0;padding:11px 13px;border-radius:12px;background:#ff5d7a18;border-left:3px solid var(--red);font-size:13px;line-height:1.5;overflow-wrap:anywhere}

@media (prefers-reduced-motion:reduce){.vtm,.vtm *{animation:none!important;transition:none!important}}
`;

if (!document.getElementById("vt-mine-styles")) {
  const style = document.createElement("style");
  style.id = "vt-mine-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

const reasonBox = (label, text) =>
  text ? `<p class="vtm-reason"><strong>${label}:</strong> ${escapeHtml(text)}</p>` : "";

export async function renderMyTasks(ctx) {
  const { app, user } = ctx;
  const tab = ctx.query.get("tab") === "submitted" ? "submitted" : "posted";

  const tabs = `
    <div class="vt-tabs" role="group" aria-label="My tasks">
      <a class="vt-chip" href="#/my-tasks" aria-pressed="${tab === "posted"}" style="display:inline-flex;align-items:center">Posted by me</a>
      <a class="vt-chip" href="#/my-tasks?tab=submitted" aria-pressed="${tab === "submitted"}" style="display:inline-flex;align-items:center">Done by me</a>
    </div>`;

  app.innerHTML = `<div class="vtm"><h1 class="vt-h1">Mine</h1>${tabs}${spinner()}</div>`;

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
      if (ctx.isCurrent()) app.innerHTML = `<div class="vtm"><h1 class="vt-h1">Mine</h1>${tabs}${errorBox(error)}</div>`;
      return;
    }

    if (!ctx.isCurrent()) return;

    const list = tasks.length
      ? tasks
          .map((task) => {
            const canCancel = task.status === "pending_review"; // no cancel once an admin approves it

            return `
              <div class="vtm-item">
                ${taskCard(task)}
                ${task.status === "rejected" ? reasonBox("Why it was rejected", task.rejectReason) : ""}
                <div class="vt-actions">
                  <a class="vt-btn vt-ghost vt-sm" href="#/review/${escapeHtml(task.id)}">Review submissions<span class="vtm-count" data-pending="${escapeHtml(task.id)}" hidden></span></a>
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

    app.innerHTML = `<div class="vtm"><h1 class="vt-h1">Mine</h1>${tabs}${list}</div>`;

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

    // Fill in the badges after the list is on screen, so the page is not held up.
    app.querySelectorAll("[data-pending]").forEach(async (badge) => {
      try {
        const snap = await getCountFromServer(
          query(
            collection(db, COL.submissions),
            where("taskId", "==", badge.dataset.pending),
            where("status", "==", "pending")
          )
        );
        const count = snap.data().count;
        if (!ctx.isCurrent() || !count) return;

        badge.textContent = count > 99 ? "99+" : String(count);
        badge.setAttribute("aria-label", `${count} pending`);
        badge.hidden = false;
      } catch (error) {
        console.warn("Could not count pending submissions", error);
      }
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
    if (ctx.isCurrent()) app.innerHTML = `<div class="vtm"><h1 class="vt-h1">Mine</h1>${tabs}${errorBox(error)}</div>`;
    return;
  }

  if (!ctx.isCurrent()) return;

  const groupOf = (s) =>
    s.status === "approved" || s.status === "paid" ? "paid" : s.status === "rejected" || s.status === "rejected_final" ? "rejected" : "pending";

  const card = (s) => {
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
              ${reasonBox("Why it was rejected", s.rejectReason)}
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
  };

  const groups = [["pending", "⏳ Pending"], ["paid", "✅ Paid"], ["rejected", "❌ Rejected"]];
  let status = "pending";

  function draw() {
    const chips = groups
      .map(([key, label]) =>
        `<button type="button" class="vt-chip" data-status="${key}" aria-pressed="${key === status}">${label} (${subs.filter((s) => groupOf(s) === key).length})</button>`
      )
      .join("");

    const shown = subs.filter((s) => groupOf(s) === status);

    app.innerHTML = `<div class="vtm"><h1 class="vt-h1">Mine</h1>${tabs}
      <div class="vt-tabs" role="group" aria-label="Filter by status">${chips}</div>
      ${shown.length ? shown.map(card).join("") : emptyState(`No ${status} tasks yet.`)}</div>`;

    app.querySelectorAll("[data-status]").forEach((button) => {
      button.addEventListener("click", () => {
        status = button.dataset.status;
        draw();
      });
    });

    wireAppeals();
  }

  function wireAppeals() {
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

  draw();
}

/* =========================================
   PAGE: review
========================================= */

/* =========================================
   VITALTASKS: REVIEW SUBMISSIONS (for the poster)
   Approve pays the worker. Reject needs a reason, and the worker
   may appeal to an admin.
========================================= */


export async function renderReview(ctx) {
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
              ${reasonBox("Your reason", s.rejectReason)}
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

  app.innerHTML = `<div class="vtm">
    <a class="vt-link" href="#/my-tasks">← Mine</a>
    <h1 class="vt-h1" style="margin-top:10px">${escapeHtml(task.title)}</h1>
    <p class="vt-muted" style="margin-bottom:14px">${subs.length} submission${subs.length === 1 ? "" : "s"}</p>
    ${task.status === "rejected" ? reasonBox("Why your task was rejected", task.rejectReason) : ""}
    ${cards}</div>`;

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
