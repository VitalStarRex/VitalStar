import { RULES, escapeHtml, formatNaira, friendlyError, newRequestId, safeHttpsUrl, setBusy, showToast, validateTaskForm } from "./helpers.js";
import { FN, POST_GROUPS, CUSTOM_MIN_REWARD, MIN_WORKERS, MAX_STEPS, MAX_SHOTS, EXTRA, app } from "./core.js";
import { postCost, callServer } from "./server.js";

/* =========================================
   VITALTASKS: POST A TASK
   Shows the exact cost while the poster types. The server
   checks everything again and takes the money.
========================================= */

const DRAFT_KEY = "vt-post-draft";
const QUICK_SLOTS = [5, 10, 20, 50];
const SHOT_MAX = 55;
const TEXT_MAX = 250;

/* [steps for the worker, what the screenshot must show] */
const TASK_GUIDE = {
  "Video View": [["Open the task link.", "Watch for at least 30 seconds (or to the end if it is shorter)."], "the video playing, with the title and watch time visible"],
  "Reel View": [["Open the task link.", "Watch for at least 30 seconds (or to the end if it is shorter)."], "the video playing, with the title and watch time visible"],
  "Story View": [["Open the task link.", "View the whole story or status."], "the story or status you viewed"],
  "Status View": [["Open the task link.", "View the whole story or status."], "the story or status you viewed"],
  "Post View": [["Open the task link.", "Read the whole post."], "the post you viewed"],
  "Channel Post View": [["Open the task link.", "Read the whole post."], "the post you viewed"],
  "Video Like": [["Open the task link.", "Tap Like on the post or video."], "the Like button highlighted"],
  "Post Like": [["Open the task link.", "Tap Like on the post or video."], "the Like button highlighted"],
  "Reel Like": [["Open the task link.", "Tap Like on the post or video."], "the Like button highlighted"],
  "Status Like": [["Open the task link.", "Tap Like on the post or video."], "the Like button highlighted"],
  "Channel Post Reaction": [["Open the task link.", "Add a reaction to the post."], "your reaction on the post"],
  "Video Comment": [["Open the task link.", "Write a short, honest comment and send it."], "your comment and your account name"],
  "Post Comment": [["Open the task link.", "Write a short, honest comment and send it."], "your comment and your account name"],
  "Video Share": [["Open the task link.", "Tap Share and post it on your own account."], "the shared post on your account"],
  "Post Share": [["Open the task link.", "Tap Share and post it on your own account."], "the shared post on your account"],
  "Post Repost": [["Open the task link.", "Tap Repost."], "the post reposted on your account"],
  "Channel Subscribe": [["Open the task link.", "Tap Subscribe."], "the channel name showing Subscribed"],
  "Page Follow": [["Open the task link.", "Tap Follow."], "the name showing Following"],
  "Account Follow": [["Open the task link.", "Tap Follow."], "the name showing Following"],
  "Channel Follow": [["Open the task link.", "Tap Follow."], "the name showing Following"],
  "Channel Join": [["Open the task link.", "Tap Join."], "that you have joined, with the name visible"],
  "Group Join": [["Open the task link.", "Tap Join."], "that you have joined, with the name visible"],
  "App Download": [["Open the task link.", "Download the app."], "the finished download"],
  "App Installation": [["Open the task link.", "Install the app.", "Open the app once."], "the app open on your phone"],
  "App Sign Up": [["Open the task link.", "Create a new account and finish any verification."], "your new account or dashboard (hide your password)"],
  "Website Sign Up": [["Open the task link.", "Create a new account and finish any verification."], "your new account or dashboard (hide your password)"],
  "Website Registration": [["Open the task link.", "Create a new account and finish any verification."], "your new account or dashboard (hide your password)"],
  "App Login": [["Open the task link.", "Log in to your account."], "that you are logged in (hide your password)"],
  "Website Login": [["Open the task link.", "Log in to your account."], "that you are logged in (hide your password)"],
  "App Testing": [["Open the task link.", "Try the main features.", "Note anything that does not work."], "the features you tested"],
  "Website Testing": [["Open the task link.", "Try the main features.", "Note anything that does not work."], "the features you tested"],
  "App Feedback": [["Open the task link.", "Use it for a few minutes.", "Send your honest feedback."], "the feedback you sent"],
  "Website Feedback": [["Open the task link.", "Use it for a few minutes.", "Send your honest feedback."], "the feedback you sent"],
  "Website Review": [["Open the task link.", "Use it for a few minutes.", "Write an honest review."], "the review you posted"],
  "App Referral": [["Open the task link.", "Register using this link and finish any verification."], "your new account or dashboard (hide your password)"],
  "Referral Link": [["Open the task link.", "Register using this link and finish any verification."], "your new account or dashboard (hide your password)"],
  "Website Visit": [["Open the task link.", "Stay on the website for at least 30 seconds."], "the website open, with its address visible"],
  "Newsletter Subscription": [["Open the task link.", "Enter your email and confirm the subscription."], "the subscription confirmation"],
};

