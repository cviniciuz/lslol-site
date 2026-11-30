(() => {
 const hero=document.querySelector('.deck-hero'),art=hero?.querySelector('.motion-art');
 if(!hero||!art)return;
 hero.classList.add('cinematic-arena');
 const scene=document.createElement('div');scene.className='arena-scene';scene.setAttribute('aria-hidden','true');
 scene.innerHTML='<picture class="arena-landscape"><source media="(max-width:800px)" srcset="assets/aram-arena-mobile-v1.webp"><img src="assets/aram-arena-v1.webp" width="1672" height="941" alt="" fetchpriority="high" decoding="async"></picture><div class="arena-light"></div><div class="arena-mist mist-far"></div><div class="arena-mist mist-near"></div><div class="arena-snow"></div>';
 const snow=scene.querySelector('.arena-snow');
 for(let i=0;i<16;i++){
  const flake=document.createElement('i');
  flake.style.cssText=`left:${34+(i*19%66)}%;top:${i*17%100}%;--snow-time:${18+i%7}s;--snow-delay:-${i*2.6}s;--snow-size:${i%4===0?3:2}px`;
  snow.append(flake);
 }
 hero.prepend(scene);
 const front=document.createElement('div');front.className='arena-front-flow';front.setAttribute('aria-hidden','true');
 for(let i=0;i<2;i++){
  const card=art.querySelector('.stream-card').cloneNode(true);
  card.classList.add('arena-front-card');card.style.setProperty('--card-delay',`${-i*12-6}s`);front.append(card);
 }
 art.append(front);
 art.querySelectorAll('.deck-flow .stream-card').forEach((card,i)=>{
  card.style.setProperty('--card-scale',i%2===0?'.64':'.85');
  card.style.setProperty('--lane-x',`${i%2===0?-45:35}px`);
  card.style.setProperty('--lane-y',`${i%3*30-30}px`);
 });
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 let frame=0;
 hero.addEventListener('pointermove',event=>{
  if(reduced.matches||!fine.matches||document.body.classList.contains('motion-paused'))return;
  const rect=hero.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width-.5,y=(event.clientY-rect.top)/rect.height-.5;
  cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{hero.style.setProperty('--scene-x',`${-x*12}px`);hero.style.setProperty('--scene-y',`${-y*8}px`);});
 });
 function reset(){cancelAnimationFrame(frame);hero.style.setProperty('--scene-x','0px');hero.style.setProperty('--scene-y','0px');}
 hero.addEventListener('pointerleave',reset);reduced.addEventListener('change',reset);
 hero.querySelector('.motion-control').addEventListener('click',reset);
})();
