import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../src/worker.js';

test('administrative bonus changes balance and ranking without fabricating winning tickets',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet(100);
  const before=f.sqlite.prepare('SELECT * FROM prediction_bets').all();
  f.sqlite.prepare("INSERT INTO prediction_admin_adjustments(id,user_id,tournament,balance_delta,ranking_delta,reason,admin) SELECT 'bonus-test',id,'aram-cartinha-2026',1300,1200,'Bônus administrativo','admin' FROM prediction_users WHERE username='torcedor'").run();
  assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,1700);
  const rank=(await(await f.req('/api/predictions/ranking?tournament=aram-cartinha-2026')).json()).ranking[0];assert.equal(rank.score,1700);assert.equal(rank.wins,0);
  assert.deepEqual(f.sqlite.prepare('SELECT * FROM prediction_bets').all(),before);
  const overview=await(await f.req('/api/admin/predictions/overview')).json();assert.equal(overview.adjustments[0].reason,'Bônus administrativo');
 }finally{f.close();}
});

test('admin recovery rotates the private code without changing balance or tickets',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet(100);
  const before=await(await f.req('/api/predictions/me')).json();
  assert.equal((await f.req('/api/admin/predictions/recovery-code','POST',{username:'torcedor'})).status,400);
  assert.equal((await f.req('/api/admin/predictions/recovery-code','POST',{username:'torcedor',ownerConfirmed:true},'https://evil.example')).status,403);
  const first=await(await f.req('/api/admin/predictions/recovery-code','POST',{username:'torcedor',ownerConfirmed:true})).json();
  assert.match(first.recoveryCode,/^[a-f0-9]{64}$/);
  const next=await(await f.req('/api/admin/predictions/recovery-code','POST',{username:'torcedor',ownerConfirmed:true})).json();
  const after=await(await f.req('/api/predictions/me')).json();assert.deepEqual(after.user,before.user);assert.deepEqual(after.bets,before.bets);
  assert.equal((await f.req('/api/predictions/reset-password','POST',{username:'torcedor',code:first.recoveryCode,password:'nova-senha-segura'})).status,401);
  assert.equal((await f.req('/api/predictions/reset-password','POST',{username:'torcedor',code:next.recoveryCode,password:'nova-senha-segura'})).status,200);
  assert.equal((await f.req('/api/predictions/reset-password','POST',{username:'torcedor',code:next.recoveryCode,password:'outra-senha-segura'})).status,401);
 }finally{f.close();}
});

test('showmatches cannot form a bracket or use championship pages',async()=>{
 const f=fixture();try{
  const s=await(await f.req('/api/state')).json();
  s.tournaments.showmatches.matches.push({...s.tournaments.showmatches.matches[0],id:'sm2'});
  s.tournaments.showmatches.matches[0].next='sm2';
  assert.equal((await f.req('/api/admin/state','PUT',s)).status,400);
  s.tournaments.showmatches.matches[0].next=null;
  Object.assign(s.tournaments.showmatches.stages[0],{format:'MD7',wins:4});
  assert.equal((await f.req('/api/admin/state','PUT',s)).status,400);
  Object.assign(s.tournaments.showmatches.stages[0],{format:'MD1',wins:1});
  assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);
  for(const path of ['/campeonato','/campeonato/','/campeonato.html']){
   const r=await f.req(path+'?id=showmatches');assert.equal(r.status,302);
   assert.equal(r.headers.get('Location'),'http://localhost/palpites?competition=showmatches#matches');
  }
 }finally{f.close();}
});

test('removing the storage cap preserves balances, settled bets and tie-break ordering',()=>{
 const db=new DatabaseSync(':memory:');try{
  for(const f of ['0001_initial.sql','0002_predictions.sql'])db.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
  db.exec("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES('migration-user','migration_user','hash','salt',500); INSERT INTO prediction_markets(id,tournament,match_id,team_a,team_b,odds_a,odds_b,closes_at) VALUES('migration-market','aram-cartinha-2026','q1','arcadia','spite',160,210,'2099-10-17T23:00:00Z'); INSERT INTO prediction_bets(rowid,id,user_id,market_id,side,amount,odds,payout) VALUES(22,'migration-bet','migration-user','migration-market','A',100,160,160); UPDATE prediction_bets SET status='won' WHERE id='migration-bet';");
  const before=db.prepare('SELECT rowid,* FROM prediction_bets').all(),balance=db.prepare('SELECT balance FROM prediction_users').get();
  db.exec(fs.readFileSync(new URL('../migrations/0003_all_balance.sql',import.meta.url),'utf8'));
  assert.deepEqual(db.prepare('SELECT rowid,* FROM prediction_bets').all(),before);assert.deepEqual(db.prepare('SELECT balance FROM prediction_users').get(),balance);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db.close();}
});