/* Platform icons: [background, letters]. Swap these for the task card icons. */
const ICONS = {
  youtube: ["#ff0033", "▶"],
  tiktok: ["#010101", "♪"],
  instagram: ["linear-gradient(45deg,#f9a53a,#e1306c 55%,#833ab4)", "IG"],
  facebook: ["#1877f2", "f"],
  twitter: ["#14171a", "X"],
  x: ["#14171a", "X"],
  whatsapp: ["#25d366", "W"],
  telegram: ["#229ed9", "T"],
  snapchat: ["#d9b800", "S"],
  linkedin: ["#0a66c2", "in"],
  threads: ["#101010", "@"],
};

function platformIcon(name) {
  const key = Object.keys(ICONS).find((k) => k.length > 1 && String(name).toLowerCase().includes(k))
    || String(name).toLowerCase();
  const [bg, mark] = ICONS[key] || ["#6a4ee8", Array.from(String(name || "★"))[0].toUpperCase()];
  return `<span class="vtp-icon" style="background:${bg}" aria-hidden="true">${escapeHtml(mark)}</span>`;
}

const SVG = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  phone: "M7 3h10v18H7zM11 18h2",
  check: "M5 12l5 5 9-10",
  list: "M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1",
  title: "M5 6h14M12 6v13",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6",
  cash: "M3 6h18v12H3zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  wallet: "M3 7h18v13H3zM3 7l13-3v3M16 13h2",
  camera: "M4 8h4l2-3h4l2 3h4v12H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  text: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5",
  upload: "M12 16V4M7 9l5-5 5 5M4 17v3h16v-3",
  plus: "M12 5v14M5 12h14",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  edit: "M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3",
  send: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
  shield: "M12 3L5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z",
  heart: "M12 20S3 14.5 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.500C21 14.500 12 20 12 20z",
  play: "M7 4l13 8-13 8z",
  follow: "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21c0-4 3-7 7-7s7 3 7 7M19 7v6M16 10h6",
  signup: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8",
};
const ic = (n) => `<svg class="vtp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[n]}"/></svg>`;
const TASK_ICONS = {"Video View": "play", "Reel View": "play", "Story View": "play", "Status View": "play", "Post View": "play", "Channel Post View": "play", "Video Like": "heart", "Post Like": "heart", "Reel Like": "heart", "Status Like": "heart", "Channel Post Reaction": "heart", "Video Comment": "text", "Post Comment": "text", "Video Share": "send", "Post Share": "send", "Post Repost": "send", "Channel Subscribe": "follow", "Page Follow": "follow", "Account Follow": "follow", "Channel Follow": "follow", "Channel Join": "follow", "Group Join": "follow", "App Download": "phone", "App Installation": "phone", "App Sign Up": "signup", "Website Sign Up": "signup", "Website Registration": "signup", "App Login": "signup", "Website Login": "signup", "App Testing": "check", "Website Testing": "check", "App Feedback": "text", "Website Feedback": "text", "Website Review": "text", "App Referral": "link", "Referral Link": "link", "Website Visit": "eye", "Newsletter Subscription": "text"};

