// Páginas curtas para compartilhar: /jogador/<slug> e /time/<chave>.
// Entregam as meta tags de prévia (WhatsApp, Discord, Instagram) e levam o navegador para a wiki.
import { profileOf } from './profiles.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DD='https://ddragon.leagueoflegends.com/cdn/img/champion';
const DDID={Fiddlesticks:'FiddleSticks'}; const ddId=id=>DDID[id]||id;
let cache=null, cacheAt=0;
async function shareData(env,origin){
  if(cache&&Date.now()-cacheAt<300000) return cache;
  const r=await env.ASSETS.fetch(new Request(origin+'/assets/wiki/share.json'));
  cache=r.ok?await r.json():{players:{},teams:{}}; cacheAt=Date.now(); return cache;
}
function page({title,description,image,imageAlt,url,target,color,big}){
  const tags={'og:type':'profile','og:site_name':'Wiki LSLOL','og:locale':'pt_BR','og:title':title,'og:description':description,'og:url':url,'og:image':image,'og:image:alt':imageAlt};
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(url)}">${Object.entries(tags).map(([k,v])=>`<meta property="${k}" content="${esc(v)}">`).join('')}<meta name="twitter:card" content="${big?'summary_large_image':'summary'}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}">${color?`<meta name="theme-color" content="${esc(color)}">`:''}<link rel="icon" href="/favicon.ico"><script>location.replace(${JSON.stringify(target)})</script><style>body{margin:0;background:#07110e;color:#eef6f1;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}a{color:#46d68c}</style></head><body><p><a href="${esc(target)}">Abrir na Wiki LSLOL →</a></p></body></html>`;
}
export async function sharePage(request,env){
  const url=new URL(request.url), origin=url.origin;
  const m=url.pathname.match(/^\/(jogador|time)\/([a-z0-9-]{1,60})\/?$/);
  if(!m) return null;
  const [,kind,key]=m, data=await shareData(env,origin);
  const abs=p=>!p?'':/^https?:/.test(p)?p:origin+'/'+p.replace(/^\//,'');
  const html=(o)=>new Response(page(o),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
  if(kind==='jogador'){
    const p=data.players[key]; if(!p) return Response.redirect(origin+'/wiki#/jogadores',302);
    const pf=env.DB?await profileOf(env.DB,key):null;
    const champ=pf?.champ?.id?{id:pf.champ.id,skin:+pf.champ.skin||0}:p.champ0?{id:p.champ0,skin:0}:null;
    // Foto enviada pelo editor: se for WebP e houver JPG da organização, usa o JPG (o WhatsApp lê melhor).
    let photo=pf?.photo||'';
    const pidm=photo.match(/\/photo\/(\d+)$/);
    if(pidm&&p.face){ try{ const row=await env.DB.prepare('SELECT photo_mime FROM player_profile_edits WHERE id=?').bind(+pidm[1]).first(); if(row?.photo_mime==='image/webp') photo=''; }catch{} }
    const image=abs(photo)||abs(p.face)||(champ?`${DD}/tiles/${ddId(champ.id)}_${champ.skin}.jpg`:origin+'/assets/lslol-emblem-hq.png');
    const favs=(pf?.champs?.length?pf.champs:p.champs||[]).slice(0,3).join(', ');
    const bits=[p.role&&`🎯 ${p.role}`, p.titles?.length&&`🏆 ${p.titles.length} ${p.titles.length>1?'títulos':'título'}`, p.g&&p.kda!=null&&`⚔️ KDA ${p.kda} em ${p.g} jogos`, favs&&`⭐ ${favs}`].filter(Boolean).join(' · ');
    const quote=pf?.quote?`“${pf.quote}” — `:'';
    const name=String(p.name).replace(/^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|NW|CHN)\s+/i,'');
    return html({title:`${name}${p.team?' · '+p.team:''} | Wiki LSLOL`,description:(quote+bits+(p.titles?.length?` · Campeão: ${p.titles.join(', ')}`:'')).slice(0,300)||'Perfil na Wiki LSLOL, a história do LoL de Sobral e do Ceará.',image,imageAlt:`Foto de ${name}`,url:`${origin}/jogador/${key}`,target:`/wiki#/jogador/${key}`,color:pf?.color||p.color});
  }
  const t=data.teams[key]; if(!t) return Response.redirect(origin+'/wiki#/times',302);
  const image=abs(t.banner)||abs(t.logo)||origin+'/assets/lslol-emblem-hq.png';
  const desc=[t.tag&&`🛡️ ${t.tag}`, t.titles.length?`🏆 ${t.titles.length} ${t.titles.length>1?'títulos':'título'}: ${t.titles.join(', ')}`:''].filter(Boolean).join(' · ')||'Time na Wiki LSLOL.';
  return html({title:`${t.name} | Wiki LSLOL`,description:desc.slice(0,300),image,imageAlt:`Logo de ${t.name}`,url:`${origin}/time/${key}`,target:`/wiki#/time/${key}`,color:t.color,big:!!t.banner});
}
