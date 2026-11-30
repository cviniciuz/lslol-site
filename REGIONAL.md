# LSLOL Regional Ceará 2026 — central v1.3

Página pública: `/campeonato?id=regional-ceara-2026`.

O campeonato usa a fase regular em MD1 e playoffs de eliminação dupla em MD5. A final é única, sem reset. As dez séries decisivas têm datas publicadas; os horários ficam a divulgar até confirmação da organização.

No painel, selecione Regional Ceará e abra **Equipes inscritas**. Marque somente inscrições homologadas. O cadastro de equipes continua compartilhado com a liga, mas isso não inscreve um time automaticamente no Regional.

Após confirmar de 6 a 8 equipes, **Gerar confrontos da fase regular** cria o turno único, sem datas ou resultados inventados. Defina datas e horários em **Partidas e placares** e salve para publicar. O gerador não recria confrontos já existentes. A classificação considera somente partidas regulares finalizadas e ajustes administrativos de pontos.

Empates não resolvidos ficam sinalizados. A organização homologa os seeds, os tie-breaks, a escolha do adversário pelo primeiro colocado e os avanços das duas chaves, selecionando as equipes nos confrontos correspondentes.

Em **Campeonato**, edite inscrição, regulamento, prazo em Brasília, taxa e redes específicas do Regional. O botão de inscrição encerra ao fim do minuto indicado no prazo. Ao alterar taxa ou limite, confira também os textos da premiação e do regulamento.

A configuração de referência está em `scripts/regional-config.mjs`. Não rode uma carga inicial ou um seed em produção para aplicar atualizações: preserve o estado atual e atualize somente o campeonato, com revisão protegida. Contas, saldos, palpites, showmatches e resultados de outras competições permanecem no banco existente.

Validação: `npm test`. O arquivo `tests/regional.test.js` cobre geração para 6/7/8 equipes, classificação, empates, encerramento em Brasília e validação de participantes/formato.

A classificação pública segue a apresentação de liga: logos, vitórias, derrotas, pontos, forma nos últimos cinco jogos e próximo adversário da fase regular. Só resultados regulares finalizados entram na tabela. Não há rebaixamento no Regional; a marcação identifica a zona provisória do Top 6 e respeita empates não resolvidos no corte.

Antes dos playoffs, a tabela é o foco na página inicial e o chaveamento do Regional não é exibido. Na data do primeiro confronto de playoffs, à meia-noite de Brasília (21/11 no calendário v1.3), o chaveamento entra automaticamente e recebe destaque. A classificação regular continua disponível na central. A data acompanha o calendário de confrontos salvo no painel; a página aberta reavalia a fase a cada minuto.

A página inicial agora é dedicada ao Regional Ceará: capa e emblema próprios, inscrição e regulamento, formato, classificação, equipes homologadas, calendário exclusivo, participação e FAQ. Os destaques só aparecem quando vinculados ao Regional. O histórico e os parceiros da liga ficam em seções secundárias. O painel e a entrada `/campeonato` também abrem no Regional por padrão. Os endereços explícitos das competições anteriores e seus dados permanecem disponíveis.

O cenário da capa foi criado com ImageGen e integrado em `regional-cinematic.css` e `regional-motion.js`. O emblema original continua separado do fundo. A cena usa versões WebP para desktop e celular, movimento de câmera lento, névoa, luz, partículas e parallax discreto para ponteiros precisos. A animação pode ser pausada, respeita movimento reduzido e suspende os loops fora da tela ou com a aba oculta. O tratamento também é aplicado à central do Regional.
