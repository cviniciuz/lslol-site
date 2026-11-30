// Decorative motion only; no changes to credit or prediction behavior.
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}},{threshold:.08});
 document.querySelectorAll('.wallet,.prediction-prizes,#ranking,.rules').forEach(el=>{el.classList.add('reveal-ready');observer.observe(el);});
 document.addEventListener('visibilitychange',()=>{document.querySelector('.traira-mascot').style.animationPlayState=document.hidden?'paused':'running';});
}
const train=document.querySelector('.match-train'),pause=document.getElementById('train-pause');
pause.addEventListener('click',()=>{const paused=train.classList.toggle('is-paused');pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Retomar movimento dos confrontos':'Pausar movimento dos confrontos');pause.textContent=paused?'▶':'Ⅱ';});
document.addEventListener('visibilitychange',()=>train.classList.toggle('page-hidden',document.hidden));