test('whole balance can be used and same-side additions have no fixed cap',async()=>{
 const f=fixture();try{await f.signup();await f.setup();await f.open();assert.equal((await f.bet(200)).status,201);assert.equal((await f.bet(1,'B',210)).status,409);assert.equal((await f.bet(300)).status,201);assert.equal((await f.bet(1)).status,409);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,0);}finally{f.close();}
 const g=fixture();try{await g.signup();await g.setup();await g.open();g.sqlite.prepare('UPDATE prediction_users SET balance=2500').run();assert.equal((await g.bet(2500)).status,201);assert.equal((await(await g.req('/api/predictions/me')).json()).user.balance,0);}finally{g.close();}
});
async function cashoutOffer(f){const me=await(await f.req('/api/predictions/me')).json();const b=me.bets.find(b=>b.status==='pending');return {id:b.id,amount:b.cashout_offer,revision:b.cashout_revision};}
test('admin ticket filters identify the selected team and exclude refunded bets from active distribution',async()=>{
 const f=fixture();try{
  await f.signup('hazeking');await f.setup();await f.open();await f.bet(100,'A');await f.signup('outro');await f.bet(50,'B',210);
  let overview=await(await f.req('/api/admin/predictions/overview?user=hazeking&status=pending&market=aram-cartinha-2026--q1')).json();assert.equal(overview.filteredTickets,1);assert.equal(overview.bets[0].username,'hazeking');assert.equal(overview.bets[0].side,'A');assert.equal(overview.distribution[0].pending,100);assert.equal(overview.distribution[0].participants,1);
  f.sqlite.prepare("UPDATE prediction_bets SET status='void' WHERE user_id=(SELECT id FROM prediction_users WHERE username='outro')").run();
  overview=await(await f.req('/api/admin/predictions/overview')).json();assert.equal(overview.bets.length,2);assert.equal(overview.distribution.length,1);assert.equal(overview.distribution[0].amount,100);assert.equal(overview.totals.pending,100);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,500);
  const canceled=await(await f.req('/api/admin/predictions/overview?status=void')).json();assert.equal(canceled.filteredTickets,1);assert.equal(canceled.bets[0].username,'outro');assert.equal(canceled.distribution.length,0);
  assert.equal((await f.req('/api/admin/predictions/overview?status=invalid')).status,400);assert.equal((await f.req('/api/admin/predictions/overview?user=%27')).status,400);
  assert.ok(!JSON.stringify(overview).includes('password_hash'));f.env.LOCAL_ADMIN='false';assert.equal((await f.req('/api/admin/predictions/overview')).status,401);
 }finally{f.close();}
});
test('cash out pays exactly once on concurrent retries and never pays or refunds again',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet(100);
  const offer=await cashoutOffer(f);assert.equal(offer.amount,95);
  const results=await Promise.all([f.req('/api/predictions/cashout','POST',offer),f.req('/api/predictions/cashout','POST',offer)]);assert.deepEqual(results.map(r=>r.status),[200,200]);
  let me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,495);assert.equal(me.stats.pending,0);assert.equal(me.bets[0].status,'cashout');assert.equal(me.bets[0].cashout_amount,95);assert.equal(me.bets[0].payout,160);assert.equal(me.bets[0].odds,160);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM prediction_cashouts').get().n,1);
  assert.throws(()=>f.sqlite.prepare('UPDATE prediction_cashouts SET amount=99').run(),/cashout_immutable/);
  const rank=(await(await f.req('/api/predictions/ranking')).json()).ranking.find(r=>r.username==='torcedor');assert.equal(rank.score,495);assert.equal(rank.wins,0);assert.equal(rank.finished,0);
  const admin=(await(await f.req('/api/admin/predictions/overview')).json()).bets[0];assert.equal(admin.status,'cashout');assert.equal(admin.cashout_amount,95);
  assert.equal((await f.req('/api/admin/predictions/cancel','POST',{market:'aram-cartinha-2026--q1',revision:1})).status,200);
  let state=await(await f.req('/api/state')).json();Object.assign(state.tournaments['aram-cartinha-2026'].matches[0],{status:'completed',scoreA:2,scoreB:0});assert.equal((await f.req('/api/admin/state','PUT',state)).status,200);
  me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,495);assert.equal(me.bets[0].status,'cashout');assert.equal((await f.req('/api/predictions/cashout','POST',offer)).status,200);
 }finally{f.close();}
});
test('cash out reprices, rejects stale or forged offers and caps returns at 95 percent of stake',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet(100);const old=await cashoutOffer(f);
  await f.open(1,200);assert.equal((await f.req('/api/predictions/cashout','POST',old)).status,409);
  const offer=await cashoutOffer(f);assert.equal(offer.amount,76);assert.equal((await f.req('/api/predictions/cashout','POST',{...offer,amount:77})).status,409);
  await f.open(2,120);const better=await cashoutOffer(f);assert.equal(better.amount,95);
  assert.equal((await f.req('/api/predictions/cashout','POST',better)).status,200);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,495);
 }finally{f.close();}
});
test('cash-out migration preserves historical rows and balance, and SQL blocks forged payouts',async()=>{
 const db=new DatabaseSync(':memory:');try{
  for(const name of ['0001_initial.sql','0002_predictions.sql','0003_all_balance.sql','0004_recovery.sql','0006_showmatches.sql','0008_map_markets.sql','0009_volume_odds.sql','0010_registration_protection.sql'])db.exec(fs.readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  db.exec("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES('old-user','historico','fixture','fixture',500); INSERT INTO prediction_markets(id,tournament,match_id,team_a,team_b,odds_a,odds_b,base_odds_a,base_odds_b,closes_at) VALUES('old-market','aram-cartinha-2026','q1','arcadia','spite',160,210,160,210,'2099-10-17T23:00:00Z'); INSERT INTO prediction_bets(rowid,id,user_id,market_id,side,amount,odds,payout) VALUES(22,'old-winner','old-user','old-market','A',100,160,160); UPDATE prediction_bets SET status='won' WHERE id='old-winner'; INSERT INTO prediction_bets(rowid,id,user_id,market_id,side,amount,odds,payout) VALUES(23,'old-pending','old-user','old-market','A',100,160,160);");
  const bets=db.prepare('SELECT rowid,* FROM prediction_bets ORDER BY rowid').all(),balance=db.prepare('SELECT balance FROM prediction_users').get();
  db.exec(fs.readFileSync(new URL('../migrations/0011_cashout.sql',import.meta.url),'utf8'));
  assert.deepEqual(db.prepare('SELECT rowid,* FROM prediction_bets ORDER BY rowid').all(),bets);assert.deepEqual(db.prepare('SELECT balance FROM prediction_users').get(),balance);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  assert.throws(()=>db.prepare("INSERT INTO prediction_cashouts(bet_id,user_id,amount,market_revision) VALUES('old-winner','old-user',95,1)").run(),/cashout_unavailable/);
 }finally{db.close();}
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet();const offer=await cashoutOffer(f);
  assert.throws(()=>f.sqlite.prepare('INSERT INTO prediction_cashouts(bet_id,user_id,amount,market_revision) SELECT ?,user_id,999,? FROM prediction_bets WHERE id=?').run(offer.id,offer.revision,offer.id),/cashout_unavailable/);
  assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,400);
 }finally{f.close();}
});
test('one cash-out ticket and a winning ticket in the same market rank their actual combined profit',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet();await f.bet();const offer=await cashoutOffer(f);
  assert.equal((await f.req('/api/predictions/cashout','POST',offer)).status,200);
  const s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches[0],{status:'completed',scoreA:2,scoreB:0});assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);
  const me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,555);assert.deepEqual(me.bets.map(b=>b.status).sort(),['cashout','won']);
  const r=(await(await f.req('/api/predictions/ranking')).json()).ranking[0];assert.equal(r.score,555);assert.equal(r.wins,1);assert.equal(r.finished,1);assert.equal(r.picks,1);assert.equal(r.win_rate,1);
 }finally{f.close();}
});
test('cash out requires the owner and same origin without exposing private offers',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();await f.open();await f.bet();const offer=await cashoutOffer(f);
  assert.equal((await f.req('/api/predictions/cashout','POST',offer,'http://localhost','')).status,401);
  assert.equal((await f.req('/api/predictions/cashout','POST',offer,'https://evil.test')).status,403);
  await f.signup('outro_dono');assert.equal((await f.req('/api/predictions/cashout','POST',offer)).status,409);assert.equal((await(await f.req('/api/predictions/me')).json()).bets.length,0);
  assert.equal(f.sqlite.prepare('SELECT balance FROM prediction_users WHERE username=?').get('torcedor').balance,400);
 }finally{f.close();}
});
test('cash out is unavailable after closure, actual start, cancellation or for a zero offer',async()=>{
 for(const mode of ['disabled','closed','started','canceled','zero']){
  const f=fixture();try{
   await f.signup();await f.setup();await f.open();await f.bet(mode==='zero'?1:100);const offer=await cashoutOffer(f);
   if(mode==='disabled')f.sqlite.prepare('UPDATE prediction_markets SET enabled=0').run();
   if(mode==='closed')f.sqlite.prepare("UPDATE prediction_markets SET closes_at='2020-01-01T00:00:00Z'").run();
   if(mode==='started'){const s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches[0],{date:'2020-01-01',time:'00:00'});assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);}
   if(mode==='canceled')assert.equal((await f.req('/api/admin/predictions/cancel','POST',{market:'aram-cartinha-2026--q1',revision:1})).status,200);
   if(mode==='zero')assert.equal(offer.amount,0);
   assert.equal((await f.req('/api/predictions/cashout','POST',{...offer,amount:Math.max(1,offer.amount)})).status,409,mode);
   assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM prediction_cashouts').get().n,0);
  }finally{f.close();}
 }
});
test('map cash out settles separately and invalid next maps never expose an offer',async()=>{
 const f=await mapFixture();try{
  assert.equal((await f.market('map-1')).status,200);assert.equal((await f.betMap('map-1')).status,201);
  const offer=await cashoutOffer(f);assert.equal((await f.req('/api/predictions/cashout','POST',offer)).status,200);
  assert.equal((await f.finish(1,'A')).status,200);assert.equal((await f.market('map-2')).status,200);assert.equal((await f.betMap('map-2')).status,201);
  let s=await(await f.req('/api/state')).json();s.tournaments.showmatches.matches.find(m=>m.mapNumber===1).status='scheduled';assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);
  const me=await(await f.req('/api/predictions/me')).json();assert.equal(me.bets.find(b=>b.match_id==='map-2').cashout_offer,null);assert.equal(me.bets.find(b=>b.match_id==='map-1').status,'cashout');assert.equal(me.user.balance,395);
 }finally{f.close();}
});
test('ranking includes all accounts and pending picks reduce available balance',async()=>{
 const f=fixture();try{
  await f.signup('aguardando');await f.setup();await f.open();await f.bet(100);
  const rows=(await(await f.req('/api/predictions/ranking?tournament=aram-cartinha-2026')).json()).ranking;
  assert.equal(rows.length,11);const participant=rows.find(r=>r.username==='aguardando');assert.equal(participant.score,400);assert.equal(participant.finished,0);assert.equal(participant.wins,0);assert.equal(participant.picks,1);
  assert.equal((await(await f.req('/api/predictions/ranking?tournament=showmatches')).json()).ranking.length,11);
 }finally{f.close();}
});
test('ranking counts series once and uses win-rate and first confirmation tie-breakers',async()=>{
 const f=fixture();try{await f.signup('z_primeiro');await f.setup();await f.open();await f.bet(50);await f.bet(50);await f.signup('a_segundo');await f.bet(100);
  const s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches[0],{status:'completed',scoreA:2,scoreB:1});assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);
  const rows=(await(await f.req('/api/predictions/ranking')).json()).ranking.filter(r=>!r.username.startsWith('baseline_'));assert.deepEqual(rows.map(r=>r.username),['z_primeiro','a_segundo']);assert.equal(rows[0].wins,1);assert.equal(rows[0].picks,1);assert.equal(rows[0].win_rate,1);
 }finally{f.close();}
 const g=fixture();try{await g.signup('z_primeiro');await g.setup();await g.open(0,170);await g.bet(100,'A',170);await g.open(0,160,'q2');await g.bet(10,'B',210,crypto.randomUUID(),'q2');await g.signup('a_segundo');await g.open(1,160);await g.bet(100);
  const s=await(await g.req('/api/state')).json();for(const m of s.tournaments['aram-cartinha-2026'].matches.slice(0,2))Object.assign(m,{status:'completed',scoreA:2,scoreB:1});assert.equal((await g.req('/api/admin/state','PUT',s)).status,200);
  const rows=(await(await g.req('/api/predictions/ranking')).json()).ranking.filter(r=>!r.username.startsWith('baseline_'));assert.deepEqual(rows.map(r=>r.username),['a_segundo','z_primeiro']);assert.deepEqual(rows.map(r=>r.score),[560,560]);assert.deepEqual(rows.map(r=>r.wins),[1,1]);assert.deepEqual(rows.map(r=>r.win_rate),[1,0.5]);
 }finally{g.close();}
});

