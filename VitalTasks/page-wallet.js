import { escapeHtml, formatNaira, timeAgo } from "./helpers.js";
import { FN, spinner, errorBox } from "./core.js";
import { callServer } from "./server.js";

/* =========================================
   VITALTASKS: WALLET
   The server answers with:
     { balanceKobo: 123400,
       transactions: [ { description, amountKobo, createdAt }, ... ] }
   "transactions" is optional.
========================================= */

const CSS = `
.vtw-balance{padding:22px 20px;border-radius:22px;background:linear-gradient(130deg,#1f8fd6,#6a4ee8 60%,#8b3fd1);box-shadow:0 18px 40px #5a4ae055;color:#fff}
.vtw-balance small{display:block;opacity:.85;font-size:13px}
.vtw-balance strong{display:block;font-size:38px;line-height:1.2;margin-top:4px;word-break:break-word}
.vtw-totals{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}
.vtw-total{padding:14px;border-radius:16px;background:#ffffff0c;border:1px solid #ffffff1c;min-width:0}
.vtw-total span{display:block;font-size:12px;color:var(--muted)}
.vtw-total strong{display:block;font-size:18px;margin-top:4px;word-break:break-word}
.vtw-history{padding:16px;border-radius:20px;background:#ffffff08;border:1px solid #ffffff1c}
.vtw-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #ffffff14}
.vtw-icon{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:18px;font-weight:800}
.vtw-in{color:var(--green);background:#22c55e22}
.vtw-out{color:var(--red);background:#ef444422}
.vtw-info{flex:1;min-width:0;word-break:break-word}
.vtw-info div+div{font-size:12px;color:var(--muted);margin-top:2px}
.vtw-amount{flex:none;font-weight:800}
.vtw-amount.vtw-in,.vtw-amount.vtw-out{background:none}
`;

if (!document.getElementById("vt-wallet-styles")) {
  const style = document.createElement("style");
  style.id = "vt-wallet-styles";
  style.textContent = CSS;
  document.head.appendChild(style);
}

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
  let moneyIn = 0;
  let moneyOut = 0;

  const history = rows
    .map((t) => {
      const amount = Number(t.amountKobo) || 0;
      const out = amount < 0;

      if (out) moneyOut += -amount;
      else moneyIn += amount;

      const kind = out ? "vtw-out" : "vtw-in";

      return `
        <div class="vtw-row">
          <span class="vtw-icon ${kind}" aria-hidden="true">${out ? "↑" : "↓"}</span>
          <div class="vtw-info">
            <div>${escapeHtml(t.description || "Transaction")}</div>
            <div>${escapeHtml(timeAgo(t.createdAt))}</div>
          </div>
          <span class="vtw-amount ${kind}">${out ? "−" : "+"}${escapeHtml(formatNaira(Math.abs(amount)))}</span>
        </div>`;
    })
    .join("");

  app.innerHTML = `
    <h1 class="vt-h1">Wallet</h1>

    <div class="vtw-balance">
      <small>Available balance</small>
      <strong>${escapeHtml(formatNaira(data.balanceKobo))}</strong>
    </div>

    <div class="vtw-totals">
      <div class="vtw-total"><span>Money in</span><strong style="color:var(--green)">${escapeHtml(formatNaira(moneyIn))}</strong></div>
      <div class="vtw-total"><span>Money out</span><strong style="color:var(--red)">${escapeHtml(formatNaira(moneyOut))}</strong></div>
    </div>

    <div class="vtw-history">
      <strong>History</strong>
      <div style="margin-top:8px">${history || `<p class="vt-muted">No transactions yet.</p>`}</div>
    </div>`;
}
