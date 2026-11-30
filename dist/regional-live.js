// "Torneio ao vivo": player do YouTube (tournament.stream.embed) + próxima partida, na home e na central do Regional.
(() => {
 const eventId=new URLSearchParams(location.search).get('id')||'regional-ceara-2026';
 const r=(window.LSLOL_TOURNAMENTS||{})[eventId]||(window.LSLOL_TOURNAMENTS||{})['regional-ceara-2026'];
 if(!r||r.format!=='regional-v1'||!r.stream?.embed)return;
 if(Date.now()<Date.parse('2026-11-28T00:00:00-03:00'))return; // escondido até o dia do jogo (pedido 24/11)
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const team=id=>(r.teams||[]).find(t=>t.id===id);
 const WD=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'],MO=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
 const kick=m=>new Date(`${m.date}T${m.time||'23:59'}:00-03:00`);
 const when=m=>{return `${WD[new Date(m.date+'T12:00:00Z').getUTCDay()]} ${m.date.slice(8)} ${MO[Number(m.date.slice(5,7))-1]}${m.time?' · '+m.time:''}`;};
 const stage=m=>{const s=(r.stages||[]).find(x=>x.id===m.stage);return m.stage==='regular'?'FASE DE PONTOS · '+(s?.format||'MD1'):(s?.name||'PLAYOFFS').toUpperCase()+(s?.format?' · '+s.format:'');};
 const now=Date.now(),LIVE_MS=75*60*1000;
 const open=(r.matches||[]).filter(m=>m.teamA&&m.teamB&&m.date&&m.status!=='completed'&&m.status!=='canceled').sort((a,b)=>kick(a)-kick(b));
 const live=open.find(m=>m.time&&kick(m)<=now&&now-kick(m)<LIVE_MS);
 const next=live||open.find(m=>kick(m)>now-LIVE_MS);
 const today=new Date(now-3*3600e3).toISOString().slice(0,10);
 const rest=open.filter(m=>m!==next&&m.date===(next?.date||today));
 const logo=t=>t?.logo?`<img src="${e(t.logo)}" alt="" loading="lazy">`:`<span class="rl-tag">${e(t?.tag||'?')}</span>`;
 const watch=r.stream.embed.replace('/embed/','/watch?v=').replace(/\?(?!v=).*$/,'');
 const side=next?`<div class="rl-meta"><span>${e(stage(next))}</span><span>${e(when(next))}</span></div>
<div class="rl-label${live?' is-live':''}">${live?'<i></i>AO VIVO AGORA':'PRÓXIMA PARTIDA'}</div>
<div class="rl-vs"><div class="rl-team">${logo(team(next.teamA))}<b>${e(team(next.teamA)?.name)}</b></div><span class="rl-x">VS</span><div class="rl-team">${logo(team(next.teamB))}<b>${e(team(next.teamB)?.name)}</b></div></div>
${rest.length?`<div class="rl-more"><small>DEPOIS, NO MESMO DIA</small>${rest.map(m=>`<div><span>${e(m.time||'—')}</span>${e(team(m.teamA)?.name)} <em>×</em> ${e(team(m.teamB)?.name)}</div>`).join('')}</div>`:''}`
 :`<div class="rl-label">SEM PARTIDAS AGENDADAS</div><p class="rl-empty">Acompanhe a tabela para as próximas datas.</p>`;
 const heading=window.LSLOL_UI?.heading||((n,l,t)=>`<h2>${e(t)}</h2>`);
 const html=`<section id="ao-vivo" class="section regional-section regional-live">${heading('▶','TRANSMISSÃO','TORNEIO AO VIVO')}
<div class="rl-box"><div class="rl-player"><iframe src="${e(r.stream.embed)}" title="Transmissão LSLOL Regional" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
<aside class="rl-side">${side}<div class="rl-actions"><a href="${e(watch)}" target="_blank" rel="noopener noreferrer">ASSISTIR NO YOUTUBE →</a>${r.stream.url?`<a class="rl-ghost" href="${e(r.stream.url)}" target="_blank" rel="noopener noreferrer">CANAL DA LSLOL ↗</a>`:''}</div></aside></div></section>`;
 const place=()=>{
  if(document.querySelector('#ao-vivo'))return true;
  const anchor=document.querySelector('#classificacao');
  if(!anchor)return false;
  anchor.insertAdjacentHTML('beforebegin',html);return true;
 };
 if(!place()){const ob=new MutationObserver(()=>{if(place())ob.disconnect();});ob.observe(document.body,{childList:true,subtree:true});setTimeout(()=>ob.disconnect(),15000);}
})();
