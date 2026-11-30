import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../src/worker.js';

test('cashout de múltipla valoriza jogo ganho, paga uma vez e não paga resultados novamente',async()=>{
 const f=fixture();try{
  await f.signup();const [a,b]=await f.setup();await f.open(a);await f.open(b);
  await f.parlay([{match:a,side:'A',odds:200},{match:b,side:'A',odds:200}],100);
  let p=(await f.me()).parlays[0];assert.equal(p.cashout_offer,95);
  const stale={id:p.id,amount:p.cashout_offer,revision:p.cashout_revision};
  await f.finish(a,'A');p=(await f.me()).parlays[0];assert.equal(p.cashout_offer,190);
  assert.equal((await f.req('/api/predictions/parlay-cashout','POST',stale)).status,409);
  const offer={id:p.id,amount:p.cashout_offer,revision:p.cashout_revision};
  assert.equal((await f.req('/api/predictions/parlay-cashout','POST',{...offer,amount:999})).status,409);
  const calls=await Promise.all([f.req('/api/predictions/parlay-cashout','POST',offer),f.req('/api/predictions/parlay-cashout','POST',offer)]);assert.deepEqual(calls.map(r=>r.status),[200,200]);
  let me=await f.me();assert.equal(me.user.balance,590);assert.equal(me.parlays[0].status,'cashout');assert.equal(me.parlays[0].cashout_amount,190);assert.equal(me.stats.pending,0);
  await f.finish(b,'A');assert.equal((await f.me()).user.balance,590);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM prediction_parlay_cashouts').get().n,1);
 }finally{f.close();}
});

test('cashout de múltipla bloqueia jogo fechado, outro usuário e cotação antiga; anulação reduz retorno',async()=>{
 const f=fixture();try{
  await f.signup();const [a,b,c]=await f.setup();for(const id of [a,b,c])await f.open(id);
  await f.parlay([{match:a,side:'A',odds:200},{match:b,side:'A',odds:200},{match:c,side:'A',odds:200}],100);
  let p=(await f.me()).parlays[0];const old={id:p.id,amount:p.cashout_offer,revision:p.cashout_revision};
  f.sqlite.prepare("UPDATE prediction_markets SET odds_a=250,revision=revision+1 WHERE match_id=?").run(b);
  assert.equal((await f.req('/api/predictions/parlay-cashout','POST',old)).status,409);
  f.sqlite.prepare("UPDATE prediction_markets SET enabled=0,revision=revision+1 WHERE match_id=?").run(b);assert.equal((await f.me()).parlays[0].cashout_offer,null);
  f.sqlite.prepare("UPDATE prediction_markets SET enabled=1,odds_a=200,revision=revision+1 WHERE match_id=?").run(b);
  await f.finish(a,'A');f.sqlite.prepare("UPDATE prediction_markets SET canceled=1 WHERE match_id=?").run(c);
  p=(await f.me()).parlays[0];assert.equal(p.cashout_offer,190);
  const user=f.sqlite.prepare("SELECT id FROM prediction_users WHERE username='torcedor'").get();
  assert.throws(()=>f.sqlite.prepare('INSERT INTO prediction_parlay_cashouts(parlay_id,user_id,amount,offer_revision) VALUES(?,?,?,?)').run(p.id,'baseline-0',p.cashout_offer,p.cashout_revision),/cashout_unavailable/);
  f.sqlite.prepare("UPDATE prediction_markets SET closes_at='2000-01-01T00:00:00Z' WHERE match_id=?").run(b);assert.equal((await f.me()).parlays[0].cashout_offer,null);
 }finally{f.close();}
});

const MIGRATIONS=['0001_initial.sql','0002_predictions.sql','0003_all_balance.sql','0004_recovery.sql','0006_showmatches.sql','0008_map_markets.sql','0009_volume_odds.sql','0010_registration_protection.sql','0011_cashout.sql','0012_admin_adjustments.sql','0013_organizer_account.sql','0014_parlays.sql','0015_parlay_cashout.sql'];

