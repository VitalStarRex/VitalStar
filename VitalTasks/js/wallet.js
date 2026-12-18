import {getBalance,formatNaira,showToast} from './app.js';
export function renderWallet(){
 const balance=getBalance();
 return `<div class="eyebrow">Your money</div><h1 class="page-heading">Wallet</h1><p class="subheading">Track your earnings and wallet activity.</p>
 <section class="wallet-hero" style="margin-top:19px"><div class="balance-label">Total balance</div><div class="balance-amount">${formatNaira(balance)}</div><div class="balance-meta"><div><span>Available balance</span><strong>${formatNaira(balance)}</strong></div><div><span>Pending balance</span><strong>₦0</strong></div></div></section>
 <div class="wallet-actions"><button class="wallet-action" data-wallet-action="withdraw"><span>↗</span>Withdraw</button><button class="wallet-action" data-wallet-action="history"><span>◷</span>History</button><button class="wallet-action" data-wallet-action="help"><span>?</span>Help</button></div>
 <div class="section-head"><h2 class="section-title">Recent activity</h2><span class="text-link">See all</span></div>
 <div class="panel"><div class="transaction"><div class="tx-icon">✦</div><div class="tx-info"><div class="tx-name">Task reward</div><div class="tx-date">Today · Completed task</div></div><div class="tx-amount positive">+₦500</div></div><div class="transaction"><div class="tx-icon">✦</div><div class="tx-info"><div class="tx-name">Survey reward</div><div class="tx-date">Yesterday · Completed task</div></div><div class="tx-amount positive">+₦350</div></div><div class="transaction"><div class="tx-icon">♜</div><div class="tx-info"><div class="tx-name">Reward redemption</div><div class="tx-date">12 Dec · Demo activity</div></div><div class="tx-amount negative">−₦200</div></div></div>
 <p class="muted-note" style="margin-top:14px">Demo wallet only. No real money is stored or transferred. Connect a secure payment provider and server-side ledger before enabling withdrawals.</p>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-wallet-action]');if(b){const a=b.dataset.walletAction;showToast(a==='withdraw'?'Withdrawals are disabled in this demo.':a==='history'?'Showing sample wallet activity.':'Wallet support is coming soon.');}});
