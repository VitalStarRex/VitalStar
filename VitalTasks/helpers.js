/* =========================================
   VITALTASKS: SHARED HELPERS
   Used by every page in the VitalTasks/ folder.

   Fill in the 3 values marked PASTE_ in CONFIG
   below. They are public values (safe in website 
   code). Never put a secret key in this file.
========================================= */

import { auth, db } from "../firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export { auth, db };

/* =========================================
   CONFIG
========================================= */

export const CONFIG = {
  SUPABASE_FUNCTIONS_URL: "https://dianyuelopltzxpqhofb.supabase.co/functions/v1",

  // Copy this from wallet.js (the line that starts with sb_publishable_)
  SUPABASE_ANON_KEY: "PASTE_SUPABASE_ANON_KEY_HERE",

  // From the VitalTasks Cloudinary account (NOT the m0scmqqv one)
  CLOUDINARY_CLOUD_NAME: "PASTE_VITALTASKS_CLOUD_NAME_HERE",
  CLOUDINARY_UPLOAD_PRESET: "PASTE_UNSIGNED_UPLOAD_PRESET_HERE",

  REQUEST_TIMEOUT_MS: 20000,
  UPLOAD_TIMEOUT_MS: 60000,
};

// These match the rules inside the Supabase functions.
// The server always has the final say.
export const RULES = {
  MIN_REWARD_NAIRA: 20,
  MAX_REWARD_NAIRA: 5000,
  MIN_SLOTS: 1,
  MAX_SLOTS: 1000,
  FEE_PERCENT: 15,
  TITLE_MIN: 5,
  TITLE_MAX: 80,
  INSTRUCTIONS_MIN: 20,
  INSTRUCTIONS_MAX: 1000,
  NOTE_MAX: 200,
  REASON_MIN: 5,
  REASON_MAX: 300,
  APPEAL_MIN: 10,
  APPEAL_MAX: 300,
  MAX_PROOF_BYTES: 5 * 1024 * 1024,
};

const isSet = (value) =>
  typeof value === "string" && value.trim() !== "" && !value.startsWith("PASTE_");

/* =========================================
   SMALL HELPERS
========================================= */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Returns a clean https link, or "" if the link is missing or unsafe.
export function safeHttpsUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function isValidTaskId(id) {
  return /^T-[a-f0-9]{32}$/i.test(String(id || ""));
}

// One per form. Stops a double tap from charging twice.
export function newRequestId() {
  return crypto.randomUUID().replaceAll("-", "");
}

// Disables a button and changes its text while something is loading.
export function setBusy(button, busy, busyText = "Please wait...") {
  if (!button) return;

  if (busy) {
    if (button.dataset.label === undefined) {
      button.dataset.label = button.textContent;
    }
    button.disabled = true;
    button.textContent = busyText;
    button.setAttribute("aria-busy", "true");
  } else {
    button.disabled = false;
    if (button.dataset.label !== undefined) {
      button.textContent = button.dataset.label;
      delete button.dataset.label;
    }
    button.removeAttribute("aria-busy");
  }
}

// Turns any error into a short message a person can understand.
export function friendlyError(error) {
  const code = error && error.code;
  const message = (error && error.message) || "";

  if (code === "permission-denied") {
    return "You do not have access to this.";
  }

  if (code === "failed-precondition" && /index/i.test(message)) {
    return "This list needs a database index. Open the browser console and tap the link Firestore prints.";
  }

  if (code === "unavailable") {
    return "Cannot reach the database. Check your internet and try again.";
  }

  return message || "Something went wrong. Please try again.";
}

/* =========================================
   SIGN-IN AND ADMIN CHECK
========================================= */

// Resolves with the signed-in user, or null if nobody is signed in.
export function waitForUser() {
  return new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (user) => {
      stop();
      resolve(user);
    });
  });
}

