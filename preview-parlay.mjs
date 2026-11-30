import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from './src/worker.js';


import http from 'node:http';import path from 'node:path';
const MIGRATIONS=['0001_initial.sql','0002_predictions.sql','0003_all_balance.sql','0004_recovery.sql','0006_showmatches.sql','0008_map_markets.sql','0009_volume_odds.sql','0010_registration_protection.sql','0011_cashout.sql','0012_admin_adjustments.sql','0013_organizer_account.sql','0014_parlays.sql','0015_parlay_cashout.sql'];
function fixture(){
 const sqlite=new DatabaseSync(':memory:');for(const f of MIGRATIONS)sqlite.exec(fs.readFileSync(new URL('./migrations/'+f,import.meta.url),'utf8'));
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
 return {sqlite,env,req,signup,setup,open,parlay,finish,me,close:()=>sqlite.close()};
}


const f=fixture();await f.signup();const [a,b]=await f.setup();await f.open(a);await f.open(b);await f.parlay([{match:a,side:'A',odds:200},{match:b,side:'A',odds:200}],100);await f.finish(a,'A');const login=await f.req('/api/predictions/login','POST',{username:'torcedor',password:'senha-segura-123'});const demoCookie=login.headers.get('Set-Cookie');const dist=path.resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost:8797');
 if(url.pathname.startsWith('/api/')){let payload='';for await(const chunk of req)payload+=chunk;const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v)headers.set(k,Array.isArray(v)?v.join(','):v);const result=await worker.fetch(new Request(url,{method:req.method,headers,...(payload?{body:payload}:{})}),f.env);res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;}
 const file=path.resolve(dist,url.pathname==='/palpites'?'palpites.html':url.pathname==='/admin/palpites'?'admin/palpites.html':'.'+url.pathname);if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store',...(url.pathname==='/palpites'?{'Set-Cookie':demoCookie}:{})});fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(500);res.end(e.message);}});
server.listen(8797,'127.0.0.1',()=>console.log('Local cash-out demonstration at http://localhost:8797/palpites#history'));

