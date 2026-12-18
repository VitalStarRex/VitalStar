import {getBalance,formatNaira} from './app.js';
export function renderHome(){
 const balance=getBalance();
 return `
 <div class="welcome-row"><div><div class="eyebrow">Your workspace</div><h1 class="page-heading">Good evening, Star 👋</h1><p class="subheading">A little progress adds up. Keep going.</p></div><span class="date-chip">● ACTIVE</span></div>
 <section class="balance-card"><div class="balance-label">Total wallet balance</div><div class="balance-amount">${formatNaira(balance)}</div><div class="balance-meta"><div><span>Available</span><strong>${formatNaira(balance)}</strong></div><div><span>Pending</span><strong>₦0</strong></div></div><div class="card-actions"><button class="btn btn-primary" data-tab="wallet">Open wallet ↗</button><button class="btn btn-glass" data-tab="earn">Earn more</button></div></section>
 <div class="section-head"><h2 class="section-title">Quick actions</h2></div>
 <div class="quick-grid"><button class="quick-action" data-tab="earn"><span>✦</span>Find tasks</button><button class="quick-action" data-tab="wallet"><span>▣</span>Withdraw</button><button class="quick-action" data-tab="rewards"><span>♜</span>Rewards</button><button class="quick-action" data-tab="profile"><span>◎</span>My profile</button></div>
 <div class="section-head"><h2 class="section-title">Today’s overview</h2><button class="text-link" data-tab="earn">View tasks →</button></div>
 <div class="stats-grid"><div class="stat-card"><div class="stat-top">Tasks completed <span class="stat-icon">✓</span></div><div class="stat-value">8</div><div class="stat-note">You’re building momentum</div></div><div class="stat-card"><div class="stat-top">Earned this week <span class="stat-icon">↗</span></div><div class="stat-value">₦4,250</div><div class="stat-note">Across 8 completed tasks</div></div></div>
 <div class="section-head"><h2 class="section-title">Daily goal</h2><span class="pill">On track</span></div>
 <div class="panel"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700"><span>Complete 5 tasks today</span><span>3 / 5</span></div><div class="progress-track"><div class="progress-fill" style="width:60%"></div></div><div class="progress-row"><span>2 more tasks to reach your goal</span><span>60%</span></div></div>
 <div class="section-head"><h2 class="section-title">Recommended tasks</h2><button class="text-link" data-tab="earn">See all →</button></div>
 <div class="task-list">
 <div class="task-card"><div class="task-symbol">📋</div><div class="task-info"><div class="task-name">Quick feedback survey</div><div class="task-desc">Answer a few questions · 3 min</div></div><div class="task-reward">₦350<small>Reward</small></div></div>
 <div class="task-card"><div class="task-symbol">📱</div><div class="task-info"><div class="task-name">App discovery</div><div class="task-desc">Explore a featured app · 5 min</div></div><div class="task-reward">₦500<small>Reward</small></div></div>
 </div>`;
}