// A person is an admin only if admins/{their uid} exists and they can read it.
export async function isAdmin(uid) {
  if (!uid) return false;

  try {
    const snap = await getDoc(doc(db, "admins", uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/* =========================================
   CALLING THE SUPABASE FUNCTIONS
========================================= */

function makeError(message, status = 0, stage = "") {
  const error = new Error(message);
  error.status = status;
  error.stage = stage;
  return error;
}

export async function supabaseRequest(functionName, body = {}) {
  if (!/^[a-z0-9-]+$/.test(functionName)) {
    throw makeError("Invalid function name.");
  }

  if (!isSet(CONFIG.SUPABASE_ANON_KEY)) {
    throw makeError("The app is not set up yet (missing Supabase key).");
  }

  const user = auth.currentUser;

  if (!user) {
    throw makeError("Please sign in first.", 401);
  }

  const url = `${CONFIG.SUPABASE_FUNCTIONS_URL}/${functionName}`;
  let forceRefresh = false;

  // A second try only happens when the login token was refused (401),
  // which means nothing was changed on the server.
  for (let attempt = 0; attempt < 2; attempt++) {
    const idToken = await user.getIdToken(forceRefresh);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

    let res;

    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": CONFIG.SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          "X-Firebase-ID-Token": idToken,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      if (error && error.name === "AbortError") {
        throw makeError(
          "This took too long. It may have gone through, so check before trying again."
        );
      }

      throw makeError("Cannot reach the server. Check your internet and try again.");
    } finally {
      clearTimeout(timer);
    }

    let data = {};

    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (res.status === 401 && attempt === 0) {
      forceRefresh = true;
      continue;
    }

    if (!res.ok || data.error) {
      throw makeError(
        data.error || `Something went wrong (error ${res.status}).`,
        res.status,
        data.stage || ""
      );
    }

    return data;
  }

  throw makeError("Please sign in again.", 401);
}

/* =========================================
   MONEY (everything is kobo, whole numbers)
========================================= */

export function formatNaira(kobo) {
  const total = Math.round(Number(kobo) || 0);
  const sign = total < 0 ? "-" : "";
  const abs = Math.abs(total);
  const naira = Math.floor(abs / 100);
  const rest = abs % 100;

  return (
    sign +
    "₦" +
    naira.toLocaleString("en-US") +
    (rest ? "." + String(rest).padStart(2, "0") : "")
  );
}

// Works out what a poster pays. The fee is exact because rewards are
// whole naira: fee per slot (kobo) = reward in naira x 15.
export function calcCost(rewardNaira, slots) {
  const reward = Number(rewardNaira);
  const people = Number(slots);

  const empty = {
    valid: false,
    error: "",
    rewardKobo: 0,
    feePerSlotKobo: 0,
    costPerSlotKobo: 0,
    totalRewardKobo: 0,
    totalFeeKobo: 0,
    totalKobo: 0,
  };

  if (
    !Number.isInteger(reward) ||
    reward < RULES.MIN_REWARD_NAIRA ||
    reward > RULES.MAX_REWARD_NAIRA
  ) {
    return {
      ...empty,
      error: `Reward must be a whole number from ${formatNaira(RULES.MIN_REWARD_NAIRA * 100)} to ${formatNaira(RULES.MAX_REWARD_NAIRA * 100)}.`,
    };
  }

  if (
    !Number.isInteger(people) ||
    people < RULES.MIN_SLOTS ||
    people > RULES.MAX_SLOTS
  ) {
    return {
      ...empty,
      error: `Number of people must be from ${RULES.MIN_SLOTS} to ${RULES.MAX_SLOTS.toLocaleString("en-US")}.`,
    };
  }

  const rewardKobo = reward * 100;
  const feePerSlotKobo = reward * RULES.FEE_PERCENT;
  const costPerSlotKobo = rewardKobo + feePerSlotKobo;

  return {
    valid: true,
    error: "",
    rewardKobo,
    feePerSlotKobo,
    costPerSlotKobo,
    totalRewardKobo: rewardKobo * people,
    totalFeeKobo: feePerSlotKobo * people,
    totalKobo: costPerSlotKobo * people,
  };
}

/* =========================================
   TASK FORM CHECK (the server checks again)
========================================= */

export const CATEGORIES = {
  social: "Social media",
  app: "App",
  survey: "Survey",
  review: "Review",
  other: "Other",
};

export function categoryLabel(key) {
  return CATEGORIES[key] || "Other";
}

// Returns { error, clean }. If error is "", use clean to call create-task.
export function validateTaskForm(fields) {
  const title = String(fields.title || "").trim();
  const instructions = String(fields.instructions || "").trim();
  const rawLink = String(fields.link || "").trim();
  const category = String(fields.category || "");

  if (title.length < RULES.TITLE_MIN || title.length > RULES.TITLE_MAX) {
    return {
      error: `Title must be ${RULES.TITLE_MIN} to ${RULES.TITLE_MAX} characters.`,
    };
  }

  if (
    instructions.length < RULES.INSTRUCTIONS_MIN ||
    instructions.length > RULES.INSTRUCTIONS_MAX
  ) {
    return {
      error: `Instructions must be ${RULES.INSTRUCTIONS_MIN} to ${RULES.INSTRUCTIONS_MAX} characters.`,
    };
  }

  let link = "";

  if (rawLink) {
    link = safeHttpsUrl(rawLink);

    if (!link) {
      return { error: "The link must start with https://" };
    }
  }

  if (!Object.prototype.hasOwnProperty.call(CATEGORIES, category)) {
    return { error: "Please choose a category." };
  }

  const cost = calcCost(fields.rewardNaira, fields.slots);

  if (!cost.valid) {
    return { error: cost.error };
  }

  return {
    error: "",
    clean: {
      title,
      instructions,
      link,
      category,
      rewardNaira: Number(fields.rewardNaira),
      slots: Number(fields.slots),
    },
  };
}

/* =========================================
   DATES AND COUNTDOWNS
========================================= */

// Accepts a Firestore Timestamp, a Date, a number or an ISO string.
export function toDate(value) {
  if (!value) return null;

  if (typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return "";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value) {
  const date = toDate(value);
  if (!date) return "";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 45) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatDateTime(date);
}

// For "auto-approves in ..." and "appeal ends in ..." labels.
export function timeLeft(value) {
  const date = toDate(value);

  if (!date) return { ms: 0, ended: true, text: "Ended" };

  const ms = date.getTime() - Date.now();

  if (ms <= 0) return { ms: 0, ended: true, text: "Ended" };

  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  let text;

  if (days > 0) text = `${days}d ${hours}h`;
  else if (hours > 0) text = `${hours}h ${minutes}m`;
  else if (totalMinutes > 0) text = `${totalMinutes}m`;
  else text = "Less than a minute";

  return { ms, ended: false, text };
}

/* =========================================
   STATUS BADGES
========================================= */

const TASK_STATUS = {
  pending_review: { label: "Waiting for admin", tone: "purple" },
  open: { label: "Live", tone: "green" },
  closed: { label: "Closed", tone: "gray" },
  rejected: { label: "Rejected by admin", tone: "red" },
  cancelled: { label: "Cancelled", tone: "gray" },
};

const SUBMISSION_STATUS = {
  pending: { label: "Waiting for poster", tone: "purple" },
  approved: { label: "Paid", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  appealed: { label: "Appeal sent", tone: "cyan" },
  rejected_final: { label: "Rejected (final)", tone: "red" },
};

const APPEAL_STATUS = {
  open: { label: "Open", tone: "purple" },
  upheld: { label: "Upheld", tone: "green" },
  denied: { label: "Denied", tone: "red" },
};

function badge(map, status) {
  const info = map[status] || { label: String(status || "Unknown"), tone: "gray" };

  return `<span class="vt-badge vt-${info.tone}">${escapeHtml(info.label)}</span>`;
}

export const taskStatusLabel = (s) => (TASK_STATUS[s] || { label: String(s || "") }).label;
export const submissionStatusLabel = (s) => (SUBMISSION_STATUS[s] || { label: String(s || "") }).label;

export const submissionBadge = (status) => badge(SUBMISSION_STATUS, status);
export const appealBadge = (status) => badge(APPEAL_STATUS, status);

export function slotsLeft(task) {
  return Math.max(0, Number(task.slots || 0) - Number(task.slotsTaken || 0));
}

// A live task with no slots left shows "Full" instead of "Live".
export function taskBadge(task) {
  if (task.status === "open" && slotsLeft(task) === 0) {
    return `<span class="vt-badge vt-cyan">Full</span>`;
  }

  return badge(TASK_STATUS, task.status);
}

/* =========================================
   PROOF SCREENSHOT UPLOAD (VitalTasks Cloudinary)
========================================= */

const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PROOF_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

// Returns an error message, or "" if the file is fine.
export function checkProofFile(file) {
  if (!file) return "Please choose a screenshot.";

  const typeOk = file.type
    ? PROOF_TYPES.includes(file.type)
    : PROOF_EXTENSIONS.test(file.name || "");

  if (!typeOk) return "Only JPG, PNG or WEBP pictures are allowed.";

  if (!file.size) return "That file is empty.";

  if (file.size > RULES.MAX_PROOF_BYTES) {
    return "The picture is too big. The limit is 5 MB.";
  }

  return "";
}

// Uploads to Cloudinary and returns the https link.
// onProgress is called with a number from 0 to 100.
export function uploadProof(file, onProgress) {
  return new Promise((resolve, reject) => {
    const problem = checkProofFile(file);

    if (problem) {
      reject(new Error(problem));
      return;
    }

    if (
      !isSet(CONFIG.CLOUDINARY_CLOUD_NAME) ||
      !isSet(CONFIG.CLOUDINARY_UPLOAD_PRESET)
    ) {
      reject(new Error("Screenshot upload is not set up yet."));
      return;
    }

    const cloud = CONFIG.CLOUDINARY_CLOUD_NAME.trim();
    const expectedStart = `https://res.cloudinary.com/${cloud}/`;

    const form = new FormData();
    form.append("file", file);
    form.append("upload_preset", CONFIG.CLOUDINARY_UPLOAD_PRESET.trim());

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloud}/image/upload`);
    xhr.timeout = CONFIG.UPLOAD_TIMEOUT_MS;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = {};

      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = {};
      }

      const link = String(data.secure_url || "");

      if (xhr.status >= 200 && xhr.status < 300 && link.startsWith(expectedStart)) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(link);
        return;
      }

      reject(
        new Error(
          (data.error && data.error.message) ||
            "The upload failed. Please try again."
        )
      );
    };

    xhr.onerror = () =>
      reject(new Error("Upload failed. Check your internet and try again."));

    xhr.ontimeout = () =>
      reject(new Error("The upload took too long. Try again on a better connection."));

    xhr.send(form);
  });
}

// A small, fast version of a proof picture for lists.
export function proofThumbUrl(url, width = 400) {
  const link = String(url || "");
  const marker = "/image/upload/";

  if (!link.startsWith("https://res.cloudinary.com/") || !link.includes(marker)) {
    return link;
  }

  const w = Math.max(50, Math.min(2000, Math.round(Number(width) || 400)));

  return link.replace(marker, `${marker}w_${w},q_auto,f_auto/`);
}

/* =========================================
   TOASTS AND BASE STYLES
   Added to the page automatically.
========================================= */

const BASE_CSS = `
.vt-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;line-height:1.2;white-space:nowrap;border:1px solid transparent}
.vt-badge::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.vt-blue{color:var(--blue,#48adff);background:rgba(72,173,255,.12);border-color:rgba(72,173,255,.3)}
.vt-cyan{color:var(--cyan,#53e4ef);background:rgba(83,228,239,.12);border-color:rgba(83,228,239,.3)}
.vt-purple{color:var(--purple,#a078ff);background:rgba(160,120,255,.12);border-color:rgba(160,120,255,.3)}
.vt-green{color:var(--green,#45d6a0);background:rgba(69,214,160,.12);border-color:rgba(69,214,160,.3)}
.vt-red{color:var(--red,#ff7188);background:rgba(255,113,136,.12);border-color:rgba(255,113,136,.3)}
.vt-gray{color:#a0aec8;background:rgba(160,174,200,.12);border-color:rgba(160,174,200,.28)}
.vt-toast-wrap{position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 14px;z-index:9999;pointer-events:none}
.vt-toast{max-width:420px;width:100%;padding:12px 16px;border-radius:14px;background:rgba(10,22,48,.96);color:#eaf2ff;border:1px solid rgba(72,173,255,.35);box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px;font-weight:600;line-height:1.4;animation:vt-toast-in .25s ease both}
.vt-toast.vt-success{border-color:rgba(69,214,160,.55)}
.vt-toast.vt-error{border-color:rgba(255,113,136,.6)}
.vt-toast.vt-out{opacity:0;transform:translateY(8px);transition:opacity .25s ease,transform .25s ease}
@keyframes vt-toast-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.vt-toast{animation:none}.vt-toast.vt-out{transition:none}}
`;

function injectBaseStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("vt-base-styles")) return;

  const style = document.createElement("style");
  style.id = "vt-base-styles";
  style.textContent = BASE_CSS;
  document.head.appendChild(style);
}

injectBaseStyles();

// type: "info" | "success" | "error"
export function showToast(message, type = "info", milliseconds = 3800) {
  if (typeof document === "undefined") return;

  let wrap = document.getElementById("vt-toast-wrap");

  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "vt-toast-wrap";
    wrap.className = "vt-toast-wrap";
    wrap.setAttribute("aria-live", "polite");
    document.body.appendChild(wrap);
  }

  const toast = document.createElement("div");
  toast.className = `vt-toast vt-${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  toast.textContent = String(message || "");
  wrap.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("vt-out");
    setTimeout(() => toast.remove(), 300);
  }, milliseconds);
}
