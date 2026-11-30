// Community model v1: series results, opponent strength, recent form and streak.
// Probabilities are estimates, never a promise about the result.
export function suggestOdds(tournament,target){
 if(!target?.teamA||!target?.teamB)return null;
 const ratings=new Map(),history=new Map();
 const start=m=>m.date?Date.parse(`${m.date}T${m.time||'00:00'}:00-03:00`):0;
 const cutoff=start(target);
 const matches=(tournament.matches||[]).filter(m=>m.id!==target.id&&!!m.parentMatch===!!target.parentMatch&&m.status==='completed'&&m.teamA&&m.teamB&&Number.isInteger(m.scoreA)&&Number.isInteger(m.scoreB)&&m.scoreA!==m.scoreB&&(!cutoff||!start(m)||start(m)<cutoff)).map((m,i)=>({...m,order:i})).sort((a,b)=>start(a)-start(b)||a.order-b.order);
 for(const m of matches){const a=ratings.get(m.teamA)||1000,b=ratings.get(m.teamB)||1000,expected=1/(1+10**((b-a)/400)),win=m.scoreA>m.scoreB?1:0,change=32*(win-expected);ratings.set(m.teamA,a+change);ratings.set(m.teamB,b-change);for(const [id,result] of [[m.teamA,win],[m.teamB,1-win]]){const list=history.get(id)||[];list.push(result);history.set(id,list);}}
 const strength=id=>{const all=history.get(id)||[],recent=all.slice(-5),weight=recent.reduce((n,_,i)=>n+i+1,0);const form=weight?40*recent.reduce((n,win,i)=>n+(win?1:-1)*(i+1),0)/weight:0;let streak=0;for(let i=all.length-1;i>=0&&all[i]===all.at(-1);i--)streak++;const streakBoost=Math.min(streak,3)*8*(all.at(-1)===1?1:-1);return {rating:Math.round(ratings.get(id)||1000),played:all.length,wins:all.reduce((a,b)=>a+b,0),recent:recent.map(w=>w?'V':'D'),streak:all.length?(all.at(-1)?streak:-streak):0,strength:(ratings.get(id)||1000)+form+streakBoost};};
 const a=strength(target.teamA),b=strength(target.teamB),probA=Math.max(.1,Math.min(.9,1/(1+10**((b.strength-a.strength)/400))));
 return {model:'LSLOL v1',oddsA:Math.round(100/probA),oddsB:Math.round(100/(1-probA)),probA,probB:1-probA,teamA:a,teamB:b};
}