const CSS = `
.vtp-svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.2em;margin-right:6px;flex:none}
#add-step{white-space:nowrap;flex:none}
.vtp-section{margin-top:18px;padding-top:4px;border-top:1px solid #ffffff14}
.vtp-section h2{font-size:16px;margin:12px 0 4px}
.vtp-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
.vtp-tile{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px;border-radius:16px;border:1px solid #ffffff1c;background:#ffffff0a;color:inherit;font:inherit;font-size:12px;cursor:pointer;min-width:0;overflow-wrap:anywhere}
.vtp-tile[aria-pressed="true"]{border-color:#8b6cff;background:#8b6cff2e;box-shadow:0 0 0 1px #8b6cff}
.vtp-icon{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:#fff;font-weight:800;font-size:16px}
.vtp-quick{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}
.vtp-quick .vt-chip{width:100%}
.vtp-want{margin-bottom:8px}
.vtp-count{display:block;text-align:right;font-size:12px;color:var(--muted);margin-top:2px}
.vtp-count.vtp-full{color:var(--red)}
.vtp-balance{margin:-4px 0 10px;font-size:12px;color:#a3e635}
.vtp-low{color:var(--red);font-size:13px;margin:8px 0 0}
.vtp-card{display:flex;gap:12px;align-items:center;padding:14px;border-radius:18px;border:1px solid #ffffff24;background:#ffffff0c;margin-bottom:14px}
.vtp-card .vtp-mid{flex:1;min-width:0;overflow-wrap:anywhere}
.vtp-card small{display:block;color:var(--muted);margin-top:3px}
.vtp-card .vt-reward{flex:none}

/* Compact layout: these override the shared app styles on this page only */
#post-form{padding:14px}
#post-form .vt-label{margin:14px 0 7px;font-size:13px;letter-spacing:0;text-transform:none}
#post-form #f-groups{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0}
.vtp-emoji{font-size:22px;line-height:32px}
#post-form .vtp-tiles{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#post-form .vtp-tile{gap:5px;padding:9px 2px;border-radius:12px;font-size:11px;line-height:1.2}
#post-form .vtp-tile .vtp-icon{width:32px;height:32px;border-radius:10px;font-size:13px}
#post-form .vt-input{min-height:46px;padding-top:10px;padding-bottom:10px;border-radius:12px;font-size:16px}
#post-form .vtp-section{margin-top:14px}
/* Spacing and alignment */
#post-heading{margin-bottom:8px}
.vtp-balance{display:inline-flex;align-items:center;margin:0 0 14px;padding:7px 12px;border-radius:999px;background:#a3e63514;font-size:13px}
#post-form{padding:18px 16px}
#post-form .vt-label{margin:18px 0 9px}
#post-form>.vt-label:first-child{margin-top:0}
#post-form #f-groups,#post-form .vtp-tiles{gap:8px}
#post-form .vtp-tile{justify-content:center;min-height:78px}
#post-form .vtp-section{margin-top:22px;padding-top:6px}
#post-form .vtp-section h2{margin:12px 0 0}
#post-form .vt-cost{margin-top:14px}
#post-form .vt-actions{margin-top:18px;gap:10px}
`;

if (!document.getElementById("vt-post-styles")) {
  const style = document.createElement("style");
  style.id = "vt-post-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

function loadDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY)) || null; } catch { return null; }
}
function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage blocked */ }
}

