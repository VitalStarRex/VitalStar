import {showToast} from './app.js';
export function renderProfile(){return `<div class="eyebrow">Account settings</div><h1 class="page-heading">My profile</h1><p class="subheading">Manage your personal details and preferences.</p>
 <div class="profile-head" style="margin-top:19px"><div class="profile-avatar">VS</div><div><div class="profile-name">Vitalstar Member</div><div class="profile-tag">Member ID: VT-2048 · Basic account</div></div><span class="pill" style="margin-left:auto">Active</span></div>
 <div class="section-head"><h2 class="section-title">Account</h2></div><div class="panel profile-menu">
 <div class="menu-row" data-profile-action="personal"><span>♙</span>Personal information <span class="chevron">›</span></div>
 <div class="menu-row" data-profile-action="security"><span>♧</span>Security & privacy <span class="chevron">›</span></div>
 <div class="menu-row" data-profile-action="notifications"><span>♢</span>Notifications <span class="chevron">›</span></div>
 <div class="menu-row" data-profile-action="help"><span>?</span>Help & support <span class="chevron">›</span></div>
 <div class="menu-row" data-profile-action="about"><span>ⓘ</span>About VitalTasks <span class="chevron">›</span></div>
 </div><button class="btn btn-outline btn-block" style="margin-top:17px" data-profile-action="signout">Sign out</button>
 <p class="muted-note" style="text-align:center;margin-top:18px">VitalTasks demo · Version 1.0.0</p>`;}
document.addEventListener('click',e=>{const row=e.target.closest('[data-profile-action]');if(row)showToast(row.dataset.profileAction==='signout'?'Demo sign-out — no account session is connected.':`${row.textContent.trim()} settings are a demo preview.`);});
