const views=[...document.querySelectorAll('.view')];
const navButtons=[...document.querySelectorAll('[data-view]')];
function showView(name){
 const target=document.getElementById(name);
 if(!target)return;
 views.forEach(v=>v.classList.toggle('active',v===target));
 document.querySelectorAll('.nav-link,.mobile-dock button').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
 window.scrollTo({top:0,behavior:'smooth'});
}
navButtons.forEach(b=>b.addEventListener('click',e=>{e.preventDefault();showView(b.dataset.view)}));
document.getElementById('year').textContent=new Date().getFullYear();
const chatForm=document.getElementById('chatForm');
chatForm?.addEventListener('submit',e=>{
 e.preventDefault();
 const input=document.getElementById('chatInput');
 const status=document.getElementById('chatStatus');
 if(!input.value.trim()){status.textContent='Please type a short message first.';return;}
 status.textContent='This is only a preview. Your message has NOT been sent to JLJ. Secure chat will be activated after account and messaging services are launched.';
 input.value='';
});
document.getElementById('accountInfo')?.addEventListener('click',()=>{
 document.getElementById('accountStatus').textContent='Account creation is not active yet. Please do not enter or share passwords or personal documents on this preview.';
});
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
 window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
}