# Showmatches: partidas avulsas nos palpites

Atualizado em 9 de outubro de 2026.

- O painel tem os modos **Campeonatos** e **Showmatches**. No segundo, edite partidas avulsas e o cadastro compartilhado de equipes.
- Showmatches usam Formato MD1/MD3/MD5, equipes, data, horário, placar e transmissão. Não têm fases encadeadas, inscrição de campeonato, calendário ou página de torneio.
- Após salvar o confronto, configure o mercado em Cotações dos palpites → Showmatches · partidas avulsas.
- A área pública de palpites abre com todos os confrontos, identificando SHOWMATCH em cada partida avulsa. Os filtros distinguem Campeonatos de Partidas avulsas. Um showmatch sem as duas equipes definidas permanece como rascunho e não aparece na lista pública.
- A página principal e seu calendário só recebem campeonatos oficiais. URLs antigas de campeonato com `id=showmatches` redirecionam para os palpites.
- O ranking dos showmatches permanece separado da premiação e do ranking do ARAM. O saldo continua compartilhado, como antes.

Compatibilidade: a chave interna `tournaments.showmatches` e os IDs dos mercados foram preservados para não invalidar cotações, histórico, liquidação e saldos existentes. Essa chave representa apenas o conjunto interno de partidas avulsas; ela é excluída do catálogo público de torneios. Nenhuma migração no banco remoto é necessária para esta alteração.

Validação: 28 testes passaram, incluindo bloqueio de chaveamento em showmatches, formatos permitidos, redirecionamento das URLs antigas e preservação dos rankings/contas. Um confronto de verificação foi criado apenas no banco local; nunca foi publicado em produção.
