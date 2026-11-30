(()=>{
const home=document.body.classList.contains('regional-home'),central=document.body.classList.contains('regional-page');
if(!home&&!central)return;
const C='/campeonato?id=regional-ceara-2026';
/* ícones desenhados em linha (24x24), herdam a cor do texto */
const F='fill="currentColor" stroke="none"';
const ICONS={
 tabela:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5.2c0 2.6 1.1 4.2 3.2 4.6M16 5.5h2.8c0 2.6-1.1 4.2-3.2 4.6"/><path d="M12 13v3.5M8.5 20h7M9.5 20c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5"/>',
 jogos:'<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 13.5h2v2h-2zM11 13.5h2v2h-2zM14.5 13.5h2v2h-2z" '+F+'/>',
 resultados:'<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M12 5v14"/><path d="M5.6 10.4l1.7-1.2v5.6"/><path d="M15.4 10.2c0-1.4 3.2-1.5 3.2.3 0 1.4-3.2 2.6-3.2 4.3h3.3"/>',
 palpites:'<path d="M3 9.5V7a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 7v2.5a2.5 2.5 0 0 0 0 5V17a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M14.5 5.5v13" stroke-dasharray="2 2.4"/><path d="M8.8 9.2l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" '+F+'/>',
 equipes:'<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c0-3.6 2.8-6 6.5-6s6.5 2.4 6.5 6"/><path d="M15.6 4.8a3.4 3.4 0 0 1 0 6.4M17.8 14.4c2.3.8 3.7 2.7 3.7 5.6"/>',
 wiki:'<path d="M4 4.5h6.5a2 2 0 0 1 2 2V20a1.6 1.6 0 0 0-1.6-1.6H4z"/><path d="M20 4.5h-6.5a2 2 0 0 0-1 .3M20 4.5v13.9h-6.9"/>',
 tierlist:'<path d="M3 4h4.5v4.5H3zM3 9.75h4.5v4.5H3zM3 15.5h4.5V20H3z" '+F+'/><path d="M10.5 6.25H21M10.5 12h7.5M10.5 17.75h4.5"/>',
 aovivo:'<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M10 7.6l5 2.9-5 2.9z" '+F+'/><path d="M8 20.5h8M12 17v3.5"/>',
 regras:'<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14.5 3v4.5H19M9 12h7M9 15.5h7M9 8.5h2.5"/>',
 duvidas:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="17" r="1.1" '+F+'/>',
 home:'<path d="M3 11.5L12 3.5l9 8"/><path d="M5.5 10v10.5h13V10M10 20.5V14h4v6.5"/>',
 stats:'<path d="M4 20.5h16"/><path d="M6.5 20.5v-6h3v6M10.5 20.5V8h3v12.5M14.5 20.5V3.5h3v17"/>',
 cartinhas:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8.5l3-2 3 2M8.5 17h7"/>',
 menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16"/>'
};
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+ICONS[k]+'</svg>';
const ITEMS=[
 ['tabela','TABELA','Classificação e pontos','#classificacao'],
 ['jogos','JOGOS','Datas, horários e rodadas',home?C+'#confrontos':'#confrontos'],
 ['resultados','RESULTADOS','Jogos que já aconteceram',home?C+'#resultados':'#resultados'],
 ['palpites','PALPITES','LSLOL BET · cotações','/palpites'],
 ['equipes','EQUIPES','Times e elencos','#equipes'],
 ['stats','ESTATÍSTICAS','KDA, farm e campeões','/estatisticas'],
 ['tierlist','TIERLIST','Ranking dos jogadores','/tierlist'],
 ['cartinhas','CARTINHAS','Nota de cada jogador na rodada','/cartinhas'],
 ['wiki','WIKI','História da LSLOL desde 2014','/wiki'],
 ['aovivo','AO VIVO','Transmissão dos jogos',home?'#ao-vivo':'/#ao-vivo'],
 ['regras','REGRAS','Regulamento e formato',home?C+'#regulamento':'#regulamento'],
 ['duvidas','DÚVIDAS','Perguntas frequentes',home?'#faq':'/#faq'],
];
const tile=([k,label,desc,href])=>`<a class="np-tile np-${k}" href="${href}"><span class="np-ic">${svg(k)}</span><span class="np-tx"><b>${label}</b><small>${desc}</small></span></a>`;
/* acesso rápido no topo da página inicial */
if(home&&!document.querySelector('#acesso-rapido')){
 const hub=document.createElement('div');hub.id='acesso-rapido';hub.className='np-hub';hub.setAttribute('role','navigation');hub.setAttribute('aria-label','Acesso rápido');
 hub.innerHTML='<div class="np-hub-head"><b>ACESSO RÁPIDO</b><span>O que você procura?</span></div><div class="np-grid">'+ITEMS.slice(0,9).map(tile).join('')+'</div>';
 const ticker=document.querySelector('.ticker');(ticker||document.querySelector('header')).after(hub);
}
/* menu completo */
const sheet=document.createElement('div');sheet.className='np-sheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Menu do site');
sheet.innerHTML='<div class="np-sheet-box"><div class="np-sheet-head"><b>MENU</b><button type="button" class="np-close" aria-label="Fechar menu">FECHAR ✕</button></div><div class="np-list">'+(central?tile(['home','PÁGINA INICIAL','Voltar para o começo','/']):'')+ITEMS.map(tile).join('')+'</div></div>';
document.body.append(sheet);
let opener=null;
const open=ev=>{if(ev)ev.preventDefault();opener=document.activeElement;sheet.hidden=false;document.documentElement.classList.add('np-lock');sheet.querySelector('.np-close').focus();};
const close=()=>{if(sheet.hidden)return;sheet.hidden=true;document.documentElement.classList.remove('np-lock');if(opener&&opener.focus)opener.focus();};
sheet.addEventListener('click',ev=>{if(ev.target===sheet||ev.target.closest('.np-close')||ev.target.closest('a'))close();});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')close();});
const header=document.querySelector('header');
if(header&&!header.querySelector('.np-menu-btn')){const b=document.createElement('button');b.type='button';b.className='np-menu-btn';b.setAttribute('aria-haspopup','dialog');b.innerHTML='<span>'+svg('menu')+'</span> MENU';b.addEventListener('click',open);header.append(b);}
/* no computador, a página inicial tem uma barra só: logo + atalhos + menu */
const hubEl=document.querySelector('#acesso-rapido');
if(home&&hubEl&&header){
 const tk=document.querySelector('.ticker'),mq=matchMedia('(min-width:1051px)');
 const place=()=>{if(mq.matches){if(hubEl.parentNode!==header)header.insertBefore(hubEl,header.querySelector('.np-menu-btn'));document.body.classList.add('np-unified');}else{if(hubEl.parentNode===header)(tk||header).after(hubEl);document.body.classList.remove('np-unified');}};
 place();mq.addEventListener?mq.addEventListener('change',place):mq.addListener(place);
}
/* barra de baixo no celular */
const bottom=document.querySelector('.bottom-nav');
if(bottom){
 const bn=(k,label,href,extra='')=>`<a href="${href}"${extra}><span>${svg(k)}</span>${label}</a>`;
 bottom.innerHTML=(central?bn('home','INÍCIO','/'):'')+bn('tabela','TABELA','#classificacao')+bn('jogos','JOGOS',home?C+'#confrontos':'#confrontos')+(home?bn('equipes','EQUIPES','#equipes'):'')+bn('palpites','PALPITES','/palpites')+bn('menu','MENU','#menu',' class="np-more" role="button"');
 bottom.classList.add('np-bottom');bottom.querySelector('.np-more').addEventListener('click',open);
}
})();
