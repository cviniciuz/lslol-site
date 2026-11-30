import { logos } from './logos.js';
import { profiles } from './profiles.js';
import { sharePage } from './share-pages.js';
import { comparePage, compareImage } from './compare-og.js';
import { predictions } from './predictions.js';
import { cards } from './cards.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { validateState, InvalidData } from './validation.js';
import { sharingInfo, sharingTags } from './sharing.js';
const jwks=new Map();
export async function verifyAccessToken(token,env,keySet) {
  const {payload}=await jwtVerify(token,keySet,{issuer:`https://${env.ACCESS_TEAM_DOMAIN}`,audience:env.ACCESS_AUD,algorithms:['RS256']});
  const allowed=env.ADMIN_EMAILS.split(',').map(x=>x.trim().toLowerCase());
  return typeof payload.email==='string'&&allowed.includes(payload.email.toLowerCase())?{email:payload.email}:null;
}
export async function authenticate(request,env) {
  const host=new URL(request.url).hostname;
  // Development bypass is accepted only on loopback and with a local-only secret.
  if(['localhost','127.0.0.1','[::1]'].includes(host)&&env.LOCAL_ADMIN==='true') return {email:'admin-local@localhost'};
  if(!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD||!env.ADMIN_EMAILS) return null;
  const domain=env.ACCESS_TEAM_DOMAIN; if(!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(domain)) return null;
  const token=request.headers.get('Cf-Access-Jwt-Assertion'); if(!token) return null;
  try {
    if(!jwks.has(domain))jwks.set(domain,createRemoteJWKSet(new URL(`https://${domain}/cdn-cgi/access/certs`)));
    return await verifyAccessToken(token,env,jwks.get(domain));
  }catch{return null;}
}
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
async function getState(db) {
  const row=await db.prepare('SELECT data, revision, updated_at FROM site_state WHERE id = 1').first();
  if(!row)throw new Error('Database not initialized');
  const data=JSON.parse(row.data);if(data.league.teams)for(const t of Object.values(data.tournaments))t.teams=data.league.teams;return {...data,revision:row.revision,updatedAt:row.updated_at};
}
export default {
  async fetch(request,env,ctx) {
    const path=new URL(request.url).pathname;
    const admin=path==='/admin'||path==='/admin.html'||path.startsWith('/admin/')||path.startsWith('/admin-')||path.startsWith('/api/admin/');
    const user=admin?await authenticate(request,env):null;
    if(admin&&!user)return path.startsWith('/api/')?json({error:'Acesso restrito. Entre pelo domínio protegido e use um e-mail autorizado.'},401):new Response('Painel restrito. Configure o Cloudflare Access e acesse pelo domínio autorizado.',{status:401,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    if(path==='/api/admin/logos'||path.startsWith('/assets/uploads/'))return logos(request,env);
    if(path==='/api/profiles'||path.startsWith('/api/profiles/'))return profiles(request,env);
    if(path.startsWith('/comparar/')){const r=await comparePage(request,env);if(r)return r;}
    if(path.startsWith('/og/comparar/')){try{const r=await compareImage(request,env,ctx);if(r)return r;}catch(err){console.error('og',err);return new Response('erro',{status:500});}}
    if(/^\/(jogador|time)\//.test(path)){const r=await sharePage(request,env);if(r)return r;}
    if(path==='/api/cards/adjust'||path==='/api/admin/cards/adjust'){const r=await cards(request,env,user);if(r)return r;}
    if(path==='/admin/cartinhas'||path==='/admin/cartinhas/')return env.ASSETS.fetch(new Request(new URL('/admin-cartinhas',request.url),request));
    if(path.startsWith('/api/predictions/')||path.startsWith('/api/admin/predictions/'))return predictions(request,env,user);
    if(path==='/api/admin/session'&&request.method==='GET')return json({email:user.email});
    if(path==='/api/state'||path==='/api/admin/state') {
      if(!env.DB)return json({error:'Banco D1 não configurado.'},503);
      try {
        if(request.method==='GET') {
          const state=await getState(env.DB), etag=`"lslol-${state.revision}"`;
          if(request.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers:{ETag:etag,'Cache-Control':'no-cache'}});
          return json(state,200,{ETag:etag});
        }
        if(path==='/api/admin/state'&&request.method==='PUT') {
          const origin=request.headers.get('Origin'); if(origin!==new URL(request.url).origin)return json({error:'Origem não autorizada.'},403);
          if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Envie JSON.'},415);
          if(Number(request.headers.get('Content-Length')||0)>300000)return json({error:'Dados grandes demais.'},413);
          const buffer=await request.arrayBuffer(); if(buffer.byteLength>300000)return json({error:'Dados grandes demais.'},413);
          let input;try{input=JSON.parse(new TextDecoder().decode(buffer));}catch{return json({error:'JSON inválido.'},400);}
          if(!Number.isSafeInteger(input.revision)||input.revision<1)return json({error:'Revisão inválida. Recarregue os dados.'},400);
          const clean=validateState(input), now=new Date().toISOString();
          const result=await env.DB.prepare('UPDATE site_state SET data = ?1, revision = revision + 1, updated_at = ?2, updated_by = ?3 WHERE id = 1 AND revision = ?4 RETURNING revision').bind(JSON.stringify(clean),now,user.email,input.revision).first();
          if(!result)return json({error:'Outra pessoa atualizou os dados. Exporte seu rascunho e recarregue antes de salvar.'},409);
          return json({...clean,revision:input.revision+1,updatedAt:now});
        }
        return json({error:'Método não permitido.'},405,{Allow:path==='/api/state'?'GET':'GET, PUT'});
      }catch(error){ if(String(error.message).includes('prediction_map_locked'))return json({error:'Um mapa com mercado cadastrado não pode trocar de série ou número. Crie um novo confronto.'},409); if(String(error.message).includes('prediction_result_locked'))return json({error:'Este resultado já distribuiu TraíraPoints. Não é possível trocar o vencedor ou remover o confronto.'},409); if(error instanceof InvalidData)return json({error:error.message},400); console.error('LSLOL database failure',error.message);return json({error:'Não foi possível acessar os dados. Confira a configuração e a migração do D1.'},503); }
    }
    if(path.startsWith('/api/'))return json({error:'Endpoint inexistente.'},404);
    if(['/campeonato','/campeonato/','/campeonato.html'].includes(path)&&new URL(request.url).searchParams.get('id')==='showmatches')return Response.redirect(new URL('/palpites?competition=showmatches#matches',request.url),302);
    if((path==='/admin'||path==='/admin/')&&new URL(request.url).searchParams.has('cartinhas'))return env.ASSETS.fetch(new Request(new URL('/admin-cartinhas',request.url),request));
    if(path==='/admin'||path==='/admin/')return env.ASSETS.fetch(new Request(new URL('/admin',request.url),request));
    const publicPage=['/','/index.html','/index','/campeonato','/campeonato/','/campeonato.html'].includes(path);
    if(!publicPage)return env.ASSETS.fetch(request);
    const headers=new Headers(request.headers);headers.delete('If-None-Match');headers.delete('If-Modified-Since');
    const response=await env.ASSETS.fetch(new Request(request,{headers}));
    if(response.status!==200||!response.headers.get('Content-Type')?.includes('text/html'))return response;
    let state;try{if(env.DB)state=await getState(env.DB);}catch{}
    const info=sharingInfo(request.url,state);
    const rewritten=new HTMLRewriter()
      .on('meta[property^="og:"], meta[name^="twitter:"], meta[name="description"], link[rel="canonical"]',{element(el){el.remove();}})
      .on('title',{element(el){el.setInnerContent(info.title);}})
      .on('head',{element(el){el.append(sharingTags(info),{html:true});}})
      .transform(response);
    const outputHeaders=new Headers(rewritten.headers);outputHeaders.delete('ETag');outputHeaders.delete('Last-Modified');outputHeaders.delete('Content-Length');outputHeaders.set('Cache-Control','no-store');
    return new Response(rewritten.body,{status:rewritten.status,headers:outputHeaders});
  }
};
