// Séries decididas por W.O. (time que desistiu). Ex.: MINØS saiu do campeonato em 24/11.
globalThis.LSLOL_WO=globalThis.LSLOL_WO||{lr1:{team:'teams-e609bb84',why:'MINØS desistiu do campeonato'}};
globalThis.LSLOL_REGIONAL_UI=(()=>{
 const logic=globalThis.LSLOL_REGIONAL;
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=d=>d?new Date(d+'T12:00:00-03:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',timeZone:'America/Sao_Paulo'}):'Data a divulgar';
 const logo=(team,size=28)=>team?.logo?`<img class="team-logo" src="${e(team.logo)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`:'';
 function updatedLabel(){const at=globalThis.LSLOL_UPDATED_AT;const d=at?new Date(at):null;if(!d||isNaN(d))return '';const parts=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(d).reduce((o,p)=>(o[p.type]=p.value,o),{});return `${parts.day}/${parts.month} · ${parts.hour}:${parts.minute}`;}
 function nextLabel(match){if(!match)return 'Confronto a definir';if(!match.date)return 'Data a divulgar';return new Date(match.date+'T12:00:00-03:00').toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'America/Sao_Paulo'}).replace('.','').toUpperCase()+(match.time?' · '+match.time:' · horário a divulgar');}
 function table(t){
  const rows=logic.standings(t),started=rows.some(row=>row.played),hasTies=started&&rows.some(row=>row.tied);
  const teamCell=(team,index)=>team?`<button type="button" class="ranking-team" data-team="${e(team.id)}" aria-label="Ver equipe ${e(team.name)}">${team.logo?`<img src="${e(team.logo)}" alt="" width="32" height="32" loading="lazy">`:`<span class="ranking-monogram" aria-hidden="true">${e((team.tag||team.name.slice(0,2)).slice(0,3))}</span>`}<strong>${e(team.name)}</strong>${(()=>{const c=(t.clinched||{})[team.id];return c?`<span class="clinch clinch-${e(c.k)}">${e(c.l)}</span>`:''})()}</button>`:`<div class="ranking-team ranking-vacant"><span class="ranking-monogram" aria-hidden="true">◇</span><strong>Equipe a confirmar</strong><small>VAGA ${String(index+1).padStart(2,'0')}</small></div>`;
  const form=row=>{const results=row?.form||[],label=results.length?'Últimas '+results.length+' partidas: '+results.map(x=>x.win?'vitória':'derrota').join(', '):'Nenhuma partida realizada';return `<span class="ranking-form" role="img" aria-label="${e(label)}">${Array.from({length:5},(_,i)=>{const result=results[i];return `<i class="${result?result.win?'form-win':'form-loss':'form-unplayed'}${result&&i===results.length-1?' form-last':''}" title="${result?e((result.win?'Vitória':'Derrota')+' contra '+result.opponent.name+(result.date?' · '+date(result.date):'')):'Sem resultado'}">${result?result.win?'V':'D':''}</i>`;}).join('')}</span>`;};
  const done=id=>(t.matches||[]).some(m=>m.stage==='regular'&&(m.teamA===id||m.teamB===id))&&!(t.matches||[]).some(m=>m.stage==='regular'&&m.status!=='completed'&&(m.teamA===id||m.teamB===id));
  const body=Array.from({length:rows.length||t.maxTeams},(_,index)=>{
   const row=rows[index],next=row?.next;
   const groupEnd=row?rows.filter(other=>other.rank===row.rank).length+row.rank-1:0;
   const zone=started&&row?(row.rank<=6&&groupEnd<=6?'ranking-top':row.rank>6?'ranking-out':''):'';
   const seat=index+1,pz=!row?'':seat<=2?'pz-semi':seat<=6?'pz-qf':'pz-out',ptag=!row?'':seat<=2?'SEMI':seat<=6?'QUARTAS':'FORA';
   return `<tr class="${zone} ${pz} ${row?'':'ranking-pending'}"><td class="ranking-pos"><b>${row&&started?row.rank+(row.tied?'*':''):index+1}</b>${ptag?`<small title="${seat<=2?'Vaga direta na semifinal superior':seat<=6?'Vaga nas quartas de final':'Fora dos playoffs'}">${ptag}</small>`:''}</td><td>${teamCell(row?.team,index)}</td><td>${row?row.wins:'—'}</td><td>${row?row.losses:'—'}</td><td class="ranking-points"><strong>${row?row.points:'—'}</strong>${row?.adjustment?`<small title="Ajuste administrativo de pontos">${row.adjustment>0?'+':''}${row.adjustment}</small>`:''}</td><td>${form(row)}</td><td class="ranking-next">${next?(()=>{const [d,h]=nextLabel(next).split(' · ');return `<div class="next-wrap">${logo(next.opponent,40)}<div class="next-tx"><strong title="${e(next.opponent.name)}">${e(next.opponent.name)}</strong><small>${e(d)}${h?` · <b>${e(h)}</b>`:''}</small></div></div>`;})():`<span${row&&done(row.team?.id)?' class="ranking-done"':''}>${row?(done(row.team?.id)?'✓ Fase finalizada':'Confronto a definir'):'Aguardando inscrição'}</span>`}</td></tr>`;
  }).join('');
  return `<div class="regional-ranking"><div class="ranking-caption"><strong>FASE REGULAR</strong>${updatedLabel()?`<span class="ranking-updated"><i aria-hidden="true"></i>ATUALIZADO ${updatedLabel()}</span>`:''}<span>TOP 6 AVANÇAM</span></div><div class="ranking-scroll" tabindex="0" role="region" aria-label="Classificação da fase regular. No celular, deslize para ver forma e próximo confronto."><table><caption>Classificação do ${e(t.name)}: vitórias, derrotas, pontos, últimos resultados e próximo confronto.</caption><thead><tr><th scope="col">#</th><th scope="col">EQUIPE</th><th scope="col">V</th><th scope="col">D</th><th scope="col">PTS</th><th scope="col">FORMA</th><th scope="col">PRÓXIMO</th></tr></thead><tbody>${body}</tbody></table></div></div><div class="ranking-legend"><span><i class="legend-zone pz-semi"></i>1º–2º · Semifinal superior</span><span><i class="legend-zone pz-qf"></i>3º–6º · Quartas</span><span><i class="legend-zone pz-out"></i>7º–9º · Fora</span><span><i class="form-win">V</i>Vitória</span><span><i class="form-loss">D</i>Derrota</span><span>1 ponto por vitória · 0 por derrota</span></div><p class="ranking-footnote">${!rows.length?'Equipes aguardando homologação. A tabela será preenchida conforme as inscrições forem confirmadas.':!started?'Nenhuma partida realizada. A ordem exibida ainda não define posições na competição.':'Posições provisórias, sujeitas à homologação da organização.'}${hasTies?' * Empate ainda não resolvido; seeds e tie-breaks dependem de homologação.':''}${rows.some(row=>row.adjustment)?' Ajustes administrativos aparecem ao lado da pontuação.':''} Forma: até cinco jogos, do mais antigo à esquerda ao mais recente à direita.</p>`;
 }
 function bracket(r){
 const playoff=logic.upper.concat(logic.lower,logic.final);
 const team=id=>(r.teams||[]).find(t=>t.id===id);
 const regDone=logic.regularMatches(r).length>0&&logic.regularMatches(r).every(m=>m.status==='completed');
 const proj=regDone?[]:logic.standings(r).map(x=>x.team);
 const SEED={qf1:['3º','6º'],qf2:['4º','5º'],sf1:['1º',''],sf2:['2º','']};
 const dshort=m=>{if(!m||!m.date)return 'A definir';const d=new Date(m.date+'T12:00:00-03:00');return d.toLocaleDateString('pt-BR',{weekday:'short',timeZone:'America/Sao_Paulo'}).replace('.','').toUpperCase()+' '+d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',timeZone:'America/Sao_Paulo'});};
 let usedProj=false;
 const WO=globalThis.LSLOL_WO||{};
 const lowIds=new Set(logic.lower.map(x=>x.id));playoff.forEach(x=>{if(lowIds.has(x.id))x.low=true;});
 const pms=r.matches.filter(m=>playoff.some(x=>x.id===m.id));
 const kick=m=>new Date(`${m.date}T${m.time||'23:59'}:00-03:00`).getTime();
 const pend=pms.filter(m=>m.status!=='completed'&&m.teamA&&m.teamB&&m.date).sort((a,b)=>kick(a)-kick(b));
 const nextDay=pend[0]?.date,nextIds=new Set(pend.filter(m=>m.date===nextDay).map(m=>m.id));
 // situação de cada time: 0 derrotas = superior, 1 = inferior, perdeu na inferior/final = fora
 const st=new Map();const touch=id=>{if(id&&!st.has(id))st.set(id,{up:0,low:false,out:false});return st.get(id);};
 pms.forEach(m=>{touch(m.teamA);touch(m.teamB);});
 pms.filter(m=>m.status==='completed'&&m.teamA&&m.teamB).forEach(m=>{const lose=m.scoreA>m.scoreB?m.teamB:m.teamA,x=st.get(lose);if(lowIds.has(m.id)||m.id==='gf')x.out=true;else x.low=true;});
 const gfm=pms.find(m=>m.id==='gf'),champ=gfm&&gfm.status==='completed'?team(gfm.scoreA>gfm.scoreB?gfm.teamA:gfm.teamB):null;
 const chip=id=>{const t=team(id);return t?`<span class="po-chip">${t.logo?`<img src="${e(t.logo)}" alt="" width="20" height="20" loading="lazy">`:''}${e(t.name)}${Object.values(WO).some(w=>w.team===id)?'<em>desistiu</em>':''}</span>`:'';};
 const grp=(k,cls,ids)=>ids.length?`<div class="po-grp ${cls}"><small>${k}</small><div>${ids.map(chip).join('')}</div></div>`:'';
 const rank=new Map(logic.standings(r).map((x,i)=>[x.team.id,i]));const ids=[...st.keys()].sort((a,b)=>(rank.get(a)??99)-(rank.get(b)??99));
 const upIds=ids.filter(i=>!st.get(i).low&&!st.get(i).out),lowAlive=ids.filter(i=>st.get(i).low&&!st.get(i).out),outIds=ids.filter(i=>st.get(i).out);
 const nm=pend[0];
 const nextBox=champ?`<div class="po-next champ"><small>CAMPEÃO REGIONAL CEARÁ 2026</small><div class="po-nv">${champ.logo?`<img src="${e(champ.logo)}" alt="" width="40" height="40">`:''}<b>${e(champ.name)}</b></div></div>`
  :nm?`<div class="po-next"><small>PRÓXIMO JOGO · ${e(nm.id.toUpperCase())}</small><div class="po-nv">${[nm.teamA,nm.teamB].map(id=>{const t=team(id);return `<span class="po-nt">${t?.logo?`<img src="${e(t.logo)}" alt="" width="34" height="34">`:''}<b>${e(t?.name)}</b></span>`;}).join('<i>×</i>')}</div><span>${e(dshort(nm))}${nm.time?' · '+e(nm.time):''} · MD${nm.id==='gf'?5:3}</span></div>`:'';
 const statusBar=nextBox?`<div class="po-status">${nextBox}</div>`:'';
 function card(id,big){
  const slot=playoff.find(x=>x.id===id),m=r.matches.find(m=>m.id===id);if(!m||!slot)return '';
  const done=m.status==='completed',win=done?(m.scoreA>m.scoreB?'A':'B'):null,bo=id==='gf'?5:3,wo=done&&WO[id];
  const row=(side,k)=>{
   let t=team(m['team'+side]),ph=slot[side==='A'?'a':'b'],isProj=false;ph=({'Vencedor das quartas escolhido pelo 1º':'Escolha do 1º (QF1 ou QF2)','Vencedor restante das quartas':'Outro vencedor das quartas'})[ph]||ph;
   const sm=!t&&/^(\d)º da fase regular$/.exec(ph);
   if(sm&&proj[sm[1]-1]){t=proj[sm[1]-1];isProj=true;usedProj=true;}
   const seed=(SEED[id]||[])[k]||'';
   const sc=m['score'+side];
   const isWo=wo&&t&&t.id===wo.team,elim=t&&win&&win!==side&&(slot.low||id==='gf');
   return `<div class="pm-t${win===side?' won':win?' lost':''}${elim?' elim':''}${isWo?' wo':''}${t?'':' ph'}${isProj?' proj':''}"${isWo?` title="${e(wo.why)}"`:''}>${seed?`<em>${seed}</em>`:'<em class="no"></em>'}${t&&t.logo?`<img src="${e(t.logo)}" alt="" width="26" height="26" loading="lazy">`:'<i></i>'}<span title="${e(t?t.name:ph)}">${e(t?t.name:ph)}</span><b>${isWo?'W.O.':sc!=null?e(sc):done?'0':''}</b></div>`;
  };
  const isNext=nextIds.has(id);
  return `<article class="pm${big?' pm-big':''}${done?' done':''}${isNext?' pm-next':''}${wo?' pm-wo':''}"><header><span class="pm-id">${e(id.toUpperCase())}</span><span>${e(dshort(m))}${m.time&&!wo?' · '+e(m.time):''}</span>${isNext?'<span class="pm-flag">PRÓXIMO</span>':''}<span class="pm-bo">${wo?'W.O.':'MD'+bo}</span></header>${row('A',0)}${row('B',1)}</article>`;
 }
 const head=(t,id)=>{const m=r.matches.find(x=>x.id===id);return `<h4>${t}<small>${e(dshort(m))}</small></h4>`;};
 const up=`<div class="po-up"><div class="po-col c1">${head('QUARTAS','qf1')}<div class="po-stack">${card('qf1')}${card('qf2')}</div></div><div class="po-col c2">${head('SEMIFINAIS','sf1')}<div class="po-stack join">${card('sf1')}${card('sf2')}</div></div><div class="po-col c3">${head('FINAL SUPERIOR','uf')}<div class="po-stack one">${card('uf')}</div></div></div>`;
 const low=`<div class="po-low">${[['RODADA 1','lr1'],['RODADA 2','lr2'],['SEMIFINAL','lsf'],['FINAL INFERIOR','lf']].map(([t,id],i,a)=>`<div class="po-col${i<a.length-1?' chain':''}">${head(t,id)}<div class="po-stack one">${card(id)}</div></div>`).join('')}</div>`;
 const gf=card('gf',true);
 const projNote=usedProj?`<div class="po-proj"><b>PROJEÇÃO</b><span>Os times em tom apagado mostram como ficaria se a fase de pontos acabasse hoje. Os confrontos oficiais saem ao fim da fase.</span></div>`:'';
 return `<div class="po">${projNote}${statusBar}<div class="po-scroll" tabindex="0" aria-label="Chaveamento dos playoffs"><div class="po-intro" aria-hidden="true"><i></i><i></i><b></b><div><small>REGIONAL CEARÁ 2026</small><strong>PLAYOFFS</strong><span>O CAMINHO ATÉ O TÍTULO</span></div></div><div class="po-board">
<div class="po-brackets"><section class="po-sec up"><h3><span>◆</span>CHAVE SUPERIOR<small>quem perde cai para a chave inferior</small></h3>${up}</section><section class="po-sec low"><h3><span>◆</span>CHAVE INFERIOR<small>perdeu de novo, está fora</small></h3>${low}</section></div>
<aside class="po-final"><div class="po-emb"><img src="assets/lslol-emblem-clean.png" alt="LSLOL" width="150" height="137"></div><span class="po-k">13 DEZ · MD5 ÚNICA</span><h3>GRANDE<br>FINAL</h3>${gf}<p>Vencedor da chave superior × vencedor da chave inferior. Sem bracket reset.</p></aside>
</div></div><p class="regional-note">Séries em MD3 e grande final em MD5. O 1º colocado escolhe o adversário da sua semifinal entre os vencedores das quartas; sem resposta em até uma hora após a última quarta, a LSLOL define.</p></div>`;
 }
 function phases(r,start){
  const po=start||(logic.playoffsActive(r)?'playoffs':'pontos');
  return `<div class="phase-tabs" role="tablist" aria-label="Fase do campeonato"><button type="button" role="tab" data-phase="pontos" aria-selected="${po==='pontos'}">FASE DE PONTOS</button><button type="button" role="tab" data-phase="playoffs" aria-selected="${po==='playoffs'}">PLAYOFFS</button></div><div class="phase-panel" data-panel="pontos"${po==='pontos'?'':' hidden'}>${table(r)}</div><div class="phase-panel" id="chaveamento" data-panel="playoffs"${po==='playoffs'?'':' hidden'}>${bracket(r)}</div>`;
 }
 function bindPhases(root){
  if(!root)return;
  const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play=ph=>{if(calm)return;const p=root.querySelector(`[data-panel="${ph}"]`);if(!p)return;p.classList.remove('is-in','po-armed');void p.offsetWidth;p.classList.add('is-in');};
  const cur=()=>{const b=root.querySelector('[data-phase][aria-selected="true"]');return b&&b.dataset.phase;};
  const set=(ph,anim)=>{const changed=cur()!==ph;root.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.phase===ph)));root.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==ph);if(anim&&changed)play(ph);};
  root.addEventListener('click',ev=>{const b=ev.target.closest('[data-phase]');if(b)set(b.dataset.phase,true);});
  const fromHash=()=>{if(location.hash==='#chaveamento'){set('playoffs',true);requestAnimationFrame(()=>root.scrollIntoView({block:'start'}));}};
  document.addEventListener('click',ev=>{const a=ev.target.closest('a[href$="#chaveamento"]');if(a&&a.pathname===location.pathname){ev.preventDefault();history.replaceState(null,'','#chaveamento');fromHash();}});
  window.addEventListener('hashchange',fromHash);
  if(!calm&&'IntersectionObserver' in window&&location.hash!=='#chaveamento'){
   const first=root.querySelector('[data-panel]:not([hidden])');
   if(first){first.classList.add('po-armed');const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();if(first.classList.contains('po-armed'))play(first.dataset.panel);}},{threshold:.18});io.observe(first);}
  }
  fromHash();
 }
 function bindTeams(t,scope,dialog,info){globalThis.LSLOL_UI.bindTeams(t,scope,dialog,info);}
 function watchPhase(t){const active=logic.playoffsActive(t);setInterval(()=>{if(logic.playoffsActive(t)!==active)location.reload();},60000);}
 return {table,bracket,phases,bindPhases,bindTeams,watchPhase,logo};
})();
