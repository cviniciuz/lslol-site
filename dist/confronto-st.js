/* Aba "Confronto" do /estatisticas: dois times lado a lado (histórico, números do time e duelo por rota). */
(async()=>{
const $=s=>document.querySelector(s),box=$('#st-vs');if(!box)return;
let D,S;try{[D,S]=await Promise.all([fetch('assets/stats/regional.json?v='+Date.now().toString(36).slice(0,6)).then(r=>r.json()),fetch('/api/state').then(r=>r.ok?r.json():null).catch(()=>null)]);}catch{box.innerHTML='<p class="st-note">Não foi possível carregar os dados.</p>';return;}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=2)=>Number(v).toFixed(d).replace('.',',');
const G=D.gameRows,T=id=>D.teams[id]||{name:'?',tag:'?',logo:''};
const ROLES=[['TOP','TOP'],['JUNGLE','JG'],['MIDDLE','MID'],['BOTTOM','ADC'],['UTILITY','SUP']];
const teams=Object.keys(D.teams).filter(t=>G.some(r=>r[2]===t)).sort((a,b)=>(D.playoffTeams.includes(b)-D.playoffTeams.includes(a))||T(a).name.localeCompare(T(b).name));
const stats=t=>{const rs=G.filter(r=>r[2]===t),gm=new Map();rs.forEach(r=>gm.set(r[0]+r[1]+r[11],r));const n=gm.size||1,g=[...gm.values()];const K=rs.reduce((s,r)=>s+r[6],0),Dd=rs.reduce((s,r)=>s+r[7],0),A=rs.reduce((s,r)=>s+r[8],0);
 return {g:gm.size,w:g.reduce((s,r)=>s+r[12],0),wr:100*g.reduce((s,r)=>s+r[12],0)/n,kda:(K+A)/Math.max(1,Dd),kpg:K/n,dpg:Dd/n,gpm:rs.reduce((s,r)=>s+r[10],0)/Math.max(1,rs.reduce((s,r)=>s+r[11],0)/60),dur:g.reduce((s,r)=>s+r[11],0)/n/60};};
const lineup=t=>{const P=D.players.filter(p=>p.team===t),by=Object.fromEntries(P.map(p=>[p.name,p]));const o={};
 for(const [ro] of ROLES){const rs=G.filter(r=>r[2]===t&&r[4]===ro&&by[r[3]]).sort((a,b)=>a[1].localeCompare(b[1]));const c=P.filter(p=>p.role===ro).sort((a,b)=>b.g-a.g);o[ro]=rs.length?by[rs[rs.length-1][3]]:c[0]||null;}return o;};
const h2h=(a,b)=>{const ia=new Set(G.filter(r=>r[2]===a).map(r=>r[0])),ib=new Set(G.filter(r=>r[2]===b).map(r=>r[0]));return D.games.filter(g=>ia.has(g.id)&&ib.has(g.id)&&(g.a===a||g.b===a)&&(g.a===b||g.b===b)).map(g=>({date:g.date,win:g.win,ka:g.a===a?g.ka:g.kb,kb:g.a===a?g.kb:g.ka,dur:g.dur}));};
// próximo jogo dos playoffs como padrão
let A=teams[0],B=teams[1],sub='';
try{const tr=S&&(S.tournaments['regional-ceara-2026']||Object.values(S.tournaments)[0]);const nx=tr&&tr.matches.filter(m=>m.status==='scheduled'&&m.teamA&&m.teamB&&m.stage!=='regular').sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time))[0];
 if(nx&&D.teams[nx.teamA]&&D.teams[nx.teamB]){A=nx.teamA;B=nx.teamB;sub=`Próximo jogo: ${nx.date.slice(8)}/${nx.date.slice(5,7)} às ${nx.time}`;}}catch{}
