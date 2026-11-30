// Shared rules for independent map markets inside a showmatch series.
export function mapState(t,m){
 if(!m.parentMatch)return {ready:true,unplayed:false};
 const parent=t.matches.find(x=>x.id===m.parentMatch),wins=t.stages.find(x=>x.id===parent?.stage)?.wins;
 const previous=t.matches.filter(x=>x.parentMatch===m.parentMatch&&x.mapNumber<m.mapNumber);
 const a=previous.filter(x=>x.status==='completed'&&x.scoreA===1).length,b=previous.filter(x=>x.status==='completed'&&x.scoreB===1).length;
 const unplayed=!parent||parent.status==='completed'&&m.status!=='completed'||a>=wins||b>=wins;
 return {unplayed,ready:!!parent&&parent.status==='scheduled'&&!unplayed&&previous.length===m.mapNumber-1&&previous.every(x=>x.status==='completed')&&parent.teamA===m.teamA&&parent.teamB===m.teamB};
}
export function validateMaps(t,key,fail){
 const children=t.matches.filter(m=>m.parentMatch);
 if(children.length&&key!=='showmatches')fail('Palpites por mapa estão disponíveis nos showmatches.');
 for(const parentId of new Set(children.map(m=>m.parentMatch))){
  const parent=t.matches.find(m=>m.id===parentId),wins=t.stages.find(s=>s.id===parent?.stage)?.wins;
  if(!parent||parent.parentMatch||![2,3].includes(wins))fail('Mapas precisam estar vinculados a uma série MD3 ou MD5.');
  const maps=children.filter(m=>m.parentMatch===parentId).sort((a,b)=>a.mapNumber-b.mapNumber);
  if(maps.length!==wins*2-1||maps.some((m,i)=>m.mapNumber!==i+1))fail('Cadastre todos os mapas, sem números repetidos ou lacunas.');
  let a=0,b=0,waiting=false,previousStart=parent.date&&parent.time?Date.parse(`${parent.date}T${parent.time}:00-03:00`):null;
  for(const m of maps){
   if(t.stages.find(s=>s.id===m.stage)?.wins!==1)fail('Cada mapa precisa usar o formato MD1.');
   m.teamA=parent.teamA;m.teamB=parent.teamB;
   if(m.date&&m.time){const start=Date.parse(`${m.date}T${m.time}:00-03:00`);if(previousStart!==null&&start<previousStart)fail('O horário dos mapas precisa seguir a ordem da série.');previousStart=start;}
   const over=a>=wins||b>=wins;
   if(m.status==='completed'){
    if(waiting||over)fail('Finalize os mapas em ordem e pare quando a série tiver um vencedor.');
    if(m.scoreA===1&&m.scoreB===0)a++;else if(m.scoreB===1&&m.scoreA===0)b++;else fail('O placar de cada mapa precisa ser 1 × 0 ou 0 × 1.');
   }else{
    waiting=true;
    if(over){m.status='canceled';m.scoreA=null;m.scoreB=null;}
    else if(m.status==='canceled')fail('Um mapa necessário não pode ser marcado como não realizado.');
   }
  }
  if(parent.status==='completed'&&(Math.max(a,b)!==wins||parent.scoreA!==a||parent.scoreB!==b))fail('Antes de finalizar a série, registre seus mapas e use o mesmo placar total.');
  if(Math.max(a,b)===wins)Object.assign(parent,{status:'completed',scoreA:a,scoreB:b});
 }
}
