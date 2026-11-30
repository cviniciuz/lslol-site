import { validateMaps } from '../dist/showmatch-maps.js';
export class InvalidData extends Error {}
const fail = message => { throw new InvalidData(message); };
const obj = (x, label) => { if (!x || typeof x !== 'object' || Array.isArray(x)) fail(`${label}: objeto inválido`); return x; };
const text = (x, label, max = 2000, required = false) => {
  if (typeof x !== 'string' || x.length > max || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x) || (required && !x.trim())) fail(`${label}: texto inválido (sem HTML)`);
  return x.trim();
};
const id = (x, label) => { if (typeof x !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(x)) fail(`${label}: use letras minúsculas, números e hífen`); return x; };
const number = (x, label, min, max) => { if (!Number.isSafeInteger(x) || x < min || x > max) fail(`${label}: número inválido`); return x; };
const list = (x, label, max, fn) => { if (!Array.isArray(x) || x.length > max) fail(`${label}: lista inválida`); return x.map((v,i)=>fn(v,`${label} ${i+1}`)); };
const nullable = (x, fn) => x == null || x === '' ? null : fn(x);
const url = (x, label) => nullable(x, v => {
  text(v, label, 2000); if (/[\s"'`\\<>]/.test(v)) fail(`${label}: endereço inválido`);
  if (/^(assets\/)[a-zA-Z0-9_./%-]+$/.test(v) && !v.includes('..')) return v;
  try { const u = new URL(v); if (!['https:','http:'].includes(u.protocol) || u.username || u.password) fail(`${label}: use HTTPS`); return u.href; } catch { fail(`${label}: endereço inválido`); }
});
const date = (x, label) => nullable(x,v=> { if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v+'T12:00:00Z')) || new Date(v+'T12:00:00Z').toISOString().slice(0,10)!==v) fail(`${label}: data inválida`); return v; });
function unique(items,label) { if (new Set(items.map(x=>x.id)).size!==items.length) fail(`${label}: IDs repetidos`); }
export function validateState(input) {
  obj(input,'Dados'); obj(input.tournaments,'Campeonatos'); obj(input.league,'Liga');
  const entries=Object.entries(input.tournaments); if(entries.length<1 || entries.length>30) fail('Quantidade de campeonatos inválida');
  const collected=new Map();for(const raw of Object.values(input.tournaments)){obj(raw,'Competição');if(raw.teams!=null&&!Array.isArray(raw.teams))fail('Equipes: lista inválida');for(const team of raw.teams||[]){obj(team,'Equipe');if(!collected.has(team.id))collected.set(team.id,team);}}
  const sharedTeams=list(input.league.teams??[...collected.values()],'Equipes da liga',200,(x,l)=>{obj(x,l);return {id:id(x.id,l),name:text(x.name,l,120,true),tag:text(x.tag??'',l,12),logo:url(x.logo,'Logo'),roster:list(x.roster||[],l+': elenco',12,(p,pl)=>typeof p==='string'?text(p,pl,100,true):{name:text(obj(p,pl).name,pl,100,true),role:text(p.role??'',pl,60)})};});unique(sharedTeams,'Equipes da liga');
  const tournaments=Object.create(null);
  for(const [key,raw] of entries) {
    id(key,'ID do campeonato'); const r=obj(raw,key), t={name:text(r.name,'Nome',150,true)};
    t.events=list(r.events||[],'Agenda',100,(e,l)=>{obj(e,l); return {date:date(e.date,l)||fail(`${l}: data obrigatória`),label:text(e.label,l,200,true),...(e.stage?{stage:id(e.stage,l)}:{})};});
    if(r.stages) {
      for(const field of ['title','subtitle','game','status','datesLabel','about','cardNote']) t[field]=text(r[field]??'',field,field==='about'||field==='cardNote'?4000:400,['title','status'].includes(field));
      t.year=number(r.year,'Ano',2020,2100); t.maxTeams=number(r.maxTeams,'Limite de equipes',2,64);
      t.image=url(r.image,'Arte')||fail('Arte obrigatória'); t.regulation=url(r.regulation,'Regulamento');
      const reg=obj(r.registration,'Inscrição'); if(typeof reg.open!=='boolean') fail('Status de inscrição inválido'); t.registration={open:reg.open,url:url(reg.url,'Link de inscrição')}; if(reg.open&&!t.registration.url) fail('Informe o link antes de abrir as inscrições');
      if(reg.closesAt!=null){if(typeof reg.closesAt!=='string'||!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(reg.closesAt))fail('Prazo de inscrição inválido');date(reg.closesAt.slice(0,10),'Prazo de inscrição');t.registration.closesAt=reg.closesAt;}
      t.stages=list(r.stages,'Fases',20,(s,l)=>{obj(s,l); const wins=number(s.wins,l,1,5); if(s.format!==`MD${wins*2-1}`) fail(`${l}: formato deve corresponder às vitórias`); return {id:id(s.id,l),name:text(s.name,l,100,true),dateLabel:text(s.dateLabel??'',l,100),format:s.format,wins};}); unique(t.stages,'Fases'); if(!t.stages.length) fail('Informe pelo menos uma fase');
      t.teams=sharedTeams;
      if(r.format!=null){
        if(key!=='regional-ceara-2026'||r.format!=='regional-v1')fail('Formato de competição inválido');
        t.format=r.format;t.minTeams=number(r.minTeams,'Mínimo de equipes',6,8);t.registrationFee=number(r.registrationFee,'Taxa de inscrição',0,10000);
        if(t.maxTeams>10||t.minTeams>t.maxTeams)fail('Regional Ceará: confira o limite de 6 a 10 equipes');
        if(!t.stages.some(s=>s.id==='regular')||t.stages.some(s=>s.id==='regular'?s.wins!==1:s.id==='grand-final'?s.wins!==3:s.wins!==2))fail('Regional Ceará: fase regular MD1, playoffs MD3 e grande final MD5');
        t.participantIds=list(r.participantIds||[],'Equipes confirmadas',t.maxTeams,(x,l)=>id(x,l));
        if(new Set(t.participantIds).size!==t.participantIds.length||t.participantIds.some(x=>!sharedTeams.some(team=>team.id===x)))fail('Regional Ceará: equipes confirmadas inválidas');
        t.pointAdjustments={};for(const [teamId,value] of Object.entries(obj(r.pointAdjustments||{},'Ajustes de pontos'))){if(!t.participantIds.includes(teamId))fail('Ajuste de pontos: equipe não confirmada');t.pointAdjustments[teamId]=number(value,'Ajuste de pontos',-100,100);}
        t.socials={};for(const name of ['discord','whatsapp','instagram','youtube'])if(r.socials?.[name])t.socials[name]=url(r.socials[name],name);
      }
      t.matches=list(r.matches||[],'Partidas',200,(m,l)=>{obj(m,l); const match={id:id(m.id,l),stage:id(m.stage,l),teamA:nullable(m.teamA,v=>id(v,l)),teamB:nullable(m.teamB,v=>id(v,l)),scoreA:nullable(m.scoreA,v=>number(v,l,0,5)),scoreB:nullable(m.scoreB,v=>number(v,l,0,5)),date:date(m.date,l),time:nullable(m.time,v=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) fail(`${l}: horário inválido`);return v;}),status:m.status,next:nullable(m.next,v=>id(v,l)),stream:url(m.stream,'Transmissão')}; if(m.parentMatch!=null){match.parentMatch=id(m.parentMatch,l);match.mapNumber=number(m.mapNumber,l,1,5);}else if(m.mapNumber!=null)fail(`${l}: informe a série do mapa`); if(!['scheduled','completed',...(match.parentMatch?['canceled']:[])].includes(match.status)) fail(`${l}: status inválido`); return match;}); unique(t.matches,'Partidas');
      validateMaps(t,key,fail);
      for(const m of t.matches) {
        const s=t.stages.find(s=>s.id===m.stage); if(!s) fail(`${m.id}: fase inexistente`);
        if(key==='showmatches'&&(m.next||![1,2,3].includes(s.wins)))fail(`${m.id}: showmatch é uma partida avulsa em MD1, MD3 ou MD5, sem próxima fase`);
        for(const side of ['teamA','teamB']) if(m[side]&&!t.teams.some(x=>x.id===m[side])) fail(`${m.id}: equipe inexistente`);
        if(t.format==='regional-v1'&&['teamA','teamB'].some(side=>m[side]&&!t.participantIds.includes(m[side])))fail(`${m.id}: selecione apenas equipes confirmadas no Regional`);
        if(m.teamA&&m.teamA===m.teamB) fail(`${m.id}: equipes devem ser diferentes`);
        if(m.next&&(!t.matches.some(x=>x.id===m.next)||m.next===m.id)) fail(`${m.id}: destino inválido`);
        if([m.scoreA,m.scoreB].some(v=>v!==null&&v>s.wins)) fail(`${m.id}: placar acima do limite da série`);
        if(m.status==='completed'&&(!m.teamA||!m.teamB||m.scoreA===null||m.scoreB===null||m.scoreA===m.scoreB||Math.max(m.scoreA,m.scoreB)!==s.wins)) fail(`${m.id}: informe equipes e um placar final válido`);
        const visited=new Set([m.id]); let next=m.next; while(next){if(visited.has(next))fail('Chaveamento contém um ciclo');visited.add(next);next=t.matches.find(x=>x.id===next)?.next;}
      }
      if(t.format==='regional-v1'){const pairs=new Set();for(const m of t.matches.filter(m=>m.stage==='regular')){if(m.next)fail(`${m.id}: fase regular não tem avanço automático`);if(!m.teamA||!m.teamB)continue;const pair=[m.teamA,m.teamB].sort().join('|');if(pairs.has(pair))fail('Fase regular: confronto repetido no turno único');pairs.add(pair);}}
      t.cards=list(r.cards||[],'Cartinhas',100,(c,l)=>{obj(c,l);return {id:id(c.id,l),name:text(c.name,l,100,true),description:text(c.description??'',l,2000),category:text(c.category??'',l,100),icon:text(c.icon??'◇',l,12),image:url(c.image,l)};}); unique(t.cards,'Cartinhas');
      t.prizes=list(r.prizes||[],'Premiação',10,(p,l)=>{obj(p,l); return {place:number(p.place,l,1,10),label:text(p.label,l,100,true),value:nullable(p.value,v=>text(v,l,150))};});
      t.rules=list(r.rules||[],'Regras',100,(x,l)=>text(x,l,2000,true));
      t.participation=list(r.participation||[],'Como participar',12,(p,l)=>{obj(p,l);return {title:text(p.title,l,100,true),description:text(p.description,l,2000)};});
      const stream=obj(r.stream||{},'Transmissão'); t.stream={url:url(stream.url,'Canal'),embed:url(stream.embed,'Embed')};
    }
    t.teams=sharedTeams; tournaments[key]=t;
  }
  if(!tournaments['aram-cartinha-2026']?.stages) fail('O campeonato ARAM Cartinha precisa permanecer disponível para a página inicial');
  const partners=list(input.league.partners||[],'Parceiros',50,(p,l)=>{obj(p,l);return {name:text(p.name,l,150,true),logo:url(p.logo,l),url:url(p.url,l)};});
  const socials={};
  const supplied=input.league.socials==null?{}:obj(input.league.socials,'Redes sociais');
  for(const name of ['discord','whatsapp','instagram','youtube'])socials[name]=url(supplied[name],`Link ${name}`);
  const highlights=list(input.league.highlights||[],'Destaques',30,(h,l)=>{obj(h,l);return {id:id(h.id,l),title:text(h.title,l,100,true),player:text(h.player,l,120,true),team:text(h.team??'',l,120),champion:text(h.champion??'',l,100),image:url(h.image,l),round:text(h.round??'',l,100),statLabel:text(h.statLabel??'',l,60),statValue:text(h.statValue??'',l,60),kda:text(h.kda??'',l,60),description:text(h.description??'',l,1000),tournament:nullable(h.tournament,v=>id(v,l))};});
  unique(highlights,'Destaques');
  for(const h of highlights)if(h.tournament&&!tournaments[h.tournament])fail('Destaque: campeonato inexistente');
  return {tournaments,league:{partners,socials,highlights,teams:sharedTeams}};
}
