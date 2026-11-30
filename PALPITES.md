# Palpites da LSLOL

Área pública: `/palpites.html`. Administração protegida: `/admin/palpites.html`.

Cada torcedor cria uma conta com nome de usuário e senha e recebe 500 TraíraPoints gratuitos. Não há compra, transferência, saque ou conversão de TraíraPoints em dinheiro. A classificação final do ARAM Cartinha tem premiação: 1º — 1.380 RP; 2º — 575 RP; 3º — mousepad simples. As regras operacionais estão publicadas na área “Regras dos palpites”, versão 1.2. A premiação é prevista; o enquadramento e as condições definitivas de entrega precisam ser confirmados antes da abertura. O nome de usuário aparece no ranking; a senha é armazenada como hash PBKDF2 com salt aleatório. A sessão expira em 14 dias. Recuperação automática de senha ainda não foi implementada.

## Abrir um confronto

1. No painel do campeonato, cadastre duas equipes, data e horário da série. Os horários dos palpites usam Brasília.
2. Abra **Cotações dos palpites**, escolha o campeonato e informe as cotações dos times. `1,60` significa retorno de 160 TraíraPoints para um palpite de 100, incluindo os TraíraPoints apostados.
3. Defina o fechamento, marque **Aceitar palpites** e salve. O fechamento não pode passar do início da série. O servidor também bloqueia a confirmação depois do horário de início, mesmo que a agenda seja antecipada.
4. Para pagar os vencedores, confirme o placar final e finalize a série no painel original de partidas.

Alterar uma cotação mantém o valor dos palpites já aceitos. Cada palpite aceita TraíraPoints inteiros de 1 até o saldo disponível, sem limite fixo por bilhete ou série. Depois da primeira confirmação, apenas o mesmo time pode receber outros palpites. O saldo é descontado atomicamente no banco.

## Cancelamento e resultados

Cancelar um mercado devolve os TraíraPoints pendentes automaticamente. O mercado cancelado não pode ser reaberto. Remover uma partida ou mudar seus participantes também devolve os TraíraPoints pendentes.

Depois de distribuir TraíraPoints, não é possível trocar o vencedor, remover a partida ou mudar suas equipes. Correção do placar que preserva o mesmo vencedor continua permitida. Uma correção que exija outro vencedor precisa de uma rotina de estorno auditado, ainda não disponível no painel.

## Ranking

O saldo da conta é compartilhado entre campeonatos. O ranking de cada campeonato começa em 500 pontos e soma o lucro ou prejuízo dos palpites encerrados; palpites pendentes e cancelados não alteram a pontuação. Empates são ordenados por mais séries acertadas, maior percentual de acertos entre séries encerradas válidas e ordem do primeiro palpite válido registrado no servidor. Vários bilhetes no mesmo confronto contam como uma única série; anulados não participam dos critérios. Aparecem os 50 primeiros participantes com palpites no campeonato. O histórico da conta mostra os 200 registros mais recentes, preservando todos no banco.

## Verificação e publicação

`npm test` executa 18 testes e valida autenticação, sessões, CSRF, histórico privado, saldo simultâneo, reenvio da mesma confirmação, preservação de cotações, pagamento único, ranking, uso de todo o saldo, escolha de um único time por série, desempates, cancelamento e fechamento pelo horário real da partida. Também executa as verificações existentes do site.

Migração: `migrations/0002_predictions.sql`. Aplicação local: `npm run db:local`. Produção: `npm run db:remote`, depois `npm run deploy`. A variável `LOCAL_ADMIN` é exclusiva do teste em localhost e nunca deve ser configurada em produção.

Os dados da demonstração anterior, salvos no navegador, não são convertidos em TraíraPoints da conta.

## Premiação e conferência

A classificação tem conferência manual de elegibilidade pela LSLOL. Uma pessoa deve usar apenas uma conta; não há verificação automática de identidade. Administradores que editam cotações ou resultados não concorrem. A classificação divulgada fica disponível para questionamentos durante 48 horas antes da homologação do pódio. A organização combina a entrega diretamente pelos canais oficiais e não solicita senhas.

