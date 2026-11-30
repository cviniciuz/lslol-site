(async()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let D;
try{D=await fetch('assets/stats/regional.json?v='+Date.now().toString(36).slice(0,6)).then(r=>{if(!r.ok)throw 0;return r.json();});}
catch(e){$('#st-cover').textContent='Não foi possível carregar as estatísticas agora. Tente atualizar a página.';return;}
const ROLE={TOP:'Top',JUNGLE:'Jungle',MIDDLE:'Mid',BOTTOM:'ADC',UTILITY:'Sup'};
const T=id=>D.teams[id]||{name:'?',tag:'?',logo:''};
const cn=c=>D.champNames[c]||c;
const PO=new Set(D.playoffTeams||[]);const po=id=>!PO.size||PO.has(id);
const icon=(c,cls='')=>`<img class="st-ic ${cls}" src="assets/lol-champs/${esc(c)}.webp" alt="${esc(cn(c))}" title="${esc(cn(c))}" width="32" height="32" loading="lazy">`;
/* fotos reais dos jogadores (mesmas da wiki) */
const FACE={lobogozador:'lobo-gozador',jijoca:'lobo-gozador',jijocademel:'lobo-gozador',uzi:'lobo-gozador',littlemessi:'little-messi',haruki:'little-messi',zederrota:'little-messi',russo:'russo',priviet:'russo',annyrq:'russo',che:'che',strat:'che',any:'any',carloz:'carloz',valhir:'carloz',carlos:'carloz',carlosbydesk:'carloz',hazeking:'haze-king',hazesk:'haze-king',hazesobralking:'haze-king',permalimittest:'haze-king',oliee:'oliee',zuoeni:'zuoeni',tibiti:'zuoeni',cacador:'nedibs',nedibs:'nedibs',nedib:'nedibs',omoitripa:'nedibs',extintor:'nedibs',toxic:'toxic',spitetoxic:'toxic',pilardaschamas:'toxic',tomaumcupcake:'toxic',xurimp:'xurimp',neybyu:'neybyu',neybiu:'neybyu',dusk:'dusk',duskera:'dusk',spirt:'spirt'};
const faceOf=n=>{const k=String(n).split('#')[0].replace(/^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|MMA|MKA|RNG|NW|CDC|CHN|APOLL|ATLAS|MNS)\s+/i,'').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');return FACE[k]?`assets/wiki/fotos/${FACE[k]}.webp`:'';};
const pic=(p,cls='')=>{const f=faceOf(p.name),c=p.champs?.[0]?.[0];return f?`<span class="st-face ${cls}"><img class="st-ic ${cls}" src="${f}" alt="" loading="lazy">${c?`<img class="st-mini" src="assets/lol-champs/${esc(c)}.webp" alt="${esc(cn(c))}" title="${esc(cn(c))}" loading="lazy">`:''}</span>`:(c?icon(c,cls):'');};
const logo=id=>T(id).logo?`<img class="st-logo" src="${esc(T(id).logo)}" alt="" width="20" height="20" loading="lazy">`:'';
const num=(v,d=0)=>v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const date=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'';
const P=D.players;P.forEach(p=>p.cr=p.cons?p.good/p.g:-1);const cons=p=>p.cons?`<button type="button" class="st-cons st-cons-${p.cons}" data-cons="${esc(p.name)}|${p.team}" aria-label="${p.good} de ${p.g} jogos bons. Ver detalhes">${p.good}/${p.g}</button>`:'<span class="st-cons-na" title="Precisa de 4 jogos ou mais">—</span>';
{const tip=document.createElement('div');tip.className='st-ctip';tip.hidden=true;document.body.appendChild(tip);let cur=null;
const LBL={alta:['ALTA','joga bem quase sempre'],media:['MÉDIA','alterna jogos bons e ruins'],baixa:['BAIXA','foi bem em poucos jogos']};
const show=b=>{const [n,t]=b.dataset.cons.split('|');const p=P.find(x=>x.name===n&&x.team===t);if(!p)return;cur=b;const pct=Math.round(100*p.good/p.g),L=LBL[p.cons];
tip.innerHTML=`<b class="st-ctip-h st-cons-${p.cons}">● Consistência ${L[0]}</b><p><strong>${esc(p.name)}</strong> ${L[1]}: foi bem em <strong>${p.good} de ${p.g}</strong> jogos (${pct}%).</p><div class="st-ctip-g">${(p.gl||[]).map(([k,d,a,c])=>{const v=(k+a)/Math.max(1,d);return `<span class="${v>=3?'ok':'no'}">${icon(c,'sm')}<i>${k}/${d}/${a}</i><em>${num(v,1)}</em></span>`}).join('')}</div><small>Jogo bom = KDA 3 ou mais · <span class="ok">verde</span> bom, <span class="no">vermelho</span> ruim<br>Desvio padrão do KDA por jogo: ${num(p.sd,2)} · 70%+ alta, 45–69% média</small>`;
tip.hidden=false;const r=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;let x=Math.min(Math.max(8,r.left+r.width/2-w/2),innerWidth-w-8),y=r.top-h-10;if(y<8)y=r.bottom+10;tip.style.left=x+'px';tip.style.top=y+'px';};
const hide=()=>{tip.hidden=true;cur=null;};
document.addEventListener('mouseover',e=>{const b=e.target.closest('[data-cons]');if(b&&b!==cur)show(b);else if(!b&&cur&&!e.target.closest('.st-ctip'))hide();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-cons]');if(b){e.preventDefault();cur===b&&!tip.hidden?hide():show(b);}else if(!e.target.closest('.st-ctip'))hide();});
document.addEventListener('focusin',e=>{const b=e.target.closest('[data-cons]');if(b)show(b);});
addEventListener('scroll',hide,{passive:true,capture:true});addEventListener('keydown',e=>{if(e.key==='Escape')hide();});}
/* cobertura */
{const k=$('#st-kpis');if(k){const mk=(D.multikills||[]).length,po=(D.playoffTeams||[]).length;k.innerHTML=`<div class="lz-kpi"><b data-n="${D.covered}">0</b><small>Jogos analisados</small></div><div class="lz-kpi"><b data-n="${P.length}">0</b><small>Jogadores</small></div><div class="lz-kpi"><b data-n="${D.champs.length}">0</b><small>Campeões</small></div><div class="lz-kpi gold"><b data-n="${po}">0</b><small>Times nos playoffs</small></div><div class="lz-kpi gold"><b data-n="${mk}">0</b><small>Multikills</small></div><div class="lz-kpi"><b data-n="${(D.bans&&D.bans.list||[]).length}">0</b><small>Campeões banidos</small></div><div class="lz-kpi wide"><b class="lz-live"><i></i>Atualizado em ${date(D.updated)}</b><small>fonte: transmissão oficial</small></div>`;}}
$('#st-cover').innerHTML=`<b>${D.covered} jogos</b> · <b>${D.players.length} jogadores</b> · <b>${D.champs.length} campeões</b> <span>atualizado em ${date(D.updated)}</span>`;
/* seleção da semana */
const W=(D.weeks||[]).slice(-1)[0];
if(W){
 $('#selecao').hidden=false;
 $('#st-sel-sub').textContent=`${W.label} · ${date(W.start)} a ${date(W.end)} · ${W.games} jogos`;if(W.label==='PLAYOFFS'){$('#st-sel-sub').textContent='Quartas e semifinal · só jogos dos playoffs';const h=$('#st-h-sel');if(h)h.innerHTML='SELEÇÃO DOS <em>PLAYOFFS</em> <small id="st-sel-sub">'+$('#st-sel-sub').textContent+'</small>';}
 $('#st-sel').innerHTML=W.players.map(p=>`<article class="st-pick${p.name===W.mvp?' mvp':''}" style="background-image:url(assets/lol-loading/${esc(p.champ)}.webp)"><span class="st-pick-role">${ROLE[p.role]}</span>${p.name===W.mvp?'<span class="st-pick-mvp">MVP</span>':''}<div class="st-pick-tx">${faceOf(p.name)?`<img class="st-pick-face" src="${faceOf(p.name)}" alt="" loading="lazy">`:''}<i>${logo(p.team)}${esc(T(p.team).tag)}${p.from?` <small class="st-ex">ex-${esc(T(p.from).tag)}</small>`:''} · ${esc(cn(p.champ))}</i><b>${esc(p.name)}</b><strong>${num(p.kda,2)}<small>KDA</small></strong><em>${p.k}/${p.d}/${p.a} · ${p.g} jogos · ${p.w}V</em></div></article>`).join('');
 $('#st-sel-tip').textContent='Melhor KDA de cada rota nos jogos '+(W.label==='PLAYOFFS'?'dos playoffs':'da semana')+', entre quem jogou pelo menos 2 partidas. O MVP é o maior KDA da seleção.';
}
/* líderes */
const MIN=Math.min(2,Math.max(...P.map(p=>p.g)));
const board=(title,note,list,fmt)=>`<article class="st-lead"><h3>${title}</h3><small>${note}</small><ol>${list.slice(0,3).map((p,i)=>`<li${i?'':' class="first"'}>${pic(p)}<span class="st-who"><b>${esc(p.name)}</b><i>${logo(p.team)}${esc(T(p.team).tag)}${p.from?` <small class="st-ex">ex-${esc(T(p.from).tag)}</small>`:''} · ${ROLE[p.role]}</i></span><strong>${fmt(p)}</strong></li>`).join('')}</ol></article>`;
const top=(key,min)=>P.filter(p=>p.g>=min).sort((a,b)=>(po(b.team)-po(a.team))||b[key]-a[key]||b.g-a.g);
const minNote=`mínimo de ${MIN} jogos`;
$('#st-leaders').innerHTML=[
 board('KDA','(abates + assistências) ÷ mortes · '+minNote,top('kda',MIN),p=>num(p.kda,2)),
 board('ABATES','total no campeonato',top('k',1),p=>p.k),
 board('ASSISTÊNCIAS','total no campeonato',top('a',1),p=>p.a),
 board('FARM POR MINUTO',minNote,top('csm',MIN),p=>num(p.csm,1)),
 board('OURO POR MINUTO',minNote,top('gpm',MIN),p=>num(p.gpm)),
 board('PARTICIPAÇÃO','% dos abates do time · '+minNote,top('kp',MIN),p=>p.kp+'%'),
].join('');
/* tabela */
const COLS=[['name','Jogador','Nick no elenco',0],['role','Rota','',0],['g','J','Jogos',1],['w','V','Vitórias',1],['k','K','Abates',1],['d','D','Mortes',1],['a','A','Assistências',1],['kda','KDA','(abates + assistências) ÷ mortes',1],['cr','Consist.','Jogos bons (KDA 3+) sobre o total · σ = desvio padrão do KDA por jogo · a partir de 4 jogos',1],['kp','Part.','Participação nos abates do time',1],['csm','CS/min','Farm por minuto',1],['gpm','Ouro/min','Ouro por minuto',1],['champs','Campeões','',0]];
const MINJ=3;let sort={key:'kda',dir:-1},role='',team='';
const roles=[['','Todos'],...Object.entries(ROLE)];
$('#st-roles').innerHTML=roles.map(([k,l])=>`<button type="button" data-role="${k}" aria-pressed="${k===''}">${l}</button>`).join('');
$('#st-team').insertAdjacentHTML('beforeend',[...new Set(P.map(p=>p.team))].map(id=>[T(id).name,id]).sort((a,b)=>a[0].localeCompare(b[0])).map(([n,id])=>`<option value="${esc(id)}">${esc(n)}</option>`).join(''));
const head=()=>{$('#st-table thead').innerHTML='<tr><th class="st-pos" scope="col">#</th>'+COLS.map(([k,l,t,n])=>k==='champs'?`<th scope="col">${l}</th>`:`<th scope="col"${n?' class="n"':''} aria-sort="${sort.key===k?(sort.dir<0?'descending':'ascending'):'none'}"><button type="button" data-sort="${k}"${t?` title="${t}"`:''}>${l}${sort.key===k?(sort.dir<0?' ▼':' ▲'):''}</button></th>`).join('')+'</tr>';};
const ORD=Object.keys(ROLE);
const body=()=>{
 const rows=P.filter(p=>(!role||p.role===role)&&(!team||p.team===team)).sort((a,b)=>{const k=sort.key;const q0=po(b.team)-po(a.team);if(q0)return q0;const q=['name','role','g','team'].includes(k)?0:(b.g>=MINJ)-(a.g>=MINJ);if(q)return q;const va=k==='role'?ORD.indexOf(a.role):a[k],vb=k==='role'?ORD.indexOf(b.role):b[k];return (typeof va==='string'?va.localeCompare(vb):va-vb)*sort.dir||b.kda-a.kda;});
 $('#st-count').textContent=rows.length+(rows.length===1?' jogador':' jogadores');
 $('#st-table tbody').innerHTML=rows.map((p,i)=>`${PO.size&&!po(p.team)&&(i===0||po(rows[i-1].team))?'<tr class="st-sep"><td colspan="99">FORA DOS PLAYOFFS</td></tr>':''}<tr${po(p.team)?'':' class="st-out"'}><td class="st-pos">${i+1}</td><th scope="row"><span class="st-player">${pic(p)}<span class="st-who"><b>${esc(p.name)}${p.inferred?'<sup title="Identificado pela rota do elenco">*</sup>':''}</b><i>${logo(p.team)}${esc(T(p.team).tag)}${p.from?` <small class="st-ex">ex-${esc(T(p.from).tag)}</small>`:''}</i></span></span></th><td>${ROLE[p.role]}</td><td class="n">${p.g}</td><td class="n">${p.w}</td><td class="n">${p.k}</td><td class="n">${p.d}</td><td class="n">${p.a}</td><td class="n st-strong">${num(p.kda,2)}</td><td class="n">${cons(p)}</td><td class="n">${p.kp}%</td><td class="n">${num(p.csm,1)}</td><td class="n">${num(p.gpm)}</td><td class="st-cc">${p.champs.map(([c,n])=>`<span>${icon(c,'sm')}${n>1?`<i>${n}</i>`:''}</span>`).join('')}</td></tr>`).join('')||'<tr><td colspan="14" class="st-empty">Nenhum jogador com esse filtro.</td></tr>';
};
head();body();
$('#st-table thead').addEventListener('click',ev=>{const b=ev.target.closest('[data-sort]');if(!b)return;const k=b.dataset.sort;sort=sort.key===k?{key:k,dir:-sort.dir}:{key:k,dir:(k==='name'||k==='role'||k==='d')?1:-1};head();body();$(`[data-sort="${k}"]`).focus();});
$('#st-roles').addEventListener('click',ev=>{const b=ev.target.closest('[data-role]');if(!b)return;role=b.dataset.role;document.querySelectorAll('#st-roles button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));body();});
$('#st-team').addEventListener('change',ev=>{team=ev.target.value;body();});
/* campeões */
$('#st-champs').innerHTML=D.champs.slice(0,18).map(([c,n,w])=>{const wr=Math.round(100*w/n);return `<div class="st-champ st-wr-${wr>=50?'up':'dn'}" style="--wr:${wr}%">${icon(c,'lg')}<span><b>${esc(cn(c))}</b><i>${n} ${n===1?'jogo':'jogos'}</i></span><em class="st-wr" title="${w} vitórias e ${n-w} derrotas"><strong>${w}/${n-w}</strong><small>${wr}% WR</small></em></div>`;}).join('');
{const B=D.bans||{games:0,list:[]};$('#st-bans-note').textContent=B.games?`Bans de ${B.games} de ${D.covered} partidas (lidos da tela de draft das lives). Ao lado, o placar do campeão quando foi jogado.`:'Os bans entram assim que os drafts forem conferidos.';$('#st-bans').innerHTML=B.list.slice(0,18).map(([c,n])=>{const P=D.champs.find(x=>x[0]===c);const r=P?(()=>{const wr=Math.round(100*P[2]/P[1]);return `<em class="st-wr" title="Quando foi jogado: ${P[2]} vitórias e ${P[1]-P[2]} derrotas"><strong>${P[2]}/${P[1]-P[2]}</strong><small>${wr}% WR</small></em>`})():'<em class="st-wr st-wr-na"><strong>—</strong><small>não jogado</small></em>';const cls=P?(P[2]/P[1]>=.5?'up':'dn'):'na';return `<div class="st-champ st-wr-${cls}"${P?` style="--wr:${Math.round(100*P[2]/P[1])}%"`:''}>${icon(c,'lg')}<span><b>${esc(cn(c))}</b><i>${n} ${n===1?'ban':'bans'} · ${Math.round(100*n/B.games)}% dos jogos</i></span>${r}</div>`;}).join('');}
/* recordes */
const vs=(r)=>`${esc(T(r.team).tag)} × ${esc(T(r.opp).tag)}`;
$('#st-single').innerHTML=D.records.map(r=>`<li>${icon(r.champ)}<span class="st-who"><b>${esc(r.name)}</b><i>${esc(cn(r.champ))} · ${vs(r)}</i></span><strong>${r.k}<small>/${r.d}/${r.a}</small></strong></li>`).join('');
const MKN={3:'TRIPLE',4:'QUADRA',5:'PENTA'};
$('#st-multi').innerHTML=D.multikills.sort((a,b)=>b.n-a.n).map(m=>`<li>${icon(m.champ)}<span class="st-who"><b>${esc(m.name)}</b><i>${logo(m.team)}${esc(T(m.team).tag)} · ${esc(cn(m.champ))}</i></span><strong class="mk${m.n}">${MKN[m.n]||m.n}</strong></li>`).join('')||'<li class="st-empty">Nenhum registrado ainda.</li>';
/* partidas */
const g=x=>`<div class="st-game"><span class="${x.win===x.a?'w':''}">${logo(x.a)}${esc(T(x.a).tag)}</span><b>${x.ka} <i>×</i> ${x.kb}</b><span class="${x.win===x.b?'w':''}">${esc(T(x.b).tag)}${logo(x.b)}</span><small>${date(x.date)} · ${Math.round(x.dur/60)} min · abates${x.note?'<br>'+esc(x.note):''}</small></div>`;
$('#st-games').innerHTML=D.games.map(g).join('')+D.missing.map(m=>`<div class="st-game off"><span>${logo(m.a)}${esc(T(m.a).tag)}</span><b>—</b><span>${esc(T(m.b).tag)}${logo(m.b)}</span><small>${date(m.date)} · sem dados ainda</small></div>`).join('')+(D.wo||[]).map(m=>`<div class="st-game off"><span>${logo(m.a)}${esc(T(m.a).tag)}</span><b>W.O.</b><span>${esc(T(m.b).tag)}${logo(m.b)}</span><small>${date(m.date)} · sem partida jogada</small></div>`).join('');
/* notas */
$('#st-notes').innerHTML=['Os números vêm do sistema da transmissão oficial, capturados ao fim de cada partida. Três partidas de 07/11 foram lidas do placar exibido na live; nelas o ouro é arredondado em centenas. O farm das partidas transmitidas é arredondado de 10 em 10 pelo próprio jogo.','Dano e placar de visão não são registrados. Triple, quadra e penta kills só existem nas partidas com histórico completo.',P.some(p=>p.inferred)?'* Jogador identificado pela rota declarada no elenco, porque o nome não veio na captura.':'',D.unknown?`${D.unknown} ${D.unknown===1?'atuação ficou':'atuações ficaram'} fora do ranking individual por falta de identificação do jogador.`:''].filter(Boolean).map(t=>`<p class="tl-note">${t}</p>`).join('');
})();

/* times: duração e abates */
(async()=>{let D;try{D=await (await fetch('assets/stats/regional.json?v='+Date.now())).json();}catch{return;}
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const T=id=>D.teams[id]||{name:id,tag:'?'};const lg=id=>T(id).logo?`<img class="st-tlogo" src="${esc(T(id).logo)}" alt="" width="22" height="22">`:'';
const mm=s=>{s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const G=D.games.filter(g=>g.dur);if(!G.length)return;
const vs=g=>`${lg(g.a)}${esc(T(g.a).tag)} × ${esc(T(g.b).tag)}${lg(g.b)}`;
const fast=G.reduce((a,b)=>a.dur<b.dur?a:b),slow=G.reduce((a,b)=>a.dur>b.dur?a:b),avg=G.reduce((a,g)=>a+g.dur,0)/G.length;
const tk=G.reduce((a,g)=>a+g.ka+g.kb,0);
document.getElementById('st-tcards').innerHTML=[
 ['MÉDIA DO CAMPEONATO',mm(avg),`${G.length} partidas · ${(tk/G.length).toFixed(1).replace('.',',')} abates por jogo`],
 ['VITÓRIA MAIS RÁPIDA',mm(fast.dur),`${vs(fast)} · vitória ${esc(T(fast.win).tag)}`],
 ['JOGO MAIS LONGO',mm(slow.dur),`${vs(slow)} · vitória ${esc(T(slow.win).tag)}`]
].map(([l,v,s],i)=>`<article class="st-tcard${i?'':' main'}"><small>${l}</small><strong>${v}</strong><span>${s}</span></article>`).join('');
const R={};for(const g of G)for(const [id,k,kk] of [[g.a,g.ka,g.kb],[g.b,g.kb,g.ka]]){const r=R[id]||(R[id]={id,g:0,w:0,t:0,tw:0,tl:0,fw:null,k:0,d:0});const win=g.win===id;r.g++;r.t+=g.dur;r.k+=k;r.d+=kk;if(win){r.w++;r.tw+=g.dur;if(r.fw===null||g.dur<r.fw)r.fw=g.dur;}else r.tl+=g.dur;}
const rows=Object.values(R).map(r=>({...r,avg:r.t/r.g,aw:r.w?r.tw/r.w:null,al:r.g-r.w?r.tl/(r.g-r.w):null,kpg:r.k/r.g,dpg:r.d/r.g,kpm:r.k/(r.t/60)}));
const C=[['team','Time',0],['g','J',1],['w','V-D',1],['aw','Tempo p/ vencer',1],['fw','Vitória mais rápida',1],['avg','Média geral',1],['al','Média nas derrotas',1],['kpg','Abates/jogo',1],['dpg','Sofridos/jogo',1],['kpm','Abates/min',1]];
let so={k:'aw',d:1};const v=(r,k)=>k==='team'?T(r.id).name:r[k]??Infinity;
const n1=x=>x.toFixed(1).replace('.',','),n2=x=>x.toFixed(2).replace('.',',');
const draw=()=>{const tb=document.getElementById('st-ttable');
 tb.tHead.innerHTML='<tr>'+C.map(([k,l,n])=>`<th scope="col"${n?' class="n"':''} aria-sort="${so.k===k?(so.d<0?'descending':'ascending'):'none'}"><button type="button" data-k="${k}">${l}${so.k===k?(so.d<0?' ▼':' ▲'):''}</button></th>`).join('')+'</tr>';
 const PO2=new Set(D.playoffTeams||[]);const rs=[...rows].sort((a,b)=>{const p0=PO2.size?(PO2.has(b.id)-PO2.has(a.id)):0;if(p0)return p0;const x=v(a,so.k),y=v(b,so.k);return (typeof x==='string'?x.localeCompare(y):x-y)*so.d;});
 const best=k=>Math.min(...rows.map(r=>r[k]??Infinity));
 tb.tBodies[0].innerHTML=rs.map(r=>`<tr${PO2.size&&!PO2.has(r.id)?' class="st-out"':''}><th scope="row"><span class="st-player">${lg(r.id)}<span class="st-who"><b>${esc(T(r.id).name)}</b></span></span></th><td class="n">${r.g}</td><td class="n">${r.w}-${r.g-r.w}</td><td class="n st-strong">${r.aw?mm(r.aw):'—'}</td><td class="n${r.fw===best('fw')?' st-best':''}">${r.fw?mm(r.fw):'—'}</td><td class="n">${mm(r.avg)}</td><td class="n">${r.al?mm(r.al):'—'}</td><td class="n">${n1(r.kpg)}</td><td class="n">${n1(r.dpg)}</td><td class="n">${n2(r.kpm)}</td></tr>`).join('');};
draw();document.getElementById('st-ttable').tHead.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;so=so.k===k?{k,d:-so.d}:{k,d:(k==='kpg'||k==='kpm'||k==='w'||k==='g')?-1:1};draw();});
})();
/* abas */
(()=>{const tabs=[...document.querySelectorAll('#st-tabs [data-tab]')];const MAP={'st-h-times':'times','st-h-bans':'campeoes','st-h-champs':'campeoes','st-h-table':'jogadores','st-h-rec':'recordes','selecao':'destaques'};
const show=(k,push)=>{if(!tabs.some(t=>t.dataset.tab===k))k='destaques';tabs.forEach(t=>{const on=t.dataset.tab===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;document.getElementById('p-'+t.dataset.tab).hidden=!on;});if(push)history.replaceState(null,'','#'+k);};
tabs.forEach((t,i)=>{t.addEventListener('click',()=>{show(t.dataset.tab,true);const n=document.getElementById('st-tabs');if(n.getBoundingClientRect().top<0||scrollY>n.offsetTop)scrollTo({top:n.offsetTop-8});});t.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;const n=tabs[(i+d+tabs.length)%tabs.length];n.focus();n.click();});});
const h=location.hash.slice(1);show(MAP[h]||h,false);
addEventListener('hashchange',()=>{const h=location.hash.slice(1);show(MAP[h]||h,false);});})();