const q=new URLSearchParams(location.search);if(D.teams[q.get('a')]&&D.teams[q.get('b')]){A=q.get('a');B=q.get('b');sub='';}
const opt=sel=>teams.map(t=>`<option value="${t}"${t===sel?' selected':''}>${esc(T(t).name)}</option>`).join('');
const draw=()=>{
 const SA=stats(A),SB=stats(B),LA=lineup(A),LB=lineup(B),H=h2h(A,B),wa=H.filter(h=>h.win===A).length,wb=H.length-wa,last=H[H.length-1];
 const bar=(lbl,a,b,f,low)=>{const m=Math.max(a,b)||1,ba=low?a<b:a>b,bb=low?b<a:b>a;return `<div class="vs-st"><b class="${ba?'win':''}">${f(a)}</b><span class="vs-bar l"><u class="${ba?'w':''}" style="width:${100*a/m}%"></u></span><i>${lbl}</i><span class="vs-bar"><u class="${bb?'w':''}" style="width:${100*b/m}%"></u></span><b class="${bb?'win':''}">${f(b)}</b></div>`;};
 const pc=(p,side,best)=>p?`<div class="vs-pc ${side}${best?' best':''}"><img src="assets/lol-champs/${esc(p.champs[0][0])}.webp" alt="" width="44" height="44" loading="lazy"><span class="vs-n"><b>${esc(p.name)}</b><small>${p.g} jogos · ${p.k}/${p.d}/${p.a}${p.cons?` <em class="st-cons st-cons-${p.cons}">${p.good}/${p.g}</em>`:''}</small></span><strong>${num(p.kda)}<small>KDA</small></strong></div>`:`<div class="vs-pc ${side}"><span class="vs-n"><b>—</b><small>sem jogos lidos</small></span></div>`;
 box.innerHTML=`<div class="vs-pick"><select id="vs-a" aria-label="Time 1">${opt(A)}</select><span>×</span><select id="vs-b" aria-label="Time 2">${opt(B)}</select></div>${sub?`<p class="vs-sub">${esc(sub)}</p>`:''}
 <div class="vs-head"><div class="vs-tm"><img src="${esc(T(A).logo)}" alt=""><b>${esc(T(A).name)}</b><small>${SA.w}V · ${SA.g-SA.w}D</small></div>
 <div class="vs-mid"><b>${wa} × ${wb}</b><small>${H.length?`${H.length} ${H.length>1?'jogos':'jogo'} entre eles<br>último: ${last.date.slice(8)}/${last.date.slice(5,7)} · ${last.ka}×${last.kb} abates · ${Math.round(last.dur/60)} min`:'Primeiro encontro'}</small></div>
 <div class="vs-tm"><img src="${esc(T(B).logo)}" alt=""><b>${esc(T(B).name)}</b><small>${SB.w}V · ${SB.g-SB.w}D</small></div></div>
 <h3 class="vs-h">NÚMEROS DO TIME</h3><div class="vs-stats">${bar('Vitórias',SA.wr,SB.wr,v=>Math.round(v)+'%')}${bar('KDA do time',SA.kda,SB.kda,v=>num(v))}${bar('Abates / jogo',SA.kpg,SB.kpg,v=>num(v,1))}${bar('Mortes / jogo',SA.dpg,SB.dpg,v=>num(v,1),1)}${bar('Ouro / min',SA.gpm,SB.gpm,v=>Math.round(v))}${bar('Tempo médio',SA.dur,SB.dur,v=>Math.round(v)+' min',1)}</div>
 <h3 class="vs-h">DUELO POR ROTA <small>KDA no campeonato · selo = jogos bons</small></h3><div class="vs-roles">${ROLES.map(([r,l])=>{const a=LA[r],b=LB[r];return `<div>${pc(a,'l',a&&b&&a.kda>b.kda)}<span class="vs-ro">${l}</span>${pc(b,'r',a&&b&&b.kda>a.kda)}</div>`}).join('')}</div>
 <p class="st-tip">Titular = quem jogou a rota no jogo mais recente do time. Números só dos jogos lidos das lives.</p>`;
 $('#vs-a').onchange=e=>{A=e.target.value;if(A===B)B=teams.find(t=>t!==A);sub='';draw();};$('#vs-b').onchange=e=>{B=e.target.value;if(A===B)A=teams.find(t=>t!==B);sub='';draw();};
};
draw();
})();
