const modules=[...document.querySelectorAll('.module-card')];
const checks=[...document.querySelectorAll('[data-module]')];
const storageKey='jlj-course-progress-preview-v1';
function updateProgress(){const done=checks.filter(c=>c.checked).length;document.getElementById('progressText').textContent=done+' / 10 completed';document.getElementById('progressBar').style.width=(done*10)+'%';modules.forEach((m,i)=>m.classList.toggle('is-complete',!!checks[i]?.checked));try{localStorage.setItem(storageKey,JSON.stringify(checks.map(c=>c.checked)));}catch(e){}}
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');checks.forEach((c,i)=>c.checked=!!saved[i]);}catch(e){}
modules.forEach(card=>{const btn=card.querySelector('.module-toggle'),body=card.querySelector('.module-body');btn.addEventListener('click',()=>{const open=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',String(open));body.hidden=!open;card.querySelector('.module-status').textContent=open?'CLOSE LESSON −':'OPEN LESSON +';});});
checks.forEach(c=>c.addEventListener('change',updateProgress));
document.getElementById('year').textContent=new Date().getFullYear();updateProgress();