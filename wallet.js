import { auth, db } from "./firebase.js";
import {
  doc,
  onSnapshot,
  collection,
  query,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* =========================================
   NO RED: warnings and failures show in amber,
   money out shows in neutral colours
========================================= */

const noRed = document.createElement("style");
noRed.textContent = `
:root,body{--red:#f5c65b!important;--danger:#f5c65b!important;--error:#f5c65b!important;--bad:#f5c65b!important}
.tx-amount.negative{color:inherit!important}
.tx-ico.out{color:#48adff!important;background:rgba(72,173,255,.14)!important;border-color:rgba(72,173,255,.3)!important;box-shadow:none!important}
.pill.fail,.hint.bad{color:#f5c65b!important}
.pill.fail{background:rgba(245,198,91,.14)!important;border-color:rgba(245,198,91,.35)!important}
#amountWrap.invalid{border-color:#f5c65b!important;box-shadow:none!important}
#payBanner[data-type="error"]{color:inherit!important;background:#1d1a10!important;border-color:#f5c65b!important}
#payBanner[data-type="error"] #payBannerIcon{color:#161200!important;background:#f5c65b!important}
#statusDot[data-state="bad"]{background:#f5c65b!important;box-shadow:0 0 8px #f5c65b!important}
`;
document.head.appendChild(noRed);

/* =========================================
   VITALSTAR WALLET CONFIGURATION
========================================= */

const SUPABASE_FUNCTIONS_URL =
  "https://dianyuelopltzxpqhofb.supabase.co/functions/v1";

const SUPABASE_ANON_KEY =
  "sb_publishable_zhN5XgU9fBK13yIsoEOXhQ_pPTHWyyl";

const MIN_DEPOSIT = 100;
const MAX_DEPOSIT = 15000;

// After returning from Paystack we try to confirm the payment up to
// this many times, waiting a few seconds between tries.
const VERIFY_ATTEMPTS = 3;
const VERIFY_WAIT_MS = 4000;

const MASK_KEY = "vs_wallet_masked";

const $ = id => document.getElementById(id);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Short vibration on supported phones (small touch feedback)
const buzz = ms => {
  try { navigator.vibrate?.(ms); } catch { /* not supported */ }
};

const money = kobo =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2
  }).format(Number(kobo || 0) / 100);

const formatNaira = naira =>
  Number(naira).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

let currentUser = null;
let stopUserListener = null;
let stopTransactionsListener = null;
let busy = false;
let verifyingPayment = false;
let shownBalanceKobo = null;
let balanceAnimation = 0;
let lastFocused = null;
let bannerTimer = null;
let allTransactions = [];
let activeFilter = "all";

/* =========================================
   NOTIFICATIONS
========================================= */

function toast(message) {
  const el = $("toast");

  if (!el) {
    alert(message);
    return;
  }

  el.textContent = message;
  el.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    el.classList.remove("show");
  }, 4500);
}

/* =========================================
   CONFETTI (shown after a successful deposit)
========================================= */

function launchConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  const colors = [
    "#48adff", "#53e4ef", "#a078ff",
    "#f5c65b", "#45d6a0", "#8fd0ff"
  ];

  const pieces = Array.from({ length: 110 }, () => ({
    x: width / 2 + (Math.random() - 0.5) * 80,
    y: height * 0.35,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 11 - 4,
    size: 5 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.35
  }));

  const start = performance.now();
  const duration = 2600;

  function frame(now) {
    const t = now - start;

    ctx.clearRect(0, 0, width, height);

    pieces.forEach(p => {
      p.vy += 0.28;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - t / duration);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
      ctx.restore();
    });

    if (t < duration) {
      requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  }

  requestAnimationFrame(frame);
}

/* =========================================
   PAYMENT STATUS BANNER
   types: info | success | error | warn
========================================= */