function fixture(promotion=false){
 const sqlite=new DatabaseSync(':memory:');for(const f of ['0001_initial.sql','0002_predictions.sql','0003_all_balance.sql','0004_recovery.sql','0006_showmatches.sql','0008_map_markets.sql','0009_volume_odds.sql','0010_registration_protection.sql','0011_cashout.sql','0012_admin_adjustments.sql','0013_organizer_account.sql','0014_parlays.sql','0015_parlay_cashout.sql'])sqlite.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 if(!promotion)for(let i=0;i<10;i++)sqlite.prepare("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES(?,?, 'fixture','fixture',500)").run('baseline-'+i,'baseline_'+i);
 const env={LOCAL_ADMIN:'true',DB:{prepare(sql){let args=[];return {bind(...values){args=values;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async run(){return {meta:sqlite.prepare(sql).run(...args)};},async all(){return {results:sqlite.prepare(sql).all(...args)};}};}},ASSETS:{fetch:async()=>new Response('static')}};
 let cookie='',registrationIP=0;const req=(path,method='GET',body,origin='http://localhost',cookieOverride=cookie,ipOverride)=>worker.fetch(new Request('http://localhost'+path,{method,headers:{'CF-Connecting-IP':ipOverride||('198.51.100.'+(path==='/api/predictions/register'?++registrationIP:0)),...(body?{'Content-Type':'application/json'}:{}),...(method!=='GET'?{Origin:origin}:{}),Cookie:cookieOverride},body:body?JSON.stringify(body):undefined}),env);
 const signup=async(name='torcedor')=>{const r=await req('/api/predictions/register','POST',{username:name,password:'senha-segura-123'});assert.equal(r.status,200,JSON.stringify(await r.clone().json()));cookie=r.headers.get('Set-Cookie').split(';')[0];return r.json();};
 const setup=async()=>{const s=await(await req('/api/state')).json();const t=s.tournaments['aram-cartinha-2026'];t.teams=[{id:'arcadia',name:'Arcadia',tag:'ARC',roster:[]},{id:'spite',name:'Spite',tag:'SPT',roster:[]}];s.league.teams=t.teams;for(const m of t.matches.slice(0,2))Object.assign(m,{teamA:'arcadia',teamB:'spite',date:'2099-10-17',time:'20:00'});assert.equal((await req('/api/admin/state','PUT',s)).status,200);return s;};
 const open=async(revision=0,oddsA=160,match='q1')=>{const r=await req('/api/admin/predictions/markets','PUT',{tournament:'aram-cartinha-2026',match,oddsA,oddsB:210,closesAt:'2099-10-17T23:00:00Z',enabled:true,revision});assert.equal(r.status,200,JSON.stringify(await r.clone().json()));};
 const bet=(amount=100,side='A',odds=160,id=crypto.randomUUID(),match='q1')=>req('/api/predictions/bets','POST',{id,market:'aram-cartinha-2026--'+match,amount,side,odds});
 return {sqlite,env,req,signup,setup,open,bet,close:()=>sqlite.close()};
}

async function mapFixture(){
 const f=fixture();await f.signup();await f.setup();let s=await(await f.req('/api/state')).json();
 const parent={...s.tournaments.showmatches.matches[0],id:'series',stage:'md5',teamA:'arcadia',teamB:'spite',date:'2099-10-17',time:'20:00'};
 s.tournaments.showmatches.matches=[parent,...Array.from({length:5},(_,i)=>({...parent,id:'map-'+(i+1),stage:'md1',parentMatch:'series',mapNumber:i+1,time:'21:00'}))];
 const saved=await f.req('/api/admin/state','PUT',s);assert.equal(saved.status,200,JSON.stringify(await saved.clone().json()));
 const market=(match,enabled=true,revision=0)=>f.req('/api/admin/predictions/markets','PUT',{tournament:'showmatches',match,oddsA:165,oddsB:250,closesAt:'2099-10-17T23:00:00Z',enabled,revision});
 const bet=(match,side='A')=>f.req('/api/predictions/bets','POST',{id:crypto.randomUUID(),market:'showmatches--'+match,amount:100,side,odds:side==='A'?165:250});
 const finish=async(n,side='A')=>{const s=await(await f.req('/api/state')).json();Object.assign(s.tournaments.showmatches.matches.find(m=>m.mapNumber===n),{status:'completed',scoreA:side==='A'?1:0,scoreB:side==='B'?1:0});return f.req('/api/admin/state','PUT',s);};
 return {...f,market,betMap:bet,finish};
}
test('map markets open in order, settle independently and finish an MD5 at three wins',async()=>{
 const f=await mapFixture();try{
  assert.equal((await f.market('series')).status,200);
  assert.equal((await f.market('map-1')).status,200);
  assert.equal((await f.market('map-2')).status,400);
  assert.equal((await f.market('map-2',false)).status,200);
  assert.equal((await f.betMap('map-2')).status,409);
  // Even a stale or manually enabled future market cannot bypass the atomic guard.
  f.sqlite.prepare("UPDATE prediction_markets SET enabled=1 WHERE id='showmatches--map-2'").run();
  assert.equal((await f.betMap('map-2')).status,409);
  assert.equal((await f.betMap('series')).status,201);
  assert.equal((await f.betMap('map-1','B')).status,201);
  let res=await f.finish(1);assert.equal(res.status,200,JSON.stringify(await res.clone().json()));
  let me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,300);assert.equal(me.bets.find(b=>b.match_id==='map-1').status,'lost');assert.equal(me.bets.find(b=>b.match_id==='series').status,'pending');
  assert.equal((await f.market('map-2',true,1)).status,200);
  assert.equal((await f.betMap('map-2')).status,201);
  assert.equal((await f.finish(2)).status,200);
  assert.equal((await f.market('map-3')).status,200);
  assert.equal((await f.market('map-4',false)).status,200);
  assert.equal((await f.market('map-5',false)).status,200);
  res=await f.finish(3);assert.equal(res.status,200,JSON.stringify(await res.clone().json()));
  const state=await res.json(),matches=state.tournaments.showmatches.matches;
  assert.equal(matches[0].status,'completed');assert.equal(matches[0].scoreA,3);assert.equal(matches[0].scoreB,0);
  assert.deepEqual(matches.slice(4).map(m=>m.status),['canceled','canceled']);
  me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,530);assert.equal(me.bets.find(b=>b.match_id==='series').status,'won');
  assert.equal((await f.market('map-4')).status,400);assert.equal((await f.betMap('map-4')).status,409);
  assert.equal(f.sqlite.prepare("SELECT canceled FROM prediction_markets WHERE match_id='map-4'").get().canceled,1);
  assert.equal((await f.req('/api/admin/state','PUT',state)).status,200);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,530);
  const ranking=(await(await f.req('/api/predictions/ranking?tournament=showmatches')).json()).ranking;assert.equal(ranking[0].wins,2);assert.equal(ranking[0].picks,3);
 }finally{f.close();}
});
test('map validation and identity protection prevent gaps, early results and reassigned markets',async()=>{
 const f=await mapFixture();try{
  let s=await(await f.req('/api/state')).json();s.tournaments.showmatches.matches[2].mapNumber=1;assert.equal((await f.req('/api/admin/state','PUT',s)).status,400);
  assert.equal((await f.finish(2)).status,400);
  s=await(await f.req('/api/state')).json();Object.assign(s.tournaments.showmatches.matches[0],{status:'completed',scoreA:3,scoreB:0});assert.equal((await f.req('/api/admin/state','PUT',s)).status,400);
  assert.equal((await f.market('map-1')).status,200);s=await(await f.req('/api/state')).json();[s.tournaments.showmatches.matches[1].mapNumber,s.tournaments.showmatches.matches[2].mapNumber]=[2,1];assert.equal((await f.req('/api/admin/state','PUT',s)).status,409);
  assert.equal((await f.betMap('map-1')).status,201);s=await(await f.req('/api/state')).json();s.tournaments.showmatches.matches=[];assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,500);assert.equal((await(await f.req('/api/predictions/me')).json()).bets[0].status,'void');
 }finally{f.close();}
});
test('a deciding fifth map opens at 2–2 and its result finishes a 3–2 series',async()=>{
 const f=await mapFixture();try{
  for(const [i,side] of [[1,'A'],[2,'B'],[3,'A'],[4,'B']]){assert.equal((await f.market('map-'+i)).status,200);assert.equal((await f.finish(i,side)).status,200);}
  let s=await(await f.req('/api/state')).json();assert.equal(s.tournaments.showmatches.matches[0].status,'scheduled');
  assert.equal((await f.market('map-5')).status,200);assert.equal((await f.betMap('map-5','B')).status,201);
  const result=await f.finish(5,'B');assert.equal(result.status,200);s=await result.json();assert.equal(s.tournaments.showmatches.matches[0].scoreA,2);assert.equal(s.tournaments.showmatches.matches[0].scoreB,3);assert.equal(s.tournaments.showmatches.matches[0].status,'completed');assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,650);
 }finally{f.close();}
});
test('volume moves the next quote atomically while accepted bets and retries keep their price',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();
  const save=(revision,automatic=true,oddsA=165)=>f.req('/api/admin/predictions/markets','PUT',{tournament:'aram-cartinha-2026',match:'q1',oddsA,oddsB:250,closesAt:'2099-10-17T23:00:00Z',enabled:true,automatic,revision});
  assert.equal((await save(0)).status,200);
  const id=crypto.randomUUID();assert.equal((await f.bet(100,'A',165,id)).status,201);
  let pm=f.sqlite.prepare("SELECT * FROM prediction_markets WHERE match_id='q1'").get();assert.equal(pm.odds_a,160);assert.ok(pm.odds_b>250);assert.equal(pm.revision,2);
  assert.equal((await f.bet(100,'A',165,id)).status,200);assert.equal(f.sqlite.prepare("SELECT revision FROM prediction_markets WHERE match_id='q1'").get().revision,2);
  assert.equal((await f.bet(20,'A',165)).status,409);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,400);
  assert.equal((await save(1)).status,409);
  const accepted=f.sqlite.prepare('SELECT odds,payout FROM prediction_bets').get();assert.equal(accepted.odds,165);assert.equal(accepted.payout,165);
  const priceA=pm.odds_a,priceB=pm.odds_b;await f.signup('oponente');assert.equal((await f.bet(100,'B',priceB)).status,201);
  pm=f.sqlite.prepare("SELECT * FROM prediction_markets WHERE match_id='q1'").get();assert.ok(pm.odds_a>priceA);assert.ok(pm.odds_b<priceB);
  const volume=(await(await f.req('/api/predictions/markets')).json()).markets[0];assert.equal(volume.volume_a,100);assert.equal(volume.volume_b,100);
  assert.equal((await save(pm.revision,false)).status,200);pm=f.sqlite.prepare("SELECT * FROM prediction_markets WHERE match_id='q1'").get();assert.equal(pm.odds_a,165);assert.equal(pm.odds_b,250);
  assert.equal((await f.bet(20,'B',250)).status,201);assert.equal(f.sqlite.prepare("SELECT odds_b FROM prediction_markets WHERE match_id='q1'").get().odds_b,250);
  assert.deepEqual(f.sqlite.prepare('SELECT odds,payout FROM prediction_bets WHERE id=?').get(id),accepted);
 }finally{f.close();}
});
test('volume smoothing caps extreme bets and rebasing preserves accumulated demand',async()=>{
 const f=fixture();try{
  await f.signup();await f.setup();assert.equal((await f.req('/api/admin/predictions/markets','PUT',{tournament:'aram-cartinha-2026',match:'q1',oddsA:165,oddsB:250,closesAt:'2099-10-17T23:00:00Z',enabled:true,automatic:true,revision:0})).status,200);
  f.sqlite.prepare("UPDATE prediction_users SET balance=1000000 WHERE username='torcedor'").run();assert.equal((await f.bet(1000000,'A',165)).status,201);
  let pm=f.sqlite.prepare("SELECT * FROM prediction_markets WHERE match_id='q1'").get();assert.equal(pm.odds_a,142);assert.ok(pm.odds_b>250&&pm.odds_b<400);
  assert.equal((await f.req('/api/admin/predictions/markets','PUT',{tournament:'aram-cartinha-2026',match:'q1',oddsA:180,oddsB:220,closesAt:'2099-10-17T23:00:00Z',enabled:true,automatic:true,revision:pm.revision})).status,200);
  pm=f.sqlite.prepare("SELECT * FROM prediction_markets WHERE match_id='q1'").get();assert.equal(pm.base_odds_a,180);assert.ok(pm.odds_a<180);assert.equal(f.sqlite.prepare('SELECT odds FROM prediction_bets').get().odds,165);
 }finally{f.close();}
});
test('separate map and series pools do not move each other and concurrent stale quotes never debit twice',async()=>{
 const f=await mapFixture();try{
  for(const match of ['series','map-1'])assert.equal((await f.req('/api/admin/predictions/markets','PUT',{tournament:'showmatches',match,oddsA:165,oddsB:250,closesAt:'2099-10-17T23:00:00Z',enabled:true,automatic:true,revision:0})).status,200);
  const result=await Promise.all([f.betMap('map-1'),f.betMap('map-1')]);assert.deepEqual(result.map(r=>r.status).sort(),[201,409]);
  assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,400);
  const series=f.sqlite.prepare("SELECT odds_a FROM prediction_markets WHERE match_id='series'").get(),map=f.sqlite.prepare("SELECT odds_a FROM prediction_markets WHERE match_id='map-1'").get();assert.equal(series.odds_a,165);assert.ok(map.odds_a<165);
 }finally{f.close();}
});
test('enabling volume pricing on existing markets preserves balances and previously accepted payouts',()=>{
 const db=new DatabaseSync(':memory:');try{
  for(const file of ['0001_initial.sql','0002_predictions.sql','0003_all_balance.sql','0004_recovery.sql','0006_showmatches.sql','0008_map_markets.sql'])db.exec(fs.readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
  db.exec("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES('prior','prior','hash','salt',500); INSERT INTO prediction_markets(id,tournament,match_id,team_a,team_b,odds_a,odds_b,closes_at,enabled) VALUES('prior-market','aram-cartinha-2026','q1','arcadia','spite',165,250,'2099-10-17T23:00:00Z',1); INSERT INTO prediction_bets(id,user_id,market_id,side,amount,odds,payout) VALUES('prior-bet','prior','prior-market','A',100,165,165);");
  const accepted=db.prepare('SELECT * FROM prediction_bets').get(),balance=db.prepare('SELECT balance FROM prediction_users').get();
  db.exec(fs.readFileSync(new URL('../migrations/0009_volume_odds.sql',import.meta.url),'utf8'));
  assert.deepEqual(db.prepare('SELECT * FROM prediction_bets').get(),accepted);assert.deepEqual(db.prepare('SELECT balance FROM prediction_users').get(),balance);
  const pm=db.prepare('SELECT * FROM prediction_markets').get();assert.equal(pm.auto_odds,1);assert.equal(pm.base_odds_a,165);assert.equal(pm.odds_a,160);assert.equal(pm.revision,2);
 }finally{db.close();}
});
test('registration pause blocks new users while keeping existing login and balances available',async()=>{
 const f=fixture();try{
  await f.signup();const before=(await(await f.req('/api/predictions/me')).json()).user;
  let settings=await(await f.req('/api/admin/predictions/registration')).json();assert.equal((await f.req('/api/admin/predictions/registration','PUT',{paused:true,perIp:1,revision:settings.revision})).status,200);
  const blocked=await f.req('/api/predictions/register','POST',{username:'bloqueado',password:'senha-segura-123'});assert.equal(blocked.status,403);assert.match((await blocked.json()).error,/pausados/);
  assert.equal((await(await f.req('/api/predictions/registration')).json()).paused,true);
  assert.equal((await f.req('/api/predictions/login','POST',{username:'torcedor',password:'senha-segura-123'})).status,200);
  assert.deepEqual((await(await f.req('/api/predictions/me')).json()).user,before);
  assert.equal((await f.req('/api/admin/predictions/registration','PUT',{paused:false,perIp:1,revision:settings.revision})).status,409);
  settings=await(await f.req('/api/admin/predictions/registration')).json();assert.equal((await f.req('/api/admin/predictions/registration','PUT',{paused:false,perIp:1,revision:settings.revision},'https://evil.test')).status,403);
 }finally{f.close();}
});
test('simultaneous registration from one IP creates exactly one account and does not affect login',async()=>{
 const f=fixture();try{
  const responses=await Promise.all(['first_user','second_user'].map(username=>f.req('/api/predictions/register','POST',{username,password:'senha-segura-123'},'http://localhost','','203.0.113.80')));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,429]);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM prediction_users WHERE registration_ip_hash IS NOT NULL').get().n,1);
  assert.equal(f.sqlite.prepare('SELECT SUM(balance) AS total FROM prediction_users WHERE registration_ip_hash IS NOT NULL').get().total,500);
  const winner=responses.findIndex(r=>r.status===200),username=['first_user','second_user'][winner];assert.equal((await f.req('/api/predictions/login','POST',{username,password:'senha-segura-123'},'http://localhost','','203.0.113.80')).status,200);
 }finally{f.close();}
});
test('registration burst ceiling blocks many different IPs and existing account data stays private',async()=>{
 const f=fixture();try{
  for(let i=0;i<10;i++)f.sqlite.prepare("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES(?,?, 'test','test',500)").run('burst-'+i,'burst_'+i);
  const response=await f.req('/api/predictions/register','POST',{username:'one_more',password:'senha-segura-123'},'http://localhost','','203.0.113.90');assert.equal(response.status,429);assert.match((await response.json()).error,/excesso/);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM prediction_users').get().n,20);
  const publicControl=await(await f.req('/api/predictions/registration')).json();assert.ok(!JSON.stringify(publicControl).includes('registration_ip_hash'));
 }finally{f.close();}
});
test('registration, private sessions, login and CSRF protection',async()=>{const f=fixture();try{assert.equal((await(await f.req('/api/predictions/me')).json()).user,null);const u=await f.signup();assert.equal(u.user.balance,500);assert.equal((await f.req('/api/predictions/register','POST',{username:'torcedor',password:'senha-segura-123'})).status,409);assert.equal((await f.req('/api/predictions/logout','POST',{},'https://evil.test')).status,403);const r=await f.req('/api/predictions/logout','POST',{});assert.equal(r.status,200);assert.equal((await(await f.req('/api/predictions/me')).json()).user,null);assert.equal((await f.req('/api/predictions/login','POST',{username:'torcedor',password:'senha-errada-123'})).status,401);const login=await f.req('/api/predictions/login','POST',{username:'torcedor',password:'senha-segura-123'});assert.equal(login.status,200);assert.match(login.headers.get('Set-Cookie'),/HttpOnly/);const publicMarkets=await(await f.req('/api/predictions/markets')).json();assert.ok(!JSON.stringify(publicMarkets).includes('password'));}finally{f.close();}});
test('atomic balance, retry idempotency and immutable accepted odds',async()=>{const f=fixture();try{await f.signup();await f.setup();await f.open();const id=crypto.randomUUID();assert.equal((await f.bet(60,'A',160,id)).status,201);assert.equal((await f.bet(60,'A',160,id)).status,200);assert.equal((await f.bet(61,'A',160,id)).status,409);assert.equal((await f.bet(500)).status,409);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,440);await f.open(1,180);assert.equal((await f.bet(40,'A',160)).status,409);assert.equal((await f.bet(40,'A',180)).status,201);const me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,400);assert.deepEqual(me.bets.map(b=>b.odds).sort(),[160,180]);}finally{f.close();}});
test('concurrent requests cannot overspend or duplicate a debit',async()=>{const f=fixture();try{await f.signup();await f.setup();await f.open();await f.open(0,160,'q2');f.sqlite.prepare('UPDATE prediction_users SET balance=150').run();const results=await Promise.all([f.bet(100),f.bet(100,'A',160,crypto.randomUUID(),'q2')]);assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,50);}finally{f.close();}});
test('result save settles once, ranks realized profit and blocks changing paid winner',async()=>{const f=fixture();try{await f.signup();await f.setup();await f.open();await f.bet(50);await f.bet(50);await f.signup('perdedor');await f.bet(100,'B',210);const login=await f.req('/api/predictions/login','POST',{username:'torcedor',password:'senha-segura-123'});const winnerCookie=login.headers.get('Set-Cookie').split(';')[0];let s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches[0],{status:'completed',scoreA:2,scoreB:1});const saved=await f.req('/api/admin/state','PUT',s);assert.equal(saved.status,200,JSON.stringify(await saved.clone().json()));let me=await(await f.req('/api/predictions/me','GET',undefined,'http://localhost',winnerCookie)).json();assert.equal(me.user.balance,560);assert.deepEqual(me.bets.map(b=>b.status).sort(),['won','won']);assert.equal((await(await f.req('/api/predictions/me')).json()).user.balance,400);assert.equal((await f.bet()).status,409);s=await saved.json();assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);me=await(await f.req('/api/predictions/me','GET',undefined,'http://localhost',winnerCookie)).json();assert.equal(me.user.balance,560);const ranking=await(await f.req('/api/predictions/ranking')).json();assert.equal(ranking.ranking[0].score,560);assert.equal(ranking.ranking[0].wins,1);assert.equal(ranking.ranking[0].picks,1);s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches[0],{scoreA:1,scoreB:2});assert.equal((await f.req('/api/admin/state','PUT',s)).status,409);}finally{f.close();}});
test('cancellation and participant changes refund only once',async()=>{const f=fixture();try{await f.signup();await f.setup();await f.open();await f.bet(100);const cancel={market:'aram-cartinha-2026--q1',revision:1};assert.equal((await f.req('/api/admin/predictions/cancel','POST',cancel)).status,200);assert.equal((await f.req('/api/admin/predictions/cancel','POST',cancel)).status,409);const me=await(await f.req('/api/predictions/me')).json();assert.equal(me.user.balance,500);assert.equal(me.bets[0].status,'void');assert.equal((await f.bet()).status,409);}finally{f.close();}
 const g=fixture();try{await g.signup();await g.setup();await g.open();await g.bet(100);const s=await(await g.req('/api/state')).json();s.tournaments['aram-cartinha-2026'].matches[0].teamB=null;assert.equal((await g.req('/api/admin/state','PUT',s)).status,200);assert.equal((await(await g.req('/api/predictions/me')).json()).user.balance,500);}finally{g.close();}});
