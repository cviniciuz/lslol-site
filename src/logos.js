const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function logos(request,env){
 const path=new URL(request.url).pathname;
 if(!env.DB)return json({error:'Banco indisponível.'},503);
 if(path==='/api/admin/logos'){
  if(request.method!=='POST')return json({error:'Método não permitido.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origem não autorizada.'},403);
  if(Number(request.headers.get('Content-Length'))>350000)return json({error:'Logo muito grande. Limite: 300 KB.'},413);
  const reader=request.body?.getReader();if(!reader)return json({error:'Envie uma imagem.'},400);
  const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>307200){await reader.cancel();return json({error:'Logo muito grande. Limite: 300 KB.'},413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  const mime=request.headers.get('Content-Type');const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10,jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255,webp=new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';
  if(!((mime==='image/png'&&png)||(mime==='image/jpeg'&&jpeg)||(mime==='image/webp'&&webp)))return json({error:'Use uma imagem PNG, JPG ou WebP válida.'},400);
  const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM uploaded_logos').first();if(count.n>=2000)return json({error:'Limite de logos atingido.'},409);
  let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO uploaded_logos(id,mime,data) VALUES(?,?,?)').bind(id,mime,btoa(binary)).run();
  return json({url:new URL('/assets/uploads/'+id,request.url).href},201);
 }
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
 const id=path.slice('/assets/uploads/'.length);if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404});
 const row=await env.DB.prepare('SELECT mime,data FROM uploaded_logos WHERE id=?').bind(id).first();if(!row)return new Response(null,{status:404});
 const bytes=Uint8Array.from(atob(row.data),c=>c.charCodeAt(0));return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':row.mime,'Content-Length':String(bytes.length),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
}