function showBanner(type, title, text, showRetry = false) {
  const banner = $("payBanner");
  const icon = $("payBannerIcon");

  clearTimeout(bannerTimer);

  banner.dataset.type = type;
  $("payBannerTitle").textContent = title;
  $("payBannerText").textContent = text;
  $("retryVerify").hidden = !showRetry;

  icon.textContent = "";

  if (type === "info") {
    const spinner = document.createElement("div");
    spinner.className = "spin";
    icon.appendChild(spinner);
  } else {
    icon.textContent = {
      success: "✓",
      error: "!",
      warn: "!"
    }[type] || "i";
  }

  banner.hidden = false;

  // A success message hides itself after a while.
  if (type === "success") {
    bannerTimer = setTimeout(hideBanner, 12000);
  }
}

function hideBanner() {
  clearTimeout(bannerTimer);
  $("payBanner").hidden = true;
}

/* =========================================
   HIDE / SHOW BALANCE
========================================= */

function applyMask(masked) {
  document.body.classList.toggle("masked", masked);

  const btn = $("toggleBalance");
  btn.setAttribute("aria-pressed", String(masked));
  btn.setAttribute(
    "aria-label",
    masked ? "Show balance" : "Hide balance"
  );
}

function loadMask() {
  try {
    return localStorage.getItem(MASK_KEY) === "1";
  } catch {
    return false;
  }
}

$("toggleBalance").addEventListener("click", () => {
  const masked = !document.body.classList.contains("masked");

  applyMask(masked);
  buzz(10);

  try {
    localStorage.setItem(MASK_KEY, masked ? "1" : "0");
  } catch {
    /* storage not available: the choice just is not remembered */
  }
});

applyMask(loadMask());

/* =========================================
   DEPOSIT SHEET
========================================= */

function openDeposit() {
  lastFocused = document.activeElement;

  $("depositModal").classList.add("open");
  document.body.style.overflow = "hidden";

  updateAmountHint();
  buzz(10);

  setTimeout(() => $("depositAmount").focus(), 150);
}

function closeDeposit() {
  $("depositModal").classList.remove("open");
  document.body.style.overflow = "";

  lastFocused?.focus?.();
}

function highlightQuickAmount() {
  const value = $("depositAmount").value;

  document.querySelectorAll("[data-amount]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.amount === value);
  });
}

// Live message under the amount box
function updateAmountHint() {
  const raw = $("depositAmount").value;
  const hint = $("amountHint");
  const wrap = $("amountWrap");

  wrap.classList.remove("invalid");
  hint.classList.remove("bad", "good");

  if (raw === "") {
    hint.textContent = "Minimum ₦100 · Maximum ₦15,000";
    return;
  }

  const n = Number(raw);

  if (!Number.isInteger(n)) {
    wrap.classList.add("invalid");
    hint.classList.add("bad");
    hint.textContent = "Enter a whole-naira amount";
  } else if (n < MIN_DEPOSIT) {
    wrap.classList.add("invalid");
    hint.classList.add("bad");
    hint.textContent = "Minimum deposit is ₦100";
  } else if (n > MAX_DEPOSIT) {
    wrap.classList.add("invalid");
    hint.classList.add("bad");
    hint.textContent = "Maximum deposit is ₦15,000";
  } else {
    hint.classList.add("good");
    hint.textContent = `You are adding ${money(n * 100)} to your wallet`;
  }
}

