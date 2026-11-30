import fs from 'node:fs/promises';
import {validateState} from '../src/validation.js';
const input=await (await fetch('https://lslol.com.br/api/state')).json();
const rev=input.revision;
const a='amigos-do-bydesk',b='amigos-do-tibiti',match='amigos-bydesk-tibiti-20261012';
if(input.league.teams.some(t=>[a,b].includes(t.id)))throw Error('Teams already exist; inspect before retry');
input.league.teams.push({id:a,name:'AMIGOS DO BYDESK',tag:'ADB',logo:'assets/amigos-do-bydesk-roxo.png',roster:['vini','oliee','zaldrim','any','mao']},{id:b,name:'AMIGOS DO TIBITI',tag:'ADT',logo:'assets/amigos-do-tibiti.png',roster:['tibiti','zmitu','lucas','wanderley','nedibs']});
const t=input.tournaments.showmatches;
t.matches.push({id:match,stage:'md5',teamA:a,teamB:b,scoreA:null,scoreB:null,date:'2026-10-12',time:'14:00',status:'scheduled',next:null,stream:null});
for(let n=1;n<=5;n++)t.matches.push({id:match+'-map-'+n,stage:'md1',teamA:a,teamB:b,scoreA:null,scoreB:null,date:'2026-10-12',time:n===1?'14:00':null,status:'scheduled',next:null,stream:null,parentMatch:match,mapNumber:n});
const clean=validateState(input),q=s=>"'"+s.replaceAll("'","''")+"'",marker='friends-showmatch-20261011';
const guard=`EXISTS(SELECT 1 FROM site_state WHERE id=1 AND revision=${rev+1} AND updated_by='${marker}')`;
const sql=[`UPDATE site_state SET data=${q(JSON.stringify(clean))},revision=revision+1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_by='${marker}' WHERE id=1 AND revision=${rev};`,
`UPDATE prediction_markets SET canceled=1,enabled=0,revision=revision+1 WHERE id LIKE 'showmatches--arcadia-sm5-20261012%' AND canceled=0 AND ${guard} AND NOT EXISTS(SELECT 1 FROM prediction_bets b WHERE b.market_id=prediction_markets.id AND b.status IN ('won','lost') AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=b.id));`];
for(const id of [match,match+'-map-1'])sql.push(`INSERT INTO prediction_markets(id,tournament,match_id,team_a,team_b,odds_a,odds_b,closes_at,enabled,base_odds_a,base_odds_b,auto_odds) SELECT 'showmatches--${id}','showmatches','${id}','${a}','${b}',200,200,'2026-10-12T17:00:00.000Z',1,200,200,1 WHERE ${guard};`);
await fs.writeFile('../friends-showmatch-update.sql',sql.join('\n'));
await fs.writeFile('../friends-showmatch-state.json',JSON.stringify(clean,null,2));
console.log(JSON.stringify({revision:rev,newRevision:rev+1,teams:[a,b],match}));
