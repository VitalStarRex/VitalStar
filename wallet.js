import { auth, db } from "./firebase.js";
import {
  doc, onSnapshot, collection, query, orderBy, limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/*
 * REQUIRED CONFIGURATION:
 * Replace SUPABASE_FUNCTIONS_URL with:
 * https://YOUR_PROJECT_REF.supabase.co/functions/v1
 * Replace SUPABASE_ANON_KEY with your Supabase publishable/anon key.
 * These are public client settings, NOT your Paystack secret key.
 */
const SUPABASE_FUNCTIONS_URL = "https://YOUR_PROJECT_REF.supabase.co/functions/v1";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY";

const $ = (id) => document.getElementById(id);
const money = (value) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", minimumFractionDigits: 2
}).format(Number(value || 0));

let currentUser = null;
let stopUserListener = null;
let stopTransactionsListener = null;
let busy = false;

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3800);
}
function openDeposit() {
  $("depositModal").classList.add("open");
  $("depositAmount").focus();
}
function closeDeposit() { $("depositModal").classList.remove("open"); }
function showTransactionsError(message) {
  $("history").innerHTML = `<div class="empty">${escapeHtml(message)}</div>`;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);
}
function renderTransactions(snapshot) {
  if (snapshot.empty) {
    $("history").innerHTML = '<div class="empty">No transactions yet.<b>Your deposits and task earnings will appear here.</b></div>';
    return;
  }
  $("history").innerHTML = snapshot.docs.map((item) => {
    const d = item.data();
    const amount = Number(d.amountNaira ?? d.amount ?? 0);
    const incoming = ["deposit","task_earning","earning","credit"].includes(String(d.type || "").toLowerCase()) ||
      ["successful","success","completed"].includes(String(d.status || "").toLowerCase()) && amount >= 0;
    const date = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleString() : "Recently";
    const label = escapeHtml(d.description || d.title || (d.type ? String(d.type).replaceAll("_"," ") : "Wallet transaction"));
    return `<div class="tx"><div><div class="tx-title">${label}</div><div class="tx-meta">${escapeHtml(date)} · ${escapeHtml(d.status || "recorded")}</div></div><div class="tx-amount ${incoming ? "positive" : ""}">${incoming ? "+" : ""}${money(Math.abs(amount))}</div></div>`;
  }).join("");
}
function attachUserData(user) {
  stopUserListener?.(); stopTransactionsListener?.();
  const userRef = doc(db, "users", user.uid);
  stopUserListener = onSnapshot(userRef, (snap) => {
    if (!snap.exists()) {
      $("balance").textContent = "Unavailable";
      $("walletStatus").textContent = "Wallet profile not found.";
      $("statusText").textContent = "Unavailable";
      return;
    }
    const data = snap.data();
    // Canonical display field; backend must update this field after verified deposits.
    const balance = data.walletBalance ?? 0;
    $("balance").textContent = Number(balance).toLocaleString("en-NG", {minimumFractionDigits:2, maximumFractionDigits:2});
    $("earned").textContent = money(data.totalEarned ?? 0);
    $("withdrawn").textContent = money(data.totalWithdrawn ?? 0);
    $("walletStatus").textContent = "Live Firestore wallet";
    $("statusText").textContent = "Active";
  }, (error) => {
    console.error("Wallet profile listener:", error);
    $("balance").textContent = "Unavailable";
    $("walletStatus").textContent = "Could not load wallet balance.";
    $("statusText").textContent = "Connection issue";
  });

  // Expected path: users/{uid}/transactions, newest first.
  const txQuery = query(collection(db, "users", user.uid, "transactions"), orderBy("createdAt", "desc"), limit(20));
  stopTransactionsListener = onSnapshot(txQuery, renderTransactions, (error) => {
    console.error("Wallet transaction listener:", error);
    showTransactionsError("Transaction history is not available yet.");
  });
}
async function callCreateDeposit(amountNaira) {
  if (!currentUser) throw new Error("Please log in again.");
  if (SUPABASE_FUNCTIONS_URL.includes("YOUR_PROJECT_REF") || SUPABASE_ANON_KEY.startsWith("YOUR_")) {
    throw new Error("Supabase project URL and publishable key have not been configured in wallet.js.");
  }
  const idToken = await currentUser.getIdToken();
  const response = await fetch(`${SUPABASE_FUNCTIONS_URL}/create-deposit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
      "X-Firebase-ID-Token": idToken
    },
    body: JSON.stringify({ amountNaira, currency: "NGN" })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || `Deposit request failed (${response.status}).`);
  const checkoutUrl = data.authorization_url || data.checkoutUrl || data.data?.authorization_url;
  if (!checkoutUrl || !/^https:\/\/checkout\.paystack\.com\//i.test(checkoutUrl)) {
    throw new Error("The deposit service did not return a valid Paystack checkout URL.");
  }
  window.location.assign(checkoutUrl);
}
$("depositBtn").addEventListener("click", openDeposit);
$("closeModal").addEventListener("click", closeDeposit);
$("depositModal").addEventListener("click", e => { if (e.target === $("depositModal")) closeDeposit(); });
document.querySelectorAll("[data-amount]").forEach(btn => btn.addEventListener("click", () => {
  $("depositAmount").value = btn.dataset.amount;
}));
$("continueDeposit").addEventListener("click", async () => {
  if (busy) return;
  const amount = Number($("depositAmount").value);
  if (!Number.isSafeInteger(amount) || amount < 100 || amount > 10000000) {
    toast("Enter a whole-number amount between ₦100 and ₦10,000,000.");
    return;
  }
  busy = true;
  const btn = $("continueDeposit");
  btn.disabled = true;
  btn.textContent = "Preparing secure checkout…";
  try {
    await callCreateDeposit(amount);
  } catch (error) {
    console.error(error);
    toast(error.message || "Unable to start deposit. Please try again.");
  } finally {
    busy = false;
    btn.disabled = false;
    btn.textContent = "Continue to Paystack";
  }
});
$("withdrawBtn").addEventListener("click", () => toast("Withdrawals will be enabled after the deposit system is completed."));
$("backBtn").addEventListener("click", () => {
  if (history.length > 1) history.back();
  else location.href = "index.html";
});

auth.onAuthStateChanged((user) => {
  currentUser = user;
  if (!user) {
    stopUserListener?.(); stopTransactionsListener?.();
    $("balance").textContent = "Sign in";
    $("walletStatus").textContent = "Please log in to view your wallet.";
    $("statusText").textContent = "Not signed in";
    $("history").innerHTML = '<div class="empty">Please <b>log in</b> to view your wallet transactions.</div>';
    return;
  }
  attachUserData(user);
});
