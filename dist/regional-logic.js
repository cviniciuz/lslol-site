globalThis.LSLOL_REGIONAL=(()=>{
 const participants=t=>(t.teams||[]).filter(x=>(t.participantIds||[]).includes(x.id));
 function registrationOpen(t,now=Date.now()){
  return !!(t.registration?.open&&t.registration.url&&(!t.registration.closesAt||now<Date.parse(t.registration.closesAt+':00-03:00')+60000));
 }
 function regularMatches(t){return (t.matches||[]).filter(m=>m.stage==='regular');}
 function playoffsStart(t){
  const first=(t.matches||[]).filter(m=>m.stage!=='regular'&&m.date).map(m=>m.date).sort()[0];
  return first?Date.parse(first+'T00:00:00-03:00'):null;
 }
 function playoffsActive(t,now=Date.now()){const start=playoffsStart(t);return start!==null&&Number.isFinite(start)&&now>=start;}
 function standings(t){
  const rows=participants(t).map(team=>({team,played:0,wins:0,losses:0,adjustment:t.pointAdjustments?.[team.id]||0,points:0,miniWins:0}));
  const byId=new Map(rows.map(r=>[r.team.id,r]));
  const finished=regularMatches(t).filter(m=>m.status==='completed'&&byId.has(m.teamA)&&byId.has(m.teamB));
  for(const m of finished){const a=byId.get(m.teamA),b=byId.get(m.teamB),win=m.scoreA>m.scoreB?a:b,loss=win===a?b:a;a.played++;b.played++;win.wins++;loss.losses++;}
  rows.forEach(r=>r.points=r.wins+r.adjustment);
  for(const m of finished){const a=byId.get(m.teamA),b=byId.get(m.teamB);if(a.points===b.points)(m.scoreA>m.scoreB?a:b).miniWins++;}
  // Com jogos a menos/mais no meio da fase, quem perdeu menos fica na frente no empate de pontos (no fim todos têm o mesmo nº de jogos e vale o confronto direto).
  rows.sort((a,b)=>b.points-a.points||a.losses-b.losses||b.miniWins-a.miniWins||((t.tiebreak||[]).indexOf(a.team.id)+1||99)-((t.tiebreak||[]).indexOf(b.team.id)+1||99)||a.team.name.localeCompare(b.team.name,'pt-BR'));
  rows.forEach((r,i)=>{const previous=rows[i-1];r.rank=previous&&r.points===previous.points&&r.losses===previous.losses&&r.miniWins===previous.miniWins&&!(t.tiebreak||[]).includes(r.team.id)?previous.rank:i+1;r.tied=rows.some(other=>other!==r&&other.points===r.points&&other.losses===r.losses&&other.miniWins===r.miniWins)&&!(t.tiebreak||[]).includes(r.team.id);});
  const indexed=regularMatches(t).map((match,index)=>({...match,index}));
  const chronological=(a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||'')||a.index-b.index;
  for(const row of rows){
   const own=indexed.filter(m=>m.teamA===row.team.id||m.teamB===row.team.id);
   row.form=own.filter(m=>m.status==='completed'&&byId.has(m.teamA)&&byId.has(m.teamB)).sort(chronological).slice(-5).map(m=>({win:m.teamA===row.team.id?m.scoreA>m.scoreB:m.scoreB>m.scoreA,date:m.date,opponent:byId.get(m.teamA===row.team.id?m.teamB:m.teamA).team}));
   const next=own.filter(m=>m.status==='scheduled'&&m.teamA&&m.teamB&&byId.has(m.teamA)&&byId.has(m.teamB)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.time||'99:99').localeCompare(b.time||'99:99')||a.index-b.index)[0];
   row.next=next?{...next,opponent:byId.get(next.teamA===row.team.id?next.teamB:next.teamA).team}:null;
  }
  return rows;
 }
 function generateRegular(t){
  const ids=[...t.participantIds||[]];
  if(ids.length<(t.minTeams||6)||ids.length>t.maxTeams)throw Error(`Confirme de ${t.minTeams||6} a ${t.maxTeams} equipes antes de gerar a fase regular.`);
  if(regularMatches(t).length)throw Error('A fase regular já tem confrontos. Edite os existentes para preservar resultados e palpites.');
  if(ids.length%2)ids.push(null);
  const matches=[];
  for(let round=1;round<ids.length;round++){
   for(let i=0;i<ids.length/2;i++){
    const a=ids[i],b=ids[ids.length-1-i];if(!a||!b)continue;
    matches.push({id:`rr-${round}-${i+1}`,stage:'regular',teamA:round%2?a:b,teamB:round%2?b:a,scoreA:null,scoreB:null,date:null,time:null,status:'scheduled',next:null,stream:null});
   }
   ids.splice(1,0,ids.pop());
  }
  return matches;
 }
 const upper=[
  {id:'qf1',label:'Quartas superiores 1',a:'3º da fase regular',b:'6º da fase regular'},
  {id:'qf2',label:'Quartas superiores 2',a:'4º da fase regular',b:'5º da fase regular'},
  {id:'sf1',label:'Semifinal superior 1',a:'1º da fase regular',b:'Vencedor das quartas escolhido pelo 1º'},
  {id:'sf2',label:'Semifinal superior 2',a:'2º da fase regular',b:'Vencedor restante das quartas'},
  {id:'uf',label:'Final superior',a:'Vencedor SF1',b:'Vencedor SF2'}
 ];
 const lower=[
  {id:'lr1',label:'Chave inferior · rodada 1',a:'Perdedor QF1',b:'Perdedor QF2'},
  {id:'lr2',label:'Chave inferior · rodada 2',a:'Vencedor LR1',b:'Perdedor SF1'},
  {id:'lsf',label:'Semifinal inferior',a:'Vencedor LR2',b:'Perdedor SF2'},
  {id:'lf',label:'Final inferior',a:'Vencedor LSF',b:'Perdedor UF'}
 ];
 const final={id:'gf',label:'Grande final · MD5 única',a:'Vencedor UF',b:'Vencedor LF'};
 return {participants,registrationOpen,regularMatches,playoffsStart,playoffsActive,standings,generateRegular,upper,lower,final};
})();
