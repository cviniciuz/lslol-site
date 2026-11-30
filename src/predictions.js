import { mapState } from '../dist/showmatch-maps.js';
import { suggestOdds } from './odds.js';
import { predictionOverview } from './prediction-overview.js';
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async text=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));
export async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256));}
const validMarket=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,161}$/.test(x);
const validId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(x);
const cookie=(request,value,days=14)=>`lslol_session=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${days*86400}${new URL(request.url).protocol==='https:'?'; Secure':''}`;
async function session(request,db){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)lslol_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!token)return null;return db.prepare('SELECT u.id,u.username,u.balance,u.recovery_hash FROM prediction_sessions s JOIN prediction_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(await hash(token),new Date().toISOString()).first();}
async function limit(db,key,max,minutes){const now=new Date().toISOString(),expiry=new Date(Date.now()+minutes*60000).toISOString();const row=await db.prepare(`INSERT INTO prediction_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING count`).bind(key,expiry,now,now).first();return row.count<=max;}
async function body(request){if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw new TypeError('Envie JSON.');const text=await request.text();if(text.length>8192)throw new TypeError('Dados grandes demais.');try{const input=JSON.parse(text);if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError();return input;}catch{throw new TypeError('Dados inválidos.');}}
async function site(db){const row=await db.prepare('SELECT data FROM site_state WHERE id=1').first();return JSON.parse(row.data);}
async function list(db){return (await db.prepare('SELECT pm.*,v.volume_a,v.volume_b FROM prediction_markets pm JOIN prediction_volume_odds v ON v.id=pm.id ORDER BY pm.closes_at').all()).results;}
export async function predictions(request,env,admin){
 const path=new URL(request.url).pathname,db=env.DB;
 if(!db)return reply({error:'Banco indisponível.'},503);
 if(!['GET','POST','PUT'].includes(request.method))return reply({error:'Método não permitido.'},405);
 if(request.method!=='GET'&&request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Origem não autorizada.'},403);
 try{
  if(path==='/api/admin/predictions/recovery-code'&&admin&&request.method==='POST'){
   const input=await body(request),username=typeof input.username==='string'?input.username.trim().toLowerCase():'';
   if(!/^[a-z0-9_]{3,24}$/.test(username)||input.ownerConfirmed!==true)return reply({error:'Informe o usuário exato e confirme que verificou o titular da conta.'},400);
   if(!await limit(db,'admin-recovery:'+admin.email,10,15))return reply({error:'Aguarde 15 minutos antes de gerar novos códigos.'},429);
   const stored=await db.prepare('SELECT id,recovery_hash FROM prediction_users WHERE username=?').bind(username).first();
   if(!stored)return reply({error:'Conta não encontrada. Confira o nome exato.'},404);
   const recoveryCode=hex(crypto.getRandomValues(new Uint8Array(32)));
   const changed=await db.prepare('UPDATE prediction_users SET recovery_hash=? WHERE id=? AND recovery_hash IS ? RETURNING username').bind(await hash(recoveryCode),stored.id,stored.recovery_hash).first();
   if(!changed)return reply({error:'A recuperação foi alterada. Recarregue e tente novamente.'},409);
   console.log('LSLOL admin recovery issued',JSON.stringify({admin:admin.email,username}));
   return reply({username:changed.username,recoveryCode});
  }
  if(path==='/api/predictions/registration'&&request.method==='GET'){
   const c=await db.prepare('SELECT c.paused,c.per_ip,(SELECT COUNT(*) FROM prediction_users)>=c.max_accounts AS full FROM prediction_registration_control c WHERE id=1').first();return reply({paused:!!c.paused,full:!!c.full,perIp:c.per_ip});
  }
  if(path==='/api/admin/predictions/registration'&&admin){
   if(request.method==='PUT'){
    const i=await body(request);if(typeof i.paused!=='boolean'||!Number.isSafeInteger(i.perIp)||i.perIp<1||i.perIp>10||!Number.isSafeInteger(i.revision))return reply({error:'Informe pausa e limite de 1 a 10 contas por IP.'},400);
    const changed=await db.prepare('UPDATE prediction_registration_control SET paused=?,per_ip=?,revision=revision+1 WHERE id=1 AND revision=? RETURNING id').bind(i.paused?1:0,i.perIp,i.revision).first();if(!changed)return reply({error:'O controle foi alterado. Recarregue o painel.'},409);
   }else if(request.method!=='GET')return reply({error:'Método não permitido.'},405);
   const c=await db.prepare('SELECT paused,per_ip,revision,(SELECT COUNT(*) FROM prediction_users) AS accounts FROM prediction_registration_control WHERE id=1').first();return reply({paused:!!c.paused,perIp:c.per_ip,revision:c.revision,accounts:c.accounts});
  }
  if(path==='/api/predictions/register'||path==='/api/predictions/login'){
   if(request.method!=='POST')return reply({error:'Método não permitido.'},405);
   const ip=request.headers.get('CF-Connecting-IP')||'local';
   if(path.endsWith('/register')){const c=await db.prepare('SELECT paused,(SELECT COUNT(*) FROM prediction_users)>=max_accounts AS full FROM prediction_registration_control WHERE id=1').first();if(c.paused)return reply({error:'Novos cadastros estão temporariamente pausados pela organização. Quem já tem conta pode entrar.'},403);if(c.full)return reply({error:'Novos cadastros estão indisponíveis. Fale com a organização.'},403);if(!await limit(db,'register-global',60,10))return reply({error:'Muitas tentativas de cadastro. Aguarde 10 minutos.'},429);}
   if(!await limit(db,(path.endsWith('/register')?'register-attempt:':'login:')+ip,20,15))return reply({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
   const input=await body(request),username=typeof input.username==='string'?input.username.trim().toLowerCase():'';
   if(!/^[a-z0-9_]{3,24}$/.test(username)||typeof input.password!=='string'||input.password.length<10||input.password.length>128)return reply({error:'Use um nome com 3–24 letras, números ou _. A senha precisa ter 10–128 caracteres.'},400);
   let recoveryCode=null;
   let user=await db.prepare('SELECT * FROM prediction_users WHERE username=?').bind(username).first();
   if(path.endsWith('/register')){
    if(!await limit(db,'register:'+ip,5,1440))return reply({error:'Muitas tentativas de cadastro nesta rede. Tente novamente amanhã.'},429);
    const ipHash=await hash('lslol-registration-v1:'+ip),control=await db.prepare('SELECT per_ip FROM prediction_registration_control WHERE id=1').first();
    const sameIp=await db.prepare('SELECT COUNT(*) AS count FROM prediction_users WHERE registration_ip_hash=?').bind(ipHash).first();if(sameIp.count>=control.per_ip)return reply({error:'Esta rede já atingiu o limite de contas. Entre na sua conta ou fale com a organização.'},429);
    if(user)return reply({error:'Esse nome de usuário já está em uso.'},409);
    const salt=hex(crypto.getRandomValues(new Uint8Array(16))),id=crypto.randomUUID();recoveryCode=hex(crypto.getRandomValues(new Uint8Array(32)));
    try{user=await db.prepare('INSERT INTO prediction_users(id,username,password_hash,salt,balance,recovery_hash,registration_ip_hash) SELECT ?,?,?,?,500,?,? RETURNING id,username,balance').bind(id,username,await passwordHash(input.password,salt),salt,await hash(recoveryCode),ipHash).first();}catch(e){const reason=String(e.message);if(reason.includes('registration_paused')||reason.includes('registration_full'))return reply({error:'Novos cadastros estão pausados ou indisponíveis. Quem já tem conta pode entrar.'},403);if(reason.includes('registration_ip_limit'))return reply({error:'Esta rede já atingiu o limite de contas. Entre na sua conta ou fale com a organização.'},429);if(reason.includes('registration_burst'))return reply({error:'Cadastros temporariamente limitados por excesso de novas contas. Aguarde 10 minutos.'},429);if(reason.includes('UNIQUE'))return reply({error:'Esse nome de usuário já está em uso.'},409);throw e;}
    user.recovery_hash=true;
   }else{
    const computed=await passwordHash(input.password,user?.salt||'lslol-dummy-password-salt');
    if(!user||computed!==user.password_hash)return reply({error:'Usuário ou senha incorretos.'},401);
   }
   const token=hex(crypto.getRandomValues(new Uint8Array(32)));
   await db.prepare('DELETE FROM prediction_sessions WHERE expires_at<=?').bind(new Date().toISOString()).run();
   await db.prepare('INSERT INTO prediction_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hash(token),user.id,new Date(Date.now()+14*86400000).toISOString()).run();
   return reply({user:{username:user.username,balance:user.balance},...(recoveryCode?{recoveryCode}: {})},200,{'Set-Cookie':cookie(request,token)});
  }
  if(path==='/api/predictions/recovery-code'&&request.method==='POST'){
   const user=await session(request,db);if(!user)return reply({error:'Entre na sua conta.'},401);
   if(!await limit(db,'recovery-gen:'+user.id,5,15))return reply({error:'Aguarde 15 minutos antes de tentar novamente.'},429);
   const input=await body(request);if(typeof input.password!=='string'||input.password.length>128)return reply({error:'Informe sua senha atual.'},400);
   const stored=await db.prepare('SELECT password_hash,salt FROM prediction_users WHERE id=?').bind(user.id).first();
   if(await passwordHash(input.password,stored.salt)!==stored.password_hash)return reply({error:'Senha atual incorreta.'},401);
   const recoveryCode=hex(crypto.getRandomValues(new Uint8Array(32)));
   const changed=await db.prepare('UPDATE prediction_users SET recovery_hash=? WHERE id=? AND password_hash=? RETURNING id').bind(await hash(recoveryCode),user.id,stored.password_hash).first();
   return changed?reply({recoveryCode}):reply({error:'Sua senha mudou. Entre novamente.'},409);
  }
  if(path==='/api/predictions/reset-password'&&request.method==='POST'){
   const ip=request.headers.get('CF-Connecting-IP')||'local';if(!await limit(db,'reset:'+ip,5,15))return reply({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
   const input=await body(request),username=typeof input.username==='string'?input.username.trim().toLowerCase():'',code=typeof input.code==='string'?input.code.replace(/[\s-]/g,'').toLowerCase():'';
   if(!/^[a-z0-9_]{3,24}$/.test(username)||!/^[a-f0-9]{64}$/.test(code)||typeof input.password!=='string'||input.password.length<10||input.password.length>128)return reply({error:'Informe o usuário, o código de recuperação completo e uma nova senha de 10–128 caracteres.'},400);
   const salt=hex(crypto.getRandomValues(new Uint8Array(16))),password=await passwordHash(input.password,salt);
   const changed=await db.prepare('UPDATE prediction_users SET password_hash=?,salt=?,recovery_hash=NULL WHERE username=? AND recovery_hash=? RETURNING id').bind(password,salt,username,await hash(code)).first();
   return changed?reply({ok:true},200,{'Set-Cookie':cookie(request,'',0)}):reply({error:'Usuário ou código de recuperação inválido.'},401);
  }
  if(path==='/api/admin/predictions/overview'&&admin&&request.method==='GET'){
   return reply(await predictionOverview(db,new URL(request.url).searchParams));
  }
  if(path==='/api/admin/predictions/suggestions'&&admin&&request.method==='GET'){
   const current=await site(db),tournament=new URL(request.url).searchParams.get('tournament')||'aram-cartinha-2026';if(!validId(tournament))return reply({error:'Campeonato inválido.'},400);
   const t=current.tournaments[tournament];if(!t?.matches)return reply({error:'Campeonato sem confrontos.'},400);
   return reply({suggestions:Object.fromEntries(t.matches.filter(m=>m.status==='scheduled').map(m=>[m.id,suggestOdds(t,m)]))});
  }
  if(path==='/api/predictions/logout'&&request.method==='POST'){
   const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)lslol_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(token)await db.prepare('DELETE FROM prediction_sessions WHERE token_hash=?').bind(await hash(token)).run();return reply({ok:true},200,{'Set-Cookie':cookie(request,'',0)});
  }
  if(path==='/api/predictions/markets'&&request.method==='GET')return reply({markets:await list(db)});
  if(path==='/api/predictions/parlay-cashout'&&request.method==='POST'){
   const user=await session(request,db);if(!user)return reply({error:'Entre na sua conta.'},401);
   const i=await body(request);if(!/^[0-9a-f-]{36}$/.test(i.id||'')||!Number.isSafeInteger(i.amount)||i.amount<1||typeof i.revision!=='string'||i.revision.length>500)return reply({error:'Oferta inválida.'},400);
   const previous=await db.prepare('SELECT amount FROM prediction_parlay_cashouts WHERE parlay_id=? AND user_id=?').bind(i.id,user.id).first();if(previous)return reply({ok:true,amount:previous.amount});
   if(!await limit(db,'cashout:'+user.id,60,1))return reply({error:'Aguarde um momento.'},429);
   try{const paid=await db.prepare('INSERT INTO prediction_parlay_cashouts(parlay_id,user_id,amount,offer_revision) SELECT parlay_id,user_id,amount,offer_revision FROM prediction_parlay_cashout_offers WHERE parlay_id=? AND user_id=? AND amount=? AND offer_revision=? AND amount>=1 ON CONFLICT(parlay_id) DO NOTHING RETURNING amount').bind(i.id,user.id,i.amount,i.revision).first();if(paid)return reply({ok:true,amount:paid.amount});}catch(e){if(!String(e.message).includes('cashout_unavailable'))throw e;}
   const done=await db.prepare('SELECT amount FROM prediction_parlay_cashouts WHERE parlay_id=? AND user_id=?').bind(i.id,user.id).first();return done?reply({ok:true,amount:done.amount}):reply({error:'Oferta alterada ou indisponível. Atualize e confira novamente.'},409);
  }
  if(path==='/api/predictions/cashout'&&request.method==='POST'){
   const user=await session(request,db);if(!user)return reply({error:'Entre na sua conta para encerrar o palpite.'},401);
   const input=await body(request);
   if(!/^[0-9a-f-]{36}$/.test(input.id||'')||!Number.isSafeInteger(input.amount)||input.amount<1||!Number.isSafeInteger(input.revision)||input.revision<1)return reply({error:'Oferta de cash out inválida.'},400);
   const prior=await db.prepare('SELECT amount,market_revision FROM prediction_cashouts WHERE bet_id=? AND user_id=?').bind(input.id,user.id).first();
   if(prior)return prior.amount===input.amount&&prior.market_revision===input.revision?reply({ok:true,amount:prior.amount}):reply({error:'Este palpite já foi encerrado por outra oferta.'},409);
   if(!await limit(db,'cashout:'+user.id,60,1))return reply({error:'Aguarde um momento antes de tentar novamente.'},429);
   try{
    const paid=await db.prepare(`INSERT INTO prediction_cashouts(bet_id,user_id,amount,market_revision)
     SELECT bet_id,user_id,amount,market_revision FROM prediction_cashout_offers
     WHERE bet_id=? AND user_id=? AND amount=? AND market_revision=? AND amount>=1 RETURNING amount`).bind(input.id,user.id,input.amount,input.revision).first();
    if(paid)return reply({ok:true,amount:paid.amount});
    const done=await db.prepare('SELECT amount,market_revision FROM prediction_cashouts WHERE bet_id=? AND user_id=?').bind(input.id,user.id).first();
    if(done&&done.amount===input.amount&&done.market_revision===input.revision)return reply({ok:true,amount:done.amount});
    return reply({error:'A oferta mudou ou o cash out fechou. Atualize e confira o valor novamente.'},409);
   }catch(e){if(String(e.message).includes('cashout_unavailable'))return reply({error:'Cash out indisponível. Atualize e confira a oferta.'},409);throw e;}
  }
  if(path==='/api/predictions/desenrola'&&request.method==='POST'){
   const user=await session(request,db);if(!user)return reply({error:'Entre na sua conta.'},401);
   if(!await limit(db,'desenrola:'+user.id,5,10))return reply({error:'Aguarde alguns minutos.'},429);
   const row=await db.prepare(`INSERT INTO prediction_admin_adjustments(id,user_id,tournament,balance_delta,ranking_delta,reason,admin) SELECT ?1,u.id,'regional-ceara-2026',200,-200,'Desenrola LSLOL: seguir @leaguesobral','desenrola-automatico' FROM prediction_users u WHERE u.id=?2 AND u.balance<10 AND NOT EXISTS(SELECT 1 FROM prediction_bets b WHERE b.user_id=u.id AND b.status='pending' AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=b.id)) AND NOT EXISTS(SELECT 1 FROM prediction_parlays p WHERE p.user_id=u.id AND p.status='pending' AND NOT EXISTS(SELECT 1 FROM prediction_parlay_cashouts c WHERE c.parlay_id=p.id)) RETURNING id`).bind(crypto.randomUUID(),user.id).first();
   if(!row)return reply({error:'O Desenrola é para quem está com menos de 10 TP e sem palpites pendentes.'},409);
   const now=await db.prepare('SELECT balance FROM prediction_users WHERE id=?').bind(user.id).first();return reply({ok:true,balance:now.balance});
  }
  if(path==='/api/predictions/me'&&request.method==='GET'){
   const user=await session(request,db);if(!user)return reply({user:null,bets:[]});
   const bets=(await db.prepare(`SELECT b.*,pm.tournament,pm.match_id,pm.team_a,pm.team_b,c.amount AS cashout_amount,o.amount AS cashout_offer,o.market_revision AS cashout_revision FROM prediction_bets b JOIN prediction_markets pm ON pm.id=b.market_id LEFT JOIN prediction_cashouts c ON c.bet_id=b.id LEFT JOIN prediction_cashout_offers o ON o.bet_id=b.id WHERE b.user_id=? ORDER BY b.created_at DESC LIMIT 200`).bind(user.id).all()).results.map(b=>({...b,status:b.cashout_amount!==null?'cashout':b.status}));
   const usage=(await db.prepare("SELECT market_id,SUM(amount) AS amount,MIN(side) AS side FROM prediction_bets WHERE user_id=? AND status!='void' GROUP BY market_id").bind(user.id).all()).results;
   const stats=await db.prepare("SELECT COALESCE(SUM(CASE WHEN status='pending' THEN amount ELSE 0 END),0) AS pending,COUNT(DISTINCT CASE WHEN status='won' THEN market_id ELSE NULL END) AS wins FROM prediction_bets WHERE user_id=?").bind(user.id).first();
   const parlays=(await db.prepare(`SELECT p.id,p.amount,p.odds,p.status,p.payout,p.created_at,p.settled_at,c.amount AS cashout_amount,o.amount AS cashout_offer,o.offer_revision AS cashout_revision,(SELECT json_group_array(json_object('market',l.market_id,'side',l.side,'odds',l.odds,'status',l.status,'tournament',pm.tournament,'match_id',pm.match_id,'team_a',pm.team_a,'team_b',pm.team_b)) FROM (SELECT * FROM prediction_parlay_legs WHERE parlay_id=p.id ORDER BY leg_no) l JOIN prediction_markets pm ON pm.id=l.market_id) AS legs FROM prediction_parlays p LEFT JOIN prediction_parlay_cashouts c ON c.parlay_id=p.id LEFT JOIN prediction_parlay_cashout_offers o ON o.parlay_id=p.id WHERE p.user_id=? ORDER BY p.created_at DESC LIMIT 100`).bind(user.id).all()).results.map(x=>({...x,status:x.cashout_amount!==null?'cashout':x.status,legs:JSON.parse(x.legs||'[]')}));
   const parlayPending=(await db.prepare("SELECT COALESCE(SUM(amount),0) AS amount,COUNT(CASE WHEN status='won' THEN 1 END) AS wins FROM prediction_parlays WHERE user_id=? AND status IN ('pending','won')").bind(user.id).first());
   const pendingParlay=(await db.prepare("SELECT COALESCE(SUM(amount),0) AS amount FROM prediction_parlays WHERE user_id=? AND status='pending'").bind(user.id).first()).amount;
   const des=await db.prepare(`SELECT 1 AS ok FROM prediction_users u WHERE u.id=? AND u.balance<10 AND NOT EXISTS(SELECT 1 FROM prediction_bets b WHERE b.user_id=u.id AND b.status='pending' AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=b.id)) AND NOT EXISTS(SELECT 1 FROM prediction_parlays p WHERE p.user_id=u.id AND p.status='pending' AND NOT EXISTS(SELECT 1 FROM prediction_parlay_cashouts c WHERE c.parlay_id=p.id))`).bind(user.id).first();
   return reply({user:{username:user.username,balance:user.balance,recoveryReady:!!user.recovery_hash,desenrola:!!des},bets,parlays,usage,stats:{...stats,pending:stats.pending+pendingParlay,wins:stats.wins+parlayPending.wins}});
  }
  if(path==='/api/predictions/ranking'&&request.method==='GET'){
   const tournament=new URL(request.url).searchParams.get('tournament')||'aram-cartinha-2026';if(!validId(tournament))return reply({error:'Campeonato inválido.'},400);
   const ranking=(await db.prepare(`WITH rounds AS (
 SELECT b.user_id,b.market_id,SUM(CASE WHEN c.bet_id IS NOT NULL THEN c.amount-b.amount WHEN b.status='won' THEN b.payout-b.amount WHEN b.status='lost' THEN -b.amount ELSE 0 END) AS profit,
 MAX(CASE WHEN b.status='won' THEN 1 ELSE 0 END) AS win,MAX(CASE WHEN b.status IN ('won','lost') AND c.bet_id IS NULL THEN 1 ELSE 0 END) AS finished,MIN(b.rowid) AS first_pick
 FROM prediction_bets b JOIN prediction_markets pm ON pm.id=b.market_id LEFT JOIN prediction_cashouts c ON c.bet_id=b.id WHERE pm.tournament=?1 AND b.status!='void' GROUP BY b.user_id,b.market_id
 UNION ALL SELECT p.user_id,l.market_id,0,CASE WHEN l.status='won' THEN 1 ELSE 0 END,CASE WHEN l.status IN ('won','lost') THEN 1 ELSE 0 END,9223372036854775807
 FROM prediction_parlay_legs l JOIN prediction_parlays p ON p.id=l.parlay_id JOIN prediction_markets pm ON pm.id=l.market_id WHERE pm.tournament=?1 AND l.status!='void' AND NOT EXISTS(SELECT 1 FROM prediction_parlay_cashouts c WHERE c.parlay_id=p.id)
 ), rounds2 AS (SELECT user_id,market_id,SUM(profit) AS profit,MAX(win) AS win,MAX(finished) AS finished,MIN(first_pick) AS first_pick FROM rounds GROUP BY user_id,market_id
 ), scores AS (SELECT user_id,500+SUM(profit) AS score,SUM(win) AS wins,SUM(finished) AS finished,COUNT(*) AS picks,MIN(first_pick) AS first_pick FROM rounds2 GROUP BY user_id)
 SELECT u.username,u.is_organizer AS organizer,MAX(0,u.balance-COALESCE(dd.t,0)) AS score,COALESCE(s.wins,0) AS wins,COALESCE(s.finished,0) AS finished,COALESCE(s.picks,0) AS picks,CASE WHEN s.finished>0 THEN CAST(s.wins AS REAL)/s.finished ELSE 0 END AS win_rate
 FROM prediction_users u LEFT JOIN scores s ON u.id=s.user_id LEFT JOIN (SELECT user_id,SUM(balance_delta) AS t FROM prediction_admin_adjustments WHERE admin='desenrola-automatico' GROUP BY user_id) dd ON dd.user_id=u.id ORDER BY score DESC,wins DESC,win_rate DESC,COALESCE(s.first_pick,9223372036854775807) ASC,u.rowid ASC LIMIT 50`).bind(tournament).all()).results;
   return reply({ranking});
  }
  if(path==='/api/predictions/parlays'&&request.method==='POST'){
   const user=await session(request,db);if(!user)return reply({error:'Entre na sua conta para confirmar.'},401);
   const input=await body(request);const legs=Array.isArray(input.legs)?input.legs:[];
   if(!/^[0-9a-f-]{36}$/.test(input.id||'')||!Number.isSafeInteger(input.amount)||input.amount<1||!Number.isSafeInteger(input.odds)||legs.length<2||legs.length>5
    ||legs.some(l=>!l||!validMarket(l.market)||!['A','B'].includes(l.side)||!Number.isSafeInteger(l.odds)||l.odds<101||l.odds>10000)
    ||new Set(legs.map(l=>l.market)).size!==legs.length)return reply({error:'Múltipla inválida. Escolha de 2 a 5 confrontos diferentes e um valor inteiro.'},400);
   const clean=legs.map(l=>({market:l.market,side:l.side,odds:l.odds}));
   const total=Math.min(5000,Math.floor(clean.reduce((acc,l)=>acc*l.odds/100,1)*100+1e-9));
   if(total!==input.odds)return reply({error:'Cotação da múltipla alterada. Atualize e confira o bilhete.'},409);
   if(!Number.isSafeInteger(input.amount*total))return reply({error:'Valor inválido.'},400);
   const json=JSON.stringify(clean);
   const previous=await db.prepare('SELECT id,amount,odds,legs FROM prediction_parlays WHERE id=? AND user_id=?').bind(input.id,user.id).first();
   if(previous){if(previous.amount!==input.amount||previous.odds!==total||previous.legs!==json)return reply({error:'Identificador já utilizado em outra múltipla.'},409);return reply({ok:true,id:previous.id});}
   if(!await limit(db,'bet:'+user.id,60,1))return reply({error:'Aguarde um momento antes de confirmar outro palpite.'},429);
   const now=new Date().toISOString();
   try{
    // Uma única instrução: confere todos os jogos abertos (cotação atual, horário futuro, confrontos diferentes) e desconta o saldo.
    const row=await db.prepare(`INSERT INTO prediction_parlays(id,user_id,amount,odds,legs)
     SELECT ?1,?2,?3,?4,?5 WHERE (
      SELECT COUNT(DISTINCT pm.tournament||'/'||pm.match_id) FROM json_each(?5) l
      JOIN prediction_markets pm ON pm.id=json_extract(l.value,'$.market') JOIN site_state s ON s.id=1
      JOIN json_each(json_extract(s.data,'$.tournaments.'||pm.tournament||'.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
      WHERE pm.enabled=1 AND pm.canceled=0 AND pm.closes_at>?6
      AND json_extract(m.value,'$.status')='scheduled' AND json_extract(m.value,'$.teamA')=pm.team_a AND json_extract(m.value,'$.teamB')=pm.team_b
      AND json_extract(m.value,'$.parentMatch') IS NULL
      AND json_extract(m.value,'$.date') IS NOT NULL AND json_extract(m.value,'$.time') IS NOT NULL
      AND datetime(json_extract(m.value,'$.date')||'T'||json_extract(m.value,'$.time')||':00-03:00')>datetime(?6)
      AND json_extract(l.value,'$.odds')=CASE json_extract(l.value,'$.side') WHEN 'A' THEN pm.odds_a ELSE pm.odds_b END
     )=json_array_length(?5) RETURNING id`).bind(input.id,user.id,input.amount,total,json,now).first();
    if(!row)return reply({error:'Uma cotação mudou ou um confronto já fechou. Atualize e confira a múltipla.'},409);
   }catch(e){if(String(e.message).includes('insufficient_balance'))return reply({error:'Saldo insuficiente.'},409);if(String(e.message).includes('UNIQUE')){const r=await db.prepare('SELECT id FROM prediction_parlays WHERE id=? AND user_id=? AND legs=?').bind(input.id,user.id,json).first();if(r)return reply({ok:true,id:r.id});return reply({error:'Identificador já utilizado.'},409);}throw e;}
   return reply({ok:true,id:input.id},201);
  }
  if(path==='/api/predictions/bets'&&request.method==='POST'){
   const user=await session(request,db);if(!user)return reply({error:'Entre na sua conta para confirmar.'},401);
   const input=await body(request);
   if(!/^[0-9a-f-]{36}$/.test(input.id||'')||!validMarket(input.market)||!['A','B'].includes(input.side)||!Number.isSafeInteger(input.amount)||input.amount<1||!Number.isSafeInteger(input.odds))return reply({error:'Palpite inválido. Use TraíraPoints inteiros positivos dentro do seu saldo.'},400);
   if(!Number.isSafeInteger(input.amount*input.odds))return reply({error:'Valor inválido.'},400);
   const previous=await db.prepare('SELECT * FROM prediction_bets WHERE id=? AND user_id=?').bind(input.id,user.id).first();
   if(previous){if(previous.market_id!==input.market||previous.side!==input.side||previous.amount!==input.amount||previous.odds!==input.odds)return reply({error:'Identificador já utilizado em outro palpite.'},409);return reply({ok:true,id:previous.id});}
   const used=await db.prepare("SELECT COALESCE(SUM(amount),0) AS amount,MIN(side) AS side FROM prediction_bets WHERE user_id=? AND market_id=? AND status!='void'").bind(user.id,input.market).first();
   if(used.side&&used.side!==input.side)return reply({error:'Você já escolheu o outro time neste mercado. Escolha um único time por série ou mapa.'},409);
   if(!await limit(db,'bet:'+user.id,60,1))return reply({error:'Aguarde um momento antes de confirmar outro palpite.'},429);
   // Read the current match and market in the same write that debits credits.
   // The trigger aborts the complete statement if the balance is insufficient.
   try{
    const row=await db.prepare(`INSERT INTO prediction_bets(id,user_id,market_id,side,amount,odds,payout)
     SELECT ?1,?2,pm.id,?3,?4,?5,CAST(?4*?5/100 AS INTEGER)
     FROM prediction_markets pm JOIN site_state s ON s.id=1
     JOIN json_each(json_extract(s.data,'$.tournaments.'||pm.tournament||'.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
     WHERE pm.id=?6 AND pm.enabled=1 AND pm.canceled=0 AND pm.closes_at>?7
     AND json_extract(m.value,'$.status')='scheduled' AND json_extract(m.value,'$.teamA')=pm.team_a AND json_extract(m.value,'$.teamB')=pm.team_b
     AND json_extract(m.value,'$.date') IS NOT NULL AND json_extract(m.value,'$.time') IS NOT NULL
     AND datetime(json_extract(m.value,'$.date')||'T'||json_extract(m.value,'$.time')||':00-03:00')>datetime(?7)
     AND NOT EXISTS(SELECT 1 FROM prediction_bets WHERE user_id=?2 AND market_id=pm.id AND status!='void' AND side!=?3)
     AND NOT EXISTS(SELECT 1 FROM prediction_map_state ms WHERE ms.tournament=pm.tournament AND ms.match_id=pm.match_id AND ms.can_open=0)
     AND ?5=CASE ?3 WHEN 'A' THEN pm.odds_a ELSE pm.odds_b END RETURNING id`).bind(input.id,user.id,input.side,input.amount,input.odds,input.market,new Date().toISOString()).first();
    if(!row)return reply({error:'Cotação alterada ou confronto fechado. Atualize e escolha novamente.'},409);
   }catch(e){if(String(e.message).includes('map_not_available'))return reply({error:'Este mapa ainda não está disponível ou a série já terminou.'},409);if(String(e.message).includes('insufficient_balance'))return reply({error:'Saldo insuficiente.'},409);if(String(e.message).includes('UNIQUE')){const row=await db.prepare('SELECT id FROM prediction_bets WHERE id=? AND user_id=? AND market_id=? AND side=? AND amount=? AND odds=?').bind(input.id,user.id,input.market,input.side,input.amount,input.odds).first();if(row)return reply({ok:true,id:row.id});return reply({error:'Identificador já utilizado.'},409);}throw e;}
   return reply({ok:true,id:input.id},201);
  }
  if(path==='/api/admin/predictions/markets'&&admin){
   if(request.method==='GET')return reply({markets:await list(db)});
   if(request.method!=='PUT')return reply({error:'Método não permitido.'},405);
   const input=await body(request);
   if(!validId(input.tournament)||!validId(input.match)||!Number.isSafeInteger(input.oddsA)||!Number.isSafeInteger(input.oddsB)||Math.min(input.oddsA,input.oddsB)<101||Math.max(input.oddsA,input.oddsB)>10000||typeof input.enabled!=='boolean'||!Number.isFinite(Date.parse(input.closesAt)))return reply({error:'Informe campeonato, confronto, cotações entre 1,01 e 100 e horário de fechamento.'},400);
   if(input.automatic!==undefined&&typeof input.automatic!=='boolean')return reply({error:'Modo de cotação inválido.'},400);
   const current=await site(db),m=current.tournaments[input.tournament]?.matches?.find(m=>m.id===input.match);
   if(!m||!m.teamA||!m.teamB||m.status!=='scheduled'||!m.date||!m.time)return reply({error:'Cadastre duas equipes, data e horário em uma partida agendada primeiro.'},400);
   if(input.enabled&&!mapState(current.tournaments[input.tournament],m).ready)return reply({error:'Este mapa ainda não pode abrir. Finalize o mapa anterior; a série precisa estar em andamento.'},400);
   const closes=new Date(input.closesAt).toISOString(),starts=new Date(`${m.date}T${m.time}:00-03:00`).toISOString();
   if(closes>starts||(input.enabled&&closes<=new Date().toISOString()))return reply({error:'O fechamento precisa ser futuro e não pode ser depois do início da partida (horário de Brasília).'},400);
   const id=input.tournament+'--'+input.match;
   const old=await db.prepare('SELECT * FROM prediction_markets WHERE id=?').bind(id).first();
   if(old&&(old.canceled||old.team_a!==m.teamA||old.team_b!==m.teamB))return reply({error:'Este mercado foi cancelado ou teve participantes alterados. Use um novo confronto.'},409);
   if(old&&input.revision!==old.revision||!old&&input.revision!==0)return reply({error:'As cotações foram alteradas. Recarregue o painel.'},409);
   const automatic=input.automatic??!!old?.auto_odds;
   // Guard against a concurrent championship save as well as a market save.
   const row=await db.prepare(`INSERT INTO prediction_markets(id,tournament,match_id,team_a,team_b,odds_a,odds_b,closes_at,enabled,base_odds_a,base_odds_b,auto_odds)
    SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?6,?7,?11 FROM site_state s JOIN json_each(json_extract(s.data,'$.tournaments.'||?2||'.matches')) m ON json_extract(m.value,'$.id')=?3
    WHERE json_extract(m.value,'$.status')='scheduled' AND json_extract(m.value,'$.teamA')=?4 AND json_extract(m.value,'$.teamB')=?5
     AND datetime(json_extract(m.value,'$.date')||'T'||json_extract(m.value,'$.time')||':00-03:00')>=datetime(?8)
     AND (?9=0 OR NOT EXISTS(SELECT 1 FROM prediction_map_state ms WHERE ms.tournament=?2 AND ms.match_id=?3 AND ms.can_open=0))
    ON CONFLICT(id) DO UPDATE SET base_odds_a=excluded.base_odds_a,base_odds_b=excluded.base_odds_b,auto_odds=excluded.auto_odds,closes_at=excluded.closes_at,enabled=excluded.enabled,revision=revision+1 WHERE revision=?10 AND canceled=0 RETURNING id`).bind(id,input.tournament,input.match,m.teamA,m.teamB,input.oddsA,input.oddsB,closes,input.enabled?1:0,input.revision,automatic?1:0).first();
   return row?reply({ok:true}):reply({error:'O confronto mudou. Recarregue antes de salvar.'},409);
  }
  if(path==='/api/admin/predictions/cancel'&&admin&&request.method==='POST'){
   const input=await body(request);if(!validMarket(input.market)||!Number.isSafeInteger(input.revision))return reply({error:'Mercado inválido.'},400);
   const row=await db.prepare(`UPDATE prediction_markets SET canceled=1,enabled=0,revision=revision+1 WHERE id=? AND revision=? AND canceled=0 AND NOT EXISTS(SELECT 1 FROM prediction_bets WHERE market_id=? AND status IN ('won','lost') AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=prediction_bets.id)) RETURNING id`).bind(input.market,input.revision,input.market).first();
   return row?reply({ok:true}):reply({error:'Mercado já finalizado ou alterado. Recarregue o painel.'},409);
  }
  return reply({error:'Endpoint inexistente.'},404);
 }catch(e){if(e instanceof TypeError)return reply({error:e.message||'Dados inválidos.'},400);console.error('Prediction failure',e.message);return reply({error:'Não foi possível concluir. Tente novamente.'},503);}
}