Esta documentação e as regras operacionais não confirmam dispensa de autorização para distribuição de prêmios. Participação gratuita, isoladamente, não garante isso. Referência: [Ministério da Fazenda — autorização de distribuição gratuita de prêmios](https://www.gov.br/pt-br/servicos/obter-autorizacao-para-atividades-de-distribuicao-gratuita-de-premios-a-titulo-de-propaganda-ou-de-captacao-de-poupanca-popular).

## Recuperação e sugestões (8/10/2026)
Aplicar migration 0004_recovery.sql antes do deploy. Recuperação por código pessoal de uso único: exibido no cadastro; contas antigas geram com confirmação da senha. Rotação substitui o anterior. Reset mantém saldo/histórico e invalida sessões via trigger. Sem serviço de e-mail.
GET /api/admin/predictions/suggestions?tournament=... fornece sugestões LSLOL v1. O painel preenche apenas o formulário e exige salvar/revisar; nenhuma abertura automática. Modelo em src/odds.js, baseado nas séries encerradas anteriores do mesmo campeonato. Ver LSLOL-TESTE-ABERTURA.md no diretório outputs para teste humano e pendências da abertura.


## Palpites por mapa em showmatches
Em Showmatches, cadastre uma série MD3 ou MD5 e clique em **Criar palpites por mapa**. As equipes são herdadas da série. O mapa 1 usa o horário inicial; informe o horário de cada mapa seguinte antes de abrir suas cotações. Em **Cotações dos palpites**, cada mapa tem seu formulário e fecha antes de começar. Só é possível abrir o próximo após finalizar o anterior. Registre 1 × 0 ou 0 × 1 no mapa; ao atingir as vitórias necessárias, a série finaliza automaticamente com o placar total e os mapas restantes são marcados como não realizados. Mercados não realizados são cancelados com devolução de eventuais TraíraPoints pendentes. Série e mapas são mercados independentes e entram apenas no ranking dos showmatches. Sugestões de mapas usam histórico de mapas, separado das séries. Migração necessária: `0008_map_markets.sql`.


## Cotações por volume
O painel permite ativar **Ajustar pelo volume de TraíraPoints** por mercado. A cotação base revisada é a referência; a cotação atual considera os valores confirmados em cada time, com suavização equivalente a 2.000 pontos virtuais e limite de dez pontos percentuais de deslocamento em relação à probabilidade base normalizada. Esses pontos virtuais não pertencem a nenhuma conta. O cálculo preserva a soma dos inversos das cotações base, com arredondamento a centésimos e limites de 1,01 a 100. Cada palpite congela a cotação aceita. A atualização ocorre atomicamente após o registro do palpite; uma cotação desatualizada é rejeitada sem débito e deve ser escolhida novamente. Palpites anulados não entram no volume. Série e mapas têm volumes próprios. Desativar o modo volta à base; revisar a base mantém o volume acumulado. Migração `0009_volume_odds.sql`.


## Proteção de cadastros
O painel Cotações dos palpites tem **Controle de cadastros**: pause novas contas ou ajuste o limite de 1 a 10 contas por IP (padrão: uma). A origem dos novos cadastros é armazenada como hash para contabilizar o limite, sem ser publicada. Contas antigas não tinham esse registro e não são atribuídas retroativamente a um IP. O bloqueio é verificado atomicamente no banco, inclusive em solicitações simultâneas. Há limite de tentativas por rede e global, além de no máximo 20 contas novas em dez minutos. A pausa preserva login, recuperação, histórico, bilhetes e saldos existentes. IP compartilhado não identifica uma pessoa e pode ser contornado por outra rede; convites individuais ou verificação seriam medidas adicionais. A pausa emergencial permanece ativa após a migração `0010_registration_protection.sql`.

### Cadastro e visualização — 9/10/2026
Todos os novos cadastros começam com 500 TraíraPoints, sem promoção para os primeiros 10. Saldos existentes são preservados. O ranking inicial destaca showmatches quando há mercado aberto ou volume confirmado nessa competição; o seletor permite consultar cada campeonato separadamente. Palpites pendentes já incluem o participante com 500 pontos, sem antecipar lucros. Cadastros pausados continuam bloqueados mesmo com os novos botões visíveis.

### Cash out pré-jogo
Migração `0011_cashout.sql`. Em Meus palpites, o participante confirma o encerramento integral de um bilhete pelo valor mostrado. Oferta = piso(0,95 × mínimo(valor apostado, valor apostado × odd aceita / odd atual)). Teto no valor apostado evita lucro artificial pela manipulação do próprio volume. Só há ofertas positivas em mercados abertos, com equipes inalteradas, mapa disponível e horário futuro. A confirmação verifica usuário, valor e revisão atomicamente. O registro separado preserva odds e retorno originais; o saldo recebe uma vez e o resultado/cancelamento nunca paga novamente. O ranking realiza o prejuízo, sem acerto ou derrota na precisão. Bilhetes em cash out permanecem no volume confirmado e mantêm a escolha original do lado. Cadastros e saldos anteriores não são alterados.

### Bilhete, tema e painel — 9/10/2026
O bilhete abre em diálogo modal ao escolher um time; fechar a janela preserva a seleção e Remover limpa o bilhete. A paleta usa o azul #41D5FF da overlay LSLOL, com painéis escuros. O painel traz tabela de contas e bilhetes, filtros por confronto, usuário completo e situação, e distribuição por time excluindo anulados. O estorno solicitado nesta data anulou 5 bilhetes (1.550 TP), preservando os dois do hazeking. As cotações foram recalculadas apenas com o volume válido restante; bilhetes estornados permanecem no histórico como anulados.

## Cash out de múltiplas (07/11/2026)
Disponível para bilhetes pendentes enquanto todos os jogos pendentes estão abertos e antes do início. Jogos ganhos mantêm sua cotação aceita; anulados saem do cálculo. Oferta = piso de 95% do menor entre retorno efetivo dividido pelo produto das odds atuais pendentes e valor apostado multiplicado pelas odds já ganhas (teto 50x). A confirmação encerra integralmente o bilhete, com registro separado imutável, sem crédito duplicado nem pagamentos posteriores. Ofertas alteradas exigem nova confirmação. Migração 0015_parlay_cashout.sql. Verificado com 69 testes e prévia local sem operar bilhetes de produção.
