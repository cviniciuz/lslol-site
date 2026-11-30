(() => {
 const root=document.body, main=document.querySelector('main');
 if(!main)return;
 root.classList.add('graphics-motion');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const revealSelector='.reference-heading,.section-heading,.bracket-section-heading,.team-card,.champion-card,.tournament-tile,.participation-step,.partners-strip>div,.partners-strip>a,.spell-card,.prize';
 const loopSelector='.heading-rule,.path-wire,.tournament-tile';
 const seen=new WeakSet();
 function enter(el){el.classList.remove('mg-pending');el.classList.add('mg-enter');}
 const reveals='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){enter(entry.target);reveals.unobserve(entry.target);}
 },{threshold:.06,rootMargin:'0px 0px -20px 0px'}):null;
 const loops='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('mg-loop-off',!entry.isIntersecting);
 }):null;
 function register(scope){
  const nodes=[...(scope.matches?.(revealSelector)?[scope]:[]),...scope.querySelectorAll(revealSelector)];
  nodes.forEach(el=>{
   if(seen.has(el))return;seen.add(el);
   if(el.matches('.reference-heading,.section-heading,.bracket-section-heading'))el.classList.add('mg-heading');
   else el.classList.add('mg-item');
   const siblings=[...el.parentElement.children].filter(x=>x.matches(revealSelector));
   el.style.setProperty('--enter-delay',`${Math.min(siblings.indexOf(el),5)*65}ms`);
   if(reduced.matches||!reveals){enter(el);return;}
   el.classList.add('mg-pending');reveals.observe(el);
  });
  const animated=[...(scope.matches?.(loopSelector)?[scope]:[]),...scope.querySelectorAll(loopSelector)];
  animated.forEach(el=>loops?.observe(el));
 }
 register(main);
 const updates=new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)register(node);
 });
 updates.observe(main,{childList:true,subtree:true});
 main.addEventListener('focusin',ev=>{const el=ev.target.closest('.mg-pending');if(el){enter(el);reveals?.unobserve(el);}});
 reduced.addEventListener('change',()=>{if(reduced.matches)main.querySelectorAll('.mg-pending').forEach(el=>{enter(el);reveals?.unobserve(el);});});
 const progress=document.createElement('span');progress.className='mg-progress';progress.setAttribute('aria-hidden','true');document.querySelector('header')?.append(progress);
 let scheduled=false;
 function drawProgress(){scheduled=false;const range=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${range>0?Math.min(1,Math.max(0,scrollY/range)):0})`;}
 function scheduleProgress(){if(!scheduled){scheduled=true;requestAnimationFrame(drawProgress);}}
 addEventListener('scroll',scheduleProgress,{passive:true});addEventListener('resize',scheduleProgress,{passive:true});
 document.fonts?.ready.then(scheduleProgress);drawProgress();
})();