test('server enforces actual start time, market closure and private account history',async()=>{const f=fixture();try{await f.signup();await f.setup();await f.open();await f.bet(100);await f.signup('outro_torcedor');let me=await(await f.req('/api/predictions/me')).json();assert.equal(me.bets.length,0);assert.equal(me.user.balance,500);let s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches[0],{date:'2020-01-01',time:'00:00'});assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);assert.equal((await f.bet()).status,409);assert.equal((await f.req('/api/predictions/bets','POST',{id:crypto.randomUUID(),market:'aram-cartinha-2026--q1',amount:100,side:'A',odds:999})).status,409);assert.equal((await f.req('/api/predictions/bets','POST',{id:crypto.randomUUID(),market:'aram-cartinha-2026--q1',amount:100,side:'A',odds:160},'https://evil.test')).status,403);}finally{f.close();}});

test('recovery consumes a private code, preserves credits and invalidates old sessions',async()=>{const f=fixture();try{const registered=await f.signup();assert.match(registered.recoveryCode,/^[a-f0-9]{64}$/);await f.setup();await f.open();await f.bet(100);const body={username:'torcedor',code:registered.recoveryCode,password:'nova-senha-segura-456'};assert.equal((await f.req('/api/predictions/reset-password','POST',body,'https://evil.test')).status,403);const results=await Promise.all([f.req('/api/predictions/reset-password','POST',body),f.req('/api/predictions/reset-password','POST',body)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);assert.equal((await(await f.req('/api/predictions/me')).json()).user,null);assert.equal((await f.req('/api/predictions/login','POST',{username:'torcedor',password:'senha-segura-123'})).status,401);const login=await f.req('/api/predictions/login','POST',{username:'torcedor',password:body.password});assert.equal(login.status,200);const cookie=login.headers.get('Set-Cookie').split(';')[0];const me=await(await f.req('/api/predictions/me','GET',undefined,'http://localhost',cookie)).json();assert.equal(me.user.balance,400);assert.equal(me.bets.length,1);assert.equal(me.user.recoveryReady,false);assert.equal((await f.req('/api/predictions/recovery-code','POST',{password:'errada'},'http://localhost',cookie)).status,401);const generated=await f.req('/api/predictions/recovery-code','POST',{password:body.password},'http://localhost',cookie);assert.equal(generated.status,200);const code=(await generated.json()).recoveryCode;assert.notEqual(f.sqlite.prepare('SELECT recovery_hash FROM prediction_users').get().recovery_hash,code);}finally{f.close();}});
test('admin suggestions do not open or mutate a market',async()=>{const f=fixture();try{await f.setup();const r=await f.req('/api/admin/predictions/suggestions');assert.equal(r.status,200);const data=await r.json();assert.equal(data.suggestions.q1.oddsA,200);assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM prediction_markets').get().n,0);}finally{f.close();}});

test('new accounts always receive 500 and existing promotional balances are preserved',async()=>{const f=fixture(true);try{const first=await f.signup('first_account');assert.equal(first.user.balance,500);for(let i=0;i<9;i++)f.sqlite.prepare("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES(?,?,'fixture','fixture',1000)").run('early-'+i,'early_'+i);const r=await Promise.all(['tenth','eleventh'].map(username=>f.req('/api/predictions/register','POST',{username,password:'senha-segura-123'})));assert.deepEqual((await Promise.all(r.map(x=>x.json()))).map(x=>x.user.balance).sort((a,b)=>a-b),[500,500]);assert.equal(f.sqlite.prepare("SELECT balance FROM prediction_users WHERE username='early_0'").get().balance,1000);const overview=await(await f.req('/api/admin/predictions/overview')).json();assert.equal(overview.totals.accounts,12);assert.ok(!JSON.stringify(overview).includes('password_hash'));assert.equal((await f.req('/api/admin/predictions/overview?offset=-1')).status,400);}finally{f.close();}});

test('showmatches keep official competition data and rankings separate',async()=>{const f=fixture();try{await f.signup();await f.setup();const s=await(await f.req('/api/state')).json();const aram=JSON.stringify(s.tournaments['aram-cartinha-2026']);const show=s.tournaments.showmatches;assert.equal(show.stages.length,3);show.teams=s.tournaments['aram-cartinha-2026'].teams;Object.assign(show.matches[0],{teamA:'arcadia',teamB:'spite',date:'2099-10-17',time:'20:00'});assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);assert.equal((await f.req('/api/admin/predictions/markets','PUT',{tournament:'showmatches',match:'sm1',oddsA:200,oddsB:200,closesAt:'2099-10-17T23:00:00Z',enabled:true,revision:0})).status,200);assert.equal((await f.req('/api/predictions/bets','POST',{id:crypto.randomUUID(),market:'showmatches--sm1',side:'A',amount:100,odds:200})).status,201);const next=await(await f.req('/api/state')).json();Object.assign(next.tournaments.showmatches.matches[0],{status:'completed',scoreA:1,scoreB:0});assert.equal((await f.req('/api/admin/state','PUT',next)).status,200);assert.equal((await(await f.req('/api/predictions/ranking?tournament=showmatches')).json()).ranking[0].score,600);assert.equal((await(await f.req('/api/predictions/ranking?tournament=aram-cartinha-2026')).json()).ranking.length,11);assert.equal(JSON.stringify((await(await f.req('/api/state')).json()).tournaments['aram-cartinha-2026']),aram);}finally{f.close();}});

test('shared roster edits reach every competition and referenced teams cannot disappear',async()=>{const f=fixture();try{await f.signup();await f.setup();let s=await(await f.req('/api/state')).json();s.league.teams[0].name='Arcadia atualizada';s.league.teams[0].roster=['Jogador'];assert.equal((await f.req('/api/admin/state','PUT',s)).status,200);s=await(await f.req('/api/state')).json();for(const competition of Object.values(s.tournaments)){assert.equal(competition.teams[0].name,'Arcadia atualizada');assert.deepEqual(competition.teams[0].roster,['Jogador']);}s.league.teams=s.league.teams.filter(t=>t.id!=='arcadia');assert.equal((await f.req('/api/admin/state','PUT',s)).status,400);}finally{f.close();}});

