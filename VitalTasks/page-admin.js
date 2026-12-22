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


export async function renderAdmin(ctx) {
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
