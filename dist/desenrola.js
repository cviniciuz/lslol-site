/* Desenrola LSLOL: quem zerou (<10 TP, sem palpites pendentes) segue @leaguesobral e recebe 200 TP. */
(()=>{
 const IG='https://www.instagram.com/leaguesobral/',KEY='lslol-desenrola-oculto';
 const get=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return false;}};
 const set=v=>{try{v?localStorage.setItem(KEY,'1'):localStorage.removeItem(KEY);}catch{}};
 const css=`#dz{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(2,8,6,.78);backdrop-filter:blur(3px);font-family:'Space Grotesk',system-ui,sans-serif}
#dz .b{position:relative;width:min(420px,100%);background:#0a1512;border:1px solid #2c4638;border-top:4px solid #3ddd91;padding:26px 24px 20px;color:#d6e7de;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#dz .lg{display:block;width:230px;max-width:70%;height:auto;margin:0 0 6px}
#dz small{display:block;font-size:12px;font-weight:700;letter-spacing:.24em;color:#e3c35a}
#dz h2{margin:8px 0 10px;font-size:30px;line-height:1.05;color:#fff;text-transform:uppercase}
#dz h2 em{font-style:normal;color:#3ddd91}
#dz p{margin:0 0 16px;font-size:15px;line-height:1.5}#dz p b{color:#fff}
#dz .go{display:flex;width:100%;justify-content:center;align-items:center;gap:8px;border:0;cursor:pointer;background:#3ddd91;color:#06140e;font:700 16px 'Space Grotesk',system-ui,sans-serif;letter-spacing:.06em;padding:14px 12px;text-transform:uppercase}
#dz .go:disabled{opacity:.6;cursor:wait}
#dz .x{position:absolute;top:8px;right:10px;background:none;border:0;color:#86a596;font-size:24px;cursor:pointer;line-height:1}
#dz label{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:13px;color:#86a596;cursor:pointer}
#dz .m{min-height:18px;margin-top:10px;font-size:14px;color:#3ddd91}#dz .m.e{color:#ff7a6b}
.dz-mini{display:inline-flex;align-items:center;gap:6px;margin:10px 0 0;border:1px solid #3ddd91;background:#0b231a;color:#3ddd91;font:700 12px 'Space Grotesk',system-ui,sans-serif;letter-spacing:.12em;padding:7px 12px;cursor:pointer;text-transform:uppercase}`;
 const api=async(path,o={})=>{const r=await fetch(path,{cache:'no-store',...o});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Não foi possível concluir.');return d;};
 function popup(user){
  if(document.getElementById('dz'))return;
  const can=!!user?.desenrola,w=document.createElement('div');w.id='dz';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
  w.innerHTML=`<div class="b"><button class="x" aria-label="Fechar">×</button><img class="lg" src="/assets/desenrola-logo.webp" alt="Desenrola LSLOL">`+(can
   ?`<h2>Zerou? <em>A gente desenrola</em></h2><p>Seu saldo acabou. Siga a <b>@leaguesobral</b> no Instagram e ganhe <b>200 TraíraPoints</b> na hora para voltar aos palpites.</p><button class="go">Seguir e pegar 200 TP</button>`
   :`<h2>Novo: <em>Desenrola</em></h2><p>Ficou sem TraíraPoints nos palpites? Agora, sempre que <b>zerar</b> (sem palpites pendentes), é só seguir a <b>@leaguesobral</b> no Instagram para ganhar <b>200 TP</b> e voltar ao jogo.</p><button class="go">${user?'Entendi':'Ir para os palpites'}</button>`)
   +`<div class="m"></div><label><input type="checkbox"> Não mostrar mais</label></div>`;
  const close=()=>{if(w.querySelector('input').checked)set(true);w.remove();};
  w.querySelector('.x').onclick=close;w.onclick=e=>{if(e.target===w)close();};
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',k);}});
  const go=w.querySelector('.go'),m=w.querySelector('.m');
  go.onclick=async()=>{
   if(!can){if(!user&&!/palpites/.test(location.pathname))location.href='/palpites';else close();return;}
   window.open(IG,'_blank','noopener');go.disabled=true;m.className='m';m.textContent='Creditando…';
   try{const d=await api('/api/predictions/desenrola',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});m.textContent='Pronto! +200 TP. Saldo: '+d.balance+' TP.';go.textContent='Valeu!';go.disabled=false;go.onclick=()=>{w.remove();if(/palpites/.test(location.pathname))location.reload();};}
   catch(e){m.className='m e';m.textContent=e.message;go.disabled=false;}
  };
  document.body.appendChild(w);
 }
 function mini(user){
  if(!user?.desenrola||!/palpites/.test(location.pathname)||document.querySelector('.dz-mini'))return;
  const wallet=document.getElementById('balance')?.closest('div');if(!wallet)return;
  const b=document.createElement('button');b.type='button';b.className='dz-mini';b.textContent='Desenrola · +200 TP';b.onclick=()=>popup(user);wallet.appendChild(b);
 }
 async function run(){
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  let user=null;try{user=(await api('/api/predictions/me')).user;}catch{}
  mini(user);
  if(get())return;
  let seen=false;try{seen=sessionStorage.getItem('dz-visto')==='1';sessionStorage.setItem('dz-visto','1');}catch{}
  if(user?.desenrola||!seen)popup(user);
 }
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run):run();
})();
