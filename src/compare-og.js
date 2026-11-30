// Prévia do comparador: /comparar/<a>/<b> (meta tags + redireciona pra wiki)
// e /og/comparar/<a>/<b>.png (imagem 1200x630 gerada na hora, guardada em cache).
// As bibliotecas de imagem (WASM) só carregam quando uma imagem é pedida.
import { profileOf } from './profiles.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DD='https://ddragon.leagueoflegends.com/cdn/img/champion';
const DDID={Fiddlesticks:'FiddleSticks'}; const ddId=id=>DDID[id]||id;
const TAG=/^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|NW|CHN)\s+/i;
const nick=n=>String(n||'').replace(TAG,'');
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#46d68c';

let data=null, dataAt=0;
async function shareData(env,origin){
  if(data&&Date.now()-dataAt<300000) return data;
  const r=await env.ASSETS.fetch(new Request(origin+'/assets/wiki/share.json'));
  data=r.ok?await r.json():{players:{},teams:{}}; dataAt=Date.now(); return data;
}
const b64=buf=>{ let s=''; const u=new Uint8Array(buf); for(let i=0;i<u.length;i+=0x8000) s+=String.fromCharCode(...u.subarray(i,i+0x8000)); return btoa(s); };
async function dataUri(env,origin,src){
  if(!src) return '';
  try{
    const abs=/^https?:/.test(src)?src:origin+'/'+src.replace(/^\//,'');
    const same=abs.startsWith(origin+'/');
    const r=same&&!abs.includes('/api/')?await env.ASSETS.fetch(new Request(abs)):await fetch(abs,{cf:{cacheTtl:86400}});
    if(!r.ok) return '';
    const type=(r.headers.get('Content-Type')||'').split(';')[0];
    if(!/^image\/(jpeg|png)$/.test(type)) return ''; // WebP/GIF não renderizam
    return `data:${type};base64,${b64(await r.arrayBuffer())}`;
  }catch{ return ''; }
}
async function who(env,origin,slug){
  const p=(await shareData(env,origin)).players[slug]; if(!p) return null;
  const pf=env.DB?await profileOf(env.DB,slug):null;
  const champ=pf?.champ?.id?{id:pf.champ.id,skin:+pf.champ.skin||0}:p.champ0?{id:p.champ0,skin:0}:null;
  return {slug,p,pf,champ,name:nick(p.name),color:hex(pf?.color||p.color),ver:pf?.updatedAt||''};
}

export async function comparePage(request,env){
  const url=new URL(request.url), origin=url.origin;
  const m=url.pathname.match(/^\/comparar\/([a-z0-9-]{1,60})\/([a-z0-9-]{1,60})\/?$/);
  if(!m) return null;
  const [A,B]=await Promise.all([who(env,origin,m[1]),who(env,origin,m[2])]);
  if(!A||!B) return Response.redirect(origin+'/wiki#/comparar',302);
  const v=encodeURIComponent((A.ver+B.ver).replace(/\D/g,'').slice(-12)||'1');
  // Plano grátis do Cloudflare não aguenta gerar a imagem (erro 1102): usa a foto do primeiro jogador.
  const abs=x=>x?(/^https?:/.test(x)?x:origin+'/'+x.replace(/^\//,'')):'';
  const image=abs(A.p.face)||abs(B.p.face)||origin+'/assets/lslol-emblem-hq.png'; void v;
  const line=x=>[x.p.team,x.p.g&&x.p.kda!=null?`KDA ${x.p.kda}`:'',x.p.titles?.length?`🏆 ${x.p.titles.length}`:''].filter(Boolean).join(' · ');
  const title=`${A.name} × ${B.name} | Comparativo Wiki LSLOL`;
  const desc=`${A.name}: ${line(A)} — ${B.name}: ${line(B)}. Veja quem leva em cada número.`.slice(0,300);
  const target=`/wiki#/comparar/${A.slug}/${B.slug}`;
  const tags={'og:type':'website','og:site_name':'Wiki LSLOL','og:locale':'pt_BR','og:title':title,'og:description':desc,'og:url':`${origin}/comparar/${A.slug}/${B.slug}`,'og:image':image,'og:image:alt':`${A.name} contra ${B.name}`};
  const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${Object.entries(tags).map(([k,x])=>`<meta property="${k}" content="${esc(x)}">`).join('')}<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}"><link rel="icon" href="/favicon.ico"><script>location.replace(${JSON.stringify(target)})</script><style>body{margin:0;background:#07110e;color:#eef6f1;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}a{color:#46d68c}</style></head><body><p><a href="${esc(target)}">Abrir o comparativo na Wiki LSLOL →</a></p></body></html>`;
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}

export async function compareImage(request,env,ctx){
  const url=new URL(request.url), origin=url.origin;
  const m=url.pathname.match(/^\/og\/comparar\/([a-z0-9-]{1,60})\/([a-z0-9-]{1,60})\.(?:png|jpg)$/);
  if(!m) return null;
  const key=new Request(url.toString(),{method:'GET'});
  const hit=await caches.default.match(key); if(hit) return hit;
  const [{ ImageResponse, CustomFont, cache: ogCache },{ t },{ PhotonImage }]=await Promise.all([import('@cf-wasm/og/workerd'),import('@cf-wasm/og/html-to-react'),import('@cf-wasm/photon/workerd')]);
  if(ctx) ogCache.setExecutionContext(ctx);
  const [A,B]=await Promise.all([who(env,origin,m[1]),who(env,origin,m[2])]);
  if(!A||!B) return new Response('não encontrado',{status:404});
  const photo=x=>{ const ph=x.pf?.photo||''; return /\/photo\/\d+$/.test(ph)?ph:''; };
  const [fa,fb,sa,sb,em]=await Promise.all([
    dataUri(env,origin,photo(A)).then(s=>s||dataUri(env,origin,A.p.face)).then(s=>s||(A.champ?dataUri(env,origin,`${DD}/tiles/${ddId(A.champ.id)}_${A.champ.skin}.jpg`):'')),
    dataUri(env,origin,photo(B)).then(s=>s||dataUri(env,origin,B.p.face)).then(s=>s||(B.champ?dataUri(env,origin,`${DD}/tiles/${ddId(B.champ.id)}_${B.champ.skin}.jpg`):'')),
    A.champ?dataUri(env,origin,`${DD}/splash/${ddId(A.champ.id)}_${A.champ.skin}.jpg`):'',
    B.champ?dataUri(env,origin,`${DD}/splash/${ddId(B.champ.id)}_${B.champ.skin}.jpg`):'',
    dataUri(env,origin,'assets/lslol-emblem-hq.png'),
  ]);
  const stat=(l,v,win)=>`<div style="display:flex;flex-direction:column;align-items:center;margin:0 18px"><span style="font-family:Bimazone;font-size:44px;color:${win?'#e3c657':'#eef6f1'}">${esc(v)}</span><span style="font-size:17px;color:#8fb3a1;letter-spacing:2px">${l}</span></div>`;
  const val=(x,k)=>k==='t'?(x.p.titles?.length||0):k==='g'?(x.p.g||0):(x.p.kda??null);
  const win=(x,y,k)=>{const a=val(x,k),b=val(y,k);return a!=null&&(b==null||a>b);};
  const side=(x,y,face,splash,align)=>{
    const sz=Math.max(40,Math.min(76,Math.floor(430/(Math.max(4,x.name.length)*0.78))));
    return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:600px;height:630px;position:relative;overflow:hidden">
    ${splash?`<img src="${splash}" style="position:absolute;top:0;left:${align==='l'?-140:-320}px;height:630px;width:1120px;object-fit:cover;opacity:.55">`:''}
    <div style="position:absolute;top:0;left:0;width:600px;height:630px;display:flex;background-image:linear-gradient(180deg,${x.color}33 0%,#07110ecc 55%,#07110e 100%)"></div>
    <div style="display:flex;flex-direction:column;align-items:center;margin-top:40px">
      ${face?`<img src="${face}" style="width:200px;height:200px;border-radius:100px;border:6px solid ${x.color};object-fit:cover">`:`<div style="display:flex;width:200px;height:200px;border-radius:100px;border:6px solid ${x.color};background:#0c1a16"></div>`}
      <div style="display:flex;height:96px;align-items:center;margin-top:10px"><span style="font-family:Bimazone;font-size:${sz}px;color:#eef6f1">${esc(x.name.toUpperCase())}</span></div>
      <span style="font-size:24px;font-weight:700;color:${x.color};margin-top:4px">${esc(String(x.p.team||'').toUpperCase())}${x.p.role?' · '+esc(x.p.role.toUpperCase()):''}</span>
      <div style="display:flex;margin-top:22px">${stat('KDA',val(x,'kda')??'—',win(x,y,'kda'))}${stat('JOGOS',val(x,'g'),win(x,y,'g'))}${stat('TÍTULOS',val(x,'t'),win(x,y,'t'))}</div>
    </div></div>`;
  };
  const html=`<div style="display:flex;width:1200px;height:630px;background:#07110e;font-family:'Space Grotesk';position:relative">
    ${side(A,B,fa,sa,'l')}${side(B,A,fb,sb,'r')}
    <div style="position:absolute;left:597px;top:0;width:6px;height:630px;display:flex;background:#e3c657"></div>
    <div style="position:absolute;left:555px;top:120px;width:90px;height:90px;border-radius:45px;display:flex;align-items:center;justify-content:center;background:#07110e;border:5px solid #e3c657"><span style="font-family:Bimazone;font-size:48px;color:#e3c657">X</span></div>
    <div style="position:absolute;left:0;top:0;width:1200px;height:70px;display:flex;align-items:center;justify-content:space-between;padding:0 32px">
      <div style="display:flex;align-items:center">${em?`<img src="${em}" style="height:46px;width:46px;object-fit:contain;margin-right:12px">`:''}<span style="font-size:20px;font-weight:700;color:#eef6f1;letter-spacing:4px">WIKI LSLOL</span></div>
      <span style="font-size:20px;font-weight:700;color:#1a1503;background:#e3c657;padding:6px 16px">COMPARATIVO</span>
    </div>
    <div style="position:absolute;left:0;bottom:0;width:1200px;height:58px;display:flex;align-items:center;justify-content:center;background:#46d68c"><span style="font-family:Bimazone;font-size:30px;color:#06140e">QUEM LEVA? · LSLOL.COM.BR/WIKI</span></div>
  </div>`;
  const font=(name,file)=>new CustomFont(name,()=>env.ASSETS.fetch(new Request(`${origin}/assets/fonts/og/${file}`)).then(r=>r.arrayBuffer()));
  const res=await ImageResponse.async(t(html),{width:1200,height:630,fonts:[font('Space Grotesk','SpaceGrotesk.ttf'),font('Bimazone','Bimazone.ttf')]});
  let body=new Uint8Array(await res.arrayBuffer()), type='image/png';
  try{ const im=PhotonImage.new_from_byteslice(body); body=im.get_bytes_jpeg(84); im.free(); type='image/jpeg'; }catch(err){ console.error('jpeg',err); }
  const out=new Response(body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
  if(ctx) ctx.waitUntil(caches.default.put(key,out.clone())); else await caches.default.put(key,out.clone()).catch(()=>{});
  return out;
}
