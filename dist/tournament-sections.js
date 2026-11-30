const tournamentData=window.LSLOL_TOURNAMENTS[new URLSearchParams(location.search).get('id')||'regional-ceara-2026'];
if(tournamentData?.stages&&tournamentData.format!=='regional-v1'){const parts=window.LSLOL_UI;
const tournamentIconId=new URLSearchParams(location.search).get('id')||'regional-ceara-2026';
document.querySelector('.t-hero .crumb')?.insertAdjacentHTML('afterbegin',parts.icon(tournamentIconId,'hero-tournament-icon'));
const teamSection=document.querySelector('#equipes');teamSection.innerHTML=parts.heading('03','INSCRIÇÕES','EQUIPES PARTICIPANTES')+`<p class="teams-intro">Até ${tournamentData.maxTeams} equipes. Clique em uma equipe confirmada para conhecer o elenco.</p><div class="tournament-tabs"><button class="active" aria-pressed="true">${parts.icon(tournamentIconId)}${tournamentData.title} <span>${tournamentData.teams.length}/${tournamentData.maxTeams}</span></button></div>`+parts.teams(tournamentData);
parts.bindTeams(tournamentData,teamSection,document.querySelector('#team-modal'),document.querySelector('#team-info'));
const tournamentBracket=document.querySelector('#chaveamento');tournamentBracket.innerHTML=parts.heading('04','PLAYOFFS','CHAVEAMENTO COMPLETO')+parts.bracket(tournamentData);
const how=document.createElement('section');how.id='como-participar';how.className='section';how.innerHTML=parts.heading('05','DO TIME AO CAMPEONATO','COMO PARTICIPAR')+parts.participation(tournamentData);tournamentBracket.after(how);
const support=document.createElement('section');support.id='parceiros';support.className='section';support.innerHTML=parts.heading('06','APOIO','PARCEIROS')+parts.partners(window.LSLOL_LEAGUE.partners);how.after(support);
document.querySelector('nav[aria-label="Campeonato"]').innerHTML='<a href="#equipes">Equipes</a><a href="#chaveamento">Chaveamento</a><a href="#como-participar">Como participar</a><a href="#parceiros">Parceiros</a><a href="/palpites">BET</a>';
const sub=document.querySelector('.t-subnav');sub.innerHTML='<a href="#equipes">Equipes</a><a href="#chaveamento">Chaveamento</a><a href="#como-participar">Como participar</a><a href="#parceiros">Parceiros</a><a href="#cartinhas">Cartinhas</a><a href="#partidas">Partidas</a><a href="#regulamento">Regulamento</a>';
const sectionOrder=['formato','cartinhas','equipes','chaveamento','como-participar','parceiros','partidas','resultados','premiacao','regulamento','transmissao'];sectionOrder.forEach((id,i)=>{const label=document.querySelector('#'+id+' .eyebrow');if(label)label.textContent=label.textContent.replace(/\/ \d+ —/,'/ '+String(i+1).padStart(2,'0')+' —')});
if(location.hash){const anchor=document.getElementById(location.hash.slice(1));if(anchor)requestAnimationFrame(()=>anchor.scrollIntoView({behavior:'instant',block:'start'}));}
}
