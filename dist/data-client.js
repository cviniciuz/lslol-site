(() => {
  const scripts=JSON.parse(document.currentScript.dataset.scripts);
  let revision=null, refreshing=false;
  const notice=message=>{
    let box=document.querySelector('#sync-notice');
    if(!message){box?.remove();return;}
    if(!box){box=document.createElement('div');box.id='sync-notice';box.setAttribute('role','status');box.style.cssText='position:fixed;bottom:80px;left:16px;right:16px;z-index:200;background:#172539;color:#fff;padding:12px;border:1px solid #6687a3;font:13px sans-serif';document.body.append(box);}
    box.textContent=message;
  };
  async function state() {
    const response=await fetch('/api/state',{cache:'no-store',signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw new Error('API unavailable');
    const data=await response.json();
    if(!data.tournaments?.['aram-cartinha-2026']?.stages||!Number.isSafeInteger(data.revision))throw new Error('Invalid state');
    return data;
  }
  async function boot() {
    try {const data=await state();window.LSLOL_TOURNAMENTS=Object.fromEntries(Object.entries(data.tournaments).filter(([id])=>id!=='showmatches').map(([id,t])=>[id,t.format==='regional-v1'?{...t,teams:(t.teams||[]).filter(team=>(t.participantIds||[]).includes(team.id))}:t]));window.LSLOL_LEAGUE=data.league;window.LSLOL_UPDATED_AT=data.updatedAt;revision=data.revision;}
    catch {notice('Atualização temporariamente indisponível. Exibindo a versão de referência; tentando reconectar.');}
    for(const src of scripts)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=reject;document.body.append(script);});
    document.documentElement.classList.remove('booting');
    try{const saved=JSON.parse(sessionStorage.getItem('lslol-scroll')||'null');if(saved&&saved.url===location.href){scrollTo(0,saved.y);sessionStorage.removeItem('lslol-scroll');}}catch{}
    setInterval(async()=>{
      if(document.hidden||refreshing)return;
      try {
        const data=await state();
        if(data.revision!==revision) {
          if(document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select'))return;
          refreshing=true;
          try{sessionStorage.setItem('lslol-scroll',JSON.stringify({url:location.href,y:scrollY}));}catch{}
          location.reload();
        }else notice(null);
      }catch{notice('Sem conexão com as atualizações. Os dados exibidos podem estar desatualizados.');}
    },30000);
  }
  boot().catch(()=>{document.documentElement.classList.remove('booting');notice('Não foi possível carregar a página. Tente recarregar.');});
})();
