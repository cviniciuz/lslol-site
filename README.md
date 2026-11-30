# LSLOL — site oficial

Código do **[lslol.com.br](https://lslol.com.br)**, a casa do League of Legends de Sobral e do Ceará desde 2014.

O site reúne:
- os campeonatos da LSLOL, com o **Regional Ceará 2026** ao vivo (classificação, chave dos playoffs, jogos e elencos);
- palpites com pontos;
- estatísticas dos jogadores;
- a wiki com a história da cena;
- as cartinhas com nota de cada jogador.

Roda em **Cloudflare Workers** com banco **D1**. Não usa framework: é HTML, CSS e JavaScript puros.

## O que tem no site

| Página | O que faz |
|---|---|
| `/` | Página inicial com a transmissão ao vivo, o próximo jogo e os destaques |
| `/campeonato` | Campeonatos: formato, classificação, confrontos, chave dos playoffs e agenda |
| `/palpites` | Palpites com TrairaPoints: mercados por jogo, múltiplas, cash out e ranking |
| `/estatisticas` | KDA, consistência, líderes, campeões, picks e bans, recordes e confronto direto entre dois times |
| `/cartinhas` | Cartinha de cada jogador com nota de 0 a 99 por rodada, calculada pelas estatísticas |
| `/tierlist` | Tierlist montada pelos visitantes, com os elencos do campeonato |
| `/wiki` | Enciclopédia da LSLOL com campeonatos, times, jogadores, transferências e comparativos |
| `/admin` | Painel da organização, protegido por Cloudflare Access |

## Estrutura

```
src/          Worker: API, palpites, perfis, cartinhas, páginas de compartilhamento
dist/         Site estático (HTML, CSS, JS e assets)
migrations/   Estrutura do banco D1, em ordem
scripts/      Scripts de build (páginas de compartilhamento, ícones, checagem da config)
tests/        Testes com node --test
```

Principais arquivos de `src/`:
- **`worker.js`:** rotas, `GET /api/state` e `PUT /api/admin/state` com controle de revisão, e a autenticação do admin por JWT do Cloudflare Access.
- **`predictions.js`, `odds.js`:** contas, mercados, apostas simples e múltiplas, cash out e liquidação.
- **`cards.js`:** ajustes manuais das notas das cartinhas.
- **`profiles.js`:** edição dos perfis de jogador na wiki.
- **`validation.js`:** validação do estado do site antes de gravar.

Todo o estado do site (torneios, times, partidas e agenda) fica em um documento JSON validado na tabela `site_state`, com número de revisão. A tabela `state_history` guarda as versões anteriores.

As estatísticas (`dist/assets/stats/regional.json`) são geradas fora do repositório, a partir do painel da transmissão e da leitura das lives.

## Rodando localmente

Precisa de [Node.js](https://nodejs.org) LTS.

```sh
npm ci
cp wrangler.example.jsonc wrangler.jsonc   # preencha com os dados da sua conta Cloudflare
npm run db:local                           # cria o banco D1 local
echo LOCAL_ADMIN="true" > .dev.vars        # libera o /admin só em localhost
npm run dev
```

## Testes

```sh
npm test
```

## Publicando

```sh
npx wrangler login
npm run db:remote   # aplica as migrations no D1 de produção
node scripts/build-share.mjs
npm run deploy      # roda scripts/check-config.mjs antes de publicar
```

O `wrangler.jsonc` real e o `.dev.vars` **não vão para o repositório**, porque têm o ID da conta, o ID do banco e os e-mails de administrador. Use o `wrangler.example.jsonc` como modelo. O passo a passo completo de configuração do Cloudflare Access está em [`LEIA-ME.md`](LEIA-ME.md).

## Documentação

- [`LEIA-ME.md`](LEIA-ME.md): banco, API, administração e publicação
- [`REGIONAL.md`](REGIONAL.md): Regional Ceará 2026
- [`PALPITES.md`](PALPITES.md): sistema de palpites
- [`SHOWMATCHES.md`](SHOWMATCHES.md): showmatches
- [`HISTORICO-CAMPEOES.md`](HISTORICO-CAMPEOES.md): campeões desde 2014

## Créditos

- Ícones: [Solar Icons](https://www.svgrepo.com/collection/solar-bold-duotone-icons/) (CC BY 4.0)
- Imagens de campeões: Data Dragon da Riot Games. A LSLOL não é endossada pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém envolvido oficialmente na produção ou no gerenciamento de propriedades da Riot Games. Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
