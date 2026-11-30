// Gera dist/assets/wiki/share.json: resumo de cada jogador e time para a prévia de links
// (lslol.com.br/jogador/<slug> e /time/<chave>). Rodar antes de cada deploy:
//   node scripts/build-share.mjs
import fs from 'node:fs'; import vm from 'node:vm';
const D=new URL('../dist/',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,D),'utf8');
const w={}; vm.runInNewContext(read('wiki-data.js'),{window:w}); const W=w.LSLOL_WIKI;
const stats=JSON.parse(read('assets/stats/regional.json'));
const state=await fetch('https://lslol.com.br/api/state?share='+Date.now()).then(r=>r.json());
const REG=state.tournaments?.['regional-ceara-2026'];
const PREFIX=/^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|MMA|MKA|RNG|NW|CDC|CHN|APOLL|ATLAS|MNS|DST)\s+/i;
const slug=s=>String(s).split('#')[0].normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
const nick=s=>String(s).split('#')[0].split(' / ')[0].trim(); const base=n=>nick(n).replace(PREFIX,'').trim()||nick(n);
const ALIAS={}; (W.people||[]).forEach(g=>{const id=slug(base(g[0]));g.forEach(n=>ALIAS[slug(base(n))]=id);});
const pid=n=>{const s=slug(base(n));return ALIAS[s]||s;};
const histByReg={}; for(const [k,t] of Object.entries(W.teams)) if(t.regional) histByReg[t.regional]=k;
const tkey=id=>histByReg[id]||'r-'+id.replace('teams-','');
const title=s=>/[a-z]/.test(s)?s:s.toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase()).replace('Minøs','MINØS');
const teamName=k=>W.teams[k]?.name||title((REG?.teams||[]).find(t=>tkey(t.id)===k)?.name||k);
const ROLE={TOP:'Topo',JUNGLE:'Selva',MIDDLE:'Meio',BOTTOM:'Atirador',UTILITY:'Suporte'};
const WD=W.withdrawn||{};
const players={};
const get=id=>players[id]||(players[id]={name:'',team:'',role:'',titles:[],teams:new Set()});
// campeonatos antigos
for(const t of W.tournaments) for(const [k,list] of Object.entries(t.rosters||{})) list.forEach(x=>{const n=typeof x==='string'?x:x.n;const p=get(pid(n));p.name=nick(n);p.teams.add(k);if(t.champion===k&&!p.titles.includes(t.id))p.titles.push(t.id);});
// LSLOL Ceará (ao vivo): time atual
const ids=REG?.participantIds||[];
for(const rt of (REG?.teams||[]).filter(t=>ids.includes(t.id))) for(const r of rt.roster||[]){const n=typeof r==='string'?r:r?.name;if(!n||/coach/i.test(n))continue;const p=get(pid(n)),k=tkey(rt.id);if(p.team&&!WD[p.teamKey]&&WD[k])continue;p.name=nick(n);p.team=teamName(k);p.teamKey=k;p.teams.add(k);}
for(const s of stats.players||[]){const p=get(pid(s.name));if(!p.name)p.name=nick(s.name);p.role=ROLE[s.role]||p.role;p.g=(p.g||0)+s.g;p.kda=s.kda;p.champs=(s.champs||[]).slice(0,3).map(c=>stats.champNames?.[c[0]]||c[0]);p.champ0=s.champs?.[0]?.[0]||'';if(!p.team){p.team=teamName(tkey(s.team));p.teamKey=tkey(s.team);}}
// papel pelo histórico se não houver estatística
const tn=t=>/\d/.test(t.name)?t.name:t.name+' '+t.year;
const RR={Topo:'Topo',Selva:'Selva',Meio:'Meio',Atirador:'Atirador',Suporte:'Suporte'};
for(const t of W.tournaments) for(const list of Object.values(t.rosters||{})) list.forEach(x=>{if(typeof x!=='string'&&RR[x.r]){const p=get(pid(x.n));if(!p.role)p.role=x.r;}});
// Para a prévia de links usamos JPG (o WhatsApp não lê WebP em todos os aparelhos).
const jpg=p=>{if(!p)return '';const j='assets/wiki/share/'+p.split('/').pop().replace(/\.webp$/,'.jpg');return fs.existsSync(new URL(j,D))?j:p;};
const out={players:{},teams:{}};
for(const [id,p] of Object.entries(players)){ if(!p.name) continue;
  const mn=(W.mainNick||{})[id];
  out.players[id]={name:mn||p.name,team:p.team||(p.teams.size?teamName([...p.teams].pop()):''),role:p.role||'',titles:p.titles.map(id=>tn(W.tournaments.find(t=>t.id===id))),g:p.g||0,kda:p.kda??null,champs:p.champs||[],champ0:p.champ0||'',face:jpg(W.faces?.[id]||''),color:W.teams[p.teamKey]?.color||''};
}
for(const [k,t] of Object.entries(W.teams)){ const titles=W.tournaments.filter(x=>x.champion===k).map(tn); out.teams[k]={name:t.name,tag:t.tag||'',logo:t.logo||'',banner:jpg(t.banner||''),titles,color:t.color||''}; }
for(const rt of REG?.teams||[]){const k=tkey(rt.id);if(!out.teams[k])out.teams[k]={name:title(rt.name),tag:rt.tag||'',logo:rt.logo||'',banner:'',titles:[],color:(W.regColors||{})[rt.id]||''};}
fs.writeFileSync(new URL('assets/wiki/share.json',D),JSON.stringify(out));
console.log('share.json:',Object.keys(out.players).length,'jogadores,',Object.keys(out.teams).length,'times');
