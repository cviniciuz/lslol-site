/* LSLOL 26 — interações do tema (stats + wiki) */
(()=>{
 const d=document,root=d.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // grão do fundo
 const g=d.createElement('div');g.className='lz-grain';g.setAttribute('aria-hidden','true');d.body.prepend(g);
 // cabeçalho reage à rolagem
 const onScroll=()=>root.classList.toggle('lz-scrolled',scrollY>12);
 addEventListener('scroll',onScroll,{passive:true});onScroll();
 // link ativo no menu
 const here=location.pathname.replace(/\/$/,'');
 d.querySelectorAll('.tl-header nav a').forEach(a=>{if(a.getAttribute('href').replace(/\/$/,'')===here)a.setAttribute('aria-current','page');});
 // contadores animados: <b data-n="123" data-d="0">
 const fmt=(v,dec)=>v.toLocaleString('pt-BR',{minimumFractionDigits:dec,maximumFractionDigits:dec});
 const count=el=>{
  if(el.dataset.done)return;el.dataset.done=1;
  const to=parseFloat(el.dataset.n),dec=+(el.dataset.d||0),suf=el.dataset.s||'';
  if(reduce||d.hidden||!isFinite(to)){el.textContent=fmt(to,dec)+suf;return;}
  const t0=performance.now(),dur=1100;
  const step=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=fmt(to*e,dec)+suf;if(k<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
 };
 const scan=()=>d.querySelectorAll('[data-n]:not([data-done])').forEach(count);
 new MutationObserver(scan).observe(d.body,{childList:true,subtree:true});scan();
 window.LZ={scan};
 // "/" foca a busca da wiki
 addEventListener('keydown',ev=>{
  if(ev.key!=='/'||/input|textarea|select/i.test(d.activeElement?.tagName))return;
  const s=d.querySelector('#wk-search input');if(s){ev.preventDefault();s.focus();}
 });
})();