// Swipe the sheet down by its handle to close it
(function setupSheetDrag() {
  const handle = $("sheetHandle");
  const sheet = $("depositSheet");

  let startY = null;

  handle.addEventListener("touchstart", e => {
    startY = e.touches[0].clientY;
    sheet.style.transition = "none";
  }, { passive: true });

  handle.addEventListener("touchmove", e => {
    if (startY === null) return;

    const dy = Math.max(0, e.touches[0].clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
  }, { passive: true });

  handle.addEventListener("touchend", e => {
    if (startY === null) return;

    const dy = e.changedTouches[0].clientY - startY;

    startY = null;
    sheet.style.transition = "";
    sheet.style.transform = "";

    if (dy > 100) closeDeposit();
  });
})();

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

/* =========================================
   WALLET STATUS
========================================= */

function setStatus(text, state) {
  $("statusText").textContent = text;
  $("statusDot").dataset.state = state;
}

/* =========================================
   BALANCE DISPLAY
========================================= */

// Shows a message (for example "Sign in") instead of a number.
function setBalanceMessage(message) {
  balanceAnimation++;
  shownBalanceKobo = null;

  $("amountBox").classList.remove("loading");
  $("currencySign").hidden = true;
  $("balance").textContent = message;
}

// Shows the balance and counts smoothly up or down to it.
function setBalance(kobo) {
  const el = $("balance");
  const target = kobo / 100;
  const from = shownBalanceKobo === null
    ? target
    : shownBalanceKobo / 100;

  const thisAnimation = ++balanceAnimation;

  shownBalanceKobo = kobo;

  $("amountBox").classList.remove("loading");
  $("currencySign").hidden = false;

  if (from === target) {
    el.textContent = formatNaira(target);
    return;
  }

  const startTime = performance.now();
  const duration = 800;

  function step(now) {
    if (thisAnimation !== balanceAnimation) return;

    const t = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);

    el.textContent = formatNaira(from + (target - from) * eased);

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = formatNaira(target);
    }
  }

  requestAnimationFrame(step);
}

/* =========================================
   TRANSACTION HISTORY
========================================= */

function showTransactionsError(message) {
  $("history").innerHTML =
    `<div class="empty">${escapeHtml(message)}</div>`;
}

