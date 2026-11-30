(()=>{
const motionRoot=document.body,hero=document.querySelector('.hero,.t-hero');if(!hero||!activeTournament?.image||activeTournament.format==='regional-v1')return;
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),finePointer=matchMedia('(hover:hover) and (pointer:fine)');let manualPaused=false;
hero.classList.add('motion-hero');hero.style.backgroundImage='none';
let copy=hero.querySelector('.hero-content');if(!copy){copy=document.createElement('div');[...hero.children].forEach(x=>copy.append(x));hero.append(copy);}copy.classList.add('motion-copy');
const symbolA='<svg viewBox="0 0 40 40"><path d="M20 4 35 20 20 36 5 20Z"/><path d="M20 12 28 20 20 28 12 20Z"/><path d="M20 4v8m15 8h-7M20 36v-8M5 20h7"/></svg>';
const symbolB='<svg viewBox="0 0 40 40"><path d="m9 30 20-20 3-3 1 6-20 20Z"/><path d="m8 21 11 11M4 35l6-6m15-4 8 8M26 10l7 7"/></svg>';
const symbolC='<svg viewBox="0 0 40 40"><path d="m20 5 13 8v14l-13 8-13-8V13Z"/><path d="m7 13 13 8 13-8M20 21v14"/><circle cx="15" cy="15" r="1"/><circle cx="25" cy="27" r="1"/></svg>';
const art=document.createElement('div');art.className='motion-art';art.setAttribute('aria-hidden','true');
art.innerHTML=`<div class="motion-art-glow"></div><div class="motion-orbit"></div><div class="motion-orbit orbit-two"></div><svg class="motion-trails" viewBox="0 0 400 470"><path d="M8 260C30 10 380 20 390 190S55 430 15 260"/><path d="M20 350C-15 200 185 20 340 82S410 400 150 435"/></svg><div class="motion-portrait"><div class="motion-tilt"><div class="motion-poster-frame"><img class="motion-poster" alt="" src="${activeTournament.image}" loading="eager" decoding="async"><div class="poster-sweep"></div><div class="poster-corners"></div></div><span class="art-caption">${activeTournament.title} / LSLOL</span></div></div><div class="motion-card card-a">${symbolA}</div><div class="motion-card card-b">${symbolB}</div><div class="motion-card card-c">${symbolC}</div>`;hero.append(art);
if(activeTournament.game?.includes('ARAM')){
 art.classList.add('deck-art');hero.classList.add('deck-hero');
 const flow=document.createElement('div');flow.className='deck-flow';
 for(let i=0;i<6;i++){
  const card=document.createElement('div');card.className='stream-card'+(i%3===1?' red-card':'');
  card.style.setProperty('--card-delay',`${-i*3}s`);
  card.innerHTML='<span class="stream-corner">LS</span><img src="assets/aram-cartinha-icon.webp" alt=""><strong>ARAM<br>CARTINHA</strong><span class="stream-corner last-corner">LS</span>';
  flow.append(card);
 }
 art.insertBefore(flow,art.querySelector('.motion-portrait'));
}
const dust=document.createElement('div');dust.className='motion-dust';dust.setAttribute('aria-hidden','true');for(let i=0;i<12;i++){const dot=document.createElement('i');dot.style.cssText=`left:${55+(i*17%40)}%;top:${20+(i*13%70)}%;--delay:-${i*1.7}s;--duration:${10+i%5}s`;dust.append(dot);}hero.append(dust);
const toggle=document.createElement('button');toggle.className='motion-control';toggle.type='button';toggle.setAttribute('aria-pressed','false');hero.append(toggle);
function motionState(){const pause=manualPaused||reduced.matches||document.hidden;motionRoot.classList.toggle('motion-paused',pause);toggle.textContent=manualPaused?'▶ ATIVAR MOVIMENTO':'Ⅱ PAUSAR MOVIMENTO';toggle.setAttribute('aria-pressed',String(manualPaused));if(pause){document.querySelectorAll('.pending-reveal').forEach(x=>x.classList.add('is-revealed'));}if(reduced.matches)art.querySelector('.motion-tilt').style.transform='';}
toggle.onclick=()=>{manualPaused=!manualPaused;motionState()};reduced.addEventListener('change',motionState);document.addEventListener('visibilitychange',motionState);motionState();
const tilt=art.querySelector('.motion-tilt');hero.addEventListener('pointermove',event=>{if(reduced.matches||manualPaused||!finePointer.matches)return;const box=hero.getBoundingClientRect(),x=(event.clientX-box.left)/box.width-.5,y=(event.clientY-box.top)/box.height-.5;tilt.style.transform=`rotate(-3deg) rotateY(${x*9-5}deg) rotateX(${-y*5}deg)`;});hero.addEventListener('pointerleave',()=>tilt.style.transform='');
if('IntersectionObserver' in window){const heroView=new IntersectionObserver(entries=>entries.forEach(entry=>hero.classList.toggle('motion-offscreen',!entry.isIntersecting)));heroView.observe(hero);
const reveals=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-revealed');entry.target.classList.remove('pending-reveal');reveals.unobserve(entry.target);}}),{threshold:.08,rootMargin:'0px 0px 10px 0px'});
if(!reduced.matches){const headings=[...document.querySelectorAll('.section-heading')];motionRoot.classList.add('motion-ready');headings.forEach(x=>{x.classList.add('motion-reveal');const box=x.getBoundingClientRect();if(box.top>innerHeight+20){x.classList.add('pending-reveal');reveals.observe(x);}});}
const loops=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('motion-loop-paused',!entry.isIntersecting)));document.querySelectorAll('.heading-rule,.path-wire').forEach(x=>loops.observe(x));
}
})();
