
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
   VITALSTAR WALLET CONFIGURATION
========================================= */

const SUPABASE_FUNCTIONS_URL =
  "https://dianyuelopltzxpqhofb.supabase.co/functions/v1";

const SUPABASE_ANON_KEY =
  "sb_publishable_zhN5XgU9fBK13yIsoEOXhQ_pPTHWyyl";

const MIN_DEPOSIT = 100;
const MAX_DEPOSIT = 15000;

const $ = id => document.getElementById(id);

const money = kobo =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2
  }).format(Number(kobo || 0) / 100);

let currentUser = null;
let stopUserListener = null;
let stopTransactionsListener = null;
let busy = false;
let verifyingPayment = false;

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
   MODAL
========================================= */

function openDeposit() {
  $("depositModal").classList.add("open");
  $("depositAmount").focus();
}

function closeDeposit() {
  $("depositModal").classList.remove("open");
}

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
   TRANSACTION HISTORY
========================================= */

function showTransactionsError(message) {
  $("history").innerHTML =
    `<div class="empty">${escapeHtml(message)}</div>`;
}

function renderTransactions(snapshot) {
  if (snapshot.empty) {
    $("history").innerHTML =
      '<div class="empty">No transactions yet.<b>Your deposits and task earnings will appear here.</b></div>';
    return;
  }

  $("history").innerHTML = snapshot.docs.map(item => {
    const d = item.data();

    const amountKobo = Number(
      d.amountKobo ??
      (Number(d.amountNaira ?? d.amount ?? 0) * 100)
    );

    const direction = String(d.direction || "").toLowerCase();
    const type = String(d.type || "").toLowerCase();

    const incoming =
      direction === "credit" ||
      ["deposit", "task_earning", "earning", "credit"].includes(type);

    const date = d.createdAt?.toDate
      ? d.createdAt.toDate().toLocaleString()
      : "Recently";

    const label = escapeHtml(
      d.description ||
      d.title ||
      type.replaceAll("_", " ") ||
      "Wallet transaction"
    );

    return `
      <div class="tx">
        <div>
          <div class="tx-title">${label}</div>
          <div class="tx-meta">
            ${escapeHtml(date)} · ${escapeHtml(d.status || "recorded")}
          </div>
        </div>

        <div class="tx-amount ${incoming ? "positive" : "negative"}">
          ${incoming ? "+" : "-"}${money(Math.abs(amountKobo))}
        </div>
      </div>
    `;
  }).join("");
}

/* =========================================
   FIRESTORE WALLET LISTENERS
========================================= */

function attachUserData(user) {
  stopUserListener?.();
  stopTransactionsListener?.();

  const userRef = doc(db, "users", user.uid);

  stopUserListener = onSnapshot(userRef, snap => {
    if (!snap.exists()) {
      $("balance").textContent = "Unavailable";
      $("walletStatus").textContent =
        "Wallet profile not found.";
      $("statusText").textContent = "Unavailable";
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

    $("balance").textContent =
      (balanceKobo / 100).toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });

    $("earned").textContent = money(earnedKobo);
    $("withdrawn").textContent = money(withdrawnKobo);

    $("walletStatus").textContent =
      "Live Firestore wallet";

    $("statusText").textContent = "Active";

  }, error => {
    console.error("Wallet listener:", error);

    $("balance").textContent = "Unavailable";
    $("walletStatus").textContent =
      "Could not load wallet balance.";
    $("statusText").textContent = "Connection issue";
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
        `Supabase error: HTTP ${response.status}`
      );
    }

    return data;

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Supabase did not respond within 20 seconds. Check that create-deposit is deployed."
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

async function verifyReturnedPayment() {
  if (verifyingPayment || !currentUser) return;

  const params = new URLSearchParams(window.location.search);

  const reference =
    params.get("reference") ||
    params.get("trxref");

  const paymentStatus = params.get("payment");

  if (!reference) {
    if (paymentStatus === "success") {
      toast(
        "Payment return detected, but no reference was supplied. Contact support before retrying."
      );
    }
    return;
  }

  verifyingPayment = true;

  try {
    toast("Verifying your Paystack payment...");

    const result = await supabaseRequest(
      "verify-deposit",
      { reference }
    );

    if (result.success && result.status === "success") {
      toast("Deposit verified! Your wallet has been credited.");

      const cleanUrl =
        window.location.pathname +
        window.location.hash;

      window.history.replaceState(
        {},
        document.title,
        cleanUrl
      );

    } else {
      throw new Error(
        result.error ||
        "Payment verification is incomplete."
      );
    }

  } catch (error) {
    console.error("Payment verification:", error);

    toast(
      error.message ||
      "Could not verify payment. Please try again."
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

document.querySelectorAll("[data-amount]").forEach(btn => {
  btn.addEventListener("click", () => {
    $("depositAmount").value = btn.dataset.amount;
  });
});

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

    } finally {
      busy = false;
      btn.disabled = false;
      btn.textContent = "Continue to Paystack";
    }
  }
);

/* =========================================
   WITHDRAW BUTTON
========================================= */

$("withdrawBtn").addEventListener("click", () => {
  toast(
    "Withdrawals will be enabled after the deposit system is completed."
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
   FIREBASE AUTHENTICATION
========================================= */

auth.onAuthStateChanged(async user => {
  currentUser = user;

  if (!user) {
    stopUserListener?.();
    stopTransactionsListener?.();

    $("balance").textContent = "Sign in";
    $("walletStatus").textContent =
      "Please log in to view your wallet.";
    $("statusText").textContent = "Not signed in";

    $("history").innerHTML =
      '<div class="empty">Please <b>log in</b> to view your wallet transactions.</div>';

    return;
  }

  attachUserData(user);

  await verifyReturnedPayment();
});