export async function renderPost(ctx) {
  const { app } = ctx;

  const saved = loadDraft();
  const state = {
    group: "social", platform: "", task: "", proof: "screenshot", shots: 1, steps: [],
    wants: [], textWant: "",
    ...(saved?.state || {}),
  };
  if (!POST_GROUPS[state.group]) Object.assign(state, { group: "social", platform: "", task: "" });
  if (state.platform && !POST_GROUPS[state.group].platforms?.[state.platform]) Object.assign(state, { platform: "", task: "" });

  // Kept with the draft, so a retry after a refresh cannot charge twice
  const requestId = saved?.requestId || newRequestId();
  let draft = null;
  let balanceKobo = null;

  const chip = (kind, value, label, on) =>
    `<button type="button" class="vt-chip" data-${kind}="${escapeHtml(value)}" aria-pressed="${on}">${kind === "task" ? ic(TASK_ICONS[value] || "check") : kind === "proof" ? ic(value === "text" ? "text" : "camera") : ""}${escapeHtml(label)}</button>`;

  app.innerHTML = `
    <h1 class="vt-h1" id="post-heading">Create a task</h1>
    <p class="vtp-balance" id="top-balance">${ic("wallet")}Wallet balance: loading…</p>

    <form class="vt-card" id="post-form" novalidate>
      <label class="vt-label">${ic("grid")}Task category</label>
      <div class="vt-chips" id="f-groups"></div>

      <div id="platform-wrap">
        <label class="vt-label">${ic("phone")}Platform</label>
        <div class="vtp-tiles" id="f-platforms"></div>
      </div>

      <div id="task-wrap">
        <label class="vt-label">${ic("check")}Task</label>
        <details class="vt-pick"><summary class="vt-input" id="s-task"></summary><div class="vt-chips" id="f-tasks"></div></details>
      </div>

      <div id="details-wrap">
        <div class="vtp-section">
          <h2>${ic("list")}Task details</h2>
          <div data-custom>
            <label class="vt-label" for="f-title">${ic("title")}Task title</label>
            <input class="vt-input" id="f-title" maxlength="${RULES.TITLE_MAX}" placeholder="e.g. Like a YouTube video">

            <label class="vt-label" for="f-step">${ic("list")}Steps to follow</label>
            <div class="vt-steprow">
              <input class="vt-input" id="f-step" maxlength="300" placeholder="Type a step, then tap Add">
              <button type="button" class="vt-btn vt-sm" id="add-step">${ic("plus")}Add</button>
            </div>
            <p class="vt-note" id="step-count"></p>
            <ol class="vt-steps" id="step-list"></ol>
          </div>

          <label class="vt-label" for="f-link" id="link-label">Task link</label>
          <input class="vt-input" id="f-link" type="url" inputmode="url" maxlength="300" placeholder="https://">
        </div>

        <div class="vtp-section">
          <h2>${ic("users")}Workers and price</h2>
          <div data-custom>
            <label class="vt-label" for="f-reward">${ic("cash")}Price per worker (₦)</label>
            <input class="vt-input" id="f-reward" type="number" inputmode="numeric" step="1"
                   min="${CUSTOM_MIN_REWARD}" max="${RULES.MAX_REWARD_NAIRA}" placeholder="Minimum ₦${CUSTOM_MIN_REWARD}">
            <p class="vt-error" id="reward-error" hidden>Reward must be at least ₦${CUSTOM_MIN_REWARD}.</p>
          </div>
          <div class="vt-cost vt-row" id="reward-box"><span>${ic("cash")}Price per worker</span><strong class="vt-reward" id="reward-show"></strong></div>

          <label class="vt-label" for="f-slots">${ic("users")}Workers needed (minimum ${MIN_WORKERS})</label>
          <input class="vt-input" id="f-slots" type="number" inputmode="numeric" step="1"
                 min="${MIN_WORKERS}" max="${RULES.MAX_SLOTS}" value="${MIN_WORKERS}">
          <div class="vtp-quick" id="f-quick"></div>
          <p class="vt-note" id="slots-total" aria-live="polite"></p>
        </div>

        <div class="vtp-section" data-custom>
          <h2>${ic("shield")}Proof</h2>
          <label class="vt-label">${ic("shield")}Proof required</label>
          <details class="vt-pick"><summary class="vt-input" id="s-proof"></summary><div class="vt-chips" id="f-proofs"></div></details>

          <div id="shots-wrap">
            <label class="vt-label">${ic("camera")}How many screenshots?</label>
            <div class="vt-chips" id="f-shots"></div>
          </div>

          <label class="vt-label">${ic("upload")}What to submit</label>
          <div id="f-wants"></div>
        </div>

        <div class="vt-cost" id="cost-box" aria-live="polite"></div>
      </div>

      <div class="vt-error" id="post-error" role="alert"></div>
      <div class="vt-actions">
        <button type="button" class="vt-btn vt-ghost" id="clear-task">${ic("trash")}Clear</button>
        <button class="vt-btn" type="submit" style="flex:1">${ic("eye")}Preview task</button>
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

  function saveDraft() {
    const fields = {};
    ["title", "step", "link", "reward", "slots"].forEach((id) => (fields[id] = $(`#f-${id}`).value));
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ state, fields, requestId }));
    } catch { /* storage blocked: the form still works */ }
  }

  function hasWork() {
    return !!(state.platform || (state.task && state.group !== "referral") || state.steps.length || state.textWant
      || state.wants.some(Boolean) || ["title", "step", "link", "reward"].some((id) => $(`#f-${id}`).value)
      || $("#f-slots").value !== String(MIN_WORKERS));
  }

  function drawChoices() {
    $("#f-groups").innerHTML = Object.entries(POST_GROUPS)
      .map(([key, g]) => {
        const [mark, ...words] = g.label.split(" ");
        return `<button type="button" class="vtp-tile" data-group="${escapeHtml(key)}" aria-pressed="${key === state.group}"><span class="vtp-emoji" aria-hidden="true">${escapeHtml(mark)}</span><span>${escapeHtml(words.join(" "))}</span></button>`;
      }).join("");

    $("#f-platforms").innerHTML = Object.keys(group().platforms || {})
      .map((name) => `<button type="button" class="vtp-tile" data-platform="${escapeHtml(name)}" aria-pressed="${name === state.platform}">${platformIcon(name)}<span>${escapeHtml(name)}</span></button>`)
      .join("");

    $("#f-tasks").innerHTML = Object.entries(taskList())
      .map(([name, price]) => chip("task", name, `${name} · ${formatNaira(price * 100)}`, name === state.task)).join("");

    $("#f-proofs").innerHTML = ["screenshot", "text"]
      .map((key) => chip("proof", key, key === "text" ? "Text only" : "Screenshot", key === state.proof)).join("");

    $("#s-task").innerHTML = ic(TASK_ICONS[state.task] || "check") + escapeHtml(state.task ? `${state.task} · ${formatNaira(reward() * 100)}` : "Choose task");
    $("#s-proof").innerHTML = state.proof === "text" ? ic("text") + "Text only" : ic("camera") + "Screenshot";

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
    $("#link-label").innerHTML = ic("link") + (isCustom()
      ? "Task link (optional)"
      : state.group === "referral" ? "Referral link" : "Task link");

    updateCost();
  }

  function drawWants() {
    const isText = state.proof === "text";
    const count = isText ? 1 : state.shots;
    const max = isText ? TEXT_MAX : SHOT_MAX;

    // Short limit, so four answers still fit in the submission instructions
    $("#f-wants").innerHTML = Array.from({ length: count }, (_, i) => {
      const value = (isText ? state.textWant : state.wants[i]) || "";
      return `<div class="vtp-want">
        <input class="vt-input" data-want="${i}" maxlength="${max}" value="${escapeHtml(value)}"
          placeholder="${isText ? "What text should workers send?" : `Screenshot ${i + 1}: what should it show?`}">
        <span class="vtp-count${value.length >= max ? " vtp-full" : ""}">${value.length}/${max}</span>
      </div>`;
    }).join("");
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
    saveDraft();
  }

  const isLow = (cost) => balanceKobo !== null && cost.totalKobo > balanceKobo;

  function showBalance() {
    $("#top-balance").innerHTML =
      ic("wallet") + `Wallet balance: ${balanceKobo === null ? "not available" : formatNaira(balanceKobo)}`;
  }

  function costRows(cost) {
    return `<div class="vt-row"><strong>${ic("wallet")}You pay</strong><strong>${escapeHtml(formatNaira(cost.totalKobo))}</strong></div>
      ${isLow(cost) ? `<p class="vtp-low" role="alert">Your balance is ${escapeHtml(formatNaira(cost.totalKobo - balanceKobo))} short. Fund your wallet or reduce the workers before posting.</p>` : ""}`;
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

    $("#f-quick").innerHTML = QUICK_SLOTS.filter((n) => n >= MIN_WORKERS && n <= RULES.MAX_SLOTS)
      .map((n) => chip("slots", String(n), String(n), n === slots)).join("");

    const cost = postCost(each, $("#f-slots").value, isCustom() ? "Custom" : state.task);
    $("#cost-box").innerHTML = each && cost.valid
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

    const [steps, shows] = TASK_GUIDE[state.task] || [["Open the task link.", `Complete this task: ${name}.`], "the completed task"];

    const result = validateTaskForm({
      title: custom ? $("#f-title").value : name,
      instructions: custom
        ? state.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")
        : [...steps, "Take a screenshot as proof."].map((step, i) => `${i + 1}. ${step}`).join("\n"),
      link,
      category: group().category,
      rewardNaira: String(reward()),
      slots: String(slots),
    });

    if (result.error) return { error: result.error };

    const proofType = custom ? state.proof : "screenshot";
    const screenshotCount = custom && proofType === "screenshot" ? state.shots : 1;

    let submitInstructions = `Upload a screenshot showing ${shows}.`;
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
    const cost = postCost(draft.rewardNaira, draft.slots, draft.taskType);
    const row = (label, value) =>
      value ? `<label class="vt-label">${ic({ "What to do": "list", "Task link": "link", "What to submit": "upload" }[label])}${label}</label><p class="vt-pre">${escapeHtml(value)}</p>` : "";

    preview.innerHTML = `
      <div class="vt-card">
        <div class="vtp-card">
          ${platformIcon(draft.platform || group().label)}
          <div class="vtp-mid">
            <strong>${escapeHtml(draft.title)}</strong>
            <small>${escapeHtml(draft.platform || group().label.split(" ").slice(1).join(" "))} · ${escapeHtml(String(draft.slots))} spots</small>
          </div>
          <strong class="vt-reward">${escapeHtml(formatNaira(Number(draft.rewardNaira) * 100))}</strong>
        </div>
        ${row("What to do", draft.instructions)}
        ${row("Task link", draft.link)}
        ${row("What to submit", draft.submitInstructions)}
        <div class="vt-cost">${costRows(cost)}</div>
        <p class="vt-note">${ic("shield")}Every new task is checked by an admin before it goes live.</p>
        <div class="vt-error" id="publish-error" role="alert"></div>
        <div class="vt-actions">
          <button type="button" class="vt-btn vt-ghost vt-sm" id="edit-task">${ic("edit")}Edit task</button>
          <button type="button" class="vt-btn vt-sm" id="publish-task">${ic("send")}Publish task</button>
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
    const label = button.innerHTML;
    setBusy(button, true, "Posting...");
    edit.disabled = true;

    try {
      await callServer(FN.createTask, draft);
      clearDraft();
      showToast("Task sent for review.", "success");
      ctx.go("/my-tasks");
    } catch (err) {
      $("#publish-error").textContent = friendlyError(err);
      setBusy(button, false);
      button.innerHTML = label;
      edit.disabled = false;
    }
  }

  form.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const data = button.dataset;

    if (button.id === "clear-task") {
      if (hasWork() && !window.confirm("Are you sure? This erases everything on the form.")) return;
      clearDraft();
      renderPost(ctx);
      return;
    }
    if (button.id === "add-step") { addStep(); return; }
    if (data.remove !== undefined) { state.steps.splice(Number(data.remove), 1); drawSteps(); saveDraft(); return; }
    if (data.slots) { $("#f-slots").value = data.slots; updateCost(); saveDraft(); return; }

    if (data.group) {
      if (data.group === state.group) return;
      $("#f-link").value = "";
      Object.assign(state, { group: data.group, platform: "", task: data.group === "referral" ? "Referral Link" : "" });
    } else if (data.platform) {
      if (data.platform === state.platform) return;
      Object.assign(state, { platform: data.platform, task: "" });
    } else if (data.task) state.task = data.task;
    else if (data.proof) state.proof = data.proof;
    else if (data.shots) state.shots = Number(data.shots);
    else return;

    const picker = button.closest("details");
    if (picker) picker.open = false;

    error.textContent = "";
    drawWants();
    drawChoices();
    saveDraft();
  });

  $("#f-step").addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addStep();
  });

  form.addEventListener("input", (event) => {
    const el = event.target;
    if (el.dataset.want !== undefined) {
      if (state.proof === "text") state.textWant = el.value;
      else state.wants[Number(el.dataset.want)] = el.value;
      const count = el.nextElementSibling;
      count.textContent = `${el.value.length}/${el.maxLength}`;
      count.classList.toggle("vtp-full", el.value.length >= el.maxLength);
    }
    updateCost();
    saveDraft();
  });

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

  Object.entries(saved?.fields || {}).forEach(([id, value]) => {
    const el = $(`#f-${id}`);
    if (el) el.value = value;
  });

  drawWants();
  drawSteps();
  drawChoices();

  // The balance loads in the background, so the form is usable straight away
  callServer(FN.getWallet, {})
    .then((data) => {
      if (!ctx.isCurrent() || !form.isConnected) return;
      balanceKobo = Number(data.balanceKobo);
      if (!Number.isFinite(balanceKobo)) balanceKobo = null;
      showBalance();
      updateCost();
      if (!preview.hidden && !$("#publish-task").disabled) showPreview();
    })
    .catch(() => { if (form.isConnected) showBalance(); /* the server still checks the money */ });
}
