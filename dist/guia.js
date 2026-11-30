/* Guia LSLOL: popup "onde achar cada coisa". Abre sozinho na 1ª visita; depois pelo botão "?" no canto. */
(()=>{
 const WIKI=/^\/wiki/.test(location.pathname), KEY=WIKI?'lslol-guia-wiki-v1':'lslol-guia-v1';
 const seen=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return true;}};
 const mark=()=>{try{localStorage.setItem(KEY,'1');}catch{}};
 const here=location.pathname.replace(/\/$/,'')||'/';
 const I={
  regional:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5.2c0 2.6 1.1 4.2 3.2 4.6M16 5.5h2.8c0 2.6-1.1 4.2-3.2 4.6"/><path d="M12 13v3.5M8.5 20h7M9.5 20c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5"/>',
  aovivo:'<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M10 7.6l5 2.9-5 2.9z" fill="currentColor" stroke="none"/><path d="M8 20.5h8M12 17v3.5"/>',
  stats:'<path d="M4 20.5h16"/><path d="M6.5 20.5v-6h3v6M10.5 20.5V8h3v12.5M14.5 20.5V3.5h3v17"/>',
  palpites:'<path d="M3 9.5V7a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 7v2.5a2.5 2.5 0 0 0 0 5V17a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M14.5 5.5v13" stroke-dasharray="2 2.4"/>',
  wiki:'<path d="M4 4.5h6.5a2 2 0 0 1 2 2V20a1.6 1.6 0 0 0-1.6-1.6H4z"/><path d="M20 4.5h-6.5a2 2 0 0 0-1 .3M20 4.5v13.9h-6.9"/>',
  cards:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8.5l3-2 3 2M8.5 17h7"/>',
  tier:'<path d="M3 4h4.5v4.5H3zM3 9.75h4.5v4.5H3zM3 15.5h4.5V20H3z" fill="currentColor" stroke="none"/><path d="M10.5 6.25H21M10.5 12h7.5M10.5 17.75h4.5"/>',
  hall:'<path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.4 6.7 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  people:'<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c0-3.6 2.8-6 6.5-6s6.5 2.4 6.5 6"/><path d="M15.6 4.8a3.4 3.4 0 0 1 0 6.4M17.8 14.4c2.3.8 3.7 2.7 3.7 5.6"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  swap:'<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  map:'<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 3.5v14.5M15 6v14.5"/>',
  faq:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="17" r="1.1" fill="currentColor" stroke="none"/>'
 };
 const SIK={"regional": "cup", "aovivo": "live", "stats": "chart", "palpites": "ticket", "wiki": "book", "cards": "card", "tier": "rank", "hall": "hall", "people": "team", "shield": "shield", "swap": "swap", "search": "search", "user": "user", "map": "map", "faq": "faq"};const svg=k=>`<span class="si si-${SIK[k]}" aria-hidden="true"></span>`;
 const ITEMS=[
  ['regional','Regional Ceará 2026','Classificação, chave dos playoffs, jogos, resultados e elencos.','/campeonato?id=regional-ceara-2026','/campeonato'],
  ['aovivo','Ao vivo','Na página inicial: a transmissão e o próximo jogo do dia.','/#ao-vivo',''],
  ['stats','Estatísticas','KDA, líderes, Seleção dos Playoffs, campeões mais jogados e recordes.','/estatisticas','/estatisticas'],
  ['palpites','Palpites','Aposte nos jogos com TraíraPoints. Zerou? Use o Desenrola.','/palpites','/palpites'],
  ['wiki','Wiki LSLOL','A história desde 2014: campeonatos, times, jogadores e transferências.','/wiki','/wiki'],
  ['tier','Tierlist','Monte e compartilhe a sua tierlist dos jogadores.','/tierlist','/tierlist'],
  ['cards','Cartinhas','A nota de 0 a 99 de cada jogador em cada rodada.','/cartinhas','/cartinhas'],
  ['hall','Hall da Fama','Todos os campeões de Sobral e os títulos de cada time.','/#hall-da-fama',''],
  ['faq','Dúvidas e regulamento','Perguntas frequentes e o regulamento do Regional.','/#faq','']
 ];
 const WIKI_ITEMS=[
  ['regional','Campeonatos','Todos os campeonatos desde 2014, com campeão, vice, chave e elencos.','#/torneios','#/torneio'],
  ['shield','Times','Página de cada time: títulos, campanhas, foto e histórico de elenco.','#/times','#/time'],
  ['people','Jogadores','Perfil de cada jogador: nicks antigos, times, carreira e estatísticas.','#/jogadores','#/jogador'],
  ['swap','Transferências','Quem saiu e quem entrou em cada time no Regional 2026.','#/transferencias','#/transferencias'],
  ['search','Busca','Digite um time, jogador ou campeonato. Atalho: tecla / no computador.','#busca',''],
  ['aovivo','Regional ao vivo','Tabela, playoffs e resultados que se atualizam sozinhos.','#/torneio/regional-ceara-2026','#/torneio/regional'],
  ['user','Nicks diferentes','Quem mudou de nick aparece num perfil só, com todos os nomes usados.','#/jogadores',''],
  ['map','Resto do site','Regional, estatísticas, palpites, tierlist e Hall da Fama.','#site','']
 ];
 const css=`#lzg{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:16px;background:rgba(2,6,5,.74);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:'Space Grotesk',system-ui,sans-serif;animation:lzg-in .25s ease both}
#lzg .p{position:relative;width:min(760px,100%);max-height:calc(100vh - 32px);overflow:auto;border-radius:22px;border:1px solid rgba(150,230,190,.18);background:radial-gradient(ellipse at 15% 0%,rgba(70,214,140,.16),transparent 55%),radial-gradient(ellipse at 100% 100%,rgba(232,201,90,.12),transparent 50%),#07100d;box-shadow:0 30px 80px rgba(0,0,0,.65);color:#d6e7de;padding:26px 26px 20px;animation:lzg-up .35s cubic-bezier(.2,.8,.2,1) both}
#lzg .k{font-size:11px;font-weight:700;letter-spacing:.24em;color:#e8c95a}
#lzg h2{margin:6px 0 4px;font-family:Bimazone,'Space Grotesk',system-ui,sans-serif;font-weight:400;font-size:clamp(28px,5vw,40px);line-height:1.05;color:#fff;letter-spacing:.01em}
#lzg h2 em{font-style:normal;color:#46d68c}
#lzg .s{margin:0 0 18px;font-size:14px;color:#9fbcad}
#lzg .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#lzg a.t{position:relative;display:flex;gap:12px;align-items:flex-start;padding:13px 14px;border-radius:14px;border:1px solid rgba(150,230,190,.12);background:rgba(255,255,255,.03);color:inherit;text-decoration:none;transition:transform .2s,border-color .2s,background .2s}
#lzg a.t:hover,#lzg a.t:focus-visible{transform:translateY(-2px);border-color:rgba(70,214,140,.5);background:rgba(70,214,140,.07);outline:none}
#lzg a.t i{flex:0 0 auto;display:grid;place-items:center;width:40px;height:40px;border-radius:11px;background:rgba(70,214,140,.12);color:#46d68c}
#lzg a.t i svg{width:22px;height:22px}
#lzg a.t b{display:block;font-size:15px;color:#fff;margin-bottom:2px}
#lzg a.t span{display:block;font-size:12.5px;line-height:1.4;color:#9fbcad}
#lzg a.t.on{border-color:rgba(232,201,90,.45)}#lzg a.t.on i{background:rgba(232,201,90,.14);color:#e8c95a}
#lzg a.t.on b:after{content:"VOCÊ ESTÁ AQUI";margin-left:8px;font-size:9px;letter-spacing:.16em;color:#e8c95a;vertical-align:2px}
#lzg .f{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;flex-wrap:wrap}
#lzg .f small{font-size:12px;color:#86a596}
#lzg .ok{border:0;cursor:pointer;border-radius:999px;background:#46d68c;color:#04130c;font:700 14px 'Space Grotesk',system-ui,sans-serif;letter-spacing:.08em;padding:12px 26px;text-transform:uppercase;transition:transform .2s,box-shadow .2s}
#lzg .ok:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(70,214,140,.35)}
#lzg .x{position:absolute;top:12px;right:14px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(150,230,190,.18);background:rgba(255,255,255,.04);color:#9fbcad;font-size:20px;line-height:1;cursor:pointer}
#lzg .x:hover{color:#fff;border-color:rgba(70,214,140,.5)}
#lzg-btn{position:fixed;left:16px;bottom:16px;z-index:900;display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 15px 0 11px;border-radius:999px;border:1px solid rgba(150,230,190,.25);background:rgba(7,16,13,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#d6e7de;font:700 12px 'Space Grotesk',system-ui,sans-serif;letter-spacing:.14em;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.45);transition:border-color .2s,transform .2s}
#lzg-btn:hover{border-color:#46d68c;transform:translateY(-2px)}
#lzg-btn svg{width:18px;height:18px;color:#46d68c}
@keyframes lzg-in{from{opacity:0}}@keyframes lzg-up{from{opacity:0;transform:translateY(16px) scale(.98)}}
@media (max-width:700px){#lzg-btn{left:auto;right:12px;height:38px;opacity:.92}}
@media (max-width:620px){#lzg .p{padding:22px 16px 16px;border-radius:18px}#lzg .g{grid-template-columns:minmax(0,1fr)}#lzg a.t{padding:11px 12px}#lzg .f{justify-content:center}#lzg .f small{text-align:center;width:100%}#lzg .ok{width:100%}#lzg-btn span{display:none}#lzg-btn{padding:0 11px}}
@media (prefers-reduced-motion:reduce){#lzg,#lzg .p{animation:none}}`;
 function open(opts={}){
  if(document.getElementById('lzg'))return;
  const w=document.createElement('div');w.id='lzg';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','lzg-t');
  const wiki=WIKI&&!opts.site, list=wiki?WIKI_ITEMS:ITEMS, hh=location.hash||'#/';
  w.innerHTML=`<div class="p"><button class="x" aria-label="Fechar guia">×</button><span class="k">${wiki?'WIKI LSLOL · COMO USAR':'BEM-VINDO À LSLOL'}</span><h2 id="lzg-t">${wiki?'Como navegar <em>na wiki</em>':'Onde achar <em>cada coisa</em>'}</h2><p class="s">${wiki?'A enciclopédia da LSLOL: toda a história do LoL de Sobral desde 2014. Toque em qualquer item para ir direto.':'Um mapa rápido do site. Toque em qualquer item para ir direto.'}</p><div class="g">${list.map(([ic,t,d,href,match])=>`<a class="t${match&&(wiki?hh.startsWith(match):here.startsWith(match))?' on':''}" href="${href}"><i>${svg(ic)}</i><div><b>${t}</b><span>${d}</span></div></a>`).join('')}</div><div class="f"><small>Pode abrir este guia de novo no botão <b>GUIA</b>, no canto da tela.</small><button class="ok">Entendi</button></div></div>`;
  const prev=document.activeElement;
  const close=()=>{mark();w.remove();document.removeEventListener('keydown',key);prev?.focus?.();};
  const key=e=>{if(e.key==='Escape')close();};
  w.querySelector('.x').onclick=close;w.querySelector('.ok').onclick=close;w.onclick=e=>{if(e.target===w)close();};
  w.querySelectorAll('a.t').forEach(a=>a.addEventListener('click',e=>{const h=a.getAttribute('href');if(h==='#busca'){e.preventDefault();close();const i=document.querySelector('#wk-search input');if(i){i.scrollIntoView({block:'center'});i.focus();}return;}if(h==='#site'){e.preventDefault();w.remove();document.removeEventListener('keydown',key);open({site:true});return;}if(h.startsWith('#'))close();else mark();}));
  document.addEventListener('keydown',key);
  document.body.appendChild(w);w.querySelector('.ok').focus({preventScroll:true});
 }
 function run(){
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const b=document.createElement('button');b.id='lzg-btn';b.type='button';b.setAttribute('aria-label','Abrir o guia do site');
  b.innerHTML=`${svg('faq')}<span>GUIA</span>`;b.onclick=()=>open();document.body.appendChild(b);
  // fica acima de barras fixas no rodapé (ex.: menu de baixo no celular)
  const place=()=>{let h=0;for(const el of document.querySelectorAll('body>*,nav,[class*=bottom],[class*=bar],[class*=slip]')){if(el===b)continue;const cs=getComputedStyle(el);if(cs.position!=='fixed'||cs.display==='none'||cs.visibility==='hidden')continue;const r=el.getBoundingClientRect();if(r.height&&r.height<160&&r.width>innerWidth*.6&&r.bottom>=innerHeight-4)h=Math.max(h,innerHeight-r.top);}b.style.bottom=(h?h+12:16)+'px';};
  place();addEventListener('resize',place);setTimeout(place,1500);
  if(!seen()){try{sessionStorage.setItem('dz-visto','1');}catch{}setTimeout(()=>open(),500);}
 }
 window.LSLOL_GUIA=open;
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run):run();
})();