// "Today, 8:37 PM" / "Yesterday, 8:35 PM" / "20 Dec 2026, 8:35 PM"
function formatDate(date) {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const time = date.toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit"
  });

  if (date.toDateString() === now.toDateString()) {
    return `Today, ${time}`;
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday, ${time}`;
  }

  const day = date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  return `${day}, ${time}`;
}

function statusClass(status) {
  const s = String(status || "").toLowerCase();

  if (["success", "completed", "paid", "credited", "recorded"].includes(s)) {
    return "ok";
  }

  if (["pending", "processing"].includes(s)) return "pending";

  if (["failed", "rejected", "cancelled", "reversed"].includes(s)) {
    return "fail";
  }

  return "neutral";
}

function capitalize(text) {
  const t = String(text || "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function renderTransactions(snapshot) {
  allTransactions = snapshot.docs.map(item => {
    const d = item.data();

    const amountKobo = Number(
      d.amountKobo ??
      (Number(d.amountNaira ?? d.amount ?? 0) * 100)
    );

    const direction = String(d.direction || "").toLowerCase();
    const type = String(d.type || "").toLowerCase();

    // Received gifts are money in; "Gift: ..." (sent) stays money out
    const giftReceived =
      type === "gift_received" ||
      /^gift received\b/i.test(d.description || d.title || "");

    const incoming =
      giftReceived ||
      direction === "credit" ||
      ["deposit", "task_earning", "earning", "credit"].includes(type);

    return {
      id: item.id,
      type,
      incoming,
      amountKobo: Math.abs(amountKobo),
      status: d.status || "recorded",
      date: d.createdAt?.toDate
        ? formatDate(d.createdAt.toDate())
        : "Recently",
      label:
        d.description ||
        d.title ||
        type.replaceAll("_", " ") ||
        "Wallet transaction"
    };
  });

  renderHistory();
}

function renderHistory() {
  const box = $("history");

  // Signed out: keep the "Please log in" message on screen
  if (!currentUser) return;

  if (!allTransactions.length) {
    box.innerHTML =
      '<div class="empty">No transactions yet.<b>Your deposits and task earnings will appear here.</b></div>';
    return;
  }

  const list = allTransactions.filter(t =>
    activeFilter === "all" ||
    (activeFilter === "in" ? t.incoming : !t.incoming)
  );

  if (!list.length) {
    box.innerHTML = `<div class="empty">No ${
      activeFilter === "in" ? "money in" : "money out"
    } transactions yet.</div>`;
    return;
  }

  box.innerHTML = list.map((t, i) => {
    const icon =
      ["task_earning", "earning"].includes(t.type) ? "★" :
      t.incoming ? "↓" : "↑";

    return `
      <div class="tx" style="--i:${i}">
        <div class="tx-ico ${t.incoming ? "in" : "out"}">${icon}</div>

        <div class="tx-main">
          <div class="tx-title">${escapeHtml(t.label)}</div>
          <div class="tx-meta">
            <span>${escapeHtml(t.date)}</span>
            <span class="pill ${statusClass(t.status)}">
              ${escapeHtml(capitalize(t.status))}
            </span>
          </div>
        </div>

        <div class="tx-amount sensitive ${t.incoming ? "positive" : "negative"}">
          ${t.incoming ? "+" : "-"}${money(t.amountKobo)}
        </div>
      </div>
    `;
  }).join("");
}

$("filters").addEventListener("click", e => {
  const chip = e.target.closest("[data-filter]");

  if (!chip) return;

  activeFilter = chip.dataset.filter;

  document.querySelectorAll("[data-filter]").forEach(c => {
    c.classList.toggle("active", c === chip);
  });

  buzz(8);
  renderHistory();
});

/* =========================================
   FIRESTORE WALLET LISTENERS
========================================= */

function attachUserData(user) {
  stopUserListener?.();
  stopTransactionsListener?.();

  const userRef = doc(db, "users", user.uid);

  stopUserListener = onSnapshot(userRef, snap => {
    if (!snap.exists()) {
      setBalanceMessage("Unavailable");
      $("walletStatus").textContent = "Wallet profile not found.";
      setStatus("Unavailable", "bad");
      return;
    }

    const data = snap.data();

    const balanceKobo = Number(
      data.walletBalanceKobo ??
      (Number(data.walletBalance || 0) * 100)
    );

    const earnedKobo = Number(
      data.totalEarnedKobo ??
      (Number(data.totalEarned || 0) * 100)
    );

    const withdrawnKobo = Number(
      data.totalWithdrawnKobo ??
      (Number(data.totalWithdrawn || 0) * 100)
    );

    setBalance(balanceKobo);

    $("earned").textContent = money(earnedKobo);
    $("withdrawn").textContent = money(withdrawnKobo);

    $("walletStatus").textContent = "Live wallet balance";
    setStatus("Active", "ok");

  }, error => {
    console.error("Wallet listener:", error);

    setBalanceMessage("Unavailable");
    $("walletStatus").textContent = "Could not load wallet balance.";
    setStatus("Connection issue", "bad");
  });

  const txQuery = query(
    collection(db, "users", user.uid, "transactions"),
    orderBy("createdAt", "desc"),
    limit(20)
  );

  stopTransactionsListener = onSnapshot(
    txQuery,
    renderTransactions,
    error => {
      console.error("Transaction listener:", error);

      showTransactionsError(
        "Transaction history is not available yet."
      );
    }
  );
}

/* =========================================
   SUPABASE CONFIGURATION CHECK
========================================= */

function checkSupabaseConfig() {
  if (
    !SUPABASE_FUNCTIONS_URL.startsWith(
      "https://dianyuelopltzxpqhofb.supabase.co/"
    ) ||
    !SUPABASE_ANON_KEY.startsWith("sb_publishable_")
  ) {
    throw new Error("Supabase configuration is invalid.");
  }
}

/* =========================================
   SUPABASE REQUEST WITH TIMEOUT
========================================= */

async function supabaseRequest(functionName, body) {
  if (!currentUser) {
    throw new Error("Please log in again.");
  }

  checkSupabaseConfig();

  const idToken = await currentUser.getIdToken();
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 20000);

  try {
    const response = await fetch(
      `${SUPABASE_FUNCTIONS_URL}/${functionName}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          "X-Firebase-ID-Token": idToken
        },
        body: JSON.stringify(body),
        signal: controller.signal
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        `Server error: HTTP ${response.status}`
      );
    }

    return data;

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "The server took too long to respond. Check your network and try again."
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

