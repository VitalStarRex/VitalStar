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
  const [bg, mark] = ICONS[key] || ["#6a4ee8", String(name || "★").charAt(0).toUpperCase()];
  return `<span class="vtp-icon" style="background:${bg}" aria-hidden="true">${escapeHtml(mark)}</span>`;
}

const CSS = `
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
.vtp-money{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.vtp-money div{min-width:0;overflow-wrap:anywhere}
.vtp-money div+div{text-align:right}
.vtp-money span{display:block;font-size:12px;color:var(--muted)}
.vtp-money strong{font-size:19px}
.vtp-low{color:var(--red);font-size:13px;margin:8px 0 0}
.vtp-card{display:flex;gap:12px;align-items:center;padding:14px;border-radius:18px;border:1px solid #ffffff24;background:#ffffff0c;margin-bottom:14px}
.vtp-card .vtp-mid{flex:1;min-width:0;overflow-wrap:anywhere}
.vtp-card small{display:block;color:var(--muted);margin-top:3px}
.vtp-card .vt-reward{flex:none}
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
    `<button type="button" class="vt-chip" data-${kind}="${escapeHtml(value)}" aria-pressed="${on}">${escapeHtml(label)}</button>`;

  app.innerHTML = `
    <h1 class="vt-h1" id="post-heading">Create a task</h1>

    <form class="vt-card" id="post-form" novalidate>
      <label class="vt-label">Task category</label>
      <div class="vt-chips" id="f-groups"></div>

      <div id="platform-wrap">
        <label class="vt-label">Platform</label>
        <div class="vtp-tiles" id="f-platforms"></div>
      </div>

      <div id="task-wrap">
        <label class="vt-label">Task</label>
        <details class="vt-pick"><summary class="vt-input" id="s-task"></summary><div class="vt-chips" id="f-tasks"></div></details>
      </div>

      <div id="details-wrap">
        <div class="vtp-section">
          <h2>Task details</h2>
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

          <label class="vt-label" for="f-link" id="link-label">Task link</label>
          <input class="vt-input" id="f-link" type="url" inputmode="url" maxlength="300" placeholder="https://">
        </div>

        <div class="vtp-section">
          <h2>Workers and price</h2>
          <div data-custom>
            <label class="vt-label" for="f-reward">Price per worker (₦)</label>
            <input class="vt-input" id="f-reward" type="number" inputmode="numeric" step="1"
                   min="${CUSTOM_MIN_REWARD}" max="${RULES.MAX_REWARD_NAIRA}" placeholder="Minimum ₦${CUSTOM_MIN_REWARD}">
            <p class="vt-error" id="reward-error" hidden>Reward must be at least ₦${CUSTOM_MIN_REWARD}.</p>
          </div>
          <div class="vt-cost vt-row" id="reward-box"><span>Price per worker</span><strong class="vt-reward" id="reward-show"></strong></div>

          <label class="vt-label" for="f-slots">Workers needed (minimum ${MIN_WORKERS})</label>
          <input class="vt-input" id="f-slots" type="number" inputmode="numeric" step="1"
                 min="${MIN_WORKERS}" max="${RULES.MAX_SLOTS}" value="${MIN_WORKERS}">
          <div class="vtp-quick" id="f-quick"></div>
          <p class="vt-note" id="slots-total" aria-live="polite"></p>
        </div>

        <div class="vtp-section" data-custom>
          <h2>Proof</h2>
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
      .map(([key, g]) => chip("group", key, g.label, key === state.group)).join("");

    $("#f-platforms").innerHTML = Object.keys(group().platforms || {})
      .map((name) => `<button type="button" class="vtp-tile" data-platform="${escapeHtml(name)}" aria-pressed="${name === state.platform}">${platformIcon(name)}<span>${escapeHtml(name)}</span></button>`)
      .join("");

    $("#f-tasks").innerHTML = Object.entries(taskList())
      .map(([name, price]) => chip("task", name, `${name} · ${formatNaira(price * 100)}`, name === state.task)).join("");

    $("#f-proofs").innerHTML = ["screenshot", "text"]
      .map((key) => chip("proof", key, key === "text" ? "Text only" : "Screenshot", key === state.proof)).join("");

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

  function costRows(cost) {
    const balance = balanceKobo === null ? "Not available" : formatNaira(balanceKobo);
    return `<div class="vtp-money">
        <div><span>You pay</span><strong>${escapeHtml(formatNaira(cost.totalKobo))}</strong></div>
        <div><span>Wallet balance</span><strong>${escapeHtml(balance)}</strong></div>
      </div>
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

    const cost = postCost(each, $("#f-slots").value);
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
        <div class="vtp-card">
          ${platformIcon(draft.platform || group().label)}
          <div class="vtp-mid">
            <strong>${escapeHtml(draft.title)}</strong>
            <small>${escapeHtml(draft.platform || group().label)} · ${escapeHtml(String(draft.slots))} spots</small>
          </div>
          <strong class="vt-reward">${escapeHtml(formatNaira(Number(draft.rewardNaira) * 100))}</strong>
        </div>
        ${row("What to do", draft.instructions)}
        ${row("Task link", draft.link)}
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
      clearDraft();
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
      updateCost();
      if (!preview.hidden && !$("#publish-task").disabled) showPreview();
    })
    .catch(() => { /* shows "Not available"; the server still checks the money */ });
}
