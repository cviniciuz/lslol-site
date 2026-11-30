const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function sharingInfo(requestURL,state) {
 const url=new URL(requestURL),isTournament=/^\/campeonato(?:\.html)?\/?$/.test(url.pathname);
 const regional=state?.tournaments?.['regional-ceara-2026'];
 const id=url.searchParams.get('id')||(regional?.format==='regional-v1'?'regional-ceara-2026':'aram-cartinha-2026'),t=isTournament?state?.tournaments?.[id]:regional?.format==='regional-v1'?regional:null;
 const canonical=isTournament&&t?`${url.origin}/campeonato?id=${encodeURIComponent(id)}`:url.origin+'/';
 const home=!isTournament;
 return {home,origin:url.origin,title:home?'LSLOL — Liga Sobralense de League of Legends | LoL em Sobral e no Ceará':t?`${t.name} — LSLOL`:'LSLOL — Liga Sobralense de League of Legends',description:(home?'LSLOL, a Liga Sobralense de League of Legends: campeonatos de LoL em Sobral e no Ceará, como o Regional Ceará 2026. Times, jogadores, estatísticas, wiki e palpites da comunidade de League of Legends cearense.':(t?.subtitle||t?.about||'A central oficial da LSLOL: campeonatos, equipes, partidas e a comunidade de League of Legends do Ceará.')).slice(0,300),url:canonical,image:url.origin+'/assets/lslol-share.png'};
}
// Dados estruturados para o Google entender que a LSLOL é a liga de LoL de Sobral/Ceará.
function ldJson(info){
 const o=info.origin||'https://lslol.com.br';
 const org={'@context':'https://schema.org','@type':'SportsOrganization','@id':o+'/#lslol','name':'LSLOL','alternateName':['Liga Sobralense de League of Legends','LSLOL Sobral','LoL Sobral','League of Legends Sobral','Liga de LoL do Ceará'],'url':o+'/','logo':o+'/assets/lslol-emblem-hq.png','image':o+'/assets/lslol-share.png','sport':'League of Legends','description':'Liga de League of Legends de Sobral e do Ceará, organizadora do LSLOL Regional Ceará 2026 e de campeonatos de LoL desde 2014.','foundingDate':'2014','areaServed':[{'@type':'City','name':'Sobral'},{'@type':'State','name':'Ceará'}],'location':{'@type':'Place','name':'Sobral, Ceará, Brasil','address':{'@type':'PostalAddress','addressLocality':'Sobral','addressRegion':'CE','addressCountry':'BR'}},'sameAs':['https://www.instagram.com/leaguesobral/','https://www.youtube.com/@LSLOLCE']};
 const site={'@context':'https://schema.org','@type':'WebSite','@id':o+'/#site','name':'LSLOL','alternateName':'Liga Sobralense de League of Legends','url':o+'/','inLanguage':'pt-BR','publisher':{'@id':o+'/#lslol'}};
 return info.home?`<script type="application/ld+json">${JSON.stringify([org,site]).replace(/</g,'\\u003c')}</script>`:'';
}
export function sharingTags(info) {
 const values={'og:type':'website','og:site_name':'LSLOL','og:locale':'pt_BR','og:title':info.title,'og:description':info.description,'og:url':info.url,'og:image':info.image,'og:image:width':'1200','og:image:height':'630','og:image:alt':'LSLOL — Liga Sobralense de League of Legends'};
 return `<meta name="description" content="${escape(info.description)}"><link rel="canonical" href="${escape(info.url)}">`+Object.entries(values).map(([name,value])=>`<meta property="${name}" content="${escape(value)}">`).join('')+ldJson(info)+`<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(info.title)}"><meta name="twitter:description" content="${escape(info.description)}"><meta name="twitter:image" content="${escape(info.image)}">`;
}
