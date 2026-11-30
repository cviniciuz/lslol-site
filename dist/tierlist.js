(async()=>{
'use strict';
/* ===== constantes ===== */
const ROLES=[['top','TOP','Topo','#ef6b6b'],['jg','JG','Selva','#f0a35a'],['mid','MID','Meio','#e3c657'],['adc','ADC','Atirador','#9ddc6a'],['sup','SUP','Suporte','#46d68c']];
const TIERS=[['s','S','Lendário','#ff5f6d'],['a','A','Muito bom','#ff9a4d'],['b','B','Bom','#ffd25a'],['c','C','Ok','#9ddc6a'],['d','D','Precisa treinar','#5ec8e8']];
const DEFS={rota:ROLES,tier:TIERS};
const RIDX=Object.fromEntries(ROLES.map((r,i)=>[r[0],i]));
const ROLE_WORD={TOP:'top',TOPLANER:'top',JUNGLE:'jg',JUNGLER:'jg',JG:'jg',MIDDLE:'mid',MID:'mid',MIDLANER:'mid',BOTTOM:'adc',ADC:'adc',ADCARRY:'adc',ATIRADOR:'adc',UTILITY:'sup',SUP:'sup',SUPORTE:'sup',SUPPORT:'sup'};
/* cores da faixa de cada time (id do Regional → [principal, detalhe]) */
const COLORS={'teams-6a964dc0':['#6a35d6','#1b0f3a'],'teams-992ac40c':['#e9edf2','#20242c'],'teams-d20fa3b8':['#1c5fc4','#0b1e44'],'teams-d1e43c78':['#c1933a','#2a1e0a'],'teams-938aade6':['#d23a1c','#f2c230'],'teams-e609bb84':['#16181c','#e02b2b'],'teams-4a8ae38e':['#6fc3ee','#123a5a'],'teams-a114ae30':['#f08a1a','#1c1206'],'teams-1a4c86cf':['#c4122f','#0d0d10']};
const REG_ID='regional-ceara-2026';
/* nomes antigos da tierlist (antes de 25/11) → nick no jogo, para migrar o que já estava salvo */
const OLD_LIST=['Russo','Jijoca','Padrin','Carloz','DKz','Zuoeni','Marcao','Jordann','Hollz','Mattd','Moujo','Zmitu','Fidd Castro','Neybyu','Xurimp','Insider','Mermesu','Cutesy Boy','Naflay','Xablau','Che','Messim','Sylasco','Feels B','PDN','Zaldrin','Eng Fudid','Oliee','Effect','Ret','Feudas','Yuri','Spirt','Toxic','Oni','B Mei','Any','Chapeuzinho','Erestrong','Wall','Silver','Jeregue','Well','Tokuno','Traira','Gordinho','Hephaestus','Darksit','Haze','Clawz','Dusk','Nedibs','Boto','Akashi','Rengar','Kratos'];
const OLD={Russo:'SM5 Russo',Jijoca:'NW Lobo Gozador',Padrin:'Spite Padrin',Carloz:'ByARC Carloz',Zuoeni:'ByARC zuoeni',Marcao:'Made In Sobral',Hollz:'SN5 Hollz',Mattd:'TNS MattD',Moujo:'moujoskywalker',Zmitu:'ByARC zmitu','Fidd Castro':'fiddle castro',Neybyu:'SM5 Neybyu',Insider:'SN5 mtsINSIDER',Mermesu:'Memerrson','Cutesy Boy':'cutesy boy',Xablau:'ByARC Xablau',Messim:'SM5 Little messi',Sylasco:'SYLASco','Feels B':'Feels Blue','Eng Fudid':'engenheiro fudid',Oliee:'ByARC OLiee',Effect:'SM5 Effect',Ret:'ByARC Ret',Feudas:'Feudalismo',Yuri:'SM5 Night Night',Spirt:'SM5 Spirt',Toxic:'Spite Toxic','B Mei':'Raiden B Mei',Chapeuzinho:'Nw chapeuzinho',Erestrong:'DST Erestrong',Wall:'walL',Silver:'Only_a_silver',Well:'tns well',Tokuno:'Tokuno Yushi',Traira:'Traíra',Gordinho:'Gordinho57489',Darksit:'SN5 Darksit',Haze:'ByARC Haze King',Clawz:'ByARC Dr Clawz',Dusk:'SM5 Duskera',Nedibs:'NW caçador',Boto:'TNS boto',Akashi:'Spite Akashi',Rengar:'ByARC Rengar',Kratos:'TNS Kratos'};
const FEATURED_OLD={top:['Russo','Carloz','Padrin','Marcao','Mattd','Jijoca','Moujo','Jordann','DKz','Hollz'],jg:['Zmitu','Messim','Neybyu','Fidd Castro','Che','Mermesu','Rengar','Insider','Xablau','Naflay','Cutesy Boy'],mid:['Effect','Ret','Zaldrin','Feudas','Oliee','Feels B','Eng Fudid','Well','Kratos','Sylasco','PDN'],adc:['Any','Yuri','Spirt','Toxic','Jeregue','B Mei','Silver','Erestrong','Wall','Oni'],sup:['Haze','Nedibs','Clawz','Dusk','Traira','Akashi','Boto','Darksit','Hephaestus','Tokuno','Gordinho']};

/* ===== identidade dos jogadores (mesma regra da wiki) ===== */
const W=window.LSLOL_WIKI||{};
const PREFIX=/^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|MMA|MKA|RNG|NW|CDC|CHN|APOLL|ATLAS|MNS|DST)\s+/i;
const nick=s=>String(s).split('#')[0].split(' / ')[0].trim();
const base=n=>nick(n).replace(PREFIX,'').trim()||nick(n);
const slug=s=>String(s).split('#')[0].normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
const ALIAS={};(W.people||[]).forEach(g=>{const id=slug(base(g[0]));g.forEach(n=>ALIAS[slug(base(n))]=id);});
const pid=n=>{const s=slug(base(n));return ALIAS[s]||s;};
const oldId=n=>pid(OLD[n]||n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const board=$('tl-board'),pool=$('tl-pool');
board.innerHTML='<p class="tl-loading">Carregando os elencos do site…</p>';

/* ===== dados ao vivo: elencos (/api/state) + estatísticas do Regional ===== */
const getJSON=u=>fetch(u,{cache:'no-store'}).then(r=>{if(!r.ok)throw r.status;return r.json();});
const [stRes,stats]=await Promise.all([getJSON('/api/state').catch(()=>null),getJSON('assets/stats/regional.json?h='+Math.floor(Date.now()/36e5)).catch(()=>null)]);
const REG=stRes?.tournaments?.[REG_ID]||null;
const regTeams=REG?(REG.teams||[]).filter(t=>(REG.participantIds||[]).includes(t.id)):[];
const TEAM={};
for(const t of regTeams)TEAM[t.id]={id:t.id,name:t.name,tag:t.tag,logo:t.logo||''};
if(stats?.teams)for(const [id,t] of Object.entries(stats.teams))if(!TEAM[id])TEAM[id]={id,name:t.name||id,tag:t.tag||'',logo:t.logo||''};
/* times que saíram do Regional (wiki) */
const OUT=new Set(Object.keys(W.withdrawn||{}).map(k=>W.teams?.[k]?.regional||(k.startsWith('r-')?'teams-'+k.slice(2):null)).filter(Boolean));
/* times que estão nos playoffs: aparecem em algum jogo fora da fase regular e não desistiram */
const PO=new Set();for(const m of REG?.matches||[])if(m.stage&&m.stage!=='regular')for(const t of [m.teamA,m.teamB])if(t&&!OUT.has(t))PO.add(t);
if(!PO.size)for(const t of stats?.playoffTeams||[])if(!OUT.has(t))PO.add(t);
/* estatísticas por jogador: rota mais jogada e campeão mais usado */
const ST={};
for(const p of stats?.players||[]){const id=pid(p.name),o=ST[id]||(ST[id]={g:0,roles:{},champs:{},team:p.team,name:p.name});o.g+=p.g||0;if(p.role)o.roles[p.role]=(o.roles[p.role]||0)+(p.g||0);for(const [c,n] of p.champs||[])o.champs[c]=(o.champs[c]||0)+n;if((p.g||0)>=(o.tg||0)){o.tg=p.g||0;o.team=p.team;o.name=p.name;}}
const top1=o=>Object.entries(o||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]||'';
/* cadastro: um card por pessoa dos elencos do site */
const P=new Map();
const person=(id,name,team,hint)=>{const s=ST[id];const role=ROLE_WORD[top1(s?.roles)]||hint||'';const champ=top1(s?.champs);const c=COLORS[team]||['#3a443f','#1c2420'];
 return {id,name:(W.mainNick||{})[id]||base(name),full:nick(name),team,role,champ,face:W.faces?.[id]||'',art:champ?`assets/tl-champs/${champ}.webp`:'',color:c[0],trim:c[1],out:OUT.has(team)};};
for(const t of regTeams)for(const e of t.roster||[]){
 const raw=typeof e==='string'?e:e?.name;if(!raw)continue;
 const suf=String(raw).split(' / ')[1]||'',r=String((typeof e==='object'&&e.role)||suf).toUpperCase().trim();
 if(/COACH|TÉCNICO|TECNICO|ANALISTA/.test(r))continue;
 const id=pid(raw),cur=P.get(id);
 if(cur&&!(cur.out&&!OUT.has(t.id)))continue;
 P.set(id,person(id,raw,t.id,ROLE_WORD[r]||''));
}
if(!P.size)for(const [id,s] of Object.entries(ST))P.set(id,person(id,s.name,s.team,''));
const extra=new Map();
const info=id=>P.get(id)||extra.get(id)||(()=>{const s=ST[id];const o=s?person(id,s.name,s.team,''):{id,name:OLD_LIST.find(n=>oldId(n)===id)||id,full:id,team:'',role:'',champ:'',face:'',art:'',color:'#3a443f',trim:'#1c2420',out:false};extra.set(id,o);return o;})();
const IDS=[...P.keys()];
const POOL_ORDER=[...IDS].sort((a,b)=>{const x=P.get(a),y=P.get(b);return (RIDX[x.role]??9)-(RIDX[y.role]??9)||(PO.has(y.team)-PO.has(x.team))||x.team.localeCompare(y.team)||x.name.localeCompare(y.name,'pt');});
const NM=id=>info(id).name;
const FEATURED={mode:'rota',author:'Emerson',rows:Object.fromEntries(Object.entries(FEATURED_OLD).map(([k,l])=>[k,l.map(oldId)]))};
const emptyRows=mode=>Object.fromEntries(DEFS[mode].map(r=>[r[0],[]]));

/* ===== estado salvo ===== */
const KEY='lslol-tierlist-v3',KEY2='lslol-tierlist-v2',OLDKEY='lslol-tierlist-v1';
const S={mode:'rota',author:'',size:'m',compare:false,dock:true,po:false,boards:{rota:{rows:emptyRows('rota')},tier:{rows:emptyRows('tier'),labels:{}}}};
const clean=(mode,rows,map=x=>x)=>{const seen=new Set(),out=emptyRows(mode);for(const [k] of DEFS[mode])out[k]=(Array.isArray(rows?.[k])?rows[k]:[]).map(map).filter(id=>P.has(id)&&!seen.has(id)&&seen.add(id));return out;};
try{
 let v=JSON.parse(localStorage.getItem(KEY)||'null'),map=x=>x;
 if(!v){v=JSON.parse(localStorage.getItem(KEY2)||'null');map=oldId;}
 if(v&&v.boards){S.mode=v.mode==='tier'?'tier':'rota';S.author=String(v.author||'').slice(0,24);S.size=['s','m','l'].includes(v.size)?v.size:'m';S.compare=!!v.compare;S.dock=v.dock!==false;S.po=!!v.po;
  S.boards.rota.rows=clean('rota',v.boards.rota?.rows,map);S.boards.tier.rows=clean('tier',v.boards.tier?.rows,map);
  const L=v.boards.tier?.labels||{};for(const [k] of TIERS)if(typeof L[k]==='string'&&L[k].trim())S.boards.tier.labels[k]=L[k].trim().slice(0,10);}
 else{const v1=JSON.parse(localStorage.getItem(OLDKEY)||'null');if(v1&&v1.rows){S.boards.rota.rows=clean('rota',v1.rows,oldId);S.author=String(v1.author||'').slice(0,24);}}
}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch{}};
const B=()=>S.boards[S.mode];
const rowsDef=()=>DEFS[S.mode];
const labelOf=(mode,k,labels)=>(mode==='tier'&&labels&&labels[k])||DEFS[mode].find(r=>r[0]===k)[1];
const placedSet=()=>new Set(Object.values(B().rows).flat());
const where=id=>{for(const [k,l] of Object.entries(B().rows)){const i=l.indexOf(id);if(i>=0)return [k,i];}return ['pool',-1];};

/* ===== histórico ===== */
const past=[],future=[];
const snap=()=>JSON.stringify({mode:S.mode,boards:S.boards});
const remember=()=>{past.push(snap());if(past.length>80)past.shift();future.length=0;syncHist();};
const restore=json=>{const o=JSON.parse(json);S.boards=o.boards;if(o.mode!==S.mode){S.mode=o.mode;buildRows();}};
const undo=()=>{if(!past.length)return;future.push(snap());flip(()=>{restore(past.pop());save();render();});say('Desfeito.');syncHist();};
const redo=()=>{if(!future.length)return;past.push(snap());flip(()=>{restore(future.pop());save();render();});say('Refeito.');syncHist();};
const syncHist=()=>{$('tl-undo').disabled=!past.length;$('tl-redo').disabled=!future.length;};

/* ===== aviso ===== */
const toast=$('tl-toast');let toastT;
function say(msg,ms=2200){toast.textContent=msg;toast.classList.toggle('on',!!msg);clearTimeout(toastT);if(msg&&ms)toastT=setTimeout(()=>{toast.classList.remove('on');},ms);}

/* ===== FLIP ===== */
function flip(mutate){
 const before=new Map();
 if(!reduce)document.querySelectorAll('#tl-board .tl-card,#tl-pool .tl-card').forEach(c=>{if(!c.classList.contains('ph'))before.set(c.dataset.name,c.getBoundingClientRect());});
 mutate();
 if(reduce)return;
 document.querySelectorAll('#tl-board .tl-card,#tl-pool .tl-card').forEach(c=>{
  if(c.classList.contains('ph'))return;const b=before.get(c.dataset.name);if(!b)return;const a=c.getBoundingClientRect();
  const dx=b.left-a.left,dy=b.top-a.top,sx=b.width/a.width||1;if(Math.abs(dx)<1&&Math.abs(dy)<1&&Math.abs(sx-1)<.01)return;
  if(Math.abs(dy)>innerHeight*1.5)return;
  c.animate([{transform:`translate(${dx}px,${dy}px) scale(${sx})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.25,1)'});
 });
}

/* ===== card ===== */
const logoOf=t=>TEAM[t]?.logo||'';
function faceHTML(p,lazy=true){
 const src=p.face||p.art;
 const nl=p.name.length,fs=nl<=6?1:nl<=8?.88:nl<=10?.76:nl<=12?.66:nl<=14?.58:.5;
 return `<span class="tl-face${p.face?' photo':''}">${src?`<img src="${esc(src)}" alt="" width="220" height="220"${lazy?' loading="lazy"':''} draggable="false">`:'<span class="tl-q">?</span>'}</span><span class="tl-bar">${logoOf(p.team)?`<img class="tl-lg" src="${esc(logoOf(p.team))}" alt="" draggable="false">`:''}<span class="tl-nm" style="--f:${fs}">${esc(p.name)}</span></span>`;
}
const cardStyle=p=>`--tm:${p.color};--tt:${p.trim}`;
const tipOf=p=>`${p.full}${TEAM[p.team]?' · '+TEAM[p.team].name:''}${p.out?' (saiu do Regional)':''}${p.face?'':p.champ?' · campeão mais jogado: '+p.champ:''}`;

/* ===== render ===== */
let selected=null,filterRole='',filterTeam='',query='';
const filters=$('tl-filters');
function buildRows(){
 const tier=S.mode==='tier';
 board.dataset.mode=S.mode;
 board.innerHTML=rowsDef().map(([k,lab,full,c],i)=>`<div class="tl-row" data-row="${k}" style="--c:${c}"><div class="tl-label"><span class="tl-lname"${tier?` contenteditable="true" spellcheck="false" title="Clique para renomear" data-k="${k}"`:''}>${esc(labelOf(S.mode,k,B().labels))}</span><small>${full.toUpperCase()}</small><em class="tl-rcount" aria-hidden="true"></em><kbd class="tl-rkey" aria-hidden="true">${i+1}</kbd></div><div class="tl-slots tl-zone" data-zone="${k}" role="list" aria-label="${full}"></div></div>`).join('');
 document.querySelectorAll('.tl-seg [data-mode]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.mode===S.mode)));
 $('tl-auto').hidden=tier;$('tl-compare').hidden=tier;
}
function cardHTML(id,zone,i){
 const p=info(id);
 const rk=zone!=='pool'&&S.mode==='rota'?`<b class="tl-rank">${i+1}º</b>`:'';
 let tag='';if(zone==='pool'||S.mode==='tier'){const r=ROLES[RIDX[p.role]];if(r)tag=`<i class="tl-role" style="--c:${r[3]}">${r[1]}</i>`;}
 let cmp='';
 if(S.compare&&S.mode==='rota'&&zone!=='pool'){const j=FEATURED.rows[zone].indexOf(id);
  if(!Object.values(FEATURED.rows).flat().includes(id))cmp=`<i class="tl-cmp eq" title="Não estava na lista do Emerson">novo</i>`;
  else if(j<0)cmp=`<i class="tl-cmp sw" title="O Emerson pôs em outra rota">⇄</i>`;
  else{const d=j-i;cmp=d>0?`<i class="tl-cmp up" title="${d} acima do Emerson">▲${d}</i>`:d<0?`<i class="tl-cmp dn" title="${-d} abaixo do Emerson">▼${-d}</i>`:`<i class="tl-cmp eq" title="Igual ao Emerson">=</i>`;}}
 const pos=zone==='pool'?'fora da tierlist':`${S.mode==='rota'?(i+1)+'º em ':'tier '}${labelOf(S.mode,zone,B().labels)}`;
 return `<button type="button" class="tl-card${selected===id?' selected':''}${p.out?' out':''}" data-name="${esc(id)}" style="${cardStyle(p)}" title="${esc(tipOf(p))}" aria-pressed="${selected===id}" aria-label="${esc(p.name)}, ${esc(pos)}">${faceHTML(p)}${rk}${tag}${cmp}</button>`;
}
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function render(){
 const rows=B().rows;
 for(const [k] of rowsDef()){const z=board.querySelector(`[data-zone="${k}"]`);z.innerHTML=rows[k].map((id,i)=>cardHTML(id,k,i)).join('');z.closest('.tl-row').querySelector('.tl-rcount').textContent=rows[k].length||'';}
 const placed=placedSet(),q=norm(query.trim());
 const rest=POOL_ORDER.filter(id=>!placed.has(id));
 const shown=rest.filter(id=>{const p=P.get(id);return (!filterRole||p.role===filterRole)&&(!filterTeam||p.team===filterTeam)&&(!S.po||PO.has(p.team))&&(!q||norm(p.name+' '+p.full).includes(q));});
 pool.innerHTML=shown.map(id=>cardHTML(id,'pool')).join('');
 pool.dataset.empty=!rest.length?'all':!shown.length?'filter':'';
 $('tl-count').textContent=rest.length?`${rest.length} restantes`:'todos colocados';
 $('tl-progress').style.width=(100*(IDS.length-rest.length)/IDS.length)+'%';
 document.body.dataset.size=S.size;
 $('tl-compare').setAttribute('aria-pressed',String(S.compare));
 document.querySelectorAll('.tl-size [data-size]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.size===S.size)));
 const pob=filters.querySelector('[data-po]');if(pob)pob.setAttribute('aria-pressed',String(S.po));
 filters.querySelectorAll('[data-team]').forEach(b=>{b.hidden=S.po&&!PO.has(b.dataset.team);});
}
/* ===== mover ===== */
const allPlaced=()=>{const p=placedSet();return POOL_ORDER.every(id=>p.has(id));};
function move(id,zone,beforeId,opts={}){
 const rows=B().rows,next={};
 for(const k in rows)next[k]=rows[k].filter(n=>n!==id);
 if(zone!=='pool'){const l=next[zone],at=beforeId&&beforeId!==id?l.indexOf(beforeId):-1;if(at>=0)l.splice(at,0,id);else l.push(id);}
 if(JSON.stringify(next)===JSON.stringify(rows)){if(!opts.keep)selected=null;render();return false;}
 const wasDone=allPlaced();
 remember();
 const go=()=>{B().rows=next;if(!opts.keep)selected=null;save();render();};
 opts.noflip?go():flip(go);
 if(!wasDone&&allPlaced())celebrate();
 return true;
}
const focusCard=id=>{const el=document.querySelector(`#tl-board [data-name="${CSS.escape(id)}"],#tl-pool [data-name="${CSS.escape(id)}"]`);el?.focus({preventScroll:true});return el;};

/* ===== toque / clique ===== */
let justDragged=false;
const zoneOf=el=>el?.closest?.('.tl-zone')||el?.closest?.('.tl-row')?.querySelector('.tl-zone')||(el?.closest?.('#tl-dock')?pool:null);
const selHint=()=>{if(!selected)return say('',0);const [z]=where(selected);say(z==='pool'?`${NM(selected)} selecionado: toque numa linha para colocar.`:`${NM(selected)} selecionado: toque em outra linha, em outro card para entrar na frente, ou nos jogadores para tirar.`,0);};
document.addEventListener('click',ev=>{
 if(justDragged)return;
 if(ev.target.closest('.tl-lname[contenteditable]'))return;
 const c=ev.target.closest('#tl-board .tl-card,#tl-pool .tl-card'),z=zoneOf(ev.target);
 if(c){const id=c.dataset.name;
  if(!selected||selected===id||c.closest('#tl-pool')&&where(selected)[0]==='pool'){selected=selected===id?null:id;render();selHint();if(selected)focusCard(id);return;}
  const zone=zoneOf(c).dataset.zone;move(selected,zone,zone==='pool'?null:id);say('',0);return;}
 if(z&&selected&&!ev.target.closest('.tl-filters,.tl-dock-bar')){move(selected,z.dataset.zone);say('',0);return;}
 if(selected&&!ev.target.closest('.tl-tools,.tl-dock,.tl-toast')){selected=null;render();say('',0);}
});
document.addEventListener('dblclick',ev=>{
 const c=ev.target.closest('#tl-board .tl-card,#tl-pool .tl-card');if(!c)return;const id=c.dataset.name,[z]=where(id);
 if(z==='pool'){const to=S.mode==='rota'?info(id).role||'top':'b';move(id,to);say(`${NM(id)} → ${labelOf(S.mode,to,B().labels)}`);}
 else{move(id,'pool');say(`${NM(id)} voltou para os jogadores.`);}
});
document.addEventListener('keydown',ev=>{
 const typing=ev.target.closest?.('input,textarea,[contenteditable="true"]');
 if((ev.ctrlKey||ev.metaKey)&&!typing){const k=ev.key.toLowerCase();if(k==='z'&&!ev.shiftKey){ev.preventDefault();undo();return;}if(k==='y'||(k==='z'&&ev.shiftKey)){ev.preventDefault();redo();return;}}
 if(drag&&ev.key==='Escape'){cancelDrag();return;}
 if(typing||!selected)return;
 const [z,i]=where(selected),defs=rowsDef(),ri=defs.findIndex(r=>r[0]===z);const rows=B().rows;
 let handled=true;
 if(ev.key==='Escape'){selected=null;render();say('',0);}
 else if(ev.key==='ArrowLeft'&&z!=='pool'&&i>0)move(selected,z,rows[z][i-1],{keep:true});
 else if(ev.key==='ArrowRight'&&z!=='pool'&&i<rows[z].length-1)move(selected,z,rows[z][i+2]||null,{keep:true});
 else if(ev.key==='ArrowUp'&&(z==='pool'||ri>0)){const to=z==='pool'?defs[defs.length-1][0]:defs[ri-1][0];move(selected,to,i>=0?rows[to][i]||null:null,{keep:true});}
 else if(ev.key==='ArrowDown'&&z!=='pool'){if(ri<defs.length-1){const to=defs[ri+1][0];move(selected,to,rows[to][i]||null,{keep:true});}else move(selected,'pool',null,{keep:true});}
 else if(/^[1-5]$/.test(ev.key))move(selected,defs[+ev.key-1][0],null,{keep:true});
 else if(ev.key==='Delete'||ev.key==='Backspace')move(selected,'pool',null,{keep:true});
 else handled=false;
 if(handled){ev.preventDefault();if(selected)focusCard(selected)?.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});}
});

/* ===== arrastar (mouse, toque e caneta) ===== */
let pend=null,drag=null;
const dockEl=$('tl-dock');
document.addEventListener('pointerdown',ev=>{
 if(ev.button!==0||drag)return;
 const c=ev.target.closest('#tl-board .tl-card,#tl-pool .tl-card');if(!c)return;
 const touch=ev.pointerType!=='mouse';
 if(!touch)ev.preventDefault();
 pend={id:ev.pointerId,x:ev.clientX,y:ev.clientY,el:c,touch,t:touch?setTimeout(()=>{if(pend)startDrag(pend.x,pend.y);},230):null};
 if(touch)c.classList.add('pressing');
});
window.addEventListener('pointermove',ev=>{
 if(pend&&ev.pointerId===pend.id&&!drag){
  const d=Math.hypot(ev.clientX-pend.x,ev.clientY-pend.y);
  if(pend.touch){if(d>9)abortPend();}
  else if(d>5)startDrag(ev.clientX,ev.clientY,pend.x,pend.y);
  return;
 }
 if(drag&&ev.pointerId===drag.id){drag.x=ev.clientX;drag.y=ev.clientY;moveGhost();hitTest();}
},{passive:true});
window.addEventListener('pointerup',ev=>{if(pend&&ev.pointerId===pend.id&&!drag)abortPend();else if(drag&&ev.pointerId===drag.id)drop();});
window.addEventListener('pointercancel',ev=>{if(pend&&ev.pointerId===pend.id)abortPend();else if(drag&&ev.pointerId===drag.id)cancelDrag();});
document.addEventListener('touchmove',ev=>{if(drag)ev.preventDefault();},{passive:false});
document.addEventListener('contextmenu',ev=>{if(ev.target.closest('.tl-card')&&(drag||pend))ev.preventDefault();});
function abortPend(){if(!pend)return;clearTimeout(pend.t);pend.el.classList.remove('pressing');pend=null;}
function startDrag(x,y,ox=x,oy=y){
 const el=pend.el,id=pend.id,touch=pend.touch;abortPend();
 const r=el.getBoundingClientRect();
 const ghost=el.cloneNode(true);ghost.classList.remove('selected');ghost.classList.add('tl-ghost');ghost.removeAttribute('aria-pressed');ghost.setAttribute('aria-hidden','true');
 ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';
 document.body.append(ghost);
 selected=null;say('',0);
 el.classList.remove('selected');el.classList.add('ph');
 drag={id,el,ghost,name:el.dataset.name,offX:ox-r.left,offY:oy-r.top,x,y,vx:0,lastX:x,tilt:0,origin:[el.parentNode,el.nextSibling],zone:null,raf:0};
 document.body.classList.add('tl-dragging');
 if(touch&&navigator.vibrate)try{navigator.vibrate(12);}catch{}
 moveGhost();hitTest();loop();
}
function moveGhost(){
 const d=drag;d.vx=d.x-d.lastX;d.lastX=d.x;d.tilt+=(Math.max(-14,Math.min(14,d.vx*.9))-d.tilt)*.35;
 d.ghost.style.transform=`translate3d(${d.x-d.offX}px,${d.y-d.offY}px,0) rotate(${reduce?0:d.tilt.toFixed(2)}deg) scale(1.08)`;
}
function hitTest(){
 const d=drag,el=document.elementFromPoint(d.x,d.y);
 const z=zoneOf(el);
 document.querySelectorAll('.tl-zone.over').forEach(o=>{if(o!==z)o.classList.remove('over');});
 if(!z)return;z.classList.add('over');d.zone=z;
 let ref=null;
 if(z===pool){if(d.el.parentNode===pool)return;ref=null;}
 else for(const c of z.querySelectorAll('.tl-card')){if(c===d.el)continue;const r=c.getBoundingClientRect();if(d.y<r.top||(d.y<=r.bottom&&d.x<r.left+r.width/2)){ref=c;break;}}
 if(d.el.parentNode===z&&(d.el.nextElementSibling===ref||(ref===null&&!d.el.nextElementSibling)))return;
 if(ref===d.el)return;
 flip(()=>z.insertBefore(d.el,ref));
}
function loop(){
 if(!drag)return;
 const d=drag,top=72,dockTop=dockEl.getBoundingClientRect().top,edge=56;let sy=0;
 if(d.y<top+edge)sy=-Math.ceil((top+edge-d.y)/4);
 else if(d.y>dockTop-edge&&d.y<dockTop)sy=Math.ceil((d.y-(dockTop-edge))/4);
 if(sy){scrollBy({top:sy,behavior:'instant'});hitTest();}
 if(d.y>dockTop){const pr=pool.getBoundingClientRect();if(pool.scrollWidth>pool.clientWidth){if(d.x<pr.left+40)pool.scrollLeft-=8;else if(d.x>pr.right-40)pool.scrollLeft+=8;}}
 d.tilt*=.9;moveGhost();
 d.raf=requestAnimationFrame(loop);
}
function endDrag(){cancelAnimationFrame(drag.raf);document.body.classList.remove('tl-dragging');document.querySelectorAll('.tl-zone.over').forEach(o=>o.classList.remove('over'));justDragged=true;setTimeout(()=>{justDragged=false;},60);}
function drop(){
 const d=drag;endDrag();drag=null;
 const z=d.el.parentNode?.closest?.('.tl-zone');
 const zone=z?.dataset.zone||'pool';
 let next=d.el.nextElementSibling;while(next&&!next.classList.contains('tl-card'))next=next.nextElementSibling;
 const r=d.el.getBoundingClientRect(),gw=parseFloat(d.ghost.style.width)||r.width;
 const finish=()=>{d.ghost.remove();d.el.classList.remove('ph');const moved=move(d.name,zone,zone==='pool'?null:next?.dataset.name,{noflip:true});
  const el=document.querySelector(`#tl-board [data-name="${CSS.escape(d.name)}"],#tl-pool [data-name="${CSS.escape(d.name)}"]`);if(moved&&el&&!reduce)el.animate([{transform:'scale(1.12)',filter:'brightness(1.5)'},{transform:'scale(1)',filter:'none'}],{duration:280,easing:'cubic-bezier(.2,.9,.25,1)'});
  if(moved&&zone!=='pool')say(`${NM(d.name)} → ${S.mode==='rota'?(B().rows[zone].indexOf(d.name)+1)+'º em ':'tier '}${labelOf(S.mode,zone,B().labels)}`,1400);};
 if(reduce||!r.width){finish();return;}
 const a=d.ghost.animate([{transform:d.ghost.style.transform},{transform:`translate3d(${r.left}px,${r.top}px,0) rotate(0deg) scale(${(r.width/gw).toFixed(3)})`}],{duration:170,easing:'cubic-bezier(.2,.9,.25,1)',fill:'forwards'});
 let fired=false;const once=()=>{if(fired)return;fired=true;finish();};a.onfinish=once;setTimeout(once,240);
}
function cancelDrag(){
 const d=drag;endDrag();drag=null;
 const [p,n]=d.origin;flip(()=>p.insertBefore(d.el,n&&n.parentNode===p?n:null));
 d.ghost.remove();d.el.classList.remove('ph');render();say('Cancelado.',1200);
}

/* ===== filtros ===== */
const teamsShown=Object.values(TEAM).filter(t=>[...P.values()].some(p=>p.team===t.id)).sort((a,b)=>PO.has(b.id)-PO.has(a.id)||a.name.localeCompare(b.name));
const tName=t=>/[a-z]/.test(t.name)?t.name:t.name.toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase()).replace('Minøs','MINØS');
filters.insertAdjacentHTML('beforeend',(PO.size?'<button type="button" class="tl-po" data-po aria-pressed="false" title="Mostrar só os jogadores dos times que estão nos playoffs">🏆 PLAYOFFS</button>':'')+'<div class="tl-fgroup" role="group" aria-label="Filtrar por rota"><button type="button" data-role="" aria-pressed="true">TODOS</button>'+ROLES.map(([k,l,,c])=>`<button type="button" data-role="${k}" style="--c:${c}" aria-pressed="false">${l}</button>`).join('')+'</div><div class="tl-fgroup tl-teams" role="group" aria-label="Filtrar por time">'+teamsShown.map(t=>`<button type="button" data-team="${esc(t.id)}" title="${esc(tName(t))}${OUT.has(t.id)?' (saiu do Regional)':''}" aria-label="${esc(tName(t))}" aria-pressed="false"${OUT.has(t.id)?' class="out"':''}>${t.logo?`<img src="${esc(t.logo)}" alt="" width="26" height="26" loading="lazy">`:esc(t.tag||t.name.slice(0,3))}</button>`).join('')+'</div>');
filters.addEventListener('click',ev=>{
 const r=ev.target.closest('[data-role]'),t=ev.target.closest('[data-team]'),po=ev.target.closest('[data-po]');
 if(po){S.po=!S.po;if(S.po&&filterTeam&&!PO.has(filterTeam))filterTeam='';save();say(S.po?`Só os ${[...P.values()].filter(p=>PO.has(p.team)).length} jogadores dos times nos playoffs.`:'Mostrando todos os jogadores.',2200);}
 else if(r){filterRole=r.dataset.role;filters.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b===r)));}
 else if(t){filterTeam=filterTeam===t.dataset.team?'':t.dataset.team;}
 else return;
 filters.querySelectorAll('[data-team]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.team===filterTeam)));
 flip(render);
});
$('tl-search').addEventListener('input',e=>{query=e.target.value;render();});

/* ===== banco fixo ===== */
const dockToggle=$('tl-dock-toggle');
const setDock=open=>{S.dock=open;dockEl.classList.toggle('closed',!open);dockToggle.setAttribute('aria-expanded',String(open));save();};
dockToggle.addEventListener('click',()=>setDock(!S.dock));
const syncDockH=()=>document.documentElement.style.setProperty('--dock-h',dockEl.offsetHeight+'px');
try{new ResizeObserver(syncDockH).observe(dockEl);}catch{addEventListener('resize',syncDockH);}

/* ===== ferramentas ===== */
document.querySelectorAll('.tl-tools [data-mode]').forEach(b=>b.addEventListener('click',()=>{if(S.mode===b.dataset.mode)return;S.mode=b.dataset.mode;selected=null;buildRows();render();save();say(S.mode==='tier'?'Modo tiers: arraste para S, A, B, C ou D. Clique no nome da tier para renomear.':'Modo por rota: o 1º de cada linha é o melhor.',2600);}));
document.querySelectorAll('.tl-size [data-size]').forEach(b=>b.addEventListener('click',()=>{S.size=b.dataset.size;save();render();}));
$('tl-compare').addEventListener('click',()=>{S.compare=!S.compare;save();render();if(S.compare)say('▲ você pôs mais alto que o Emerson, ▼ mais baixo, ⇄ outra rota.',3000);});
$('tl-auto').addEventListener('click',()=>{
 const p=placedSet(),rest=POOL_ORDER.filter(id=>!p.has(id)&&(!S.po||PO.has(P.get(id).team))),known=rest.filter(id=>P.get(id).role);
 if(!rest.length)return say('Todos já estão na tierlist.');
 if(!known.length)return say('Os que faltam ainda não têm rota conhecida: arraste na mão.',2600);
 remember();flip(()=>{for(const id of known)B().rows[P.get(id).role].push(id);selected=null;save();render();});
 const left=rest.length-known.length;
 say(`${known.length} jogadores colocados na rota de cada um.${left?` ${left} sem rota conhecida ficaram no banco.`:' Agora ajuste a ordem.'}`,3200);
 if(allPlaced())celebrate();
});
$('tl-reset').addEventListener('click',()=>{if(!placedSet().size)return;if(!confirm('Limpar esta tierlist e começar de novo? (dá para desfazer)'))return;remember();flip(()=>{B().rows=emptyRows(S.mode);selected=null;save();render();});say('Tierlist limpa. Ctrl+Z ou ↶ para desfazer.',2600);});
const author=$('tl-author');author.value=S.author;author.addEventListener('input',()=>{S.author=author.value.trim().slice(0,24);save();});
board.addEventListener('keydown',ev=>{if(ev.target.matches('.tl-lname')&&ev.key==='Enter'){ev.preventDefault();ev.target.blur();}});
board.addEventListener('input',ev=>{const t=ev.target;if(!t.matches('.tl-lname'))return;if(t.textContent.length>10){t.textContent=t.textContent.slice(0,10);const s=getSelection();s.selectAllChildren(t);s.collapseToEnd();}});
board.addEventListener('focusout',ev=>{const t=ev.target;if(!t.matches?.('.tl-lname'))return;const v=t.textContent.replace(/\s+/g,' ').trim().slice(0,10);const k=t.dataset.k,L=S.boards.tier.labels;const def=TIERS.find(r=>r[0]===k)[1];if(!v||v===def)delete L[k];else L[k]=v;t.textContent=labelOf('tier',k,L);save();render();});

/* ===== link ===== */
const b64e=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
const encode=src=>{const defs=DEFS[src.mode],o={v:3,m:src.mode==='tier'?'t':'r',a:src.author||'',r:defs.map(([k])=>src.rows[k])};if(src.mode==='tier'&&src.labels&&Object.keys(src.labels).length)o.l=defs.map(([k])=>src.labels[k]||'');return b64e(JSON.stringify(o));};
const decode=code=>{const o=JSON.parse(b64d(code));const mode=o.m==='t'?'tier':'rota',defs=DEFS[mode],rows={};
 const map=x=>typeof x==='number'?(OLD_LIST[x]?oldId(OLD_LIST[x]):null):String(x);
 defs.forEach(([k],i)=>rows[k]=(o.r?.[i]||[]).map(map).filter(Boolean));
 const labels={};if(mode==='tier'&&Array.isArray(o.l))defs.forEach(([k],i)=>{const v=String(o.l[i]||'').trim().slice(0,10);if(v)labels[k]=v;});
 const seen=new Set();for(const k in rows)rows[k]=rows[k].filter(id=>/^[\p{L}\p{N}-]{1,40}$/u.test(id)&&!seen.has(id)&&seen.add(id));
 return {mode,author:String(o.a||'').slice(0,24),rows,labels};};
const current=()=>({mode:S.mode,author:S.author,rows:B().rows,labels:B().labels||{}});
const need=()=>{if(placedSet().size)return true;say('Coloque pelo menos um jogador antes.');return false;};
$('tl-link').addEventListener('click',async()=>{
 if(!need())return;const url=location.origin+'/tierlist#v='+encode(current());
 try{await navigator.clipboard.writeText(url);say('Link copiado! Quem abrir vê a sua tierlist.',2600);}catch{prompt('Copie o link da sua tierlist:',url);}
});

/* ===== caixas só de leitura ===== */
function roHTML(src){
 return DEFS[src.mode].map(([k,lab,full,c])=>`<div class="tl-row tl-row-ro" style="--c:${c}"><div class="tl-label"><span class="tl-lname">${esc(labelOf(src.mode,k,src.labels))}</span><small>${full.toUpperCase()}</small></div><div class="tl-slots" role="list" aria-label="${full}">${src.rows[k].map((id,i)=>{const p=info(id);return `<span class="tl-card tl-card-ro" role="listitem" style="${cardStyle(p)}" title="${esc(tipOf(p))}">${faceHTML(p)}${src.mode==='rota'?`<b class="tl-rank">${i+1}º</b>`:''}</span>`;}).join('')||'<em class="tl-ro-empty">—</em>'}</div></div>`).join('');
}
function adopt(src,msg){
 if(Object.values(S.boards[src.mode].rows).flat().length){if(!confirm('Trocar a sua tierlist atual por esta para editar a partir dela? (dá para desfazer)'))return;}
 remember();S.mode=src.mode;S.boards[src.mode].rows=clean(src.mode,JSON.parse(JSON.stringify(src.rows)));if(src.mode==='tier')S.boards.tier.labels={...(src.labels||{})};
 selected=null;buildRows();render();save();$('tl-yours').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
 const miss=Object.values(src.rows).flat().filter(id=>!P.has(id)).length;
 say(msg+(miss?` (${miss} que não estão mais nos elencos ficaram de fora.)`:''),3400);
}
$('tl-featured-rows').innerHTML=roHTML(FEATURED);
if(matchMedia('(max-width:700px)').matches)$('tl-featured').open=false;
$('tl-featured-use').addEventListener('click',()=>adopt(FEATURED,'Ordem do Emerson carregada. Agora mude o que você discorda.'));
$('tl-featured-img').addEventListener('click',()=>showImage(FEATURED));
let shared=null;
function readHash(){
 const m=location.hash.match(/^#v=([\w-]+)/);if(!m)return;
 try{shared=decode(m[1]);}catch{shared=null;}
 if(!shared||!Object.values(shared.rows).flat().length){shared=null;return;}
 $('tl-shared-name').textContent=(shared.author||'alguém').toUpperCase();
 $('tl-shared-rows').innerHTML=roHTML(shared);$('tl-shared-rows').dataset.roMode=shared.mode;$('tl-shared').hidden=false;$('tl-featured').open=false;
}
readHash();addEventListener('hashchange',readHash);
$('tl-shared-use').addEventListener('click',()=>shared&&adopt(shared,'Cópia carregada na sua tierlist. Agora é só mexer.'));
$('tl-shared-img').addEventListener('click',()=>shared&&showImage(shared));
$('tl-shared-close').addEventListener('click',()=>{$('tl-shared').hidden=true;history.replaceState(null,'',location.pathname+location.search);});

/* ===== imagem ===== */
const imgCache=new Map();
const loadImage=src=>{if(!src)return Promise.resolve(null);if(!imgCache.has(src))imgCache.set(src,new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;}));return imgCache.get(src);};
const BODY='"Space Grotesk",Barlow,Arial,sans-serif',DISPLAY='Bimazone,"Barlow Condensed",Impact,sans-serif';
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16);const f=v=>Math.round(v*k).toString(16).padStart(2,'0');return '#'+f(n>>16&255)+f(n>>8&255)+f(n&255);};
async function drawCard(g,p,x,y,S){
 const [face,logo]=await Promise.all([loadImage(p.face||p.art),loadImage(logoOf(p.team))]);
 const BAR=Math.round(S*.21);
 g.save();g.beginPath();g.rect(x,y,S,S);g.clip();
 g.fillStyle='#0c1512';g.fillRect(x,y,S,S);
 if(face){const k=Math.max(S/face.width,(S-BAR+6)/face.height);const w=face.width*k,h=face.height*k;g.drawImage(face,x+(S-w)/2,y,w,h);}
 else{g.fillStyle='#4b5f55';g.font=Math.round(S*.5)+'px '+DISPLAY;g.textAlign='center';g.textBaseline='middle';g.fillText('?',x+S/2,y+(S-BAR)/2);}
 const by=y+S-BAR;const gr=g.createLinearGradient(0,by,0,y+S);gr.addColorStop(0,p.color);gr.addColorStop(1,shade(p.color,.62));
 g.fillStyle='#0008';g.fillRect(x,by-5,S,5);
 g.fillStyle=gr;g.fillRect(x,by,S,BAR);g.fillStyle=p.trim;g.fillRect(x,by,S,3);
 let lx=x+4;if(logo){const ls=BAR-6,k=ls/Math.max(logo.width,logo.height);g.drawImage(logo,x+4,by+4+(ls-logo.height*k)/2,logo.width*k,logo.height*k);lx=x+4+ls+2;}
 const name=p.name.toUpperCase();let fs=Math.round(S*.14);g.font='700 '+fs+'px '+BODY;while(g.measureText(name).width>x+S-4-lx&&fs>7){fs--;g.font='700 '+fs+'px '+BODY;}
 g.textAlign='center';g.textBaseline='middle';const cx=(lx+x+S-4)/2,cy=by+BAR/2+1;
 g.lineJoin='round';g.lineWidth=Math.max(2,fs*.28);g.strokeStyle='#000';g.strokeText(name,cx,cy);g.fillStyle='#fff';g.fillText(name,cx,cy);
 g.restore();
}
async function draw(src){
 try{await Promise.all([document.fonts.load('40px Bimazone'),document.fonts.load('700 20px "Space Grotesk"')]);}catch{}
 const defs=DEFS[src.mode],rota=src.mode==='rota';
 const W=1080,PAD=44,LABEL=150,GAP=8,CS=104,ROWPAD=14;
 const per=Math.max(1,Math.floor((W-PAD*2-LABEL-ROWPAD*2+GAP)/(CS+GAP)));
 const layout=defs.map(([k])=>{const items=src.rows[k].map((n,i)=>({n,i,x:(i%per)*(CS+GAP),line:Math.floor(i/per)}));const lines=Math.max(1,Math.ceil(items.length/per));return {items,h:ROWPAD*2+lines*CS+(lines-1)*GAP};});
 const HEAD=196,FOOT=76,H=HEAD+layout.reduce((s,r)=>s+r.h+10,0)+FOOT;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
 g.fillStyle='#07110e';g.fillRect(0,0,W,H);
 let glow=g.createRadialGradient(W*.88,0,0,W*.88,0,760);glow.addColorStop(0,'#14503d99');glow.addColorStop(1,'#14503d00');g.fillStyle=glow;g.fillRect(0,0,W,H);
 glow=g.createRadialGradient(0,H,0,0,H,620);glow.addColorStop(0,'#e3c65722');glow.addColorStop(1,'#e3c65700');g.fillStyle=glow;g.fillRect(0,0,W,H);
 g.strokeStyle='#ffffff06';g.lineWidth=1;for(let x=-H;x<W;x+=26){g.beginPath();g.moveTo(x,0);g.lineTo(x+H,H);g.stroke();}
 g.strokeStyle='#22382f';g.lineWidth=2;g.strokeRect(16,16,W-32,H-32);
 g.fillStyle='#46d68c';g.fillRect(16,16,180,4);g.fillStyle='#e3c657';g.fillRect(W-196,H-20,180,4);
 const logo=await loadImage('assets/lslol-emblem-hq.png');if(logo){const s=100/Math.max(logo.width,logo.height);g.drawImage(logo,PAD,48,logo.width*s,logo.height*s);}
 g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle='#46d68c';g.font='600 17px '+BODY;g.fillText('L S L O L   R E G I O N A L   C E A R Á   2 0 2 6',PAD+120,78);
 g.font='56px '+DISPLAY;g.fillStyle='#eef6f1';g.fillText('TIERLIST DOS',PAD+120,136);const tw=g.measureText('TIERLIST DOS ').width;g.fillStyle='#46d68c';g.fillText('JOGADORES',PAD+120+tw,136);
 g.font='500 19px '+BODY;g.fillStyle='#8fb3a1';const sub=rota?'ranking por rota · o 1º de cada linha é o melhor':'tiers de S a D';
 if(src.author){g.fillStyle='#e3c657';g.font='700 21px '+BODY;g.fillText('por '+src.author,PAD+120,170);const aw=g.measureText('por '+src.author+'   ').width;g.fillStyle='#8fb3a1';g.font='500 18px '+BODY;g.fillText(sub,PAD+120+aw,170);}else g.fillText(sub,PAD+120,170);
 let y=HEAD;
 for(const [ri,[k,,full,color]] of defs.entries()){const row=layout[ri];
  g.fillStyle='#0c1a16';g.fillRect(PAD,y,W-PAD*2,row.h);g.strokeStyle='#22382f';g.lineWidth=1;g.strokeRect(PAD+.5,y+.5,W-PAD*2-1,row.h-1);
  const lg=g.createLinearGradient(PAD,y,PAD+LABEL,y+row.h);lg.addColorStop(0,color);lg.addColorStop(1,color+'cc');g.fillStyle=lg;g.fillRect(PAD,y,LABEL,row.h);
  g.fillStyle='#00000022';g.fillRect(PAD+LABEL-6,y,6,row.h);
  const lab=labelOf(src.mode,k,src.labels);g.fillStyle='#06140e';g.textAlign='center';g.textBaseline='middle';
  let fs=rota?38:(lab.length<=2?62:44);g.font=fs+'px '+DISPLAY;while(g.measureText(lab).width>LABEL-20&&fs>16){fs-=2;g.font=fs+'px '+DISPLAY;}
  g.fillText(lab,PAD+LABEL/2,y+row.h/2+(rota?-6:2));
  if(rota){g.font='700 12px '+BODY;g.fillStyle='#06140ebb';g.fillText(full.toUpperCase(),PAD+LABEL/2,y+row.h/2+24);}
  g.textAlign='left';
  if(!row.items.length){g.fillStyle='#4f6b5e';g.font='500 18px '+BODY;g.textBaseline='middle';g.fillText('—',PAD+LABEL+ROWPAD+6,y+row.h/2);}
  await Promise.all(row.items.map(it=>drawCard(g,info(it.n),PAD+LABEL+ROWPAD+it.x,y+ROWPAD+it.line*(CS+GAP),CS)));
  for(const it of row.items){const cx=PAD+LABEL+ROWPAD+it.x,cy=y+ROWPAD+it.line*(CS+GAP);
   const top=rota&&it.i===0;
   g.strokeStyle=top?'#e3c657':'#2f4a3d';g.lineWidth=top?3:1;g.strokeRect(cx+.5,cy+.5,CS-1,CS-1);g.lineWidth=1;
   if(rota){const bw=it.i>8?34:28;g.fillStyle=top?'#e3c657':'#07110eee';g.fillRect(cx,cy,bw,22);g.fillStyle=top?'#1a1503':'#e3c657';g.font='700 14px '+BODY;g.textAlign='center';g.textBaseline='middle';g.fillText((it.i+1)+'º',cx+bw/2,cy+12);g.textAlign='left';}}
  y+=row.h+10;}
 g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle='#46d68c';g.font='700 20px '+BODY;g.fillText('FAÇA A SUA EM LSLOL.COM.BR/TIERLIST',PAD,H-38);
 g.textAlign='right';g.fillStyle='#5d7a6c';g.font='500 15px '+BODY;g.fillText('foto ou campeão mais jogado no Regional · não oficial',W-PAD,H-38);g.textAlign='left';
 return cv;
}
const blobOf=cv=>new Promise(res=>cv.toBlob(res,'image/png'));
const fileName=src=>'tierlist-lslol'+(src.mode==='tier'?'-tiers':'')+(src.author?'-'+src.author.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''):'')+'.png';
const modal=$('tl-modal'),mImg=$('tl-modal-img');let mBlob=null,mSrc=null,mUrl=null;
async function showImage(src){
 const btns=[$('tl-image'),$('tl-featured-img'),$('tl-shared-img')];btns.forEach(b=>b.disabled=true);say('Gerando imagem…',0);
 try{mBlob=await blobOf(await draw(src));mSrc=src;if(mUrl)URL.revokeObjectURL(mUrl);mUrl=URL.createObjectURL(mBlob);mImg.src=mUrl;
  try{$('tl-m-share').hidden=!(navigator.canShare&&navigator.canShare({files:[new File([mBlob],'t.png',{type:'image/png'})]}));}catch{$('tl-m-share').hidden=true;}
  $('tl-m-copy').hidden=!(window.ClipboardItem&&navigator.clipboard?.write);
  say('',0);if(modal.showModal)modal.showModal();else modal.setAttribute('open','');}
 catch{say('Não foi possível gerar a imagem. Tente de novo.');}
 btns.forEach(b=>b.disabled=false);
}
$('tl-image').addEventListener('click',()=>{if(need())showImage(current());});
$('tl-m-close').addEventListener('click',()=>modal.close?modal.close():modal.removeAttribute('open'));
modal.addEventListener('click',ev=>{if(ev.target===modal)modal.close();});
$('tl-m-dl').addEventListener('click',()=>{if(!mBlob)return;const a=document.createElement('a');a.href=mUrl;a.download=fileName(mSrc);document.body.append(a);a.click();a.remove();say('Imagem baixada.');});
$('tl-m-share').addEventListener('click',async()=>{try{await navigator.share({files:[new File([mBlob],fileName(mSrc),{type:'image/png'})],title:'Tierlist da LSLOL',text:'Tierlist dos jogadores do Regional Ceará. Faça a sua: lslol.com.br/tierlist'});}catch{}});
$('tl-m-copy').addEventListener('click',async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':mBlob})]);say('Imagem copiada. É só colar no grupo.');}catch{say('Não deu para copiar; use BAIXAR.');}});

/* ===== comemoração ===== */
function celebrate(){
 say('TIERLIST COMPLETA! Gere a imagem e mande no grupo.',3200);
 if(reduce)return;
 const cv=document.createElement('canvas');cv.className='tl-confetti';cv.width=innerWidth;cv.height=innerHeight;document.body.append(cv);const g=cv.getContext('2d');
 const C=['#46d68c','#e3c657','#eef6f1','#ef6b6b','#5ec8e8'];const Q=Array.from({length:140},()=>({x:innerWidth/2+(Math.random()-.5)*200,y:innerHeight*.35,vx:(Math.random()-.5)*16,vy:-Math.random()*14-4,r:Math.random()*6+3,c:C[Math.random()*C.length|0],a:Math.random()*6,va:(Math.random()-.5)*.4}));
 const t0=performance.now();(function f(t){const k=(t-t0)/1800;g.clearRect(0,0,cv.width,cv.height);for(const p of Q){p.vy+=.45;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;g.save();g.globalAlpha=Math.max(0,1-k);g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.c;g.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);g.restore();}if(k<1)requestAnimationFrame(f);else cv.remove();})(t0);
}

/* ===== início ===== */
$('tl-undo').addEventListener('click',undo);$('tl-redo').addEventListener('click',redo);
setDock(S.dock);buildRows();render();syncHist();syncDockH();
if(!REG)say('Não deu para carregar os elencos ao vivo agora; usando os dados das estatísticas.',4000);
window.__tl={draw,P,PO,FEATURED,info};
})();
