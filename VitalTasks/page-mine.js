import { RULES, db, escapeHtml, formatNaira, friendlyError, isValidTaskId, setBusy, showToast, submissionBadge, timeAgo, timeLeft } from "./helpers.js";
import { collection, doc, getDoc, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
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
.vtm .vt-h1{margin-bottom:14px}
.vtm .vt-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin:0 0 14px;padding:5px;border-radius:16px;background:#ffffff0c;border:1px solid #ffffff18}
.vtm .vt-tabs .vt-chip{justify-content:center;text-align:center;width:100%;min-height:42px;padding:6px 4px;border-radius:12px;font-size:13px}
.vtm .vt-card{padding:16px;margin-bottom:14px;border-radius:18px;overflow-wrap:anywhere}
.vtm .vt-card .vt-row{flex-wrap:nowrap;align-items:flex-start}
.vtm .vt-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:14px}
.vtm .vt-actions>*{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;text-align:center}
.vtm-item{margin-bottom:22px}
.vtm-item .vt-actions{margin-top:8px}
.vtm-reason{margin:10px 0 0;padding:11px 13px;border-radius:12px;background:#ff5d7a18;border-left:3px solid var(--red);font-size:13px;line-height:1.5;overflow-wrap:anywhere}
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
