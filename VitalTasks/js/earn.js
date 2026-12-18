import {showToast} from './app.js';
const tasks=[
 {icon:'📋',name:'Quick feedback survey',desc:'Share your opinion · 3 min',reward:350,category:'Survey'},
 {icon:'📱',name:'App discovery',desc:'Explore a featured app · 5 min',reward:500,category:'Apps'},
 {icon:'🧠',name:'Knowledge check',desc:'Answer a short quiz · 4 min',reward:250,category:'Quiz'},
 {icon:'📝',name:'Product feedback',desc:'Give feedback on a product · 6 min',reward:450,category:'Survey'},
 {icon:'🔎',name:'Website review',desc:'Review a website experience · 5 min',reward:400,category:'Review'}
];
export function renderEarn(){
 return `<div class="eyebrow">Task marketplace</div><h1 class="page-heading">Find a task</h1><p class="subheading">Choose a task that fits your time and earn rewards.</p>
 <div class="section-head"><h2 class="section-title">Available tasks</h2><span class="pill">5 open</span></div>
 <div class="filter-row"><button class="filter-chip active" data-filter="All">All tasks</button><button class="filter-chip" data-filter="Survey">Surveys</button><button class="filter-chip" data-filter="Apps">Apps</button><button class="filter-chip" data-filter="Quiz">Quizzes</button><button class="filter-chip" data-filter="Review">Reviews</button></div>
 <div id="taskResults" class="task-list">${taskMarkup(tasks)}</div>
 <p class="muted-note" style="margin-top:15px">Task availability and rewards are examples for this demo. A live service should verify task completion on its server before crediting a wallet.</p>`;
}
function taskMarkup(list){return list.map((t,i)=>`<article class="task-card"><div class="task-symbol">${t.icon}</div><div class="task-info"><div class="task-name">${t.name}</div><div class="task-desc">${t.desc}</div></div><div><div class="task-reward">₦${t.reward.toLocaleString('en-NG')}<small>Reward</small></div><button class="text-link" data-start="${i}">View task</button></div></article>`).join('') || '<div class="empty-state">No tasks in this category right now.</div>';}
document.addEventListener('click',e=>{
 const filter=e.target.closest('[data-filter]');
 if(filter && document.querySelector('#taskResults')){
  document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===filter));
  const list=filter.dataset.filter==='All'?tasks:tasks.filter(t=>t.category===filter.dataset.filter);
  document.querySelector('#taskResults').innerHTML=taskMarkup(list);
 }
 const start=e.target.closest('[data-start]');
 if(start)showToast('Demo task preview — connect a verified task provider to begin.');
});
