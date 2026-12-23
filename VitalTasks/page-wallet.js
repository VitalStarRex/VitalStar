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
.vtw-title{letter-spacing:-.4px}
.vtw-balance{position:relative;overflow:hidden;padding:24px 22px;border-radius:26px;background:linear-gradient(135deg,#0ea5e9,#5b5bf0 55%,#9333ea);border:1px solid #ffffff33;box-shadow:0 22px 48px #5a4ae066,inset 0 1px 0 #ffffff44;color:#fff}
.vtw-balance::before,.vtw-balance::after{content:"";position:absolute;border-radius:50%;background:#ffffff1a}
.vtw-balance::before{width:190px;height:190px;right:-60px;top:-80px}
.vtw-balance::after{width:120px;height:120px;right:40px;bottom:-85px}
.vtw-balance>*{position:relative;z-index:1}
.vtw-label{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;opacity:.9}
.vtw-label svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vtw-balance strong{display:block;font-size:42px;line-height:1.15;letter-spacing:-1px;margin-top:10px;word-break:break-word}
.vtw-history{margin-top:18px}
.vtw-history h2{font-size:16px;margin:0 4px 10px}
.vtw-row{display:flex;align-items:center;gap:12px;padding:13px 14px;margin-bottom:8px;border-radius:18px;background:linear-gradient(160deg,#ffffff10,#ffffff05);border:1px solid #ffffff18}
.vtw-icon{flex:none;width:42px;height:42px;border-radius:14px;display:grid;place-items:center;font-size:18px;font-weight:800}
.vtw-icon.vtw-in{color:var(--green);background:#45d6a022}
.vtw-icon.vtw-out{color:var(--blue);background:#48adff22}
.vtw-info{flex:1;min-width:0;word-break:break-word}
.vtw-info div{font-weight:600;font-size:14px}
.vtw-info div+div{font-weight:400;font-size:12px;color:var(--muted);margin-top:2px}
.vtw-amount{flex:none;font-weight:800}
.vtw-amount.vtw-in{color:var(--green)}
.vtw-empty{padding:34px 14px;text-align:center;border-radius:18px;border:1px dashed #ffffff26;color:var(--muted);font-size:14px}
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

  const history = rows
    .map((t) => {
      const amount = Number(t.amountKobo) || 0;
      const out = amount < 0;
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
    <h1 class="vt-h1 vtw-title">Wallet</h1>

    <div class="vtw-balance">
      <span class="vtw-label"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/></svg>Available balance</span>
      <strong>${escapeHtml(formatNaira(data.balanceKobo))}</strong>
    </div>

    <a class="vt-btn" style="display:block;text-align:center;text-decoration:none;margin-top:14px" href="https://vitalstar.web.app/wallet.html">Fund wallet</a>

    <div class="vtw-history">
      <h2>History</h2>
      ${history || `<div class="vtw-empty">No transactions yet.</div>`}
    </div>`;
}
