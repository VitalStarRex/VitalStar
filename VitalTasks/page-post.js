import { RULES, escapeHtml, formatNaira, friendlyError, newRequestId, safeHttpsUrl, setBusy, showToast, validateTaskForm } from "./helpers.js";
import { FN, POST_GROUPS, CUSTOM_MIN_REWARD, MIN_WORKERS, MAX_STEPS, MAX_SHOTS, EXTRA, app } from "./core.js";
import { postCost, callServer } from "./server.js";

/* =========================================
   PAGE: post
========================================= */

/* =========================================
   VITALTASKS: POST A TASK
   Shows the exact cost while the poster types. The server
   checks everything again and takes the money.
========================================= */


export async function renderPost(ctx) {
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
