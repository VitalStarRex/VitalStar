import { auth, calcCost, categoryLabel, escapeHtml, formatNaira, friendlyError, proofThumbUrl, safeHttpsUrl, slotsLeft, taskBadge } from "./helpers.js";
import { increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firestore collections
export const COL = {
  tasks: "tasks",
  submissions: "submissions",
  appeals: "appeals",
};

// Supabase edge functions (each is called with supabaseRequest)
export const FN = {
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
export function docsToList(snapshot, direction = "desc") {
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

export const CSS = `
:root{--gold:#ffc965;--glass:linear-gradient(160deg,#ffffff12,#ffffff05);--glass-line:#ffffff1c;--glass-shadow:0 12px 30px #00000044,inset 0 1px 0 #ffffff18;--stat-bg:#00000040;--label:#9db6d6;--heading:linear-gradient(100deg,#fff 30%,#a9c8ff 70%,#d6b8ff)}
html[data-theme="light"]{--gold:#8f5600;--glass:linear-gradient(160deg,#ffffff,#ffffff);--glass-line:#141a2e1a;--glass-shadow:0 8px 22px #1f2a5214;--stat-bg:#ffffffcc;--label:#47577a;--heading:linear-gradient(100deg,#141a2e 30%,#1769d1 70%,#6d45d9)}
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
#post-form,#post-preview .vt-card{border-radius:20px;background:var(--glass);border-color:var(--glass-line);box-shadow:var(--glass-shadow)}
#post-heading{letter-spacing:-.4px;background:var(--heading);-webkit-background-clip:text;background-clip:text;color:transparent}
#post-form .vt-label{font-size:11px;text-transform:uppercase;letter-spacing:.7px;color:var(--label)}
#post-form .vt-input{background:var(--bg);border-color:var(--glass-line)}
#post-form .vt-input:focus,.vt-pick[open] summary{border-color:#35d0ff;box-shadow:0 0 0 3px #35d0ff26}
#post-form .vt-chip{background:var(--track);border-color:var(--glass-line);color:var(--text)}
#post-form .vt-chip[aria-pressed="true"]{color:#fff;border-color:transparent;background:linear-gradient(120deg,#35d0ff,#7c5cff);box-shadow:0 6px 18px #5a7cff55}
#post-form .vt-btn:not(.vt-ghost),#publish-task{border-radius:14px;background:linear-gradient(120deg,#35d0ff,#7c5cff);box-shadow:0 10px 28px #6a5cff55}
#reward-box{background:linear-gradient(120deg,#ffcf5a1f,#ff9a5a12);border:1px solid #ffcf5a40}
#reward-box .vt-reward{color:var(--gold);font-size:22px}
#slots-total{color:var(--gold);font-weight:700}
.vt-steps{list-style:none;padding:0;counter-reset:s}
.vt-steps li{counter-increment:s;display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border-radius:13px;background:var(--track);border:1px solid var(--glass-line)}
.vt-steps li::before{content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff;background:linear-gradient(135deg,#35d0ff,#7c5cff)}
.vt-steps li span{flex:1;min-width:0}
/* Task cards and Tasks page */
.vt-task{position:relative;border-radius:20px;background:var(--glass);border-color:var(--glass-line);box-shadow:var(--glass-shadow);transition:transform .15s}
.vt-task:active{transform:scale(.98)}
.vt-head{display:flex;gap:12px;align-items:center}
.vt-head>div{flex:1;min-width:0}
.vt-task .vt-head h3{margin:2px 0 0;word-break:break-word}
.vt-icon{flex:none;width:44px;height:44px;border-radius:13px;display:grid;place-items:center;font-weight:800;font-size:14px;color:#fff}
.vt-bar{height:7px;border-radius:999px;background:var(--line);overflow:hidden;margin:12px 0 6px}
.vt-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#35d0ff,#7c5cff)}
.vt-hero{padding:18px;border-radius:20px;margin-bottom:14px;background:linear-gradient(120deg,#35d0ff33,#7c5cff33);border:1px solid var(--glass-line)}
.vt-hero h1{margin:0 0 12px}
.vt-stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.vt-stats div{background:var(--stat-bg);border-radius:13px;padding:10px 6px;text-align:center;min-width:0}
.vt-stats strong{display:block;font-size:17px;color:var(--gold);word-break:break-word}
.vt-stats span{font-size:11px;color:var(--muted)}
`;

if (typeof document !== "undefined" && !document.getElementById("vt-ui-styles")) {
  const style = document.createElement("style");
  style.id = "vt-ui-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

/* ---------- small pieces (return HTML strings) ---------- */

export function spinner(text = "Loading...") {
  return `<div class="vt-loading" role="status"><div class="vt-spinner"></div><div>${escapeHtml(text)}</div></div>`;
}

export function emptyState(text) {
  return `<div class="vt-empty">${escapeHtml(text)}</div>`;
}

export function errorBox(error) {
  return `<div class="vt-card"><div class="vt-error" role="alert">${escapeHtml(friendlyError(error))}</div><div class="vt-actions"><a class="vt-btn vt-ghost vt-sm" href="#/">Back to tasks</a></div></div>`;
}

// The poster sees their price. Everyone else sees what the worker gets.
export function shownKobo(task) {
  const own = task.posterId === auth.currentUser?.uid;
  return own ? costPerSlot(task) : Math.round(Number(task.rewardNaira || 0) * 100);
}

// Short label and colour for each platform (letters, not official logos)
const PLATFORM_LOOK = {
  "YouTube": ["YT", "#e5383b"],
  "Facebook": ["FB", "#2563eb"],
  "Instagram": ["IG", "linear-gradient(135deg,#f59e0b,#db2777,#7c3aed)"],
  "TikTok": ["TT", "linear-gradient(135deg,#0f766e,#111827,#be185d)"],
  "X (Twitter)": ["X", "#1f2937"],
  "Telegram": ["TG", "#0284c7"],
  "WhatsApp": ["WA", "#16a34a"],
  "Snapchat": ["SC", "#ca8a04"],
  "Apps": ["📱", "#4f46e5"],
  "Websites": ["🌐", "#0d9488"],
};

function taskIcon(task) {
  const [text, colour] = PLATFORM_LOOK[task.platform] ||
    (task.taskType === "Referral Link" ? ["🔗", "#9333ea"] : ["✨", "#7c5cff"]);
  return `<span class="vt-icon" style="background:${colour}" aria-hidden="true">${text}</span>`;
}

export function taskCard(task) {
  const total = Number(task.slots || 0);
  const left = Number(slotsLeft(task));
  const filled = total ? Math.min(100, Math.max(0, Math.round(((total - left) / total) * 100))) : 0;

  return `
    <a class="vt-card vt-task" href="#/task/${escapeHtml(task.id)}">
      <div class="vt-head">
        ${taskIcon(task)}
        <div>
          <span class="vt-cat">${escapeHtml(task.platform || task.taskType || categoryLabel(task.category))}</span>
          <h3>${escapeHtml(task.title)}</h3>
        </div>
        <strong class="vt-reward">${escapeHtml(formatNaira(shownKobo(task)))}</strong>
      </div>
      <div class="vt-bar"><i style="width:${filled}%"></i></div>
      <div class="vt-row">
        <span class="vt-muted">${left} of ${total} slots left</span>
        ${taskBadge(task)}
      </div>
    </a>`;
}

/* ---------- text dialog ----------
   Resolves with the typed text, or null if the person cancels. */

export function askText({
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

// Price lists: "Task name:reward in naira", separated by |
export const prices = (text) => Object.fromEntries(text.split("|").map((x) => {
  const [name, reward] = x.split(":");
  return [name, Number(reward)];
}));

export const SOCIAL = {
  "YouTube": prices("Video View:5|Video Like:15|Video Comment:23|Channel Subscribe:38|Video Share:38"),
  "Facebook": prices("Post Like:15|Post Comment:23|Page Follow:38|Group Join:30|Video View:5|Video Like:15|Post Share:38"),
  "Instagram": prices("Post Like:15|Post Comment:23|Account Follow:38|Reel View:5|Reel Like:15|Story View:5"),
  "TikTok": prices("Video View:5|Video Like:15|Video Comment:23|Account Follow:38|Video Share:38"),
  "X (Twitter)": prices("Post Like:15|Post Comment:23|Account Follow:38|Post Repost:38"),
  "Telegram": prices("Channel Join:30|Group Join:30|Post View:5"),
  "WhatsApp": prices("Channel Follow:30|Group Join:30|Status View:5|Status Like:15|Channel Post View:5|Channel Post Reaction:15"),
  "Snapchat": prices("Account Follow:38|Story View:5"),
};

export const APPS_AND_SITES = {
  "Apps": prices("App Download:38|App Installation:38|App Sign Up:75|App Login:23|App Testing:150|App Feedback:113|App Referral:75"),
  "Websites": prices("Website Visit:23|Website Sign Up:75|Website Login:23|Website Testing:150|Website Feedback:113|Website Review:75|Newsletter Subscription:38|Website Registration:75"),
};

// "category" must be a key of CATEGORIES in helpers.js
export const POST_GROUPS = {
  social: { label: "📱 Social Media", category: "social", platforms: SOCIAL },
  apps: { label: "🧩 Apps & Websites", category: "app", platforms: APPS_AND_SITES },
  referral: { label: "🔗 Referral", category: "other", tasks: prices("Referral Link:75") },
  custom: { label: "✨ Custom Task", category: "other" },
};

export const CUSTOM_MIN_REWARD = 200;
export const MIN_WORKERS = 5;
export const MAX_STEPS = 10;
export const MAX_SHOTS = 4;
export const DEFAULT_DEADLINE_DAYS = 7;

export const PROOF_TYPES = {
  screenshot: "Screenshot",
  link: "Link",
  text: "Written response",
};

export const EXTRA = {
  PROOF_TEXT_MIN: 5,
  PROOF_TEXT_MAX: 500,
  SUBMIT_MIN: 5,
  SUBMIT_MAX: 300,
  MAX_DEADLINE_DAYS: 90,
};

// Shows a worker's proof, whatever type it is.
export function proofHtml(s) {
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

export function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const app = document.getElementById("app");

export const session = { user: null, admin: false, ready: false };

export const costPerSlot = (task) => task.costPerSlotKobo || calcCost(task.rewardNaira, 1).costPerSlotKobo;