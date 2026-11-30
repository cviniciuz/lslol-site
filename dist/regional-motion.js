(() => {
 const hero=document.querySelector('.regional-landing,.regional-page .regional-hero');
 const art=hero?.querySelector('.regional-home-art,.regional-hero-art'),logo=art?.querySelector(':scope > img');
 if(!hero||!art||!logo)return;
 hero.classList.add('regional-premium');
 art.querySelector('.regional-spotlight')?.remove();
 const scene=document.createElement('div');scene.className='regional-scene';scene.setAttribute('aria-hidden','true');
 scene.innerHTML='<div class="regional-scene-parallax"><picture class="regional-scene-picture"><source media="(max-width:800px)" srcset="assets/regional-arena-mobile-v1.webp"><img src="assets/regional-arena-v1.webp" alt="" width="1672" height="941" fetchpriority="high" decoding="async"></picture><div class="regional-scene-rays"></div><div class="regional-mist mist-deep"></div><div class="regional-mist mist-front"></div><div class="regional-fireflies"></div></div>';
 const fireflies=scene.querySelector('.regional-fireflies');
 for(let i=0;i<12;i++){const dot=document.createElement('i');dot.style.cssText=`left:${54+(i*17%43)}%;top:${28+(i*13%58)}%;--spark-time:${9+i%6}s;--spark-delay:-${i*2.3}s;--spark-drift:${i%2?-22:26}px;--spark-size:${i%4===0?3:2}px`;fireflies.append(dot);}
 hero.prepend(scene);
 const stage=document.createElement('div');stage.className='regional-emblem-stage';stage.innerHTML='<div class="regional-crest-aura" aria-hidden="true"></div><div class="regional-emblem-tilt"></div><div class="regional-emblem-shadow" aria-hidden="true"></div>';
 logo.before(stage);stage.querySelector('.regional-emblem-tilt').append(logo);
 const copy=hero.querySelector('.regional-home-copy,.regional-hero-copy');
 [...copy.children].forEach((element,i)=>element.style.setProperty('--regional-enter-delay',Math.min(i,7)*85+'ms'));
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 let manual=false,inView=true,pendingFrame=0,pointerX=0,pointerY=0;
 let toggle=hero.querySelector('.regional-motion-toggle');
 if(!toggle){toggle=document.createElement('button');toggle.className='regional-motion-toggle';toggle.type='button';hero.append(toggle);}
 const paused=()=>manual||reduced.matches||document.hidden||!inView;
 function resetPointer(){hero.style.setProperty('--r-shift-x','0px');hero.style.setProperty('--r-shift-y','0px');hero.style.setProperty('--r-tilt-x','0deg');hero.style.setProperty('--r-tilt-y','0deg');}
 function sync(){hero.classList.toggle('regional-frozen',paused());document.body.classList.toggle('motion-paused',manual||reduced.matches);document.body.classList.toggle('regional-art-paused',manual);toggle.setAttribute('aria-pressed',String(manual));toggle.textContent=manual?'▶ ATIVAR MOVIMENTO':'Ⅱ PAUSAR MOVIMENTO';if(paused()){if(pendingFrame)cancelAnimationFrame(pendingFrame);pendingFrame=0;resetPointer();}}
 toggle.onclick=()=>{manual=!manual;sync();};
 function drawPointer(){pendingFrame=0;if(paused()||!fine.matches)return;hero.style.setProperty('--r-shift-x',pointerX*11+'px');hero.style.setProperty('--r-shift-y',pointerY*8+'px');hero.style.setProperty('--r-tilt-x',-pointerY*3+'deg');hero.style.setProperty('--r-tilt-y',pointerX*4+'deg');}
 hero.addEventListener('pointermove',event=>{if(paused()||!fine.matches)return;const box=hero.getBoundingClientRect();pointerX=(event.clientX-box.left)/box.width-.5;pointerY=(event.clientY-box.top)/box.height-.5;if(!pendingFrame)pendingFrame=requestAnimationFrame(drawPointer);},{passive:true});
 hero.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;if(pendingFrame)cancelAnimationFrame(pendingFrame);pendingFrame=0;resetPointer();});
 reduced.addEventListener('change',sync);fine.addEventListener('change',()=>{resetPointer();sync();});document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{rootMargin:'80px'});observer.observe(hero);}
 sync();
})();