/* =========================================
   CREATE PAYSTACK DEPOSIT
========================================= */

async function callCreateDeposit(amountNaira) {
  const data = await supabaseRequest(
    "create-deposit",
    {
      amountNaira,
      currency: "NGN"
    }
  );

  const checkoutUrl =
    data.authorization_url ||
    data.checkoutUrl ||
    data.data?.authorization_url;

  if (
    !checkoutUrl ||
    !/^https:\/\/checkout\.paystack\.com\//i.test(checkoutUrl)
  ) {
    throw new Error(
      "The deposit service did not return a valid Paystack checkout URL."
    );
  }

  window.location.assign(checkoutUrl);
}

/* =========================================
   VERIFY PAYSTACK PAYMENT
========================================= */

// Removes ?reference=... from the address bar so a refresh
// does not verify the same payment again.
function cleanUrl() {
  window.history.replaceState(
    {},
    document.title,
    window.location.pathname + window.location.hash
  );
}

async function verifyReturnedPayment() {
  if (verifyingPayment || !currentUser) return;

  const params = new URLSearchParams(window.location.search);

  const reference =
    params.get("reference") ||
    params.get("trxref");

  const paymentStatus = params.get("payment");

  if (!reference) {
    if (paymentStatus === "success") {
      showBanner(
        "warn",
        "Payment return detected",
        "We could not find your payment reference. If you were charged, your wallet will be credited automatically within a minute. If it is not, contact support before trying again."
      );
    }
    return;
  }

  verifyingPayment = true;

  showBanner(
    "info",
    "Confirming your payment…",
    "Please wait while we confirm your payment with Paystack."
  );

  let lastError = "";

  try {
    for (let attempt = 1; attempt <= VERIFY_ATTEMPTS; attempt++) {
      try {
        const result = await supabaseRequest(
          "verify-deposit",
          { reference }
        );

        // Payment confirmed and wallet credited
        if (result.success && result.status === "success") {
          cleanUrl();

          showBanner(
            "success",
            "Deposit successful",
            result.amountKobo
              ? `${money(result.amountKobo)} has been added to your wallet.`
              : "Your wallet has been credited."
          );

          launchConfetti();
          buzz([20, 40, 20]);

          return;
        }

        lastError =
          result.error ||
          "Payment verification is incomplete.";

        // Final answers from Paystack: no point trying again
        if (["failed", "abandoned", "reversed"].includes(result.status)) {
          cleanUrl();

          showBanner(
            "error",
            "Payment not completed",
            result.status === "reversed"
              ? "This payment was reversed. Check your bank statement for the refund, and contact support if you do not see it."
              : lastError + " You have not been charged for an incomplete payment.",
            false
          );

          return;
        }

      } catch (error) {
        console.error("Payment verification:", error);

        lastError =
          error.message ||
          "Could not verify payment.";
      }

      if (attempt < VERIFY_ATTEMPTS) {
        await sleep(VERIFY_WAIT_MS);
      }
    }

    // Still not confirmed after all attempts
    showBanner(
      "error",
      "We could not confirm your payment yet",
      `${lastError} If you already paid, your wallet will be credited automatically within a minute. You can also try again.`,
      true
    );

  } finally {
    verifyingPayment = false;
  }
}

/* =========================================
   BUTTON EVENTS
========================================= */

$("depositBtn").addEventListener("click", openDeposit);

$("closeModal").addEventListener("click", closeDeposit);

$("depositModal").addEventListener("click", e => {
  if (e.target === $("depositModal")) {
    closeDeposit();
  }
});

document.addEventListener("keydown", e => {
  if (
    e.key === "Escape" &&
    $("depositModal").classList.contains("open")
  ) {
    closeDeposit();
  }
});

