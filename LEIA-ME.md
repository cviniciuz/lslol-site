# LSLOL — banco, API e administração

Esta versão preserva o visual e acrescenta um Worker com D1 e um painel em `/admin`. Esta versão foi publicada no Worker lslol-sobral88, com o D1 lslol conectado. O login de administrador usa a aplicação Access configurada na conta.

## O que já funciona

- Edição por formulários: campeonato ARAM, inscrições, equipes/elencos públicos, partidas/placares, fases, agenda, cartinhas, premiação, regras, transmissão e parceiros.
- API pública `GET /api/state`; edição autenticada em `GET/PUT /api/admin/state`.
- Consulta ao D1 ao abrir o site; verificação a cada 30 segundos enquanto a página está visível. Ao mudar a revisão, a página recarrega preservando endereço/posição. A atualização aguarda fechar modais abertos.
- Validação no servidor, SQL com parâmetros e controle de revisão para impedir sobrescrita concorrente.
- Autenticação por Cloudflare Access com assinatura, audiência, emissor, expiração e lista de e-mails verificados no Worker.
- Histórico automático das 30 últimas versões anteriores e exportação de rascunho no painel.

## Publicar na sua conta

Este pacote é um projeto de backend, não um ZIP para o carregador de arquivos estáticos. Use Wrangler; só enviar a pasta `dist` não publica a API nem conecta o banco.

1. Extraia o pacote. Instale Node.js LTS se necessário e abra PowerShell na pasta extraída.
2. Execute `npm ci`, depois `npx wrangler login`. Entre com a conta que contém o Worker `lslol-sobral88`.
3. Execute `npx wrangler whoami`. Copie o Account ID correto para `account_id` em `wrangler.jsonc`.
4. Execute `npx wrangler d1 create lslol`. Copie o ID real retornado para `d1_databases[0].database_id`. O nome do banco deve continuar `lslol` e o binding `DB`.
5. No painel Zero Trust, crie uma aplicação Access do tipo Self-hosted. Use seu domínio personalizado e proteja os caminhos `/admin*` e `/api/admin/*` na MESMA aplicação. Inclua uma política Allow com os e-mails dos administradores; os visitantes do restante do site devem continuar públicos. Se houver alguma configuração de rotas personalizada no Worker antigo, preserve-a ao preparar o deploy.
6. Anote o domínio da equipe Access (por exemplo `sua-equipe.cloudflareaccess.com`) e o Application Audience (AUD). Preencha `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` e `ADMIN_EMAILS` no `wrangler.jsonc`. E-mails múltiplos são separados por vírgulas. Não adicione `LOCAL_ADMIN` à configuração de produção.
7. Inicialize o banco: `npm run db:remote`. A migração inclui apenas os dados oficiais que já estavam no front-end, sem equipes ou resultados de teste. É aplicada uma vez; novas publicações não sobrescrevem suas edições.
8. Execute `npm test`, depois `npm run deploy`. O comando de deploy valida se os IDs e as configurações de acesso foram preenchidos antes de publicar. Confira o domínio/rotas já existentes no painel do Worker; não é necessário trocar o domínio para servir a nova versão no mesmo Worker.
9. Acesse `https://SEU-DOMINIO/admin`, autentique seu e-mail e faça uma alteração. Confira a página pública. Visitantes não autenticados não conseguem modificar os dados, inclusive pelo endereço workers.dev.

Se o Worker antigo tiver API, bindings ou lógica além dos arquivos estáticos, integre essa lógica em vez de substituí-la. É possível retornar à versão anterior em Versions & Deployments; o D1 é separado do código do Worker.

## Desenvolvimento local

```sh
npm ci
npm run db:local
```

Crie `.dev.vars` contendo `LOCAL_ADMIN="true"` e execute `npm run dev`. O acesso sem login funciona somente em localhost/127.0.0.1. Esse arquivo não está no pacote nem deve ir para o repositório. Abra o endereço que o Wrangler informar e `/admin`.

## Estrutura e limites

O banco usa um documento JSON validado em `site_state`, com número de revisão, data e autor; `state_history` registra versões anteriores por um trigger na mesma transação. Esse modelo mantém o esquema atual de torneios e permite atualizações atômicas do chaveamento. As entidades ainda não são tabelas SQL separadas; para relatórios por jogador ou maior escala, uma migração futura pode separá-las.

Os vencedores são destacados por placar; selecione manualmente as equipes da próxima fase no painel. O calendário da central usa os eventos da aba Agenda, enquanto a página do campeonato usa as datas das partidas. Não há upload de imagens: informe URLs HTTPS ou arquivos já publicados em `assets/`. Arquivos novos de imagem/regulamento exigem publicação dos assets.

Regional Ceará mantém a agenda parcial existente; Double Elimination e TFT precisam de renderizadores específicos antes de terem páginas completas. Esta entrega cobre a administração do ARAM e da liga.

Os dados da API são públicos: use apenas apelidos/elencos e informações de competição. Dados privados de inscrição ainda não são coletados pelo sistema. No caso de indisponibilidade do banco, o site mostra a referência estática com um aviso de desatualização e tenta reconectar.

Referências: https://developers.cloudflare.com/d1/get-started/ e https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/


## Redes e compartilhamento

A aba Redes sociais edita league.socials (Discord, WhatsApp, Instagram e YouTube). Os links aparecem no topo e na comunidade. As páginas públicas entregam metadados Open Graph/Twitter pelo Worker, com título e descrição do D1 e o banner assets/lslol-share.png. Nenhum dado privado do painel é incluído na prévia.


## Home e destaques da semana
A página inicial segue a ordem: destaque do campeonato, destaques da semana, equipes, agenda, torneios (com chaveamento completo sempre visível), como participar, parceiros e FAQ.
A aba **Destaques da semana** no painel edita `league.highlights`: jogador, equipe, imagem, título, rodada, estatística, K/D/A e descrição. Esses dados são uma seleção editorial da LSLOL, não uma integração automática com a API da Riot. Use apenas números confirmados. Sem cadastros, aparece uma mensagem de espera.
Os popups das equipes calculam séries, vitórias, derrotas, aproveitamento e últimos confrontos a partir das partidas finalizadas do campeonato selecionado. Não há estatísticas individuais automáticas.
A agenda combina os dias de evento com as partidas datadas e mostra um símbolo para cada campeonato presente naquele dia. Os ícones são vetores próprios; não são as marcas da Liga GG.

As animações são feitas em CSS e JavaScript no navegador: cartas atravessam o fundo da arte do ARAM, títulos e elementos entram em sequência, e botões recebem reflexos de luz. O controle de pausa abrange as animações do site, que também respeitam a preferência do sistema por movimento reduzido. Os ciclos fora da tela são pausados.

Os ícones dos campeonatos usam assets/aram-cartinha-icon.webp e assets/regional-ceara-icon.webp em 512 px, com transparência e compressão sem perdas. Os PNGs também ficam disponíveis nos assets. Eles aparecem nos cards de torneios, abas de equipes, calendário, ações e cartas animadas do ARAM. A marca principal da LSLOL continua separada dos ícones dos eventos.
