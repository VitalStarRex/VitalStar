import { RULES, categoryLabel, db, escapeHtml, formatNaira, friendlyError, safeHttpsUrl, setBusy, showToast, timeAgo } from "./helpers.js";
import { collection, doc, getDoc, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COL, FN, docsToList, spinner, emptyState, errorBox, askText, proofHtml, app, costPerSlot } from "./core.js";
import { callServer } from "./server.js";

/* =========================================
   PAGE: admin
========================================= */

/* =========================================
   VITALTASKS: ADMIN
   Two lists: new tasks waiting for approval, and open appeals.
   The page is hidden for non-admins, and the server checks again.
========================================= */


const CSS = `
.vta{animation:vta-in .25s ease-out}
@keyframes vta-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.vta .vt-h1{margin-bottom:14px;font-size:26px;font-weight:800;letter-spacing:-.02em}
.vta .vt-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-bottom:16px;padding:4px;border-radius:16px;background:var(--track);border:1px solid var(--line)}
.vta .vt-chip{justify-content:center;min-height:42px;padding:6px 4px;border:0;border-radius:12px;text-align:center;white-space:normal;line-height:1.25}
.vta .vt-chip[aria-pressed="true"]{color:var(--text);background:var(--active);box-shadow:0 2px 10px #0002}
.vta .vt-card{padding:18px;margin-bottom:14px;border-radius:22px;background:var(--glass);border-color:var(--glass-line);box-shadow:var(--glass-shadow);overflow-wrap:anywhere}
.vta .vt-card h3{margin:12px 0;font-size:18px;line-height:1.35}
.vta .vta-count{margin:0 4px 10px;color:var(--muted);font-size:13px;font-weight:700}
.vta .vta-tag{padding:4px 10px;border-radius:999px;background:var(--active);border:1px solid var(--line);font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
.vta .vta-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.vta .vta-stats div{padding:10px 6px;border-radius:14px;background:var(--track);text-align:center}
.vta .vta-stats span{display:block;color:var(--muted);font-size:11px}
.vta .vta-stats strong{display:block;margin-top:2px;font-size:16px}
.vta .vta-label{display:block;margin:16px 0 6px;color:var(--muted);font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.vta .vt-pre{padding:12px 14px;border-radius:14px;background:var(--track);line-height:1.6}
.vta .vta-bad{border-left:3px solid var(--red)}
.vta .vta-link{display:flex;align-items:center;gap:10px;min-height:46px;margin-top:10px;padding:8px 14px;border:1px solid var(--line);border-radius:14px}
.vta .vta-link span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
.vta .vt-note{margin-top:10px}
.vta .vt-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:18px;padding-top:16px;border-top:1px solid var(--line)}
.vta .vt-actions .vt-btn{min-height:46px;padding:6px 10px;border-radius:14px;line-height:1.25}
.vta .vt-btn,.vta .vt-chip{transition:transform .12s}
.vta .vt-btn:active,.vta .vt-chip:active{transform:scale(.97)}
@media (prefers-reduced-motion:reduce){.vta,.vta *{animation:none!important;transition:none!important}}
`;

if (!document.getElementById("vt-admin-styles")) {
  const style = document.createElement("style");
  style.id = "vt-admin-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

export async function renderAdmin(ctx) {
  const { app } = ctx;

  if (!ctx.isAdmin) {
    app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">No access</h1><p class="vt-muted">This page is for admins only.</p><a href="#/">Back to tasks</a></div>`;
    return;
  }

  const tabParam = ctx.query.get("tab");
  const tab = tabParam === "appeals" ? "appeals" : "tasks";

  const tabs = `
    <div class="vt-tabs" role="group" aria-label="Admin">
      <a class="vt-chip" href="#/admin" aria-pressed="${tab === "tasks"}" style="display:inline-flex;align-items:center">New tasks</a>
      <a class="vt-chip" href="#/admin?tab=appeals" aria-pressed="${tab === "appeals"}" style="display:inline-flex;align-items:center">Appeals</a>
    </div>`;

  app.innerHTML = `<div class="vta"><h1 class="vt-h1">Admin</h1>${tabs}${spinner()}</div>`;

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
      if (ctx.isCurrent()) app.innerHTML = `<div class="vta"><h1 class="vt-h1">Admin</h1>${tabs}${errorBox(error)}</div>`;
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
                  <span class="vta-tag">${escapeHtml(categoryLabel(t.category))}</span>
                  <span class="vt-muted">${escapeHtml(timeAgo(t.createdAt))}</span>
                </div>
                <h3>${escapeHtml(t.title)}</h3>
                <div class="vta-stats">
                  <div><span>Reward</span><strong>${escapeHtml(formatNaira(Number(t.rewardNaira || 0) * 100))}</strong></div>
                  <div><span>People</span><strong>${Number(t.slots || 0)}</strong></div>
                  <div><span>Poster paid</span><strong>${paidKobo ? escapeHtml(formatNaira(paidKobo)) : "–"}</strong></div>
                </div>
                <span class="vta-label">Instructions</span>
                <p class="vt-pre">${escapeHtml(t.instructions)}</p>
                ${link ? `<a class="vta-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(link)}</span><b>Open ↗</b></a>` : ""}
                <div class="vt-actions">
                  <button type="button" class="vt-btn vt-danger vt-sm" data-reject-task="${escapeHtml(t.id)}">Reject</button>
                  <button type="button" class="vt-btn vt-sm" data-approve-task="${escapeHtml(t.id)}">Approve</button>
                </div>
              </div>`;
          })
          .join("")
      : emptyState("Nothing waiting for review.");

    app.innerHTML = `<div class="vta"><h1 class="vt-h1">Admin</h1>${tabs}${tasks.length ? `<p class="vta-count">${tasks.length} waiting · oldest first</p>` : ""}${cards}</div>`;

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
    if (ctx.isCurrent()) app.innerHTML = `<div class="vta"><h1 class="vt-h1">Admin</h1>${tabs}${errorBox(error)}</div>`;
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
                <span class="vta-tag">Appeal</span>
                <span class="vt-muted">${escapeHtml(timeAgo(a.createdAt))}</span>
              </div>
              <h3>${escapeHtml(s.taskTitle || "Task")}</h3>
              ${s.rejectReason ? `<span class="vta-label">Poster said</span><p class="vt-pre vta-bad">${escapeHtml(s.rejectReason)}</p>` : ""}
              <span class="vta-label">Worker says</span>
              <p class="vt-pre">${escapeHtml(a.reason)}</p>
              <span class="vta-label">Proof</span>
              ${proofHtml(s)}
              <div class="vt-actions">
                <button type="button" class="vt-btn vt-danger vt-sm" data-deny="${escapeHtml(a.id)}">Deny</button>
                <button type="button" class="vt-btn vt-sm" data-uphold="${escapeHtml(a.id)}">Uphold and pay</button>
              </div>
            </div>`;
        })
        .join("")
    : emptyState("No open appeals.");

  app.innerHTML = `<div class="vta"><h1 class="vt-h1">Admin</h1>${tabs}${appeals.length ? `<p class="vta-count">${appeals.length} open · oldest first</p>` : ""}${cards}</div>`;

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