document.querySelectorAll("[data-amount]").forEach(btn => {
  btn.addEventListener("click", () => {
    $("depositAmount").value = btn.dataset.amount;
    highlightQuickAmount();
    updateAmountHint();
    buzz(8);
  });
});

$("depositAmount").addEventListener("input", () => {
  highlightQuickAmount();
  updateAmountHint();
});

$("depositAmount").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    $("continueDeposit").click();
  }
});

$("closeBanner").addEventListener("click", hideBanner);

$("retryVerify").addEventListener("click", verifyReturnedPayment);

$("continueDeposit").addEventListener(
  "click",
  async () => {
    if (busy) return;

    const amount = Number($("depositAmount").value);

    if (
      !Number.isSafeInteger(amount) ||
      amount < MIN_DEPOSIT ||
      amount > MAX_DEPOSIT
    ) {
      updateAmountHint();
      buzz(40);

      toast(
        "Enter a whole-number amount between ₦100 and ₦15,000."
      );
      return;
    }

    busy = true;

    const btn = $("continueDeposit");
    btn.disabled = true;
    btn.textContent = "Preparing secure checkout…";

    try {
      await callCreateDeposit(amount);

    } catch (error) {
      console.error("Deposit error:", error);

      toast(
        error.message ||
        "Unable to start deposit. Please try again."
      );

      busy = false;
      btn.disabled = false;
      btn.textContent = "Continue to Paystack";
    }

    // When the deposit starts successfully the browser is already
    // moving to Paystack, so the button stays disabled on purpose.
    // This also stops accidental double taps.
  }
);

// If the user comes back using the browser's Back button, the page
// may be restored from memory with the button still disabled.
window.addEventListener("pageshow", event => {
  if (event.persisted) {
    busy = false;

    const btn = $("continueDeposit");
    btn.disabled = false;
    btn.textContent = "Continue to Paystack";
  }
});

/* =========================================
   WITHDRAW BUTTON
========================================= */

$("withdrawBtn").addEventListener("click", () => {
  buzz(10);

  toast(
    "Withdrawals are coming soon. Deposits are available now."
  );
});

/* =========================================
   BACK BUTTON
========================================= */

$("backBtn").addEventListener("click", () => {
  if (history.length > 1) {
    history.back();
  } else {
    location.href = "index.html";
  }
});

/* =========================================
   VISUAL EXTRAS
========================================= */

// Ripple effect on buttons marked with the "ripple" class
document.addEventListener("pointerdown", e => {
  const el = e.target.closest(".ripple");

  if (!el || el.disabled) return;

  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);

  const wave = document.createElement("span");
  wave.className = "ripple-wave";
  wave.style.width = wave.style.height = `${size}px`;
  wave.style.left = `${e.clientX - rect.left - size / 2}px`;
  wave.style.top = `${e.clientY - rect.top - size / 2}px`;

  el.appendChild(wave);

  setTimeout(() => wave.remove(), 600);
});

// Top bar gets a frosted background once you scroll
window.addEventListener("scroll", () => {
  $("topBar").classList.toggle("scrolled", window.scrollY > 8);
}, { passive: true });

/* =========================================
   FIREBASE AUTHENTICATION
========================================= */

auth.onAuthStateChanged(async user => {
  currentUser = user;

  if (!user) {
    stopUserListener?.();
    stopTransactionsListener?.();

    hideBanner();

    // Remove the previous user's data from the page and from memory
    allTransactions = [];
    $("earned").textContent = money(0);
    $("withdrawn").textContent = money(0);

    setBalanceMessage("Sign in");
    $("walletStatus").textContent =
      "Please log in to view your wallet.";
    setStatus("Not signed in", "warn");

    $("history").innerHTML =
      '<div class="empty">Please <b>log in</b> to view your wallet transactions.</div>';

    return;
  }

  attachUserData(user);

  await verifyReturnedPayment();
});