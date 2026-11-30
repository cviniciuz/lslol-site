(() => {
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const social={...(window.LSLOL_LEAGUE.socials||{}),...(activeTournament?.socials||{})};
 const labels={discord:'Discord',whatsapp:'WhatsApp',instagram:'Instagram',youtube:'YouTube'};
 const chip=name=>{
  const icon=['discord','whatsapp'].includes(name)?`<img src="/assets/${name}.svg" alt="" aria-hidden="true">`:'';
  return social[name]?`<a class="social-chip ${name}" href="${e(social[name])}" target="_blank" rel="noopener noreferrer">${icon}${labels[name]}<span aria-hidden="true">↗</span></a>`:`<span class="social-chip pending ${name}">${icon}${labels[name]} <small>EM BREVE</small></span>`;
 };
 const hero=document.querySelector('.motion-copy'),actions=hero?.querySelector('.actions');
 if(actions){const links=document.createElement('div');links.className='hero-socials';links.setAttribute('aria-label','Comunidade LSLOL');links.innerHTML=chip('discord')+chip('whatsapp');actions.after(links);}
 const community=document.querySelector('.community');
 if(community){const placeholder=[...community.querySelectorAll('p,span')].find(el=>el.textContent.includes('links oficiais a configurar'));placeholder?.remove();const links=document.createElement('div');links.className='community-socials';links.innerHTML=Object.keys(labels).filter(name=>social[name]||['discord','whatsapp'].includes(name)).map(chip).join('');community.append(links);}
})();
