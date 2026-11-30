// Perfis de jogador editáveis por qualquer pessoa (estilo wiki), com histórico para reverter.
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const SLUG=/^[a-z0-9][a-z0-9-]{0,59}$/;
const CHAMP=/^[A-Za-z][A-Za-z0-9]{1,24}$/;
const clip=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const handle=v=>clip(v,40).replace(/^@+/,'').replace(/^https?:\/\/(www\.)?[^/]+\/+/i,'').replace(/[/?#].*$/,'').replace(/[^A-Za-z0-9._-]/g,'');
const riot=v=>clip(v,40).replace(/[^\p{L}\p{N} ._#-]/gu,'');
const MAX_STATIC=450000, MAX_GIF=900000, MAX_ROW=1900000; // bytes; GIF não é recortado

function cleanProfile(input){
  const d=input&&typeof input==='object'?input:{};
  const links=d.links&&typeof d.links==='object'?d.links:{};
  const champs=Array.isArray(d.champs)?d.champs.filter(c=>typeof c==='string'&&CHAMP.test(c)).slice(0,3):[];
  return {
    quote:clip(d.quote,90),
    color:typeof d.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(d.color)?d.color.toLowerCase():'',
    bio:clip(d.bio,400),
    champs:[...new Set(champs)],
    links:{instagram:handle(links.instagram),twitch:handle(links.twitch),tiktok:handle(links.tiktok),youtube:handle(links.youtube),riot:riot(links.riot)},
    keepPhoto:d.keepPhoto!==false,
    keepBg:d.keepBg!==false,
    champ:d.champ&&typeof d.champ==='object'&&typeof d.champ.id==='string'&&CHAMP.test(d.champ.id)?{id:d.champ.id,skin:Number.isInteger(d.champ.skin)&&d.champ.skin>=0&&d.champ.skin<=200?d.champ.skin:0,name:clip(d.champ.name,40)}:null
  };
}
async function ipHash(request){
  const ip=request.headers.get('CF-Connecting-IP')||'local';
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lslol-profiles:'+ip));
  return Array.from(new Uint8Array(b).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('');
}
function decodePhoto(dataUrl){
  const m=typeof dataUrl==='string'&&dataUrl.match(/^data:(image\/(?:webp|jpeg|png|gif));base64,([A-Za-z0-9+/=]+)$/);
  if(!m)return null;
  const bin=atob(m[2]);if(bin.length>(m[1]==='image/gif'?MAX_GIF:MAX_STATIC))return {error:m[1]==='image/gif'?'GIF muito grande (máximo 900 KB).':'Imagem muito grande.'};
  const b=Uint8Array.from(bin,c=>c.charCodeAt(0));
  const ok=m[1]==='image/webp'?String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP':m[1]==='image/jpeg'?b[0]===255&&b[1]===216:m[1]==='image/gif'?String.fromCharCode(...b.slice(0,4))==='GIF8':b[0]===137&&b[1]===80;
  return ok?{mime:m[1],data:m[2]}:{error:'Imagem inválida.'};
}
// Perfil atual de cada jogador = última edição não revertida.
async function current(db){
  const {results}=await db.prepare(`SELECT e.id,e.player,e.data,e.created_at,
     (SELECT p.id FROM player_profile_edits p WHERE p.player=e.player AND p.reverted=0 AND p.photo IS NOT NULL AND p.id<=e.id ORDER BY p.id DESC LIMIT 1) AS photo_id,
     (SELECT p.id FROM player_profile_edits p WHERE p.player=e.player AND p.reverted=0 AND p.bg IS NOT NULL AND p.id<=e.id ORDER BY p.id DESC LIMIT 1) AS bg_id
   FROM player_profile_edits e WHERE e.reverted=0 AND e.id=(SELECT MAX(id) FROM player_profile_edits x WHERE x.player=e.player AND x.reverted=0)`).all();
  const out={};
  for(const r of results){const d=JSON.parse(r.data);out[r.player]={color:d.color||'',quote:d.quote,bio:d.bio,champs:d.champs,links:d.links,updatedAt:r.created_at,champ:d.champ||null,photo:d.photoCleared||!r.photo_id?'':`/api/profiles/photo/${r.photo_id}`,bg:d.bgCleared||!r.bg_id?'':`/api/profiles/bg/${r.bg_id}`};}
  return out;
}
export async function profiles(request,env){
  if(!env.DB)return reply({error:'Banco indisponível.'},503);
  const url=new URL(request.url),path=url.pathname;
  try{
    if(path==='/api/profiles'&&request.method==='GET')return reply(await current(env.DB),200,{'Cache-Control':'no-cache'});
    const ph=path.match(/^\/api\/profiles\/photo\/(\d{1,9})$/);
    if(ph&&request.method==='GET'){
      const row=await env.DB.prepare('SELECT photo_mime,photo FROM player_profile_edits WHERE id=? AND photo IS NOT NULL').bind(Number(ph[1])).first();
      if(!row)return new Response(null,{status:404});
      const bytes=Uint8Array.from(atob(row.photo),c=>c.charCodeAt(0));
      return new Response(bytes,{headers:{'Content-Type':row.photo_mime,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
    }
    const bgm=path.match(/^\/api\/profiles\/bg\/(\d{1,9})$/);
    if(bgm&&request.method==='GET'){
      const row=await env.DB.prepare('SELECT bg_mime,bg FROM player_profile_edits WHERE id=? AND bg IS NOT NULL').bind(Number(bgm[1])).first();
      if(!row)return new Response(null,{status:404});
      const bytes=Uint8Array.from(atob(row.bg),c=>c.charCodeAt(0));
      return new Response(bytes,{headers:{'Content-Type':row.bg_mime,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
    }
    const ed=path.match(/^\/api\/profiles\/([a-z0-9-]{1,60})$/);
    if(ed&&request.method==='POST'){
      const slug=ed[1];if(!SLUG.test(slug))return reply({error:'Jogador inválido.'},400);
      if(request.headers.get('Origin')!==url.origin)return reply({error:'Origem não autorizada.'},403);
      const buf=await request.arrayBuffer();if(buf.byteLength>2700000)return reply({error:'Dados grandes demais.'},413);
      let input;try{input=JSON.parse(new TextDecoder().decode(buf));}catch{return reply({error:'JSON inválido.'},400);}
      const ip=await ipHash(request);
      const recent=await env.DB.prepare("SELECT COUNT(*) AS n FROM player_profile_edits WHERE ip_hash=? AND created_at>strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')").bind(ip).first();
      if(recent.n>=60)return reply({error:'Muitas edições seguidas. Tente de novo mais tarde.'},429);
      const prof=cleanProfile(input);
      let photo=null;
      if(input.photo){photo=decodePhoto(input.photo);if(!photo)return reply({error:'Use uma foto PNG, JPG ou WebP.'},400);if(photo.error)return reply({error:photo.error},400);}
      let bg=null;
      if(input.bg){bg=decodePhoto(input.bg);if(!bg)return reply({error:'Use um fundo PNG, JPG, WebP ou GIF.'},400);if(bg.error)return reply({error:bg.error},400);}
      if((photo?.data.length||0)+(bg?.data.length||0)>MAX_ROW)return reply({error:'Foto e fundo juntos ficaram grandes demais. Envie um de cada vez.'},413);
      const data={champ:prof.champ,bgCleared:!bg&&!prof.keepBg,color:prof.color,quote:prof.quote,bio:prof.bio,champs:prof.champs,links:prof.links,photoCleared:!photo&&!prof.keepPhoto};
      await env.DB.prepare('INSERT INTO player_profile_edits(player,data,photo_mime,photo,bg_mime,bg,ip_hash) VALUES(?,?,?,?,?,?,?)').bind(slug,JSON.stringify(data),photo?.mime||null,photo?.data||null,bg?.mime||null,bg?.data||null,ip).run();
      return reply((await current(env.DB))[slug]||{},201);
    }
    return reply({error:'Método não permitido.'},405);
  }catch(err){console.error('profiles',err.message);return reply({error:'Não foi possível salvar agora.'},503);}
}

// Perfil atual de um jogador (para a prévia de links).
export async function profileOf(db,slug){ try{ return (await current(db))[slug]||null; }catch{ return null; } }
