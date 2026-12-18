import { renderHome } from './home.js';
import { renderEarn } from './earn.js';
import { renderWallet } from './wallet.js';
import { renderRewards } from './rewards.js';
import { renderProfile } from './profile.js';

const main = document.querySelector('#mainContent');
const renderers = {home:renderHome, earn:renderEarn, wallet:renderWallet, rewards:renderRewards, profile:renderProfile};
let currentTab = 'home';
let toastTimer;

export function showToast(message){
  const toast=document.querySelector('#toast');
  toast.textContent=message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);
}
export function getBalance(){return Number(localStorage.getItem('vt_balance') || 12500);}
export function setBalance(value){localStorage.setItem('vt_balance',String(Math.max(0,value)));}
export function formatNaira(value){return '₦'+Number(value).toLocaleString('en-NG');}
export function navigate(tab){
  if(!renderers[tab]) return;
  currentTab=tab;
  document.querySelectorAll('.nav-item').forEach(btn=>btn.classList.toggle('active',btn.dataset.tab===tab));
  main.innerHTML=renderers[tab]();
  main.dataset.currentTab=tab;
  window.scrollTo({top:0,behavior:'smooth'});
}
document.addEventListener('click',event=>{
  const tabButton=event.target.closest('[data-tab], [data-tab-link]');
  if(tabButton){event.preventDefault();navigate(tabButton.dataset.tab || tabButton.dataset.tabLink);}
});
document.querySelector('#notificationBtn').addEventListener('click',()=>showToast('You’re all caught up!'));
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-action]');
  if(!action)return;
  const type=action.dataset.action;
  if(type==='toast')showToast(action.dataset.message || 'This feature is coming soon.');
});
navigate('home');
