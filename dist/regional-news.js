// Pontinho de "novidade" em Tabela/Equipes quando há resultados novos desde a última visita.
(()=>{
  const id='regional-ceara-2026';
  const onCentral=/campeonato/.test(location.pathname);
  if(onCentral&&new URLSearchParams(location.search).get('id')!==id)return;
  const r=window.LSLOL_TOURNAMENTS?.[id];
  if(!r)return;
  const done=(r.matches||[]).filter(m=>m.status==='completed');
  if(!done.length)return;
  const sig=done.map(m=>`${m.id}:${m.scoreA}-${m.scoreB}`).sort().join('|');
  const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
  const targets=[['tabela','#classificacao'],['confrontos','#confrontos'],['equipes','#equipes'],['equipes','#chaveamento']];
  for(const [key,hash] of targets){
    const k='lslol-visto-'+key;
    if(store.get(k)===sig)continue;
    const links=[...document.querySelectorAll(`header nav a[href$="${hash}"],.np-grid a[href$="${hash}"],.bottom-nav a[href$="${hash}"]`)];
    if(!links.length)continue;
    const clear=()=>{store.set(k,sig);links.forEach(a=>{a.classList.remove('has-news');a.removeAttribute('title');});};
    links.forEach(a=>{a.classList.add('has-news');a.title='Resultados novos';a.addEventListener('click',clear,{once:true});});
    const section=document.querySelector(hash);
    if(section&&'IntersectionObserver' in window){
      let timer;
      const io=new IntersectionObserver(([e])=>{clearTimeout(timer);if(e.isIntersecting)timer=setTimeout(()=>{clear();io.disconnect();},1500);},{threshold:.35});
      io.observe(section);
    }
  }
})();
