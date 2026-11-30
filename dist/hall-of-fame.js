(() => {
 const ui=window.LSLOL_UI;
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // Latest wiki timeline, plus Expoleague 26.2 confirmed by the LSLOL organizer.
 // The three new badges are commemorative recreations, not historical originals.
 const champions=[
  {id:'sm5',name:'SM5',fullName:'Space Monkey 5',titles:[['Microlins',2016],['Media Day',2016],['AFA',2016],['Microlins',2017],['FAMS',2017],['AFA',2017],['Microlins',2018],['FAMS',2018],['AFA',2018],['FAMS',2019]]},
  {id:'spite',name:'SPITE',fullName:'SPITE',titles:[['FAMS',2015],['Otakrazy',2016],['Otakrazy',2019],['Otakrazy',2025]]},
  {id:'arcadia',name:'ARCADIA',fullName:'Arcadia',titles:[['Expostation',2025],['Expostation · 2ª edição',2026],['Expoleague 26.2',2026]]},
  {id:'slk',name:'SLK',fullName:'SLK · Solamentokay',titles:[['Azure Con',2014]]},
  {id:'ariel',name:'GONNA CRY',fullName:'Gonna Cry (Time do Ariel)',recreated:true,titles:[['FAMS',2016]]},
  {id:'gloriosa',name:'GLORIOSA',fullName:'Gloriosa (RN)',recreated:true,titles:[['Primitiva',2020]]}
 ];
 const total=champions.reduce((sum,t)=>sum+t.titles.length,0);
 const section=document.createElement('section');section.id='hall-da-fama';section.className='section hall-of-fame';
 section.innerHTML=ui.heading('06','NOSSA HISTÓRIA','HALL DA FAMA','<span class="muted">DESDE 2014</span>').replace('◇</span>','<img src="assets/lslol-emblem-hq.png" alt="" aria-hidden="true"></span>')+
  `<div class="hall-intro"><p>Antes dos próximos campeões, quem já fez história. Conheça as equipes que levantaram a taça no competitivo de Sobral.</p><div class="hall-total"><strong>${total}</strong><span>TÍTULOS REGISTRADOS<br>6 EQUIPES CAMPEÃS</span></div></div>`+
  `<div class="champions-grid">${champions.map((t,i)=>`<button class="champion-card ${i===0?'champion-leader':''}" data-champion="${t.id}" aria-haspopup="dialog" aria-controls="champion-dialog" aria-label="Ver as conquistas de ${e(t.fullName)}, ${t.titles.length} ${t.titles.length===1?'título':'títulos'}"><span class="champion-order" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span class="champion-logo"><img src="assets/champions/${t.id}.webp" alt="" width="420" height="420" loading="lazy" decoding="async"></span><strong class="champion-name">${e(t.name)}</strong><span class="champion-tally"><b>${t.titles.length}</b> ${t.titles.length===1?'TÍTULO':'TÍTULOS'}</span><span class="champion-years">${t.titles[0][1]}${t.titles.at(-1)[1]!==t.titles[0][1]?' — '+t.titles.at(-1)[1]:''}</span>${t.recreated?'<span class="champion-recreation">LOGO COMEMORATIVA</span>':'<span class="champion-recreation" aria-hidden="true"></span>'}<span class="champion-link">VER CONQUISTAS <span aria-hidden="true">↗</span></span></button>`).join('')}</div>`+
  '<p class="hall-source">Histórico da wiki LEAGUE OF LEGENDS SOBRAL, atualizado com a Expoleague 26.2. Logos da Gonna Cry e da Gloriosa recriadas para homenagear as equipes.</p>';
 const regionalHome=document.body.classList.contains('regional-home');
 document.querySelector(regionalHome?'#faq':'#como-participar').before(section);
 for(const [selector,number] of [['#como-participar','07'],['#parceiros','08'],['#faq','09']]){
  const label=document.querySelector(selector+' .reference-heading .eyebrow');if(label)label.textContent=label.textContent.replace(/\/ \d+/, '/ '+number);
 }
 const nav=document.querySelector('nav[aria-label="Principal"]');
 const historyLink=document.createElement('a');historyLink.href='#hall-da-fama';historyLink.textContent='História';if(regionalHome)document.querySelector('footer>a[href="#inicio"]').before(historyLink);else nav.querySelector('[href="#como-participar"]').before(historyLink);
 const dialog=document.createElement('dialog');dialog.id='champion-dialog';dialog.className='champion-dialog';dialog.setAttribute('aria-labelledby','champion-dialog-title');
 dialog.innerHTML='<button class="champion-close" type="button" aria-label="Fechar conquistas" autofocus>✕</button><div class="champion-dialog-content"></div>';
 document.body.append(dialog);
 let opener;
 section.addEventListener('click',event=>{
  const button=event.target.closest('[data-champion]');if(!button)return;
  const t=champions.find(t=>t.id===button.dataset.champion);if(!t)return;
  opener=button;
  const byYear=new Map();
  for(const title of t.titles){if(!byYear.has(title[1]))byYear.set(title[1],[]);byYear.get(title[1]).push(title);}
  dialog.querySelector('.champion-dialog-content').innerHTML=`<div class="champion-dialog-heading"><img src="assets/champions/${t.id}.webp" alt="" width="420" height="420"><div><span class="eyebrow">CAMPEÕES DE SOBRAL</span><h2 id="champion-dialog-title">${e(t.fullName)}</h2><p>${t.titles.length} ${t.titles.length===1?'título conquistado':'títulos conquistados'}</p></div></div><div class="champion-timeline">${[...byYear].reverse().map(([year,titles])=>`<section class="champion-year"><h3>${year}</h3><ul>${titles.map(([name])=>`<li><span class="champion-trophy" aria-hidden="true">◇</span><span>${e(name)}</span><small>CAMPEÃO</small></li>`).join('')}</ul></section>`).join('')}</div><p class="champion-dialog-note">${t.recreated?'A logo desta equipe é uma recriação comemorativa. O emblema original não foi localizado.':'Logo fornecida pelo acervo da organização.'}${t.id==='arcadia'?' A conquista da Expoleague 26.2 foi confirmada pela organização e acrescentada ao histórico da wiki.':''}</p>`;
  dialog.showModal();
 });
 dialog.querySelector('.champion-close').onclick=()=>dialog.close();
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
 dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
 if(regionalHome)document.querySelectorAll('main>.section').forEach((el,i)=>{const label=el.querySelector('.reference-heading .eyebrow');if(label)label.textContent=label.textContent.replace(/\/ \d+/, '/ '+String(i+1).padStart(2,'0'));});
 if(regionalHome&&location.hash)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'}));
 if(location.hash==='#hall-da-fama')requestAnimationFrame(()=>section.scrollIntoView({behavior:'instant'}));
})();
