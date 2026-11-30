export function regionalEvents(){
 const regular=(date,label)=>({date,label,stage:'regular'});
 return [
  {date:'2026-11-04',label:'Encerramento das inscrições · 23h59'},
  {date:'2026-11-05',label:'Homologação de inscrições, pagamentos e elencos'},
  {date:'2026-11-06',label:'Homologação de inscrições, pagamentos e elencos'},
  {date:'2026-11-07',label:'Ajustes finais'},
  {date:'2026-11-08',label:'Divulgação da tabela oficial'},
  regular('2026-11-10','Fase regular · Rodada 1 · a partir das 19h'),
  regular('2026-11-11','Fase regular · Rodada 2 · a partir das 19h'),
  regular('2026-11-12','Fase regular · Rodada 3 · a partir das 19h'),
  regular('2026-11-13','Folga e reposição de partidas · a partir das 19h'),
  regular('2026-11-14','Fase regular · Rodada 4 · a partir das 15h'),
  regular('2026-11-15','Fase regular · Rodada 5 · a partir das 15h'),
  regular('2026-11-16','Fase regular · Rodada 6 · a partir das 19h'),
  regular('2026-11-17','Fase regular · Rodada 7 · a partir das 19h'),
  regular('2026-11-18','Remarcações e pendências · a partir das 19h'),
  regular('2026-11-19','Remarcações e pendências · a partir das 19h'),
  regular('2026-11-20','Feriado · reserva, tie-breaks e fechamento do Top 6 · a partir das 15h')
 ];
}
export function regionalConfig(){
 const phases=[
  ['regular','Fase regular','10 a 19 NOV','MD1',1],
  ['upper-qf','Quartas superiores','21 NOV','MD3',2],
  ['upper-sf','Semifinais superiores','22 e 28 NOV','MD3',2],
  ['upper-final','Final superior','05 DEZ','MD3',2],
  ['lower-r1','Chave inferior · rodada 1','28 NOV','MD3',2],
  ['lower-r2','Chave inferior · rodada 2','05 DEZ','MD3',2],
  ['lower-sf','Semifinal inferior','06 DEZ','MD3',2],
  ['lower-final','Final inferior','12 DEZ','MD3',2],
  ['grand-final','Grande final','13 DEZ','MD5',3]
 ];
 const schedule=[['qf1','upper-qf','2026-11-21'],['qf2','upper-qf','2026-11-21'],['lr1','lower-r1','2026-11-28'],['sf1','upper-sf','2026-11-22'],['sf2','upper-sf','2026-11-28'],['lr2','lower-r2','2026-12-05'],['uf','upper-final','2026-12-05'],['lsf','lower-sf','2026-12-06'],['lf','lower-final','2026-12-12'],['gf','grand-final','2026-12-13']];
 const events=regionalEvents();
 return {
  name:'LSLOL Regional Ceará 2026',format:'regional-v1',title:'REGIONAL CEARÁ',year:2026,
  subtitle:'O competitivo cearense tem casa. Exclusivo para residentes no Ceará.',
  game:"League of Legends — Summoner's Rift",status:'Inscrições abertas',maxTeams:8,minTeams:6,registrationFee:50,
  image:'assets/regional-ceara-v13.webp',datesLabel:'10 NOV → 13 DEZ 2026',
  about:'O encerramento da temporada LSLOL reúne equipes de todo o Ceará em uma competição 100% online no servidor Brasil. Fase regular em MD1, Top 6 nos playoffs de eliminação dupla e séries decisivas em MD3, com Grande Final em MD5.',
  cardNote:'',regulation:'https://lslol.com.br/assets/regulamento-regional-ceara-2026-v1.4.pdf',
  registration:{open:true,url:'https://docs.google.com/forms/d/e/1FAIpQLSdGAA0XjaVcTgjiH4bIUNxmc9-q8M41bAPJL6Mw38qmiypzAA/viewform',closesAt:'2026-11-04T23:59'},
  socials:{discord:'https://discord.gg/bMkzycpNK9',whatsapp:'https://chat.whatsapp.com/FSDmxOAPxAT8J92J4dl31n'},
  participantIds:[],pointAdjustments:{},teams:[],events,
  stages:phases.map(([id,name,dateLabel,format,wins])=>({id,name,dateLabel,format,wins})),
  matches:schedule.map(([id,stage,date])=>({id,stage,date,teamA:null,teamB:null,scoreA:null,scoreB:null,time:null,status:'scheduled',next:null,stream:null})),
  cards:[],prizes:[{place:1,label:'Campeão · 75% do pote',value:'R$ 300 com 8 equipes'},{place:2,label:'Vice-campeão · 25% do pote',value:'R$ 100 com 8 equipes'}],
  rules:[
   'Participação exclusiva de jogadores que residam atualmente no Ceará. Informe cidade e CEP; a organização poderá solicitar comprovação de residência. CPF isolado não comprova residência.',
   'Até 8 equipes, com mínimo previsto de 6 para manutenção do formato integral. Cada elenco deve ter 5 titulares e até 3 reservas. Um jogador não pode integrar mais de uma equipe.',
   'Inscrições até 04/11/2026 às 23h59, horário de Brasília. A homologação depende do formulário correto, aprovação do elenco e confirmação do pagamento de R$ 50 por equipe.',
   'Fase regular em turno único, todos contra todos, MD1: vitória vale 1 ponto e derrota vale 0. Com 8 equipes são 7 rodadas e 28 partidas. Os 6 melhores avançam.',
   'Desempate: confronto direto, vitórias entre as equipes empatadas e, persistindo empate relevante para classificação, seed ou eliminação, tie-break MD1 homologado pela organização.',
   'Fase regular de 10/11 a 19/11, uma rodada por dia de jogo: dias úteis a partir das 19h, fins de semana e feriados a partir das 15h. Dias 13, 18 e 19/11 para remarcações; 20/11 reservado para pendências e desempates.',
   'Elencos podem ser alterados com aprovação prévia até 20/11 às 23h59. Depois, ficam travados para os playoffs, salvo força maior aprovada.',
   'Top 6 em eliminação dupla. 1º e 2º têm bye nas quartas. O 1º escolhe seu adversário entre os vencedores das quartas em até uma hora após a validação da última série.',
   'Séries dos playoffs em MD3, aos sábados e domingos, a partir das 13h. Grande final em 13/12: MD5 única, sem bracket reset.',
   'Check-in até 30 minutos antes do horário oficial. Tolerância para comparecimento integral: 15 minutos. Aplicam-se as regras de W.O. do regulamento.',
   'O capitão vencedor deve reportar o resultado em até 2 horas com captura da tela final, salvo acompanhamento da staff. Contestações em até 24 horas da publicação.',
   'Toda a arrecadação vai para a premiação: 75% ao campeão e 25% ao vice. Com 8 equipes: R$ 400 no total, R$ 300 e R$ 100. Com menos, valores proporcionais. Sem prêmio para 3º, troféus ou medalhas.',
   'São proibidos scripts, compartilhamento de contas, manipulação de resultados e condutas discriminatórias. Consulte o regulamento completo para todas as regras e penalidades.'
  ],
  participation:[{title:'CONFIRA A ELEGIBILIDADE',description:'Reúna de 5 a 8 jogadores residentes no Ceará. Confira o regulamento e o elenco antes de enviar.'},{title:'PREENCHA A INSCRIÇÃO',description:'O capitão informa os dados da equipe, Riot IDs, cidades e CEPs no formulário oficial.'},{title:'CONFIRME O PAGAMENTO',description:'A taxa é de R$ 50 por equipe. A organização confere o pagamento e homologa a inscrição.'},{title:'ACOMPANHE A TABELA',description:'Homologação e ajustes de 05 a 08/11. Depois, acompanhe datas, check-in e comunicados oficiais.'}],
  stream:{url:'https://www.youtube.com/@LSLOLCE',embed:null}
 };
}
