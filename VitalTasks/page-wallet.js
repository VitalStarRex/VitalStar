import { escapeHtml, formatNaira, timeAgo } from "./helpers.js";
import { FN, spinner, errorBox, app } from "./core.js";
import { callServer } from "./server.js";

/* =========================================
   PAGE: wallet
========================================= */

/* =========================================
   VITALTASKS: WALLET
   Asks the server for the balance. Change FN.getWallet in api.js
   if your function has another name. It should answer with:
     { balanceKobo: 123400,
       transactions: [ { description, amountKobo, createdAt }, ... ] }
   "transactions" is optional.
========================================= */


export async function renderWallet(ctx) {
  const { app } = ctx;

  app.innerHTML = spinner("Loading wallet...");

  let data;

  try {
    data = await callServer(FN.getWallet, {});
  } catch (error) {
    if (ctx.isCurrent()) app.innerHTML = errorBox(error);
    return;
  }

  if (!ctx.isCurrent()) return;

  const rows = Array.isArray(data.transactions) ? data.transactions : [];

  const history = rows.length
    ? rows
        .map((t) => {
          const amount = Number(t.amountKobo) || 0;

          return `
            <div class="vt-row" style="padding:10px 0;border-top:1px solid var(--line)">
              <div>
                <div>${escapeHtml(t.description || "Transaction")}</div>
                <div class="vt-muted">${escapeHtml(timeAgo(t.createdAt))}</div>
              </div>
              <strong style="color:${amount < 0 ? "var(--red)" : "var(--green)"}">${escapeHtml(formatNaira(amount))}</strong>
            </div>`;
        })
        .join("")
    : `<p class="vt-muted">No transactions yet.</p>`;

  app.innerHTML = `
    <h1 class="vt-h1">Wallet</h1>

    <div class="vt-card">
      <div class="vt-muted">Available balance</div>
      <div class="vt-big">${escapeHtml(formatNaira(data.balanceKobo))}</div>
    </div>

    <div class="vt-card">
      <div class="vt-muted">Your user ID (an admin needs it to credit your wallet)</div>
      <div class="vt-pre" style="margin-top:6px;font-family:monospace;font-size:13px">${escapeHtml(ctx.user.uid)}</div>
    </div>

    <div class="vt-card">
      <strong>History</strong>
      <div style="margin-top:8px">${history}</div>
    </div>`;
}