function fixture(){
 const sqlite=new DatabaseSync(':memory:');for(const f of MIGRATIONS)sqlite.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 for(let i=0;i<10;i++)sqlite.prepare("INSERT INTO prediction_users(id,username,password_hash,salt,balance) VALUES(?,?, 'fixture','fixture',500)").run('baseline-'+i,'baseline_'+i);
 const env={LOCAL_ADMIN:'true',DB:{prepare(sql){let args=[];return {bind(...values){args=values;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async run(){return {meta:sqlite.prepare(sql).run(...args)};},async all(){return {results:sqlite.prepare(sql).all(...args)};}};}},ASSETS:{fetch:async()=>new Response('static')}};
 let cookie='',ip=0;
 const req=(path,method='GET',body)=>worker.fetch(new Request('http://localhost'+path,{method,headers:{'CF-Connecting-IP':'198.51.100.'+(++ip),...(body?{'Content-Type':'application/json'}:{}),...(method!=='GET'?{Origin:'http://localhost'}:{}),Cookie:cookie},body:body?JSON.stringify(body):undefined}),env);
 const signup=async()=>{const r=await req('/api/predictions/register','POST',{username:'torcedor',password:'senha-segura-123'});assert.equal(r.status,200);cookie=r.headers.get('Set-Cookie').split(';')[0];};
 // três confrontos agendados (q1..q3) com equipes diferentes
 const setup=async()=>{const s=await(await req('/api/state')).json();const t=s.tournaments['aram-cartinha-2026'];
  t.teams=['a','b','c','d','e','f'].map(x=>({id:'t'+x,name:'Time '+x,tag:x.toUpperCase(),roster:[]}));s.league.teams=t.teams;
  t.matches.slice(0,3).forEach((m,i)=>Object.assign(m,{teamA:'t'+'ace'[i],teamB:'t'+'bdf'[i],date:'2099-10-17',time:'20:00'}));
  assert.equal((await req('/api/admin/state','PUT',s)).status,200);return t.matches.slice(0,3).map(m=>m.id);};
 const open=async(match,oddsA=200,oddsB=180)=>{const r=await req('/api/admin/predictions/markets','PUT',{tournament:'aram-cartinha-2026',match,oddsA,oddsB,closesAt:'2099-10-17T23:00:00Z',enabled:true,revision:0});assert.equal(r.status,200,JSON.stringify(await r.clone().json()));};
 const parlay=(legs,amount=100,odds)=>{const total=odds??Math.min(5000,Math.floor(legs.reduce((a,l)=>a*l.odds/100,1)*100+1e-9));return req('/api/predictions/parlays','POST',{id:crypto.randomUUID(),amount,odds:total,legs:legs.map(l=>({...l,market:'aram-cartinha-2026--'+l.match,match:undefined}))});};
 const finish=async(match,winner)=>{const s=await(await req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches.find(m=>m.id===match),{status:'completed',scoreA:winner==='A'?2:0,scoreB:winner==='B'?2:0});const r=await req('/api/admin/state','PUT',s);assert.equal(r.status,200,JSON.stringify(await r.clone().json()));};
 const me=async()=>(await req('/api/predictions/me')).json();
 return {sqlite,req,signup,setup,open,parlay,finish,me,close:()=>sqlite.close()};
}

test('múltipla debita, paga o produto das cotações e aparece no histórico',async()=>{
 const f=fixture();try{
  await f.signup();const [q1,q2]=await f.setup();await f.open(q1);await f.open(q2);
  const r=await f.parlay([{match:q1,side:'A',odds:200},{match:q2,side:'B',odds:180}],100);assert.equal(r.status,201,JSON.stringify(await r.clone().json()));
  let m=await f.me();assert.equal(m.user.balance,400);assert.equal(m.parlays.length,1);assert.equal(m.parlays[0].odds,360);assert.equal(m.parlays[0].legs.length,2);assert.equal(m.stats.pending,100);
  await f.finish(q1,'A');m=await f.me();assert.equal(m.parlays[0].status,'pending');assert.equal(m.user.balance,400);
  await f.finish(q2,'B');m=await f.me();assert.equal(m.parlays[0].status,'won');assert.equal(m.parlays[0].payout,360);assert.equal(m.user.balance,760);
 }finally{f.close();}
});

test('um erro perde a múltipla na hora e o resultado fica travado',async()=>{
 const f=fixture();try{
  await f.signup();const [q1,q2]=await f.setup();await f.open(q1);await f.open(q2);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:200},{match:q2,side:'A',odds:200}],50)).status,201);
  await f.finish(q1,'B');const m=await f.me();assert.equal(m.parlays[0].status,'lost');assert.equal(m.user.balance,450);
  // trocar o vencedor depois de decidir a múltipla é bloqueado
  const s=await(await f.req('/api/state')).json();Object.assign(s.tournaments['aram-cartinha-2026'].matches.find(x=>x.id===q1),{scoreA:2,scoreB:0});
  assert.notEqual((await f.req('/api/admin/state','PUT',s)).status,200);
 }finally{f.close();}
});

test('jogo cancelado sai da conta e todos cancelados devolvem o valor',async()=>{
 const f=fixture();try{
  await f.signup();const [q1,q2,q3]=await f.setup();await f.open(q1);await f.open(q2);await f.open(q3);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:200},{match:q2,side:'A',odds:200}],100)).status,201);
  assert.equal((await f.parlay([{match:q2,side:'B',odds:180},{match:q3,side:'B',odds:180}],100)).status,201);
  f.sqlite.prepare("UPDATE prediction_markets SET canceled=1,enabled=0 WHERE match_id=?").run(q2);
  await f.finish(q1,'A');
  let m=await f.me();const one=m.parlays.find(p=>p.legs.some(l=>l.match_id===q1));assert.equal(one.status,'won');assert.equal(one.payout,200);
  f.sqlite.prepare("UPDATE prediction_markets SET canceled=1,enabled=0 WHERE match_id=?").run(q3);
  m=await f.me();const two=m.parlays.find(p=>p.legs.some(l=>l.match_id===q3));assert.equal(two.status,'void');assert.equal(m.user.balance,500-200+200+100);
 }finally{f.close();}
});

test('regras: 2 a 5 jogos diferentes, cotação atual, teto de 50 e saldo',async()=>{
 const f=fixture();try{
  await f.signup();const [q1,q2,q3]=await f.setup();await f.open(q1,9000,101);await f.open(q2,9000,101);await f.open(q3);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:9000}])).status,400);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:9000},{match:q1,side:'B',odds:101}])).status,400);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:9000},{match:q3,side:'A',odds:150}])).status,409);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:9000},{match:q2,side:'A',odds:9000}],10,999999)).status,409);
  const capped=await f.parlay([{match:q1,side:'A',odds:9000},{match:q2,side:'A',odds:9000}],10);assert.equal(capped.status,201);
  assert.equal((await f.me()).parlays[0].odds,5000);
  assert.equal((await f.parlay([{match:q1,side:'A',odds:9000},{match:q3,side:'A',odds:200}],10000)).status,409);
  assert.equal((await f.me()).user.balance,490);
 }finally{f.close();}
});
