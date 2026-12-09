(() => {
 const W = window.LSLOL_WIKI, R = window.LSLOL_REGIONAL;
 const app = document.getElementById('wk-app'), crumbs = document.getElementById('wk-crumbs');
 const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug = s => String(s).split('#')[0].normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
 const nick = s => String(s).split('#')[0].trim();
 const ROLE = {TOP:'Topo',JUNGLE:'Selva',MIDDLE:'Meio',BOTTOM:'Atirador',UTILITY:'Suporte'};
 const STAGE = {regular:'Fase regular','upper-qf':'Quartas','upper-sf':'Semi superior','lower-r1':'Inferior R1','lower-r2':'Inferior R2','upper-final':'Final superior','lower-sf':'Semi inferior','lower-final':'Final inferior','grand-final':'Grande Final'};
 const fmtDate = d => d ? d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4) : 'a definir';
 const yt = id => `https://www.youtube.com/watch?v=${id}`;
 const REG_ID = 'regional-ceara-2026';
 // O Data Dragon guarda algumas imagens com outro nome (arte nova do Fiddlesticks fica em FiddleSticks).
 const DDID={Fiddlesticks:'FiddleSticks'}; const ddId=id=>DDID[id]||id;
 let REG = null, STATS = null, PROF = {};
 const FACE0 = {...(W.faces||{})};
 function applyProfiles(){ W.faces = {...FACE0}; for (const [k,v] of Object.entries(PROF)) if (v.photo) W.faces[k]=v.photo; }

 // ---------- dados combinados ----------
 // Chave de time: históricos usam a chave do W.teams; times do Regional usam "r:<id>" se não tiverem histórico.
 const histByReg = {}; for (const [k,t] of Object.entries(W.teams)) if (t.regional) histByReg[t.regional] = k;
 const teamKeyOfReg = id => histByReg[id] || 'r-' + id.replace('teams-','');
 function regTeams(){ const ids=REG?.participantIds||[]; return (REG?.teams||[]).filter(t=>ids.includes(t.id)); }
 let CTX = null; // campeonato em exibição: usa o nome que o time tinha na época
 function teamInfo(key, ctx){
  const h = W.teams[key];
  const regId = h?.regional || (key.startsWith('r-') ? 'teams-' + key.slice(2) : null);
  const rt = regId && REG ? (REG.teams||[]).find(t=>t.id===regId) : null;
  const old = (ctx===undefined?CTX:ctx)?.names?.[key];
  const base0 = {key, name: rt?.name ? titleCase(rt.name) : h?.name || key, tag: rt?.tag || h?.tag || '', logo: rt?.logo || h?.logo || '', color: h?.color || (W.regColors||{})[regId] || '', hist: h, reg: rt, regId, aka: h?.aka||[], note:h?.note, city:h?.city};
  return old ? {...base0, name: old.name, tag: old.tag||base0.tag, logo: old.logo||'', now: base0.name} : base0;
 }
 function titleCase(s){ return /[a-z]/.test(s) ? s : s.toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase()).replace(/\bEsports\b/i,'Esports').replace('Minøs','MINØS'); }
 const logo = (t, size='') => t.logo ? `<img class="wk-logo ${size}" src="${e(t.logo)}" alt="" loading="lazy">` : `<span class="wk-logo wk-logo-txt ${size}" aria-hidden="true">${e((t.tag||t.name).slice(0,4))}</span>`;
 const teamLink = (key, size='', ctx) => { const t = teamInfo(key, ctx); return `<a class="wk-team" href="#/time/${e(key)}" ${t.now?`title="Hoje: ${e(t.now)}"`:''}>${logo(t,size)}<span>${e(t.name)}</span></a>`; };

 function allTournaments(){
  const list = W.tournaments.map(t => ({...t, regional:false}));
  if (REG) list.push({id:REG_ID, name:'LSLOL Ceará', year:2026, date:'10/11 → 13/12/2026', champion: regChampion(), live: !regChampion(), regional:true, era:'2026 · A evolução dos campeonatos'});
  return list;
 }
 function regChampion(){ const gf = (REG?.matches||[]).find(m=>m.stage==='grand-final'&&m.status==='completed'); return gf ? teamKeyOfReg(gf.scoreA>gf.scoreB?gf.teamA:gf.teamB) : null; }
 // Colocação no Regional de quem já caiu (chave dupla de 6 times): perdedor da rodada 1 inferior = 6º ... grande final = vice.
 function regPlace(k){
  const ms=REG?.matches||[], P={'lower-r1':'6º lugar','lower-r2':'5º lugar','lower-sf':'4º lugar','lower-final':'3º lugar','grand-final':'Vice'};
  for (const m of ms) if (m.status==='completed' && P[m.stage] && m.teamA && m.teamB){ const l=m.scoreA>m.scoreB?m.teamB:m.teamA; if (teamKeyOfReg(l)===k) return P[m.stage]; }
  const started=ms.some(m=>m.stage==='upper-qf'&&m.status==='completed'), inPo=ms.some(m=>!/^rr-/.test(m.id)&&[m.teamA,m.teamB].some(t=>t&&teamKeyOfReg(t)===k));
  return started&&!inPo ? 'Fora dos playoffs' : '';
 }
 function titlesOf(key){ return allTournaments().filter(t=>t.champion===key); }
 function rosterOf(rt){ return (rt?.roster||[]).map(p => typeof p==='string' ? {name:p} : p).filter(p=>p&&p.name); }
 const PREFIX = /^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|MMA|MKA|RNG|NW|CDC|CHN|APOLL|ATLAS|MNS)\s+/i;
 const base = n => nick(n).replace(PREFIX,'').trim();
 const ALIAS = {}; (W.people||[]).forEach(g=>{ const id=slug(base(g[0])); g.forEach(n=>ALIAS[slug(base(n))]=id); });
 const pid = n => { const s0=slug(base(n)); return ALIAS[s0]||s0; };
 const face = (id,c='') => W.faces?.[id] ? `<img class="wk-face ${c}" src="${e(W.faces[id])}" alt="" loading="lazy">` : '';
 // Todas as aparições: campeonato × time × nick (históricos + Regional ao vivo).
 function appearances(){
  const out=[]; const ts=allTournaments();
  ts.forEach((t,ti)=>{
   if (t.regional){ const WD=W.withdrawn||{}, rows=[]; for (const rt of regTeams()) for (const p of rosterOf(rt)) rows.push({t,ti,team:teamKeyOfReg(rt.id),nick:p.name,role:p.role||'',id:pid(p.name)});
    const active=new Set(rows.filter(r=>!WD[r.team]).map(r=>r.id)); rows.forEach(r=>{ if(!(WD[r.team]&&active.has(r.id))) out.push(r); }); }
   else for (const [k,list] of Object.entries(t.rosters||{})) list.forEach(x=>{const n=typeof x==='string'?x:x.n;out.push({t,ti,team:k,nick:n,role:typeof x==='string'?'':(x.r||''),id:pid(n)})});
  });
  return out;
 }
 function players(){
  const out = new Map(), apps = appearances();
  for (const ap of apps){
   const cur = out.get(ap.id) || {slug:ap.id, name:ap.nick, nicks:new Set(), apps:[], teams:[]};
   cur.nicks.add(nick(ap.nick)); cur.apps.push(ap); cur.name = ap.nick; out.set(ap.id, cur);
  }
  for (const p of out.values()){
   const last = Math.max(...p.apps.map(a=>a.ti));
   p.teams = p.apps.filter(a=>a.ti===last).map(a=>({key:a.team, role:a.role})).filter((x,i,arr)=>arr.findIndex(y=>y.key===x.key)===i);
   p.current = p.apps.some(a=>a.t.regional);
   // transferência oficial depois do elenco: o time de origem deixa de ser "atual" (ex.: Traíra, Chinatown → Atlas)
   if (p.teams.length>1) W.transfers.filter(x=>x.from&&x.to&&x.from!==x.to&&pid(x.player)===p.slug&&!RUMOR.test(x.note||'')).sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>{
    const f=tkey(x.from), t=tkey(x.to), i=p.teams.findIndex(y=>y.key===t);
    if (i>=0 && p.teams.some(y=>y.key===f)){ p.teams=p.teams.filter(y=>y.key!==f); p.teams.unshift(...p.teams.splice(p.teams.findIndex(y=>y.key===t),1)); }
   });
   const mn=(W.mainNick||{})[p.slug]; if (mn){ p.nicks.add(nick(p.name)); p.name=mn; p.nicks.add(mn); }
  }
  for (const sp of (STATS?.players||[])) {
   const id = pid(sp.name); const cur = out.get(id) || {slug:id, name:sp.name, nicks:new Set([nick(sp.name)]), apps:[], teams:[{key:teamKeyOfReg(sp.team)}], current:true};
   if (cur.stats) { // mesma pessoa com dois nicks nas stats: soma tudo, rota = a mais jogada
    const a=cur.stats, b=sp, big=a.g>=b.g?a:b, sum=k=>(a[k]||0)+(b[k]||0);
    const ch={}; [...a.champs,...b.champs].forEach(([c,g,w])=>{ch[c]=ch[c]||[c,0,0];ch[c][1]+=g;ch[c][2]+=w;});
    const g=sum('g'), d=sum('d');
    cur.stats={...big, g, w:sum('w'), k:sum('k'), d, a:sum('a'), kda:+((sum('k')+sum('a'))/Math.max(1,d)).toFixed(2),
     kp:Math.round((a.kp*a.g+b.kp*b.g)/g), csm:+((a.csm*a.g+b.csm*b.g)/g).toFixed(1), gpm:Math.round(((a.gpm||0)*a.g+(b.gpm||0)*b.g)/g),
     best:Math.max(a.best||0,b.best||0), champs:Object.values(ch).sort((x,y)=>y[1]-x[1]||y[2]-x[2])};
   } else cur.stats = sp;
   out.set(id, cur);
  }
  return [...out.values()].sort((a,b)=>(b.current-a.current)||base(a.name).localeCompare(base(b.name),'pt-BR'));
 }
 // Elenco de um time em cada campeonato + quem entrou/saiu/mudou de nick.
 function rosterHistory(key){
  const apps = appearances().filter(a=>a.team===key);
  const byT = []; for (const a of apps){ let g=byT.find(x=>x.t.id===a.t.id); if(!g) byT.push(g={t:a.t,ti:a.ti,list:[]}); g.list.push(a); }
  byT.sort((x,y)=>x.ti-y.ti);
  byT.forEach((g,i)=>{ const prev=byT[i-1]; if(!prev) return;
   const pm=new Map(prev.list.map(a=>[a.id,a])), cm=new Map(g.list.map(a=>[a.id,a]));
   g.joined=g.list.filter(a=>!pm.has(a.id)); g.left=prev.list.filter(a=>!cm.has(a.id));
   g.renamed=g.list.filter(a=>pm.has(a.id)&&base(pm.get(a.id).nick).toLowerCase()!==base(a.nick).toLowerCase()).map(a=>[pm.get(a.id).nick,a.nick,a.id]);
  });
  return byT;
 }
 const plink = (a,cls='') => `<a class="wk-pl ${cls}" href="#/jogador/${e(a.id)}">${face(a.id)}${e(nick(a.nick))}${a.role?` <small>${e(a.role)}</small>`:''}</a>`;

 // ---------- páginas ----------
 function setCrumbs(items){ crumbs.innerHTML = [['#/','Wiki'],...items].map(([h,l],i,a)=> i===a.length-1 ? `<span>${e(l)}</span>` : `<a href="${h}">${e(l)}</a>`).join('<i>/</i>'); document.title = (items.length?items[items.length-1][1]+' · ':'')+'Wiki LSLOL'; }

 function pageHome(){
  setCrumbs([]);
  const ts = allTournaments(), byTeam = {};
  ts.forEach(t=>{ if(t.champion) (byTeam[t.champion] ||= []).push(t); });
  const ranking = Object.entries(byTeam).sort((a,b)=>b[1].length-a[1].length);
  const eras = []; for (const t of ts) { const k=t.era||String(t.year); let g=eras.find(x=>x.k===k); if(!g) eras.push(g={k,items:[]}); g.items.push(t); }
  app.innerHTML = `
  <section class="wk-hero lz-hero"><div><span class="tl-eyebrow">LIGA SOBRALENSE DE LEAGUE OF LEGENDS · DESDE 2014</span><h1>WIKI <em>LSLOL</em></h1>
   <p>Campeonatos, times, jogadores e partidas do League of Legends de Sobral e do Ceará, de 2014 até hoje.</p>
   <div class="wk-counters"><div class="wk-cnt"><b data-n="${ts.length}">0</b><span>campeonatos</span></div><div class="wk-cnt"><b data-n="${Object.keys(byTeam).length}">0</b><span>campeões diferentes</span></div><div class="wk-cnt"><b data-n="${players().length}">0</b><span>jogadores</span></div></div></div>
   ${(()=>{const last=ts.filter(t=>t.champion&&!t.regional).slice(-1)[0],live=ts.find(t=>t.regional&&t.live),lt=last&&teamInfo(last.champion);return `<div class="wk-feature">${last?`<a class="wk-spot${W.teams?.[last.champion]?.photo?' ph':''}" href="#/torneio/${last.id}"${W.teams?.[last.champion]?.photo?` style="--ph:url(${e(W.teams[last.champion].photo)})"`:''}><span class="wk-spot-k"><span class="si si-cup" aria-hidden="true"></span> ÚLTIMO CAMPEÃO</span><span class="wk-spot-logo">${logo(lt,'xl')}</span><b>${e(lt.name)}</b><small>${e(last.name)} · ${last.year}</small></a>`:''}${live?`<a class="wk-spot live" href="#/torneio/${live.id}"><span class="wk-spot-k"><i></i> AO VIVO</span><b>${e(live.name)} ${live.year}</b><small>Playoffs em andamento · ver chave e resultados</small><span class="wk-go">→</span></a>`:''}</div>`})()}</section>
  <div class="wk-grid2">
   <section><h2 class="st-h">MAIS <em>TÍTULOS</em></h2><ol class="wk-rank">${ranking.map(([k,l],i)=>`<li><b>${i+1}</b>${teamLink(k)}<span class="wk-n">${l.length} ${l.length>1?'títulos':'título'}</span></li>`).join('')}</ol></section>
   <section><h2 class="st-h">ATALHOS</h2><div class="wk-tiles">
    <a href="#/torneio/${REG_ID}"><strong>LSLOL Ceará 2026</strong><small>Em andamento · tabela, chave e stats</small></a>
    <a href="#/torneio/expoleague-26-2"><strong>Expoleague 26 · Split 2</strong><small>10 times · Arcadia campeã</small></a>
    <a href="#/times"><strong>Todos os times</strong><small>Títulos e elencos</small></a>
    <a href="#/jogadores"><strong>Jogadores</strong><small>Perfis com estatísticas</small></a>
    <a href="#/transferencias"><strong>Transferências</strong><small>Quem saiu e quem entrou</small></a>
    <a href="/estatisticas"><strong>Estatísticas ↗</strong><small>Números completos do LSLOL Ceará</small></a></div></section>
  </div>
  <section><h2 class="st-h">LINHA DO <em>TEMPO</em></h2><div class="wk-timeline">${eras.slice().reverse().map(g=>`<div class="wk-era"><h3>${e(g.k)}</h3><div class="wk-era-list">${g.items.slice().reverse().map(t=>`<a class="wk-tcard" href="#/torneio/${t.id}"><span class="wk-year">${t.year}</span><strong>${e(t.name)}</strong>${t.champion?`<span class="wk-champ">${logo(teamInfo(t.champion),'sm')}${e(teamInfo(t.champion).name)}</span>`:`<span class="wk-live">EM ANDAMENTO</span>`}</a>`).join('')}</div></div>`).join('')}
   <div class="wk-era wk-gap"><h3>2021 – 2024 · Tempos off</h3><p>Sem campeonatos registrados.</p></div></div></section>`;
  // reposiciona o "tempos off" entre 2020 e 2025
  const gap = app.querySelector('.wk-gap'), eraEls=[...app.querySelectorAll('.wk-era:not(.wk-gap)')];
  const before = eraEls.find(el=>/^2020/.test(el.querySelector('h3').textContent)); if (before) before.before(gap);
 }

 function pageTournaments(){
  setCrumbs([['#/torneios','Campeonatos']]);
  const list=allTournaments().slice().reverse(); let lastEra='';
  const card=t=>{ const c=t.champion?teamInfo(t.champion,t):null, v=t.runnerUp?teamInfo(t.runnerUp,t):null;
   return `<a class="wk-tc${t.live?' live':''}" href="#/torneio/${t.id}" style="--tc:${e(c?.color||'#46d68c')}"><span class="wk-tc-y">${t.year}</span><div class="wk-tc-b"><strong>${e(t.name)}</strong><small>${e(t.date||t.series||'')}</small></div>${c?`<div class="wk-tc-c">${logo(c,'sm')}<span><small><span class="si si-cup" aria-hidden="true"></span> CAMPEÃO</small><b>${e(c.name)}</b>${v?`<em>vice: ${e(v.name)}</em>`:''}</span></div>`:'<span class="wk-live">EM ANDAMENTO</span>'}</a>`; };
  app.innerHTML = `<div class="wk-head"><h1 class="wk-title">CAMPEONATOS <small>${list.length}</small></h1></div><div class="wk-tcs">${list.map(t=>{ const era=(t.era||'').split(' · ')[1]||''; const h=era&&era!==lastEra?`<h2 class="wk-era-h"><span>${e((t.era||'').split(' · ')[0])}</span>${e(era)}</h2>`:''; if(era) lastEra=era; return h+card(t); }).join('')}</div>`;
 }

 function matchRow(m){ // {a,b,win,vod,phase,sa,sb,date}
  const cls = k => m.win ? (m.win===k?'wk-w':'wk-l') : '';
  const score = (m.sa!=null&&m.sb!=null) ? `<b>${m.sa}</b> × <b>${m.sb}</b>` : (m.win?'<span class="wk-v">V</span>':'<span class="wk-q">?</span>');
  return `<tr><td class="wk-ph">${e(m.phase||'')}${m.date?`<small>${fmtDate(m.date)}</small>`:''}</td><td class="${cls(m.a)}">${teamLink(m.a,'sm')}</td><td class="wk-sc">${score}</td><td class="${cls(m.b)}">${teamLink(m.b,'sm')}</td><td>${m.vod?`<a class="wk-vod" href="${yt(m.vod)}" target="_blank" rel="noopener">VOD ↗</a>`:''}</td></tr>`;
 }
 const matchTable = list => `<div class="st-scroll"><table class="st-table wk-mt"><tbody>${list.map(matchRow).join('')}</tbody></table></div>`;

 function pageTournament(id){
  if (id===REG_ID) return pageRegional();
  const t = W.tournaments.find(x=>x.id===id); if (!t) return notFound();
  CTX = t;
  setCrumbs([['#/torneios','Campeonatos'],['',t.name+' '+(t.name.includes(String(t.year).slice(2))?'':t.year)]]);
  const info = [['Ano',t.year],['Data',t.date],['Série',t.series],['Formato',t.format],['Campeão',t.champion&&teamLink(t.champion,'sm')],['Vice',t.runnerUp&&teamLink(t.runnerUp,'sm')]].filter(x=>x[1]);
  let html = `<div class="wk-page"><aside class="wk-box">${t.champion?`<div class="wk-box-logo">${logo(teamInfo(t.champion),'xl')}<small>CAMPEÃO</small></div>`:''}<dl>${info.map(([k,v])=>`<dt>${k}</dt><dd>${typeof v==='string'&&!v.startsWith('<')?e(v):v}</dd>`).join('')}</dl></aside><div class="wk-body">${(()=>{const c=t.champion?teamInfo(t.champion,t):null;return `<div class="wk-ban team tour" style="--tc:${e(c?.color||'#46d68c')}">${c?.logo?`<img class="wk-ban-logo" src="${e(c.logo)}" alt="">`:''}<span class="wk-ban-k">${e([t.series,t.year].filter(Boolean).join(' · '))}</span><h1 class="wk-title">${e(t.name)}</h1>${c?`<span class="wk-chips"><a class="wk-chip gold" href="#/time/${e(c.key)}"><span class="si si-cup" aria-hidden="true"></span> Campeão: ${e(c.name)}</a>${t.runnerUp?`<a class="wk-chip" href="#/time/${e(t.runnerUp)}">Vice: ${e(teamInfo(t.runnerUp,t).name)}</a>`:''}${t.date?`<span class="wk-chip"><span class="si si-cal" aria-hidden="true"></span> ${e(t.date)}</span>`:''}</span>`:''}</div>`})()}`;
  html += t.about ? `<p class="wk-lead">${e(t.about)}</p>` : `<p class="wk-lead">${e(t.name)} ${t.year}: título de ${e(teamInfo(t.champion).name)}. Este campeonato aparece na linha do tempo da wiki antiga da LSLOL. Chaveamento e placares ainda não foram registrados aqui${t.rosters?'; o elenco mostra só quem já foi confirmado':''}.</p>`;
  if (t.standings) html += `<h2 class="st-h">CLASSIFICAÇÃO <small>${e(t.standingsLabel||'fase de pontos')}</small></h2><div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>#</th><th>Time</th><th>V</th><th>D</th><th></th></tr></thead><tbody>${t.standings.map((r,i)=>`<tr class="${i<2?'wk-top2':i<(t.qualify||6)?'wk-top6':'wk-out'}"><td>${i+1}</td><td>${teamLink(r[0],'sm')}</td><td><b>${r[1]}</b></td><td>${r[2]}</td><td><small>${e(r[3]||'')}</small></td></tr>`).join('')}</tbody></table></div><p class="st-tip">${e(t.standingsTip||'1º e 2º direto na semifinal superior · 3º a 6º nas quartas. Fonte: tabela exibida na transmissão.')}</p>`;
  if (t.playoffs) html += `<h2 class="st-h">PLAYOFFS</h2>${matchTable(t.playoffs)}<p class="st-tip">V = vencedor da série quando o placar não aparece no VOD.</p>`;
  if (t.games) { for (const wk of [...new Set(t.games.map(g=>g.wk))]) html += `<h2 class="st-h">FASE DE PONTOS <small>semana ${wk}</small></h2>${matchTable(t.games.filter(g=>g.wk===wk).map(g=>({...g,phase:'MD1'})))}`; html += `<p class="st-tip">? = vencedor ainda não conferido no VOD. Jogos por W.O. não têm vídeo.</p>`; }
  if (t.rosters) html += `<h2 class="st-h">ELENCOS <small>${e(t.rostersNote||'nicks como apareceram na transmissão')}</small></h2><div class="wk-rosters">${Object.entries(t.rosters).map(([k,l])=>`<div class="wk-rcard"><div class="wk-rhead">${teamLink(k,'sm')}${t.champion===k?' <span class="si si-cup" aria-hidden="true"></span>':''}</div>${l.map(x=>{const n=typeof x==='string'?x:x.n;return plink({id:pid(n),nick:n,role:typeof x==='string'?'':x.r})}).join('')}</div>`).join('')}</div>`;
  if (t.extra) html += `<h2 class="st-h">OUTROS VÍDEOS</h2><ul class="wk-list">${t.extra.map(x=>`<li><a href="${yt(x.vod)}" target="_blank" rel="noopener">${e(x.phase)}${x.a?` · ${e(teamInfo(x.a).name)} × ${e(teamInfo(x.b).name)}`:''} ↗</a></li>`).join('')}</ul>`;
  app.innerHTML = html + `</div></div>`;
 }

 function pageRegional(){
  setCrumbs([['#/torneios','Campeonatos'],['','LSLOL Ceará 2026']]);
  const st = R.standings(REG), champ = regChampion();
  const ms = (REG.matches||[]).map((m,i)=>({...m,i}));
  const conv = m => ({phase: m.stage==='regular' ? '' : (STAGE[m.stage]||m.stage), date:m.date, a: m.teamA?teamKeyOfReg(m.teamA):null, b: m.teamB?teamKeyOfReg(m.teamB):null, sa: m.status==='completed'?m.scoreA:null, sb: m.status==='completed'?m.scoreB:null, win: m.status==='completed'?teamKeyOfReg(m.scoreA>m.scoreB?m.teamA:m.teamB):null, vod: (m.stream||'').match(/v=([\w-]{11})/)?.[1]});
  const po = ms.filter(m=>m.stage!=='regular').sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||'')).map(conv);
  const reg = ms.filter(m=>m.stage==='regular'&&m.status==='completed').sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')).map(conv);
  const byId = Object.fromEntries(ms.map(m=>[m.id,m]));
  const bkTeam = (id, sc, won, done) => { const k = id?teamKeyOfReg(id):null; const t = k?teamInfo(k):null;
   return `<div class="bk-t${done?(won?' win':' lose'):''}">${t?`<a href="#/time/${e(k)}">${logo(t,'sm')}<span>${e(t.name.replace(/ (Esports|Gaming|Bydesk)$/i,''))}</span></a>`:'<span class="bk-tbd">a definir</span>'}<b>${done&&sc!=null?sc:''}</b></div>`; };
  const bkMatch = id => { const m = byId[id]; if (!m) return ''; const done = m.status==='completed', aw = done&&m.scoreA>m.scoreB; const vod=(m.stream||'').match(/v=([\w-]{11})/)?.[1];
   return `<div class="bk-m${id==='gf'?' gf':''}"><div class="bk-h"><span>${fmtDate(m.date).slice(0,5)}${m.time&&!done?' · '+e(m.time):''}</span><small>${id==='gf'||id==='lsf'?'MD5':'MD3'}</small></div>${bkTeam(m.teamA,m.scoreA,aw,done)}${bkTeam(m.teamB,m.scoreB,done&&!aw,done)}${vod?`<a class="bk-vod" href="${yt(vod)}" target="_blank" rel="noopener">VOD ↗</a>`:''}</div>`; };
  const col = (t, ids) => `<div class="bk-col"><div class="bk-ct">${t}</div><div class="bk-list">${ids.map(bkMatch).join('')}</div></div>`;
  const bracket = () => `<div class="bk-wrap"><div class="bk"><div class="bk-row"><div class="bk-lbl">CHAVE SUPERIOR</div><div class="bk-cols">${col('Quartas',['qf2','qf1'])}${col('Semifinais',['sf1','sf2'])}${col('Final superior',['uf'])}${col('Grande Final',['gf'])}</div></div><div class="bk-row"><div class="bk-lbl lo">CHAVE INFERIOR</div><div class="bk-cols">${col('Rodada 1',['lr1'])}${col('Rodada 2',['lr2'])}${col('Semi inferior',['lsf'])}${col('Final inferior',['lf'])}</div></div></div></div>`;
  const poRow = m => m.a&&m.b ? matchRow(m) : `<tr><td class="wk-ph">${e(m.phase)}<small>${fmtDate(m.date)}</small></td><td>${m.a?teamLink(m.a,'sm'):'<span class="wk-q">a definir</span>'}</td><td class="wk-sc">×</td><td>${m.b?teamLink(m.b,'sm'):'<span class="wk-q">a definir</span>'}</td><td></td></tr>`;
  app.innerHTML = `<div class="wk-page"><aside class="wk-box"><div class="wk-box-logo"><img class="wk-logo xl" src="assets/regional-ceara-icon.webp" alt=""><small>${champ?'CAMPEÃO: '+e(teamInfo(champ).name):'EM ANDAMENTO'}</small></div><dl><dt>Data</dt><dd>10/11 → 13/12/2026</dd><dt>Formato</dt><dd>${e(REG.about||'')}</dd><dt>Times</dt><dd>${(REG.participantIds||[]).length}</dd><dt>Premiação</dt><dd>R$ 450</dd><dt>Regulamento</dt><dd><a href="${e(REG.regulation)}" target="_blank" rel="noopener">PDF ↗</a></dd></dl>
   <a class="wk-btn" href="/campeonato?id=${REG_ID}">Página oficial ↗</a><a class="wk-btn" href="/estatisticas">Estatísticas ↗</a></aside>
   <div class="wk-body"><h1 class="wk-title">LSLOL Ceará <small>2026</small></h1>
   <p class="wk-lead">Campeonato online do Ceará organizado pela LSLOL. A fase regular foi em MD1, todos contra todos. Os playoffs do Top 6 são em eliminação dupla, com séries MD3 e Grande Final em MD5. Os resultados abaixo vêm direto do site e se atualizam sozinhos.</p>
   <h2 class="st-h">CLASSIFICAÇÃO <small>fase regular</small></h2><div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>#</th><th>Time</th><th>V</th><th>D</th><th>Pts</th></tr></thead><tbody>${st.map(r=>`<tr class="${r.rank<=2?'wk-top2':r.rank<=6?'wk-top6':'wk-out'}"><td>${r.rank}</td><td>${teamLink(teamKeyOfReg(r.team.id),'sm')}${(W.withdrawn||{})[teamKeyOfReg(r.team.id)]?' <small class="wk-wd-tag">desistiu</small>':''}</td><td><b>${r.wins}</b></td><td>${r.losses}</td><td>${r.points}</td></tr>`).join('')}</tbody></table></div>
   <h2 class="st-h">PLAYOFFS <small>eliminação dupla</small></h2>${bracket()}
   <h2 class="st-h">FASE REGULAR <small>${reg.length} jogos</small></h2>${matchTable(reg)}
   ${Object.keys(W.withdrawn||{}).length?`<h2 class="st-h">DESISTÊNCIAS <small>${Object.keys(W.withdrawn).length} times</small></h2><div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>Time</th><th>Motivo</th></tr></thead><tbody>${Object.entries(W.withdrawn).map(([k,m])=>`<tr><td>${teamLink(k,'sm')}</td><td>${e(m)}</td></tr>`).join('')}</tbody></table></div><p class="st-tip">Jogadores que saíram desses times e foram para outra equipe aparecem só no time atual.</p>`:''}</div></div>`;
 }

 function pageTeams(){
  setCrumbs([['#/times','Times']]);
  const keys = new Set([...Object.keys(W.teams), ...regTeams().map(t=>teamKeyOfReg(t.id))]);
  const list = [...keys].map(k=>({k,t:teamInfo(k),n:titlesOf(k).length})).sort((a,b)=>b.n-a.n||a.t.name.localeCompare(b.t.name,'pt-BR'));
  app.innerHTML = `<div class="wk-head"><h1 class="wk-title">TIMES <small>${list.length}</small></h1><a class="wk-btn" href="#/comparar-times"><span class="si si-vs" aria-hidden="true"></span> Comparar times</a></div><div class="wk-cards">${list.map(({k,t,n})=>`<a class="wk-card" href="#/time/${k}" style="--tc:${e(t.color||'#46d68c')}">${n?`<span class="wk-stars">${'★'.repeat(Math.min(n,5))}${n>5?`<i>+${n-5}</i>`:''}</span>`:''}${logo(t,'lg')}<strong>${e(t.name)}</strong><small>${e(t.tag)}${n?` · ${n} ${n>1?'títulos':'título'}`:''}</small>${t.reg?'<em class="wk-live-tag">LSLOL CEARÁ 2026</em>':''}</a>`).join('')}</div>`;
 }

 function pageTeam(key){
  const t = teamInfo(key); if (!t.hist && !t.reg) return notFound();
  setCrumbs([['#/times','Times'],['',t.name]]);
  const titles = titlesOf(key);
  const parts = allTournaments().filter(x => x.champion===key || x.runnerUp===key || x.standings?.some(r=>r[0]===key) || (x.placements&&key in x.placements) || (x.regional && t.regId && (REG.participantIds||[]).includes(t.regId)));
  const roster = rosterOf(t.reg).filter(p=>!(W.withdrawn||{})[key] || !regTeams().some(rt=>teamKeyOfReg(rt.id)!==key && !(W.withdrawn||{})[teamKeyOfReg(rt.id)] && rosterOf(rt).some(q=>pid(q.name)===pid(p.name))));
  const pl = players();
  const regMatches = t.regId ? (REG.matches||[]).filter(m=>m.status==='completed'&&(m.teamA===t.regId||m.teamB===t.regId)) : [];
  const w = regMatches.filter(m=>(m.teamA===t.regId)===(m.scoreA>m.scoreB)).length;
  app.innerHTML = `<div class="wk-page"${t.color?` style="--green:${e(t.color)};--gold:${e(t.color)}"`:''}><aside class="wk-box"><div class="wk-box-logo">${logo(t,'xl')}</div><dl><dt>Nome</dt><dd>${e(t.name)}</dd><dt>Tag</dt><dd>${e(t.tag)}</dd>${t.aka.length?`<dt>Também</dt><dd>${t.aka.map(e).join(', ')}</dd>`:''}${t.city?`<dt>Origem</dt><dd>${e(t.city)}</dd>`:''}${t.hist?.owner?`<dt>Dono</dt><dd><a href="#/jogador/${pid(t.hist.owner)}">${e(nick(t.hist.owner))}</a></dd>`:''}<dt>Títulos</dt><dd><b>${titles.length}</b></dd>${t.regId?`<dt>LSLOL Ceará 2026</dt><dd>${w}V · ${regMatches.length-w}D</dd>`:''}</dl>${t.note?`<p class="st-tip">${e(t.note)}</p>`:''}</aside>
  <div class="wk-body">${(()=>{const ph=W.teams?.[key]?.banner||W.teams?.[key]?.photo;return `<div class="wk-ban team${ph?' photo':''}${W.teams?.[key]?.banner?' wk-ban-collage':''}"${ph?` style="--splash:url(${e(ph)})"`:''}>`})()}${t.logo?`<img class="wk-ban-logo" src="${e(t.logo)}" alt="">`:''}<div class="wk-ban-acts"><a class="wk-share" href="#/comparar-times/${e(key)}" title="Comparar com outro time"><span class="si si-vs" aria-hidden="true"></span> <span>Comparar</span></a><button type="button" class="wk-share" data-share="/time/${e(key)}" title="Copiar link do time"><span class="si si-link" aria-hidden="true"></span> <span>Compartilhar</span></button></div><span class="wk-ban-k">${e(t.tag)}${titles.length?` · ${titles.length} ${titles.length>1?'títulos':'título'}`:''}${t.reg?' · LSLOL Ceará 2026':''}</span><h1 class="wk-title">${e(t.name)}</h1>${t.aka.length?`<span class="wk-ban-aka">também conhecido como ${t.aka.map(e).join(' · ')}</span>`:''}</div>
  ${(W.withdrawn||{})[key]?`<div class="wk-wd"><b>DESISTIU DO LSLOL CEARÁ 2026</b><span>Motivo: ${e(W.withdrawn[key])}</span></div>`:''}
  ${(()=>{const T=W.teams?.[key];return T?.photo?`<figure class="wk-photo"><img src="${e(T.photo)}" alt="Foto do time ${e(T.name)}" loading="lazy">${T.photoCap?`<figcaption><span>Da esquerda para a direita</span>${T.photoCap.map(([l,n])=>`<a href="#/jogador/${pid(n)}">${face(pid(n))}${e(l)}</a>`).join('')}</figcaption>`:''}</figure>`:''})()}
  ${titles.length?`<h2 class="st-h">TÍTULOS <small>${titles.length}</small></h2><div class="wk-trophies">${titles.map(x=>`<a href="#/torneio/${x.id}"><span class="si si-cup" aria-hidden="true"></span> <b>${e(x.name)}</b> ${x.year}</a>`).join('')}</div>`:''}
  ${(()=>{const G=W.teams?.[key]?.gallery;return G?.length?`<h2 class="st-h">GALERIA DE <em>CONQUISTAS</em></h2><div class="wk-gal">${G.map(g=>`<figure><a href="${e(g.src)}" target="_blank" rel="noopener"><img src="${e(g.src)}" alt="${e(g.cap||'')}" loading="lazy"></a>${g.cap?`<figcaption>${e(g.cap)}</figcaption>`:''}</figure>`).join('')}</div>`:''})()}
  ${(()=>{const h=rosterHistory(key);return h.length?`<h2 class="st-h">HISTÓRICO DE <em>ELENCO</em></h2><div class="wk-hist">${h.slice().reverse().map(g=>`<div class="wk-hrow"><div class="wk-hwhen"><a href="#/torneio/${g.t.id}"><b>${e(g.t.name)}</b></a><small>${g.t.year}${g.t.names?.[key]?` · como <b>${e(g.t.names[key].name)}</b>`:''}</small></div><div class="wk-hbody"><div class="wk-hplayers">${g.list.map(a=>plink(a, g.joined?.some(j=>j.id===a.id)?'in':'')).join('')}</div>${g.joined?.length||g.left?.length||g.renamed?.length?`<div class="wk-hdiff">${g.joined.length?`<span class="in">▲ Entrou: ${g.joined.map(a=>e(nick(a.nick))).join(', ')}</span>`:''}${g.left.length?`<span class="out">▼ Saiu: ${g.left.map(a=>e(nick(a.nick))).join(', ')}</span>`:''}${g.renamed.length?`<span class="ren"><span class="si si-pen" aria-hidden="true"></span> Mudou de nick: ${g.renamed.map(r=>`${e(nick(r[0]))} → ${e(nick(r[1]))}`).join(', ')}</span>`:''}</div>`:''}</div></div>`).join('')}</div><p class="st-tip">Comparação com o campeonato anterior do mesmo time. Nicks iguais à mesma pessoa foram unidos quando confirmados.</p>`:''})()}
  ${newsHTML(W.transfers.filter(x=>(x.from&&tkey(x.from)===key)||(x.to&&tkey(x.to)===key)).map(x=>({date:x.date,html:trNews(x,true)})),'NOTÍCIAS <small>transferências</small>')}
  ${roster.length?`<h2 class="st-h">ELENCO <small>LSLOL Ceará 2026</small></h2><div class="wk-roster">${roster.map(p=>{const s=pl.find(x=>x.slug===pid(p.name));return `<a href="#/jogador/${pid(p.name)}">${face(pid(p.name),'sm')}<strong>${e(nick(p.name))}</strong><small>${e(p.role||(s?.stats?ROLE[s.stats.role]||'':'Jogador'))}${s?.stats?` · ${s.stats.g} jogos · KDA ${s.stats.kda}`:''}</small></a>`}).join('')}</div>`:''}
  <h2 class="st-h">CAMPANHAS</h2><div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>Ano</th><th>Campeonato</th><th>Resultado</th></tr></thead><tbody>${parts.slice().reverse().map(x=>{let res=x.champion===key?'<span class="si si-cup" aria-hidden="true"></span> Campeão':x.runnerUp===key?'Vice':x.placements?.[key]?x.placements[key]:'';const s=x.standings?.findIndex(r=>r[0]===key);if(!res&&s>=0)res=`${s+1}º na fase de pontos (${x.standings[s][1]}-${x.standings[s][2]})`;if(!res&&x.regional)res=(W.withdrawn||{})[key]?`Desistiu · ${e(W.withdrawn[key])}`:(x.live&&regPlace(key))||(x.live?'Em andamento':'Participou');return `<tr><td>${x.year}</td><td><a href="#/torneio/${x.id}">${e(x.name)}</a>${x.names?.[key]?` <small class="wk-as">como ${e(x.names[key].name)}</small>`:''}</td><td>${res}</td></tr>`}).join('')}</tbody></table></div>
  ${regMatches.length?`<h2 class="st-h">PARTIDAS <small>LSLOL Ceará 2026</small></h2>${matchTable(regMatches.sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(m=>({phase:STAGE[m.stage]||'',date:m.date,a:teamKeyOfReg(m.teamA),b:teamKeyOfReg(m.teamB),sa:m.scoreA,sb:m.scoreB,win:teamKeyOfReg(m.scoreA>m.scoreB?m.teamA:m.teamB),vod:(m.stream||'').match(/v=([\w-]{11})/)?.[1]})))}`:''}
  </div></div>`;
 }

 function pagePlayers(){
  setCrumbs([['#/jogadores','Jogadores']]);
  const list = players();
  const row = p => { const st=p.stats, rl=playerRole(p), rk=roleOf(rl), av=W.faces[p.slug]?`<img src="${e(W.faces[p.slug])}" alt="" loading="lazy">`:st?.champs?.[0]?`<img src="assets/lol-champs/${e(st.champs[0][0])}.webp" alt="" loading="lazy" onerror="this.remove()">`:`<span>${e(nick(p.name).replace(PREFIX,'').slice(0,1).toUpperCase())}</span>`;
   return `<tr data-r="${rk}" data-cur="${p.current?1:0}" data-nick="${e(slug([...p.nicks].join(' ')))}"><td><a class="wk-pcell" href="#/jogador/${p.slug}"><i class="wk-av" style="--tc:${e(PROF[p.slug]?.color||teamInfo(p.teams[0]?.key||'').color||'#46d68c')}">${av}</i><b>${e(nick(p.name).replace(PREFIX,'')||nick(p.name))}</b></a></td><td>${p.teams.map(x=>teamLink(x.key,'sm')).join(' ')}</td><td>${roleTag(rk)}</td><td class="wk-num">${new Set(p.apps.map(a=>a.t.id)).size||'—'}</td><td class="wk-num">${st?.g??'—'}</td><td class="wk-num">${st?.kda!=null?`<b class="${st.kda>=4?'wk-good':st.kda<2?'wk-bad':''}">${st.kda}</b>`:'—'}</td><td>${st?.champs?.[0]?champ(st.champs[0][0]):''}</td></tr>`; };
  app.innerHTML = `<div class="wk-head"><h1 class="wk-title">JOGADORES <small>${list.length}</small></h1><a class="wk-btn" href="#/comparar"><span class="si si-vs" aria-hidden="true"></span> Comparar jogadores</a></div>
   <div class="wk-filters" id="wk-pf"><input type="search" placeholder="Filtrar por nick" aria-label="Filtrar por nick" data-q><div class="wk-seg">${[['','Todas'],['TOP','Topo'],['JG','Selva'],['MID','Meio'],['ADC','Atirador'],['SUP','Suporte']].map(([v,l],i)=>`<button type="button" data-role="${v}" class="${i?'':'on'}">${l}</button>`).join('')}</div><label class="wk-tg"><input type="checkbox" data-cur> Só quem está no LSLOL Ceará</label></div>
   <div class="st-scroll"><table class="st-table wk-table wk-plist"><thead><tr><th>Jogador</th><th>Time</th><th>Rota</th><th class="wk-num">Camps.</th><th class="wk-num">Jogos</th><th class="wk-num">KDA</th><th>Mais jogado</th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div><p class="st-tip">Jogadores do LSLOL Ceará 2026 primeiro. KDA e jogos são do LSLOL Ceará; elencos de 2014–2020 ainda estão incompletos.</p>`;
  const box=document.getElementById('wk-pf'), rows=[...app.querySelectorAll('.wk-plist tbody tr')]; let role='';
  const apply=()=>{ const q=slug(box.querySelector('[data-q]').value), cur=box.querySelector('[data-cur]').checked; rows.forEach(r=>{ r.hidden=(role&&r.dataset.r!==role)||(cur&&r.dataset.cur!=='1')||(q&&!r.dataset.nick.includes(q)); }); };
  box.addEventListener('input',apply); box.addEventListener('click',ev=>{ const b=ev.target.closest('[data-role]'); if(!b) return; role=b.dataset.role; box.querySelectorAll('[data-role]').forEach(x=>x.classList.toggle('on',x===b)); apply(); });
 }
 const champ = id => `<span class="wk-ch"><img src="assets/lol-champs/${e(id)}.webp" alt="" loading="lazy" onerror="this.remove()">${e(STATS?.champNames?.[id]||id)}</span>`;


 // ---------- histórico de times e notícias (estilo Leaguepedia) ----------
 const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 const tkey = x => W.teams[x] ? x : teamKeyOfReg(x);
 const RUMOR = /poss[ií]vel|especula|divulgada/i;
 const ROLEW = [[/\btopo\b/i,'TOP'],[/\bselva\b/i,'JG'],[/\bmeio\b/i,'MID'],[/\batirador\b/i,'ADC'],[/\bsuporte\b/i,'SUP']];
 const ROLEM = {TOP:'TOP',JUNGLE:'JG',MIDDLE:'MID',BOTTOM:'ADC',UTILITY:'SUP',Topo:'TOP',Selva:'JG',Meio:'MID',Atirador:'ADC',Suporte:'SUP'};
 const roleOf = txt => { if (ROLEM[txt]) return ROLEM[txt]; for (const [r,k] of ROLEW) if (r.test(txt||'')) return k; return ''; };
 function tDates(t){
  if (t.regional) return {s:'2026-11-10', e:'2026-12-13'};
  const str=String(t.date||''), y=(str.match(/\d{4}/g)||[]).pop()||String(t.year);
  const iso=(m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const r1=str.match(/^(\d{1,2})[–-](\d{1,2})\/(\d{1,2})/); if (r1) return {s:iso(r1[3],r1[1]), e:iso(r1[3],r1[2])};
  const dm=[...str.matchAll(/(\d{1,2})\/(\d{1,2})/g)];
  if (dm.length){ const a=dm[0], b=dm[dm.length-1]; return {s:iso(a[2],a[1]), e:iso(b[2],b[1])}; }
  const mn=[...str.toLowerCase().matchAll(/(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/g)].map(x=>MES.indexOf(x[1])+1);
  if (mn.length) return {s:iso(mn[0],1), e:iso(mn[mn.length-1],28), approx:true};
  return {s:`${y}-01-01`, e:`${y}-12-31`, approx:true, year:true};
 }
 const fmtMY = (d,approx,year) => !d ? '—' : (approx?'≈':'') + (year ? d.slice(0,4) : MES[+d.slice(5,7)-1]+' '+d.slice(0,4));
 const fmtDay = d => +d.slice(8,10)+' '+MES[+d.slice(5,7)-1]+' '+d.slice(0,4);
 function dur(a,b){ const A=new Date(a+'T12:00'), B=b?new Date(b+'T12:00'):new Date(); let m=(B.getFullYear()-A.getFullYear())*12+B.getMonth()-A.getMonth(), d=B.getDate()-A.getDate(); if(d<0){m--;d+=30;} if(m<0) return ''; const y=Math.floor(m/12); m%=12; return [y?y+'a':'', m?m+'m':'', (!y&&d)?d+'d':''].filter(Boolean).join(' ')||'0d'; }
 const roleTag = r => r ? `<span class="wk-role r-${r.toLowerCase()}">${r}</span>` : '';
 function stintsOf(p){
  const ev=[], seenT=new Set();
  p.apps.forEach(a=>{ const k=a.t.id+'|'+a.team; if(seenT.has(k))return; seenT.add(k); const d=tDates(a.t); ev.push({d:d.s,end:d.e,approx:d.approx,year:d.year,team:a.team,role:roleOf(a.role),app:a.t}); });
  W.transfers.filter(x=>pid(x.player)===p.slug && !RUMOR.test(x.note||'')).forEach(x=>ev.push({d:x.date,tr:x}));
  ev.sort((a,b)=>a.d.localeCompare(b.d)||(a.tr?1:-1));
  const st=[]; let cur=null;
  for (const v of ev){
   if (v.app){
    if (cur && cur.team===v.team && !cur.closed){ if(!cur.end||v.end>cur.end){cur.end=v.end;cur.endApprox=v.approx;cur.endYear=v.year;} cur.role=cur.role||v.role; }
    else { if (cur && !cur.closed && !cur.end) cur.end=v.d; cur={team:v.team,start:v.d,startApprox:v.approx,startYear:v.year,end:v.end,endApprox:v.approx,endYear:v.year,role:v.role,note:''}; st.push(cur); }
    continue;
   }
   const x=v.tr, from=x.from?tkey(x.from):null, to=x.to?tkey(x.to):null;
   if (from && from===to){ if(cur&&cur.team===to){ const r=roleOf(x.note); if(r) cur.role=r; } continue; }
   if (to && from && cur && !cur.closed && cur.team===to){ const pv=st[st.length-2]; if(pv&&pv.team===from){ pv.end=x.date; pv.endApprox=pv.endYear=false; cur.start=x.date; cur.startApprox=cur.startYear=false; } const r=roleOf(x.note); if(r) cur.role=r; continue; }
   if (to && !from && cur && !cur.closed && cur.team===to){ const r=roleOf(x.note); if(r) cur.role=r; continue; }
   if (cur && !cur.closed && (!from || cur.team===from)){ if (from || !cur.end || cur.end>=x.date){ cur.end=x.date; cur.endApprox=false; cur.endYear=false; } cur.closed=true; }
   if (to){ cur={team:to,start:x.date,role:roleOf(x.note),note:/reserva/i.test(x.note)?'Reserva':''}; st.push(cur); } else cur=null;
  }
  const nowKeys=new Set(p.current?p.teams.map(t=>t.key):[]);
  st.forEach(s=>{ if(!s.closed && nowKeys.has(s.team) && s===st.filter(x=>x.team===s.team).pop()){ s.end=null; s.now=true; if(!s.role) s.role=roleOf(playerRole(p)); } });
  return st;
 }
 function historyHTML(p){
  const st=stintsOf(p); if(!st.length) return '';
  return `<h2 class="st-h">HISTÓRICO DE <em>TIMES</em></h2><div class="st-scroll"><table class="st-table wk-table wk-th"><thead><tr><th>Time</th><th>Rota</th><th>Início</th><th>Fim</th><th>Tempo</th><th>Obs.</th></tr></thead><tbody>${st.slice().reverse().map(s=>`<tr${s.now?' class="wk-now"':''}><td>${teamLink(s.team,'sm')}</td><td>${roleTag(s.role)}</td><td>${fmtMY(s.start,s.startApprox,s.startYear)}</td><td>${s.now?'<b class="wk-cur">Atual</b>':fmtMY(s.end,s.endApprox,s.endYear)}</td><td>${s.startYear?'—':(s.start===s.end?'—':(s.startApprox?'≈':'')+dur(s.start,s.end))}</td><td><small>${e(s.note||'')}</small></td></tr>`).join('')}</tbody></table></div>`;
 }
 function newsHTML(items, title){
  if (!items.length) return '';
  const years=[...new Set(items.map(x=>x.date.slice(0,4)))].sort().reverse(), cur=years[0];
  return `<h2 class="st-h">${title}</h2><div class="wk-news"><div class="wk-ytabs">${years.map(y=>`<button type="button" class="wk-ytab${y===cur?' on':''}" data-y="${y}">${y}</button>`).join('')}</div>${years.map(y=>`<ul class="wk-nlist" data-y="${y}"${y===cur?'':' hidden'}>${items.filter(x=>x.date.startsWith(y)).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<li>${x.html}</li>`).join('')}</ul>`).join('')}</div>`;
 }
 const tagLink = k => { const t=teamInfo(k); return `<a class="wk-ntag" href="#/time/${e(k)}" title="${e(t.name)}">${logo(t,'sm')}<b>${e(t.tag||t.name)}</b></a>`; };
 function trNews(x, who){
  const from=x.from?tkey(x.from):null, to=x.to?tkey(x.to):null, r=roleOf(x.note), rum=RUMOR.test(x.note||'');
  const pl = `<a href="#/jogador/${pid(x.player)}"><b>${e((W.mainNick||{})[pid(x.player)]||nick(x.player))}</b></a>`;
  return `${tagLink(to||from)}<div><span class="wk-nd">${fmtDay(x.date)}</span>${rum?'<span class="wk-rum">rumor</span>':''}${roleTag(r)} ${who?pl+' · ':''}${e(x.note)}</div>`;
 }
 document.addEventListener('click', ev => { const b=ev.target.closest('.wk-ytab'); if(!b) return; const box=b.closest('.wk-news'); box.querySelectorAll('.wk-ytab').forEach(x=>x.classList.toggle('on',x===b)); box.querySelectorAll('.wk-nlist').forEach(u=>u.hidden=u.dataset.y!==b.dataset.y); });

 // ---------- perfil personalizável (canetinha) ----------
 const LINKS = [['instagram','Instagram','https://instagram.com/'],['twitch','Twitch','https://twitch.tv/'],['tiktok','TikTok','https://tiktok.com/@'],['youtube','YouTube','https://youtube.com/@'],['riot','Riot ID','']];
 const chIcon = id => `<img src="assets/lol-champs/${e(id)}.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='https://ddragon.leagueoflegends.com/cdn/img/champion/tiles/${e(ddId(id))}_0.jpg'">`;
 function titlesHTML(p){
  const seen=new Set(), list=[];
  for (const a of p.apps.slice().sort((x,y)=>y.ti-x.ti)) if (a.t.champion && a.t.champion===a.team && !seen.has(a.t.id)) { seen.add(a.t.id); list.push(a); }
  if (!list.length) return '';
  return `<section class="wk-ptitles"><h2 class="st-h">TÍTULOS <small>${list.length}</small></h2><div class="wk-trophies">${list.map(a=>`<a href="#/torneio/${e(a.t.id)}"><span class="si si-cup" aria-hidden="true"></span> <b>${e(a.t.name)}</b> ${a.t.year}<small>${e(teamInfo(a.team,a.t).name)}</small></a>`).join('')}</div></section>`;
 }
 function aboutHTML(slug){
  const pf=PROF[slug]; if(!pf) return '';
  const links=LINKS.filter(([k])=>pf.links?.[k]).map(([k,l,u])=>u?`<a class="wk-sl" href="${u}${encodeURIComponent(pf.links[k])}" target="_blank" rel="noopener nofollow ugc"><b>${l}</b> ${e(pf.links[k])}</a>`:`<span class="wk-sl"><b>${l}</b> ${e(pf.links[k])}</span>`).join('');
  const ch=(pf.champs||[]).map(c=>`<span class="wk-fav">${chIcon(c)}${e(STATS?.champNames?.[c]||c)}</span>`).join('');
  if(!pf.bio&&!links&&!ch) return '';
  return `<section class="wk-about">${pf.bio?`<p class="wk-bio">${e(pf.bio)}</p>`:''}<div class="wk-about-row">${ch?`<div class="wk-favs"><small>Favoritos</small>${ch}</div>`:''}${links?`<div class="wk-sls">${links}</div>`:''}</div></section>`;
 }
 let CHAMPS=null;
 async function champList(){
  if(CHAMPS) return CHAMPS;
  try{ const v=(await (await fetch('https://ddragon.leagueoflegends.com/api/versions.json')).json())[0]; const d=await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${v}/data/pt_BR/champion.json`)).json(); CHAMPS=Object.values(d.data).map(c=>[c.id,c.name]).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')); }
  catch{ CHAMPS=Object.entries(STATS?.champNames||{}).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')); }
  return CHAMPS;
 }
 const readRaw = (file,max) => new Promise((res,rej)=>{ if(file.size>max) return rej(new Error('GIF muito grande (máximo 900 KB).')); const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(new Error('Não deu para abrir esse arquivo.')); r.readAsDataURL(file); });
 function fitBg(file){
  return new Promise((res,rej)=>{ const img=new Image(), url=URL.createObjectURL(file);
   img.onload=()=>{ const k=Math.min(1,1400/img.width), c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); let q=.82,out=c.toDataURL('image/jpeg',q); while(out.length>580000&&q>.35){q-=.1;out=c.toDataURL('image/jpeg',q);} if(!out.startsWith('data:image/jpeg')) out=c.toDataURL('image/jpeg',.8); res(out); };
   img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('Não deu para abrir essa imagem.'));}; img.src=url; });
 }
 const pickImage = (file, kind) => file.type==='image/gif' ? readRaw(file,900000) : kind==='bg' ? fitBg(file) : cropPhoto(file);
 const skinCache = {};
 async function skinsOf(id){
  if(skinCache[id]) return skinCache[id];
  try{ const v=(await (await fetch('https://ddragon.leagueoflegends.com/api/versions.json')).json())[0]; const d=await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${v}/data/pt_BR/champion/${id}.json`)).json(); skinCache[id]=d.data[id].skins.filter(k=>k.parentSkin==null&&!/\(.+\)$/.test(k.name)).map(k=>({num:k.num,name:k.num===0?'Padrão':k.name})); }
  catch{ skinCache[id]=[{num:0,name:'Padrão'}]; }
  return skinCache[id];
 }
 function cropPhoto(file){
  return new Promise((res,rej)=>{ const img=new Image(), url=URL.createObjectURL(file);
   img.onload=()=>{ const S=320, c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d'); const m=Math.min(img.width,img.height); g.drawImage(img,(img.width-m)/2,Math.max(0,(img.height-m)/2-m*.08),m,m,0,0,S,S); URL.revokeObjectURL(url); let q=.86, out=c.toDataURL('image/jpeg',q); while(out.length>150000&&q>.4){q-=.1;out=c.toDataURL('image/jpeg',q);} if(!out.startsWith('data:image/jpeg')) out=c.toDataURL('image/jpeg',.85); res(out); };
   img.onerror=()=>{URL.revokeObjectURL(url);rej();}; img.src=url; });
 }
 async function openEditor(slug){
  const p=players().find(x=>x.slug===slug); if(!p) return;
  const pf=PROF[slug]||{}, L=pf.links||{};
  let photo=null, keep=true, bgData=null, keepBg=true, champSel=pf.champ?{...pf.champ}:null;
  const dlg=document.createElement('dialog'); dlg.className='wk-ed';
  dlg.innerHTML=`<form method="dialog" class="wk-ed-in"><header><span class="st-h-k">EDITAR PERFIL</span><h2>${e(nick(p.name))}</h2><p>Qualquer pessoa pode editar. Tudo fica guardado e a organização pode desfazer bagunça.</p></header>
   <div class="wk-ed-ph"><div class="wk-ed-prev">${W.faces[slug]?`<img src="${e(W.faces[slug])}" alt="">`:'<span>sem foto</span>'}</div><div><label class="wk-ed-btn">Escolher foto<input type="file" accept="image/*" hidden name="file"></label>${W.faces[slug]?'<button type="button" class="wk-ed-link" data-rm>remover foto</button>':''}${W.faces[slug]?'<button type="button" class="wk-ed-link wk-ed-adj" data-adj>ajustar foto atual</button>':''}<small>Depois de escolher, arraste e use o zoom para enquadrar. GIF também vale (até 900 KB), mas sem recorte.</small></div></div>
   <div class="wk-crop" hidden><div class="wk-crop-frame"><img alt="" draggable="false"></div><div class="wk-crop-ctl"><label>Zoom<input type="range" min="1" max="4" step="0.01" value="1" name="zoom"></label><div class="wk-crop-btns"><button type="button" data-rot>↻ girar</button><button type="button" data-center>centralizar</button></div><small>Arraste a foto para posicionar. No PC, a rodinha do mouse também dá zoom.</small></div></div>
   <fieldset><legend>Campeão do perfil <small>aparece na caixa ao lado e no fundo</small></legend><input name="mainch" list="wk-champs" value="${e(pf.champ?.name||'')}" placeholder="Digite o campeão" autocomplete="off"><div class="wk-ed-skins"></div></fieldset>
   <fieldset><legend>Fundo do perfil <small>imagem ou GIF (até 900 KB); se tiver, vale no lugar da skin</small></legend><div class="wk-ed-bg"><div class="wk-ed-bgprev"${pf.bg?` style="background-image:url(${e(pf.bg)})"`:''}>${pf.bg?'':'sem fundo'}</div><div><label class="wk-ed-btn">Escolher fundo<input type="file" accept="image/*" hidden name="bgfile"></label>${pf.bg?'<button type="button" class="wk-ed-link" data-rmbg>remover fundo</button><button type="button" class="wk-ed-link wk-ed-adj" data-adjbg>ajustar fundo atual</button>':''}</div></div><div class="wk-crop wk-crop-bg" hidden><div class="wk-crop-frame wk-bgframe"><img alt="" draggable="false"></div><div class="wk-crop-ctl"><label>Zoom<input type="range" min="1" max="4" step="0.01" value="1" name="bgzoom"></label><div class="wk-crop-btns"><button type="button" data-bgcenter>centralizar</button></div><small>Arraste para escolher a parte que aparece no banner. GIF entra sem recorte.</small></div></div></fieldset>
   <div class="wk-ed-color"><label>Cor do perfil<input type="color" name="color" value="${e(pf.color||'#46d68c')}"></label><label class="wk-ed-def"><input type="checkbox" name="nocolor" ${pf.color?'':'checked'}> usar a cor padrão</label></div>
   <label>Frase <small>até 90 letras</small><input name="quote" maxlength="90" value="${e(pf.quote||'')}" placeholder="Ex.: Main suporte desde 2019"></label>
   <label>Sobre <small>até 400 letras</small><textarea name="bio" maxlength="400" rows="4" placeholder="Times, conquistas, estilo de jogo...">${e(pf.bio||'')}</textarea></label>
   <fieldset><legend>Campeões favoritos <small>até 3</small></legend><div class="wk-ed-ch">${[0,1,2].map(i=>`<input name="ch${i}" list="wk-champs" value="${e(pf.champs?.[i]?(STATS?.champNames?.[pf.champs[i]]||pf.champs[i]):'')}" placeholder="Campeão ${i+1}" autocomplete="off">`).join('')}</div><datalist id="wk-champs"></datalist></fieldset>
   <fieldset><legend>Redes</legend><div class="wk-ed-links">${LINKS.map(([k,l])=>`<label>${l}<input name="l_${k}" maxlength="40" value="${e(L[k]||'')}" placeholder="${k==='riot'?'Nick#TAG':'@usuario'}" autocomplete="off"></label>`).join('')}</div></fieldset>
   <p class="wk-ed-err" hidden></p>
   <footer><button type="button" class="wk-ed-cancel" value="cancel">Cancelar</button><button type="submit" class="wk-ed-save">SALVAR</button></footer></form>`;
  document.body.append(dlg); dlg.showModal();
  const f=dlg.querySelector('form'), err=dlg.querySelector('.wk-ed-err'), prev=dlg.querySelector('.wk-ed-prev'), bgPrev=dlg.querySelector('.wk-ed-bgprev');
  const close=()=>{dlg.close();dlg.remove();};
  dlg.querySelector('.wk-ed-cancel').onclick=close; dlg.addEventListener('cancel',ev=>{ev.preventDefault();close();});
  champList().then(list=>{ dlg.querySelector('#wk-champs').innerHTML=list.map(([id,n])=>`<option value="${e(n)}">`).join(''); });
  // ----- recorte: zoom, arrastar, girar -----
  const cropBox=dlg.querySelector('.wk-crop'), frame=dlg.querySelector('.wk-crop-frame'), cimg=frame.querySelector('img');
  const C={img:null,rot:0,z:1,x:0,y:0,on:false};
  const FR=()=>frame.clientWidth||240;
  const dims=()=>{ const w=C.img.naturalWidth, h=C.img.naturalHeight; return C.rot%180?[h,w]:[w,h]; };
  const base=()=>{ const [w,h]=dims(); return FR()/Math.min(w,h); };
  const clamp=()=>{ const [w,h]=dims(), k=base()*C.z, mx=Math.max(0,(w*k-FR())/2), my=Math.max(0,(h*k-FR())/2); C.x=Math.min(mx,Math.max(-mx,C.x)); C.y=Math.min(my,Math.max(-my,C.y)); };
  const draw=()=>{ if(!C.img) return; clamp(); const k=base()*C.z; cimg.style.width=C.img.naturalWidth*k+'px'; cimg.style.height=C.img.naturalHeight*k+'px'; cimg.style.transform=`translate(-50%,-50%) translate(${C.x}px,${C.y}px) rotate(${C.rot}deg)`; };
  const exportCrop=()=>{ const S=320, c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d'), r=S/FR(), k=base()*C.z*r; g.fillStyle='#0b1814'; g.fillRect(0,0,S,S); g.translate(S/2+C.x*r,S/2+C.y*r); g.rotate(C.rot*Math.PI/180); g.drawImage(C.img,-C.img.naturalWidth*k/2,-C.img.naturalHeight*k/2,C.img.naturalWidth*k,C.img.naturalHeight*k); let q=.88,out=c.toDataURL('image/jpeg',q); while(out.length>150000&&q>.4){q-=.1;out=c.toDataURL('image/jpeg',q);} if(!out.startsWith('data:image/jpeg')) out=c.toDataURL('image/jpeg',.86); return out; };
  const preview=()=>{ if(!C.on) return; photo=exportCrop(); keep=true; prev.innerHTML=`<img src="${photo}" alt="">`; };
  async function startCrop(src){
   const im=new Image(); im.crossOrigin='anonymous';
   await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('Não deu para abrir essa imagem.')); im.src=src; });
   Object.assign(C,{img:im,rot:0,z:1,x:0,y:0,on:true}); cimg.src=src; f.zoom.value=1; cropBox.hidden=false; requestAnimationFrame(()=>{draw();preview();});
  }
  f.zoom.oninput=()=>{ C.z=+f.zoom.value; draw(); preview(); };
  frame.addEventListener('wheel',ev=>{ if(!C.on) return; ev.preventDefault(); C.z=Math.min(4,Math.max(1,C.z*(ev.deltaY<0?1.08:1/1.08))); f.zoom.value=C.z; draw(); preview(); },{passive:false});
  let drag=null;
  frame.addEventListener('pointerdown',ev=>{ if(!C.on) return; ev.preventDefault(); frame.setPointerCapture(ev.pointerId); drag={px:ev.clientX,py:ev.clientY,x:C.x,y:C.y}; frame.classList.add('grab'); });
  frame.addEventListener('pointermove',ev=>{ if(!drag) return; C.x=drag.x+(ev.clientX-drag.px); C.y=drag.y+(ev.clientY-drag.py); draw(); });
  const endDrag=()=>{ if(!drag) return; drag=null; frame.classList.remove('grab'); preview(); };
  frame.addEventListener('pointerup',endDrag); frame.addEventListener('pointercancel',endDrag);
  dlg.querySelector('[data-rot]').onclick=()=>{ C.rot=(C.rot+90)%360; draw(); preview(); };
  dlg.querySelector('[data-center]').onclick=()=>{ C.x=0; C.y=0; draw(); preview(); };
  dlg.querySelector('[data-adj]')?.addEventListener('click',()=>{ err.hidden=true; startCrop(W.faces[slug]).catch(x=>{err.hidden=false;err.textContent=x.message;}); });
  f.file.onchange=async()=>{ const fl0=f.file.files[0]; if(fl0&&fl0.type!=='image/gif'){ if(fl0.size>15e6){err.hidden=false;err.textContent='Foto muito grande.';return;} err.hidden=true; const u=URL.createObjectURL(fl0); try{ await startCrop(u); }catch(x){ err.hidden=false; err.textContent=x.message; } return; } C.on=false; cropBox.hidden=true; const fl=f.file.files[0]; if(!fl) return; if(fl.size>15e6){err.hidden=false;err.textContent='Foto muito grande.';return;} try{ photo=await pickImage(fl,'photo'); keep=true; prev.innerHTML=`<img src="${photo}" alt="">`; err.hidden=true; }catch(x){ err.hidden=false; err.textContent=x?.message||'Não deu para abrir essa imagem.'; } };
  const bgBox=dlg.querySelector('.wk-crop-bg'), bframe=bgBox.querySelector('.wk-crop-frame'), bimg=bframe.querySelector('img');
  const B={img:null,z:1,x:0,y:0,on:false};
  const bW=()=>bframe.clientWidth||300, bH=()=>bframe.clientHeight||100;
  const bBase=()=>Math.max(bW()/B.img.naturalWidth,bH()/B.img.naturalHeight);
  const bClamp=()=>{ const k=bBase()*B.z, mx=Math.max(0,(B.img.naturalWidth*k-bW())/2), my=Math.max(0,(B.img.naturalHeight*k-bH())/2); B.x=Math.min(mx,Math.max(-mx,B.x)); B.y=Math.min(my,Math.max(-my,B.y)); };
  const bDraw=()=>{ if(!B.img) return; bClamp(); const k=bBase()*B.z; bimg.style.width=B.img.naturalWidth*k+'px'; bimg.style.height=B.img.naturalHeight*k+'px'; bimg.style.transform=`translate(-50%,-50%) translate(${B.x}px,${B.y}px)`; };
  const bExport=()=>{ const OW=1500, OH=500, c=document.createElement('canvas'); c.width=OW; c.height=OH; const g=c.getContext('2d'), r=OW/bW(), k=bBase()*B.z*r; g.translate(OW/2+B.x*r,OH/2+B.y*r); g.drawImage(B.img,-B.img.naturalWidth*k/2,-B.img.naturalHeight*k/2,B.img.naturalWidth*k,B.img.naturalHeight*k); let q=.82,out=c.toDataURL('image/jpeg',q); while(out.length>580000&&q>.35){q-=.1;out=c.toDataURL('image/jpeg',q);} if(!out.startsWith('data:image/jpeg')) out=c.toDataURL('image/jpeg',.8); return out; };
  const bPrev=()=>{ if(!B.on) return; bgData=bExport(); keepBg=true; bgPrev.style.backgroundImage=`url(${bgData})`; bgPrev.textContent=''; };
  async function startBgCrop(src){ const im=new Image(); im.crossOrigin='anonymous'; await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('Não deu para abrir essa imagem.')); im.src=src; }); Object.assign(B,{img:im,z:1,x:0,y:0,on:true}); bimg.src=src; f.bgzoom.value=1; bgBox.hidden=false; requestAnimationFrame(()=>{bDraw();bPrev();}); }
  f.bgzoom.oninput=()=>{ B.z=+f.bgzoom.value; bDraw(); bPrev(); };
  bframe.addEventListener('wheel',ev=>{ if(!B.on) return; ev.preventDefault(); B.z=Math.min(4,Math.max(1,B.z*(ev.deltaY<0?1.08:1/1.08))); f.bgzoom.value=B.z; bDraw(); bPrev(); },{passive:false});
  let bdrag=null;
  bframe.addEventListener('pointerdown',ev=>{ if(!B.on) return; ev.preventDefault(); bframe.setPointerCapture(ev.pointerId); bdrag={px:ev.clientX,py:ev.clientY,x:B.x,y:B.y}; bframe.classList.add('grab'); });
  bframe.addEventListener('pointermove',ev=>{ if(!bdrag) return; B.x=bdrag.x+(ev.clientX-bdrag.px); B.y=bdrag.y+(ev.clientY-bdrag.py); bDraw(); });
  const bEnd=()=>{ if(!bdrag) return; bdrag=null; bframe.classList.remove('grab'); bPrev(); };
  bframe.addEventListener('pointerup',bEnd); bframe.addEventListener('pointercancel',bEnd);
  dlg.querySelector('[data-bgcenter]').onclick=()=>{ B.x=0; B.y=0; bDraw(); bPrev(); };
  dlg.querySelector('[data-adjbg]')?.addEventListener('click',()=>{ err.hidden=true; startBgCrop(pf.bg).catch(x=>{err.hidden=false;err.textContent=x.message;}); });
  f.bgfile.onchange=async()=>{ const fb=f.bgfile.files[0]; if(fb&&fb.type!=='image/gif'){ if(fb.size>15e6){err.hidden=false;err.textContent='Imagem muito grande.';return;} err.hidden=true; try{ await startBgCrop(URL.createObjectURL(fb)); }catch(x){ err.hidden=false; err.textContent=x.message; } return; } B.on=false; bgBox.hidden=true; const fl=f.bgfile.files[0]; if(!fl) return; if(fl.size>15e6){err.hidden=false;err.textContent='Imagem muito grande.';return;} try{ bgData=await pickImage(fl,'bg'); keepBg=true; bgPrev.style.backgroundImage=`url(${bgData})`; bgPrev.textContent=''; err.hidden=true; }catch(x){ err.hidden=false; err.textContent=x?.message||'Não deu para abrir essa imagem.'; } };
  dlg.querySelector('[data-rmbg]')?.addEventListener('click',()=>{ B.on=false; bgBox.hidden=true; bgData=null; keepBg=false; bgPrev.style.backgroundImage=''; bgPrev.textContent='sem fundo'; });
  const skinBox=dlg.querySelector('.wk-ed-skins');
  async function showSkins(id){ if(!id){skinBox.innerHTML='';return;} skinBox.innerHTML='<small>carregando skins…</small>'; const list=await skinsOf(id); skinBox.innerHTML=list.map(k=>`<button type="button" class="wk-skin${champSel&&champSel.id===id&&champSel.skin===k.num?' on':''}" data-skin="${k.num}" title="${e(k.name)}"><img src="https://ddragon.leagueoflegends.com/cdn/img/champion/tiles/${e(ddId(id))}_${k.num}.jpg" alt="" loading="lazy"><span>${e(k.name)}</span></button>`).join(''); }
  skinBox.addEventListener('click',ev=>{ const b=ev.target.closest('[data-skin]'); if(!b||!champSel) return; champSel.skin=+b.dataset.skin; champSel.skinName=b.title; skinBox.querySelectorAll('.wk-skin').forEach(x=>x.classList.toggle('on',x===b)); });
  f.mainch.onchange=async()=>{ const list=await champList(), v=f.mainch.value.trim().toLowerCase(); const hit=list.find(([id,n])=>n.toLowerCase()===v||id.toLowerCase()===v); champSel=hit?{id:hit[0],skin:0,name:hit[1]}:null; showSkins(champSel?.id); };
  if(champSel) showSkins(champSel.id);

  f.color.oninput=()=>{f.nocolor.checked=false;};
  dlg.querySelector('[data-rm]')?.addEventListener('click',()=>{ C.on=false; cropBox.hidden=true; photo=null; keep=false; prev.innerHTML='<span>sem foto</span>'; });
  f.onsubmit=async ev=>{ ev.preventDefault(); err.hidden=true; if(C.on) photo=exportCrop(); if(B.on) bgData=bExport();
   const list=await champList(), byName=new Map(list.map(([id,n])=>[n.toLowerCase(),id])), ids=new Set(list.map(([id])=>id));
   const champs=[0,1,2].map(i=>f['ch'+i].value.trim()).filter(Boolean).map(v=>byName.get(v.toLowerCase())||(ids.has(v)?v:null));
   if(champs.includes(null)){ err.hidden=false; err.textContent='Escolha os campeões pela lista.'; return; }
   if(f.mainch.value.trim()&&!champSel){ err.hidden=false; err.textContent='Escolha o campeão do perfil pela lista.'; return; }
   const body={champ:f.mainch.value.trim()&&champSel?{id:champSel.id,skin:champSel.skin||0,name:champSel.name}:null, keepBg, color:f.nocolor.checked?'':f.color.value, quote:f.quote.value, bio:f.bio.value, champs, links:Object.fromEntries(LINKS.map(([k])=>[k,f['l_'+k].value])), keepPhoto:keep}; if(photo) body.photo=photo; if(bgData) body.bg=bgData;
   const btn=dlg.querySelector('.wk-ed-save'); btn.disabled=true; btn.textContent='SALVANDO…';
   try{ const r=await fetch('/api/profiles/'+encodeURIComponent(slug),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); const j=await r.json(); if(!r.ok) throw new Error(j.error||'Erro'); PROF[slug]=j; applyProfiles(); close(); route(); }
   catch(x){ err.hidden=false; err.textContent=x.message||'Não foi possível salvar.'; btn.disabled=false; btn.textContent='SALVAR'; }
  };
 }
 document.addEventListener('click', async ev => { const b=ev.target.closest('[data-share]'); if(!b) return;
  const url=location.origin+b.dataset.share, sp=b.querySelector('span'), old=sp?.textContent;
  try{ if(navigator.share&&matchMedia('(pointer:coarse)').matches){ await navigator.share({url,title:document.title}); return; } await navigator.clipboard.writeText(url); if(sp){sp.textContent='Link copiado!'; setTimeout(()=>sp.textContent=old,1800);} }catch{ prompt('Copie o link:',url); }
 });
 document.addEventListener('click', ev => { const b=ev.target.closest('[data-edit]'); if(b) openEditor(b.dataset.edit); });

 // ---------- comparar jogadores / times + card do jogador ----------
 const ROLEPT={TOP:'Topo',JUNGLE:'Selva',MIDDLE:'Meio',BOTTOM:'Atirador',UTILITY:'Suporte'};
 const playerRole = p => ROLEPT[p.stats?.role] || [...p.apps].sort((a,b)=>b.ti-a.ti).map(a=>a.role).find(r=>r&&r!=='Dono') || '';
 function playerTitles(p){ const seen=new Set(),out=[]; for(const a of p.apps.slice().sort((x,y)=>y.ti-x.ti)) if(a.t.champion&&a.t.champion===a.team&&!seen.has(a.t.id)){seen.add(a.t.id);out.push(a);} return out; }
 function allMatches(){
  const out=[]; const ts=allTournaments();
  ts.forEach((t,ti)=>{
   if (t.regional){ for (const m of (REG?.matches||[])) if (m.status==='completed'&&m.teamA&&m.teamB) out.push({t,ti,phase:(STAGE[m.stage]||''),date:m.date,a:teamKeyOfReg(m.teamA),b:teamKeyOfReg(m.teamB),sa:m.scoreA,sb:m.scoreB,win:teamKeyOfReg(m.scoreA>m.scoreB?m.teamA:m.teamB),vod:(m.stream||'').match(/v=([\w-]{11})/)?.[1]}); return; }
   for (const k of ['playoffs','games']) for (const m of (t[k]||[])) if (m.a&&m.b) out.push({...m,t,ti});
  });
  return out;
 }
 const tName = t => /\d/.test(t.name)?t.name:t.name+' '+t.year;
 const pick = (list, ph, go) => `<form class="wk-cmp-pick" data-go="${e(go)}"><input list="wk-cmp-list" name="q" placeholder="${e(ph)}" autocomplete="off" required><datalist id="wk-cmp-list">${list.map(([v,l])=>`<option value="${e(l)}" data-v="${e(v)}">`).join('')}</datalist><button type="submit">COMPARAR</button></form>`;
 document.addEventListener('submit', ev => { const f=ev.target.closest('.wk-cmp-pick'); if(!f) return; ev.preventDefault(); const q=f.q.value.trim().toLowerCase(); const o=[...f.querySelectorAll('option')].find(o=>o.value.toLowerCase()===q)||[...f.querySelectorAll('option')].find(o=>o.value.toLowerCase().includes(q)); if(o) location.hash=f.dataset.go+'/'+o.dataset.v; });
 function bar(label,a,b,lowBetter,fmt=v=>v){
  const na=+a, nb=+b, ok=!isNaN(na)&&!isNaN(nb)&&a!=null&&b!=null, win=ok&&na!==nb?((na>nb)!==!!lowBetter?'a':'b'):'';
  const mx=Math.max(Math.abs(na)||0,Math.abs(nb)||0,1e-9);
  return `<div class="wk-cb"><span class="v ${win==='a'?'win':''}">${a==null?'—':e(fmt(a))}</span><div class="t"><i class="l" style="width:${ok?Math.round(Math.abs(na)/mx*100):0}%"></i></div><small>${e(label)}</small><div class="t"><i class="r" style="width:${ok?Math.round(Math.abs(nb)/mx*100):0}%"></i></div><span class="v ${win==='b'?'win':''}">${b==null?'—':e(fmt(b))}</span></div>`;
 }
 function pageCompare(a,b){
  const pl=players(), A=pl.find(x=>x.slug===a), B=pl.find(x=>x.slug===b);
  setCrumbs([['#/jogadores','Jogadores'],['','Comparar']]);
  const opts=pl.map(x=>[x.slug,nick(x.name)]);
  if (!A){ app.innerHTML=`<h1 class="wk-title">COMPARAR <em>JOGADORES</em></h1><p class="wk-lead">Escolha o primeiro jogador.</p>${pick(opts,'Digite um jogador','#/comparar')}`; return; }
  if (!B){ app.innerHTML=`<h1 class="wk-title">${e(nick(A.name))} <em>×</em> ?</h1><p class="wk-lead">Com quem você quer comparar?</p>${pick(opts.filter(o=>o[0]!==a),'Digite outro jogador','#/comparar/'+a)}`; return; }
  const sa=A.stats, sb=B.stats, ta=playerTitles(A), tb=playerTitles(B);
  const head=(p,t)=>{const tm=teamInfo(p.teams[0]?.key||''); return `<a class="wk-ch-h" href="#/jogador/${e(p.slug)}" style="--tc:${e(PROF[p.slug]?.color||tm.color||'#46d68c')}">${W.faces[p.slug]?`<img src="${e(W.faces[p.slug])}" alt="">`:p.stats?.champs?.[0]?chIcon(p.stats.champs[0][0]):'<span class="wk-ch-q">?</span>'}<strong>${e(nick(p.name))}</strong><small>${e(tm.name)}${playerRole(p)?' · '+e(playerRole(p)):''}</small><b><span class="si si-cup" aria-hidden="true"></span> ${t.length}</b></a>`;};
  const champsA=new Map((sa?.champs||[]).map(c=>[c[0],c])), common=(sb?.champs||[]).filter(c=>champsA.has(c[0]));
  // jogaram juntos: mesmo time no mesmo campeonato
  const together=[]; for (const x of A.apps) if (B.apps.some(y=>y.t.id===x.t.id&&y.team===x.team) && !together.some(z=>z.t.id===x.t.id)) together.push(x);
  // confronto direto: time de A × time de B no mesmo campeonato
  const teamIn=(p,tid)=>new Set(p.apps.filter(x=>x.t.id===tid).map(x=>x.team));
  const h2h=allMatches().filter(m=>{const ka=teamIn(A,m.t.id), kb=teamIn(B,m.t.id); return (ka.has(m.a)&&kb.has(m.b)&&!ka.has(m.b))||(ka.has(m.b)&&kb.has(m.a)&&!kb.has(m.a));});
  const wa=h2h.filter(m=>m.win&&teamIn(A,m.t.id).has(m.win)).length, wb=h2h.filter(m=>m.win&&teamIn(B,m.t.id).has(m.win)).length;
  const st=k=>[sa?.[k]??null,sb?.[k]??null];
  app.innerHTML=`<div class="wk-cmp"><div class="wk-cmp-head">${head(A,ta)}<span class="wk-x">×</span>${head(B,tb)}</div>
   <div class="wk-cmp-acts"><button type="button" class="wk-share" data-share="/comparar/${e(a)}/${e(b)}" title="Copiar link do comparativo"><span class="si si-link" aria-hidden="true"></span> <span>Compartilhar</span></button><a href="#/comparar/${e(b)}/${e(a)}">⇄ inverter</a><a href="#/comparar/${e(a)}">trocar o segundo</a></div>
   <h2 class="st-h">CONFRONTO <em>DIRETO</em> <small>${h2h.length?`${wa} × ${wb} em séries`:'nunca se enfrentaram'}</small></h2>${h2h.length?matchTable(h2h.sort((x,y)=>y.ti-x.ti).map(m=>({...m,phase:m.t.name+(m.phase?' · '+m.phase:'')}))):''}
   <h2 class="st-h">LSLOL CEARÁ <em>2026</em></h2>${sa||sb?`<div class="wk-cbs">${bar('Jogos',...st('g'))}${bar('Vitórias',...st('w'))}${bar('KDA',...st('kda'))}${bar('Abates',...st('k'))}${bar('Mortes',...st('d'),true)}${bar('Assistências',...st('a'))}${bar('Part. abates %',...st('kp'))}${bar('CS/min',...st('csm'))}${bar('Ouro/min',...st('gpm'))}${bar('Mais abates num jogo',...st('best'))}</div>`:'<p class="wk-lead">Nenhum dos dois tem estatísticas no LSLOL Ceará.</p>'}
   <h2 class="st-h">TÍTULOS</h2><div class="wk-cmp-2"><div>${ta.map(x=>`<a class="wk-pl" href="#/torneio/${e(x.t.id)}"><span class="si si-cup" aria-hidden="true"></span> ${e(tName(x.t))}</a>`).join('')||'<span class="wk-q">nenhum</span>'}</div><div>${tb.map(x=>`<a class="wk-pl" href="#/torneio/${e(x.t.id)}"><span class="si si-cup" aria-hidden="true"></span> ${e(tName(x.t))}</a>`).join('')||'<span class="wk-q">nenhum</span>'}</div></div>
   ${common.length?`<h2 class="st-h">CAMPEÕES <em>EM COMUM</em></h2><div class="wk-cmp-ch">${common.map(c=>`<div>${chIcon(c[0])}<b>${e(STATS?.champNames?.[c[0]]||c[0])}</b><small>${champsA.get(c[0])[1]} × ${c[1]} jogos</small></div>`).join('')}</div>`:''}
   ${together.length?`<h2 class="st-h">JÁ JOGARAM <em>JUNTOS</em></h2><div class="wk-cmp-2 one">${together.map(x=>`<a class="wk-pl" href="#/torneio/${e(x.t.id)}">${e(x.t.name)} · ${e(teamInfo(x.team,x.t).name)}</a>`).join('')}</div>`:''}
  </div>`;
 }
 function pageCompareTeams(a,b){
  const keys=[...new Set([...Object.keys(W.teams),...regTeams().map(t=>teamKeyOfReg(t.id))])];
  const opts=keys.map(k=>[k,teamInfo(k).name]).sort((x,y)=>x[1].localeCompare(y[1],'pt-BR'));
  setCrumbs([['#/times','Times'],['','Comparar']]);
  if (!a||!opts.some(o=>o[0]===a)){ app.innerHTML=`<h1 class="wk-title">COMPARAR <em>TIMES</em></h1>${pick(opts,'Digite um time','#/comparar-times')}`; return; }
  if (!b||!opts.some(o=>o[0]===b)){ app.innerHTML=`<h1 class="wk-title">${e(teamInfo(a).name)} <em>×</em> ?</h1>${pick(opts.filter(o=>o[0]!==a),'Digite outro time','#/comparar-times/'+a)}`; return; }
  const A=teamInfo(a), B=teamInfo(b), ta=titlesOf(a), tb=titlesOf(b);
  const parts=k=>allTournaments().filter(x=>x.champion===k||x.runnerUp===k||x.standings?.some(r=>r[0]===k)||(x.placements&&k in x.placements)||(x.rosters&&k in x.rosters)||(x.regional&&teamInfo(k).regId&&(REG?.participantIds||[]).includes(teamInfo(k).regId))).length;
  const ms=allMatches(), rec=k=>{const l=ms.filter(m=>m.a===k||m.b===k);return [l.filter(m=>m.win===k).length,l.filter(m=>m.win&&m.win!==k).length];};
  const h2h=ms.filter(m=>(m.a===a&&m.b===b)||(m.a===b&&m.b===a)), wa=h2h.filter(m=>m.win===a).length, wb=h2h.filter(m=>m.win===b).length;
  const ra=rec(a), rb=rec(b), runs=k=>allTournaments().filter(x=>x.runnerUp===k).length;
  const head=t=>`<a class="wk-ch-h" href="#/time/${e(t.key)}" style="--tc:${e(t.color||'#46d68c')}">${logo(t,'xl')}<strong>${e(t.name)}</strong><small>${e(t.tag)}</small><b><span class="si si-cup" aria-hidden="true"></span> ${titlesOf(t.key).length}</b></a>`;
  app.innerHTML=`<div class="wk-cmp"><div class="wk-cmp-head">${head(A)}<span class="wk-x">×</span>${head(B)}</div>
   <div class="wk-cmp-acts"><a href="#/comparar-times/${e(b)}/${e(a)}">⇄ inverter</a><a href="#/comparar-times/${e(a)}">trocar o segundo</a></div>
   <h2 class="st-h">CONFRONTO <em>DIRETO</em> <small>${h2h.length?`${wa} × ${wb} em séries registradas`:'nenhum jogo registrado entre os dois'}</small></h2>${h2h.length?matchTable(h2h.sort((x,y)=>y.ti-x.ti).map(m=>({...m,phase:m.t.name+(m.phase?' · '+m.phase:'')}))):''}
   <h2 class="st-h">NÚMEROS</h2><div class="wk-cbs">${bar('Títulos',ta.length,tb.length)}${bar('Vices',runs(a),runs(b))}${bar('Campeonatos disputados',parts(a),parts(b))}${bar('Séries vencidas',ra[0],rb[0])}${bar('Séries perdidas',ra[1],rb[1],true)}</div>
   <h2 class="st-h">TÍTULOS</h2><div class="wk-cmp-2"><div>${ta.map(x=>`<a class="wk-pl" href="#/torneio/${e(x.id)}"><span class="si si-cup" aria-hidden="true"></span> ${e(tName(x))}</a>`).join('')||'<span class="wk-q">nenhum</span>'}</div><div>${tb.map(x=>`<a class="wk-pl" href="#/torneio/${e(x.id)}"><span class="si si-cup" aria-hidden="true"></span> ${e(tName(x))}</a>`).join('')||'<span class="wk-q">nenhum</span>'}</div></div>
  </div>`;
 }
 // ----- card do jogador (imagem para story) -----
 const loadImg=src=>new Promise(r=>{ if(!src) return r(null); const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>r(i); i.onerror=()=>r(null); i.src=src; });
 async function makeCard(p){
  try{ await Promise.all([document.fonts.load('80px Bimazone'),document.fonts.load('700 30px "Space Grotesk"'),document.fonts.load('500 30px "Space Grotesk"')]); }catch{}
  const W2=1080,H2=1920, c=document.createElement('canvas'); c.width=W2; c.height=H2; const g=c.getContext('2d');
  const pf=PROF[p.slug]||{}, tm=teamInfo(p.teams[0]?.key||''), col=pf.color||tm.color||'#46d68c', st=p.stats, titles=playerTitles(p);
  const champ=pf.champ?.id?[pf.champ.id,+pf.champ.skin||0]:st?.champs?.[0]?[st.champs[0][0],0]:null;
  const BODY='"Space Grotesk",Arial,sans-serif', DISP='Bimazone,Impact,sans-serif';
  g.fillStyle='#07110e'; g.fillRect(0,0,W2,H2);
  const splash=await loadImg(pf.bg?pf.bg:champ?`https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${ddId(champ[0])}_${champ[1]}.jpg`:'');
  if(splash){ const k=Math.max(W2/splash.width,1150/splash.height); g.globalAlpha=.75; g.drawImage(splash,(W2-splash.width*k)/2,0,splash.width*k,splash.height*k); g.globalAlpha=1; }
  let gr=g.createLinearGradient(0,350,0,1250); gr.addColorStop(0,'#07110e00'); gr.addColorStop(1,'#07110e'); g.fillStyle=gr; g.fillRect(0,0,W2,1300); g.fillStyle='#07110e'; g.fillRect(0,1250,W2,H2-1250);
  gr=g.createRadialGradient(W2/2,1500,0,W2/2,1500,900); gr.addColorStop(0,col+'40'); gr.addColorStop(1,col+'00'); g.fillStyle=gr; g.fillRect(0,0,W2,H2);
  const em=await loadImg('assets/lslol-emblem-hq.png'); if(em){ const s=86/Math.max(em.width,em.height); g.drawImage(em,60,64,em.width*s,em.height*s); }
  g.fillStyle='#eef6f1'; g.font='700 26px '+BODY; g.textBaseline='middle'; g.fillText('W I K I   L S L O L',170,108);
  // foto
  const ph=await loadImg(W.faces[p.slug]||(champ?`https://ddragon.leagueoflegends.com/cdn/img/champion/tiles/${ddId(champ[0])}_${champ[1]}.jpg`:''));
  const R=230, cx=W2/2, cy=620;
  g.save(); g.beginPath(); g.arc(cx,cy,R,0,7); g.closePath(); g.fillStyle='#0b1814'; g.fill(); g.clip(); if(ph){ const k=Math.max(2*R/ph.width,2*R/ph.height); g.drawImage(ph,cx-ph.width*k/2,cy-ph.height*k/2,ph.width*k,ph.height*k);} g.restore();
  g.lineWidth=12; g.strokeStyle=col; g.beginPath(); g.arc(cx,cy,R+6,0,7); g.stroke();
  const lg=await loadImg(tm.logo); if(lg){ const s=150/Math.max(lg.width,lg.height); g.drawImage(lg,cx+R-90,cy+R-120,lg.width*s,lg.height*s); }
  // nome
  const name=nick(p.name).replace(/^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|NW|CHN)\s+/i,'');
  g.textAlign='center'; g.fillStyle='#eef6f1'; let fs=130; g.font=fs+'px '+DISP; while(g.measureText(name).width>W2-120&&fs>60){fs-=4;g.font=fs+'px '+DISP;} g.fillText(name,cx,960);
  g.fillStyle=col; g.font='700 36px '+BODY; g.fillText([tm.name,playerRole(p)].filter(Boolean).join('  ·  ').toUpperCase(),cx,1050);
  if(pf.quote){ g.fillStyle='#e3c657'; g.font='italic 500 34px '+BODY; let q='“'+pf.quote+'”'; while(g.measureText(q).width>W2-140&&q.length>10) q=q.slice(0,-2)+'…”'; g.fillText(q,cx,1115); }
  // números
  const tiles=[['TÍTULOS',titles.length],['JOGOS',st?.g??'—'],['KDA',st?.kda??'—'],['VITÓRIAS',st?.w??'—']];
  const tw=220,gap=20,x0=(W2-(tw*4+gap*3))/2;
  tiles.forEach(([l,v],i)=>{ const x=x0+i*(tw+gap), y=1190; g.fillStyle='#0c1a16'; g.fillRect(x,y,tw,170); g.strokeStyle=col+'80'; g.lineWidth=2; g.strokeRect(x+1,y+1,tw-2,168); g.fillStyle=col; g.font='76px '+DISP; g.fillText(String(v),x+tw/2,y+76); g.fillStyle='#8fb3a1'; g.font='700 24px '+BODY; g.fillText(l,x+tw/2,y+138); });
  g.font='600 24px '+BODY; g.fillStyle='#5d7a6c'; g.fillText('NÚMEROS DO LSLOL CEARÁ 2026',cx,1395);
  // títulos
  let y=1460;
  if(titles.length){ g.fillStyle='#e3c657'; g.font='700 30px '+BODY; titles.slice(0,3).forEach(t=>{ g.fillText('<span class="si si-cup" aria-hidden="true"></span>  '+tName(t.t).toUpperCase(),cx,y); y+=50; }); }
  // favoritos
  const favs=(pf.champs?.length?pf.champs:(st?.champs||[]).map(c=>c[0])).slice(0,3);
  if(favs.length){ y=Math.max(y+20,1560); const s=120, fx=(W2-(favs.length*s+(favs.length-1)*36))/2;
   for(let i=0;i<favs.length;i++){ const im=await loadImg(`https://ddragon.leagueoflegends.com/cdn/img/champion/tiles/${ddId(favs[i])}_0.jpg`); const x=fx+i*(s+36); if(im){ g.save(); g.beginPath(); g.rect(x,y,s,s); g.clip(); g.drawImage(im,x,y,s,s); g.restore(); } g.strokeStyle=col; g.lineWidth=3; g.strokeRect(x,y,s,s); g.fillStyle='#cfe3d8'; g.font='700 22px '+BODY; g.fillText(STATS?.champNames?.[favs[i]]||favs[i],x+s/2,y+s+30); } }
  // rodapé
  g.fillStyle=col; g.fillRect(0,H2-120,W2,120); g.fillStyle='#06140e'; g.font='700 30px '+BODY; g.fillText('lslol.com.br/jogador/'+p.slug,cx,H2-60);
  return c;
 }
 async function openCard(slug){
  const p=players().find(x=>x.slug===slug); if(!p) return;
  const dlg=document.createElement('dialog'); dlg.className='wk-ed wk-card-dlg'; dlg.innerHTML='<div class="wk-ed-in"><header><span class="st-h-k">CARD DO JOGADOR</span><h2>Gerando…</h2></header><div class="wk-card-prev"></div><footer><button type="button" data-close>Fechar</button><button type="button" class="wk-ed-save" data-dl disabled>BAIXAR</button></footer></div>';
  document.body.append(dlg); dlg.showModal(); const close=()=>{dlg.close();dlg.remove();}; dlg.querySelector('[data-close]').onclick=close; dlg.addEventListener('cancel',ev=>{ev.preventDefault();close();});
  try{
   const cv=await makeCard(p), blob=await new Promise(r=>cv.toBlob(r,'image/png')), url=URL.createObjectURL(blob), file=new File([blob],`card-${slug}.png`,{type:'image/png'});
   dlg.querySelector('h2').textContent=nick(p.name); dlg.querySelector('.wk-card-prev').innerHTML=`<img src="${url}" alt="Card de ${e(nick(p.name))}">`;
   const dl=dlg.querySelector('[data-dl]'); dl.disabled=false;
   const canShare=navigator.canShare?.({files:[file]})&&matchMedia('(pointer:coarse)').matches; dl.textContent=canShare?'COMPARTILHAR':'BAIXAR';
   dl.onclick=async()=>{ if(canShare){ try{ await navigator.share({files:[file],text:location.origin+'/jogador/'+slug}); }catch{} return; } const a=document.createElement('a'); a.href=url; a.download=file.name; document.body.append(a); a.click(); a.remove(); };
  }catch{ dlg.querySelector('h2').textContent='Não deu para gerar o card.'; }
 }
 document.addEventListener('click', ev => { const b=ev.target.closest('[data-card]'); if(b) openCard(b.dataset.card); });
 const ROLEICON={TOP:'⛰️',JG:'🌿',MID:'✨',ADC:'🏹',SUP:'🛡️'};
 function heroChips(p){
  const tm=teamInfo(p.teams[0]?.key||''), rl=playerRole(p), rk=roleOf(rl), tn=playerTitles(p).length, nm=nick(p.name), clean=nm.replace(PREFIX,'').trim()||nm, tag=clean!==nm?nm.slice(0,nm.length-clean.length).trim():'';
  return `<div class="wk-chips"><a class="wk-chip team" href="#/time/${e(tm.key)}">${logo(tm,'sm')}${e(tm.name)}</a>${rl?`<span class="wk-chip r-${rk.toLowerCase()}">${ROLEICON[rk]||''} ${e(rl)}</span>`:''}${tn?`<span class="wk-chip gold"><span class="si si-cup" aria-hidden="true"></span> ${tn} ${tn>1?'títulos':'título'}</span>`:''}</div><h1 class="wk-title">${tag?`<small class="wk-tagpre">${e(tag)}</small>`:''}${e(clean)}</h1>`;
 }
 function pagePlayer(s){
  const p = players().find(x=>x.slug===s); if (!p) return notFound();
  setCrumbs([['#/jogadores','Jogadores'],['',nick(p.name)]]);
  const st = p.stats;
  const tr = W.transfers.filter(x=>pid(x.player)===s);
  app.innerHTML = `${(()=>{const c=PROF[p.slug]?.color||teamInfo(p.teams[0]?.key||'').color;return `<div class="wk-page"${c?` style="--green:${e(c)};--gold:${e(c)}"`:''}>`})()}<aside class="wk-box"><div class="wk-box-logo">${PROF[p.slug]?.champ?`<img class="wk-logo xl wk-round" src="https://ddragon.leagueoflegends.com/cdn/img/champion/tiles/${e(ddId(PROF[p.slug].champ.id))}_${+PROF[p.slug].champ.skin||0}.jpg" alt="">`:st?.champs?.[0]?`<img class="wk-logo xl wk-round" src="assets/lol-champs/${e(st.champs[0][0])}.webp" alt="">`:logo(teamInfo(p.teams[0].key),'xl')}</div><dl><dt>Nick</dt><dd>${e(p.name)}</dd>${p.nicks.size>1?`<dt>Outros nicks</dt><dd>${[...p.nicks].filter(n=>n!==nick(p.name)).map(e).join('<br>')}</dd>`:''}<dt>${p.current?'Time atual':'Último time'}</dt><dd>${p.teams.map(x=>teamLink(x.key,'sm')).join('<br>')}</dd>${(()=>{const seen=new Set(p.teams.map(x=>x.key)),past=[];p.apps.slice().sort((x,y)=>y.ti-x.ti).forEach(a=>{if(!seen.has(a.team)){seen.add(a.team);past.push(a);}});return past.length?`<dt>Já jogou por</dt><dd>${past.map(a=>teamLink(a.team,'sm',a.t)).join('<br>')}</dd>`:''})()}${st?`<dt>Rota</dt><dd>${ROLE[st.role]||st.role}</dd>`:''}${p.teams.some(x=>x.role)?`<dt>Função</dt><dd>${e(p.teams.map(x=>x.role).filter(Boolean).join(', '))}</dd>`:''}</dl></aside>
  <div class="wk-body">${(()=>{const pf=PROF[p.slug]||{}, sp=pf.bg?pf.bg:pf.champ?`https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${ddId(pf.champ.id)}_${+pf.champ.skin||0}.jpg`:(pf.champs?.[0]||st?.champs?.[0]?.[0])?`https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${ddId(pf.champs?.[0]||st.champs[0][0])}_0.jpg`:'';return `<div class="wk-ban${pf.bg?' wk-ban-custom':''}"${sp?` style="--splash:url(${e(sp)})"`:''}><div class="wk-ban-acts"><button type="button" class="wk-share" data-card="${e(p.slug)}" title="Gerar imagem para story"><span class="si si-img" aria-hidden="true"></span> <span>Card</span></button><a class="wk-share" href="#/comparar/${e(p.slug)}" title="Comparar com outro jogador"><span class="si si-vs" aria-hidden="true"></span> <span>Comparar</span></a><button type="button" class="wk-share" data-share="/jogador/${e(p.slug)}" title="Copiar link do perfil"><span class="si si-link" aria-hidden="true"></span> <span>Compartilhar</span></button><button type="button" class="wk-edit wk-edit-in" data-edit="${e(p.slug)}" title="Editar perfil" aria-label="Editar perfil"><span class="si si-pen" aria-hidden="true"></span> <span>Editar perfil</span></button></div>`})()}${face(p.slug,'big')}${heroChips(p)}${p.nicks.size>1?`<span class="wk-ban-aka">também conhecido como ${[...p.nicks].filter(n=>n!==nick(p.name)).slice(0,4).map(e).join(' · ')}</span>`:''}${PROF[p.slug]?.quote?`<q class="wk-quote">${e(PROF[p.slug].quote)}</q>`:''}</div>
  ${aboutHTML(p.slug)}
  ${titlesHTML(p)}
  ${st?`<h2 class="st-h">LSLOL CEARÁ <em>2026</em></h2><div class="wk-stats">${[['Jogos',st.g],['Vitórias',st.w],['KDA',st.kda],['Abates',st.k],['Mortes',st.d],['Assist.',st.a],['Part. abates',st.kp+'%'],['CS/min',st.csm],['Ouro/min',st.gpm],['Mais abates num jogo',st.best]].map(([k,v])=>`<div><b>${e(v??'—')}</b><small>${k}</small></div>`).join('')}</div>
   <h2 class="st-h">CAMPEÕES</h2><div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>Campeão</th><th>Jogos</th><th>Vitórias</th></tr></thead><tbody>${st.champs.map(c=>`<tr><td>${champ(c[0])}</td><td>${c[1]}</td><td>${c[2]}</td></tr>`).join('')}</tbody></table></div>`:`<p class="wk-lead">Ainda sem estatísticas registradas.</p>`}
  ${p.apps.length?`<h2 class="st-h">CARREIRA</h2><div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>Ano</th><th>Campeonato</th><th>Time</th><th>Nick usado</th><th>Resultado do time</th></tr></thead><tbody>${p.apps.slice().sort((a,b)=>b.ti-a.ti).filter((a,i,arr)=>arr.findIndex(x=>x.t.id===a.t.id&&x.team===a.team)===i).map(a=>{a={...a,nick:p.apps.filter(x=>x.t.id===a.t.id&&x.team===a.team).map(x=>nick(x.nick)).join(' / ')};const x=a.t,k=a.team;let res=x.champion===k?'<span class="si si-cup" aria-hidden="true"></span> Campeão':x.runnerUp===k?'Vice':x.placements?.[k]||'';if(!res&&x.regional)res=(W.withdrawn||{})[k]?'Time desistiu':(x.live&&regPlace(k))||(x.live?'Em andamento':'');return `<tr><td>${x.year}</td><td><a href="#/torneio/${x.id}">${e(x.name)}</a></td><td>${teamLink(k,'sm',x)}</td><td>${e(nick(a.nick))}${a.role?` <small>(${e(a.role)})</small>`:''}</td><td>${res}</td></tr>`}).join('')}</tbody></table></div>`:''}
  ${(()=>{const b=(W.bios||{})[p.slug];return b?`<h2 class="st-h">HISTÓRICO <em>ANTERIOR</em> <small>informado pelo jogador</small></h2>${b.teams?.length?`<p class="wk-lead">Times: ${b.teams.map(x=>`<span class="wk-pl">${e(x)}</span>`).join(' ')}</p>`:''}${b.results?.length?`<div class="st-scroll"><table class="st-table wk-table"><thead><tr><th>Ano</th><th>Campeonato</th><th>Resultado</th><th>Time</th></tr></thead><tbody>${b.results.map(r=>`<tr><td>${e(r[0])}</td><td>${e(r[1])}</td><td>${e(r[2])}</td><td>${e(r[3]||'—')}</td></tr>`).join('')}</tbody></table></div>`:''}`:''})()}
  ${historyHTML(p)}
  ${newsHTML(tr.map(x=>({date:x.date,html:trNews(x,false)})),'NOTÍCIAS <small>transferências</small>')}
  </div></div>`;
 }

 function pageTransfers(){
  setCrumbs([['#/transferencias','Transferências']]);
  const known=new Set(players().map(p=>p.slug)), MESN=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const list=W.transfers.slice().sort((a,b)=>b.date.localeCompare(a.date)); let lastM='';
  const item=x=>{ const id=pid(x.player), from=x.from?tkey(x.from):null, to=x.to?tkey(x.to):null, rum=RUMOR.test(x.note||''), r=roleOf(x.note), nm0=(W.mainNick||{})[id]||nick(x.player), nm=nm0.replace(PREFIX,'')||nm0;
   const av=W.faces[id]?`<img src="${e(W.faces[id])}" alt="" loading="lazy">`:`<span>${e(nm.replace(PREFIX,'').slice(0,1).toUpperCase())}</span>`;
   return `<li class="${rum?'rum':''}" data-rum="${rum?1:0}"><span class="wk-tl-d">${+x.date.slice(8,10)}<small>${MES[+x.date.slice(5,7)-1]}</small></span><i class="wk-av" style="--tc:${e(teamInfo(to||from||'').color||'#46d68c')}">${av}</i><div class="wk-tl-b"><div class="wk-tl-h">${known.has(id)?`<a href="#/jogador/${id}"><b>${e(nm)}</b></a>`:`<b>${e(nm)}</b>`}${roleTag(r)}${rum?'<span class="wk-rum">rumor</span>':''}</div><div class="wk-tl-mv">${from?teamLink(from,'sm'):'<span class="wk-q">sem time</span>'}<span class="wk-arrow">→</span>${to?teamLink(to,'sm'):'<span class="wk-q">sem time</span>'}</div><small>${e(x.note)}</small></div></li>`; };
  app.innerHTML=`<div class="wk-head"><h1 class="wk-title">TRANSFERÊNCIAS <small>${list.length}</small></h1></div><div class="wk-filters"><label class="wk-tg"><input type="checkbox" id="wk-norum"> Esconder rumores</label></div><ol class="wk-tl">${list.map(x=>{const k=x.date.slice(0,7);const h=k!==lastM?`<li class="wk-tl-m">${MESN[+k.slice(5)-1][0].toUpperCase()+MESN[+k.slice(5)-1].slice(1)} de ${k.slice(0,4)}</li>`:'';lastM=k;return h+item(x);}).join('')}</ol>`;
  document.getElementById('wk-norum').onchange=ev=>app.querySelectorAll('.wk-tl li[data-rum="1"]').forEach(li=>li.hidden=ev.target.checked);
 }

 function pageSearch(q){
  setCrumbs([['','Busca']]);
  const n = slug(q);
  const ts = allTournaments().filter(t=>slug(t.name+' '+t.year).includes(n));
  const tm = [...new Set([...Object.keys(W.teams),...regTeams().map(t=>teamKeyOfReg(t.id))])].map(teamInfo).filter(t=>slug([t.name,t.tag,...t.aka].join(' ')).includes(n));
  const pl = players().filter(p=>p.slug.includes(n)||[...p.nicks].some(k=>slug(k).includes(n)));
  app.innerHTML = `<h1 class="wk-title">BUSCA <small>“${e(q)}”</small></h1>${!ts.length&&!tm.length&&!pl.length?'<p class="wk-lead">Nada encontrado.</p>':''}
   ${tm.length?`<h2 class="st-h">TIMES <small>${tm.length}</small></h2><div class="wk-cards">${tm.map(t=>`<a class="wk-card" href="#/time/${t.key}">${logo(t,'lg')}<strong>${e(t.name)}</strong><small>${e(t.tag)}</small></a>`).join('')}</div>`:''}
   ${pl.length?`<h2 class="st-h">JOGADORES <small>${pl.length}</small></h2><div class="wk-roster">${pl.map(p=>`<a href="#/jogador/${p.slug}">${face(p.slug,'sm')}<strong>${e(nick(p.name))}</strong><small>${e(teamInfo(p.teams[0].key).name)}${p.stats?' · '+(ROLE[p.stats.role]||''):''}</small></a>`).join('')}</div>`:''}
   ${ts.length?`<h2 class="st-h">CAMPEONATOS <small>${ts.length}</small></h2><div class="wk-roster">${ts.map(t=>`<a href="#/torneio/${t.id}"><strong><span class="si si-cup" aria-hidden="true"></span> ${e(t.name)} ${t.year}</strong><small>${t.champion?'Campeão: '+e(teamInfo(t.champion,t).name):(t.live?'Em andamento':'')}</small></a>`).join('')}</div>`:''}`;
 }
 function notFound(){ setCrumbs([['','Não encontrado']]); app.innerHTML = `<h1 class="wk-title">PÁGINA NÃO ENCONTRADA</h1><p class="wk-lead"><a href="#/">Voltar ao início da wiki</a></p>`; }

 function route(){
  const [, page, arg] = decodeURIComponent(location.hash.replace(/^#/,'')).split('/');
  document.querySelectorAll('.wk-nav a').forEach(a=>a.classList.toggle('on', a.getAttribute('href')==='#/'+(page||'')));
  CTX = null;
  if (!page) pageHome();
  else if (page==='torneios') pageTournaments();
  else if (page==='torneio') pageTournament(arg);
  else if (page==='times') pageTeams();
  else if (page==='time') pageTeam(arg);
  else if (page==='jogadores') pagePlayers();
  else if (page==='jogador') pagePlayer(arg);
  else if (page==='transferencias') pageTransfers();
  else if (page==='comparar') { const [, , x, y] = decodeURIComponent(location.hash.replace(/^#/,'')).split('/'); pageCompare(x,y); }
  else if (page==='comparar-times') { const [, , x, y] = decodeURIComponent(location.hash.replace(/^#/,'')).split('/'); pageCompareTeams(x,y); }
  else if (page==='busca') pageSearch(arg||'');
  else notFound();
  window.scrollTo({top:0,behavior:'instant'});
 }

 document.getElementById('wk-search').addEventListener('submit', ev => { ev.preventDefault(); const q = ev.target.q.value.trim(); if (q) location.hash = '#/busca/' + encodeURIComponent(q); });
 // ---------- sugestões enquanto digita ----------
 (()=>{
  const form=document.getElementById('wk-search'), inp=form?.q; if(!inp) return;
  inp.setAttribute('autocomplete','off'); inp.setAttribute('role','combobox'); inp.setAttribute('aria-autocomplete','list'); inp.setAttribute('aria-expanded','false'); inp.setAttribute('aria-controls','wk-sug');
  const box=document.createElement('div'); box.id='wk-sug'; box.setAttribute('role','listbox'); box.hidden=true; form.appendChild(box);
  let IDX=null, cur=-1, items=[];
  const build=()=>{
   if(IDX) return IDX;
   const out=[];
   for (const p of players()){
    const team=p.teams?.[0]?.key, ti=team?teamInfo(team):null, role=p.stats?ROLE[p.stats.role]||'':'';
    const img=W.faces?.[p.slug]?`<img class="f" src="${e(W.faces[p.slug])}" alt="">`:p.stats?.champs?.[0]?`<img class="c" src="assets/lol-champs/${e(p.stats.champs[0][0])}.webp" alt="">`:`<span class="i">${e(nick(p.name).slice(0,2).toUpperCase())}</span>`;
    out.push({type:'Jogador',href:`#/jogador/${p.slug}`,name:nick(p.name),keys:[...p.nicks,p.name].map(slug),sub:[ti?.name,role].filter(Boolean).join(' · '),img,w:p.current?2:1});
   }
   for (const k of new Set([...Object.keys(W.teams),...regTeams().map(t=>teamKeyOfReg(t.id))])){
    const t=teamInfo(k), n=titlesOf(k).length;
    out.push({type:'Time',href:`#/time/${k}`,name:t.name,keys:[t.name,t.tag,...t.aka].map(slug),sub:[t.tag,n?`${n} ${n>1?'títulos':'título'}`:'',t.reg?'LSLOL Ceará 2026':''].filter(Boolean).join(' · '),img:logo(t,'sm').replace('wk-logo','wk-logo s'),w:3+n});
   }
   for (const t of allTournaments()){
    out.push({type:'Campeonato',href:`#/torneio/${t.id}`,name:`${t.name} ${t.year}`,keys:[t.name+' '+t.year,t.name,String(t.year)].map(slug),sub:t.champion?`Campeão: ${teamInfo(t.champion,t).name}`:(t.live?'Em andamento':''),img:'<span class="i t">🏆</span>',w:2});
   }
   if(REG||STATS) IDX=out; return out;
  };
  const score=(it,n)=>{let best=0;for(const k of it.keys){if(!k)continue;if(k===n)best=Math.max(best,100);else if(k.startsWith(n))best=Math.max(best,80);else if(k.split('-').some(w=>w.startsWith(n)))best=Math.max(best,60);else if(k.includes(n))best=Math.max(best,40);}return best?best+it.w:0;};
  const close=()=>{box.hidden=true;cur=-1;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');};
  const hl=(s,q)=>{const i=slug(s).indexOf(q);if(i<0||!q)return e(s);const pre=s.slice(0,i),mid=s.slice(i,i+q.length),post=s.slice(i+q.length);return e(pre)+'<mark>'+e(mid)+'</mark>'+e(post);};
  const render=()=>{
   const q=inp.value.trim(), n=slug(q); if(!n){close();return;}
   items=build().map(it=>({it,s:score(it,n)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.it.name.localeCompare(b.it.name,'pt-BR')).slice(0,8).map(x=>x.it);
   cur=-1;
   box.innerHTML=(items.length?items.map((it,i)=>`<a id="wk-sug-${i}" role="option" href="${it.href}" class="o">${it.img}<span class="t"><b>${hl(it.name,n)}</b><small>${e(it.sub||'')}</small></span><em>${it.type}</em></a>`).join(''):'<p class="none">Nada encontrado. Tente outro nome ou nick.</p>')+`<a class="all" href="#/busca/${encodeURIComponent(q)}">Ver todos os resultados para “${e(q)}” <span>↵</span></a>`;
   box.hidden=false; inp.setAttribute('aria-expanded','true');
  };
  const move=d=>{const os=[...box.querySelectorAll('a')];if(!os.length)return;cur=(cur+d+os.length)%os.length;os.forEach((o,i)=>o.classList.toggle('on',i===cur));inp.setAttribute('aria-activedescendant',os[cur].id||'');os[cur].scrollIntoView({block:'nearest'});};
  inp.addEventListener('input',render);
  inp.addEventListener('focus',()=>{if(inp.value.trim())render();});
  inp.addEventListener('keydown',ev=>{
   if(box.hidden)return;
   if(ev.key==='ArrowDown'){ev.preventDefault();move(1);}
   else if(ev.key==='ArrowUp'){ev.preventDefault();move(-1);}
   else if(ev.key==='Escape'){close();}
   else if(ev.key==='Enter'&&cur>=0){ev.preventDefault();const a=box.querySelectorAll('a')[cur];if(a){location.hash=a.getAttribute('href');inp.value='';close();inp.blur();}}
  });
  box.addEventListener('mousedown',ev=>ev.preventDefault());
  box.addEventListener('click',ev=>{const a=ev.target.closest('a');if(a){inp.value='';close();inp.blur();}});
  document.addEventListener('click',ev=>{if(!form.contains(ev.target))close();});
  window.addEventListener('hashchange',close);
 })();
 Promise.all([
  fetch('/api/state').then(r=>r.json()).then(s=>(s.state||s).tournaments?.[REG_ID]).catch(()=>null),
  fetch('assets/stats/regional.json').then(r=>r.json()).catch(()=>null),
  fetch('/api/profiles').then(r=>r.ok?r.json():{}).catch(()=>({}))
 ]).then(([reg, stats, prof]) => { REG = reg; STATS = stats; PROF = prof||{}; applyProfiles(); window.addEventListener('hashchange', route); route(); });
})();
