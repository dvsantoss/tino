# Spec — #24 Calendário de gastos

> O quê e por quê. Rotas, consultas, componentes, biblioteca e formato dos dados ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/24
- **Milestone:** M6 · Dashboard
- **Status:** Implementada
- **Design:** `Main.dc.html` (widget "Gastos por dia", na área de widgets, entre "Orçamento × realizado" e "Próximas contas": título com "Média R$ 196" à direita; cabeçalho "dom … sáb" em mono 12px; grade de 7 colunas com 4px de espaço e células de 40px com o número do dia em mono 12px no canto; dias com gasto em 4 tons de tinta, dia sem gasto em Papel com borda clara, dias futuros com borda tracejada; rodapé "Pico: 05/11 · aluguel" e a legenda "menos ■■■■■ mais") e `MobileDashboard.dc.html` (seção "Gastos por dia" depois de "Gastos por categoria": "média R$ 196", cabeçalho "D S T Q Q S S" em 11px, a mesma grade, **sem pico e sem legenda**). No artboard, o tooltip é o `title` da célula ("05/11 · R$ 1.650,00", "23/11 · ainda vai chegar"). Nenhum artboard mostra estado vazio, carregando, erro nem o resultado do clique.

## Objetivo

A Visão geral passa a mostrar o mês do período como um calendário, em que cada dia fica mais escuro quanto mais se gastou nele, com a média diária e o dia de pico. Passar o ponteiro num dia mostra o valor; clicar abre o extrato daquele dia, para ver o que foi gasto.

## Contexto

A T21 montou a casca da Visão geral (período, sempre um mês, e contas na URL), a T22 o gráfico do hero e a T23 o primeiro widget da área abaixo da faixa ("Gastos por categoria"), que já recebe os próximos widgets. O extrato aceita um período de um dia só, tipo e contas na URL. A Orçamentos (T20) já separa **gasto** (despesa até hoje) de **comprometido** (despesa com data futura). A issue pede as somas no servidor, nunca no cliente, e deixa a biblioteca de gráficos "a definir" (decisão do plano).

## Escopo

**Inclui:**

- Widget "Gastos por dia" no desktop e no celular: título, média diária, cabeçalho dos dias da semana, grade do mês (domingo a sábado), pico e legenda de intensidade (Dúvida 6).
- Intensidade de cada dia pelo gasto dele, em 4 tons mais o "sem gasto" (Dúvida 2).
- Dias futuros com borda tracejada, sem intensidade (Dúvida 4).
- Tooltip com o valor do dia e clique que abre o extrato daquele dia (Dúvidas 7 e 8).
- O widget segue o período e o filtro de contas da Visão geral.
- Estados carregando, erro e vazio do widget.

**Não inclui:**

- Visão anual (fora de escopo na issue).
- Navegar entre meses dentro do widget: o mês é o do período da tela.
- Os demais widgets da área (Sankey, saldo por conta, últimas transações, "Orçamento × realizado", "Próximas contas").
- Receitas no calendário.

## Regras de negócio

| RN   | Resumo                                      | Como a feature atende                                                                                                                             |
| ---- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                    | Só despesas e contas do usuário atual; conta de outro usuário no filtro é ignorada, como na T21                                                   |
| RN02 | **Transferência não é receita nem despesa** | Fica fora do valor dos dias, da média e do pico                                                                                                   |
| RN03 | **Só despesas**                             | Receitas não entram                                                                                                                               |
| RN04 | **Segue período e contas**                  | O mês é o do período; com contas escolhidas, só elas; sem filtro, despesas de contas arquivadas entram, como na faixa e no extrato                |
| RN05 | **Dia passado × dia futuro**                | Hoje e os dias anteriores são passados e ganham intensidade; os dias depois de hoje são futuros, com borda tracejada e sem intensidade (Dúvida 4) |
| RN06 | **Intensidade relativa ao próprio mês**     | Os tons vêm da distribuição dos gastos do mês, não de valores fixos; o dia de maior gasto fica no tom mais escuro (Dúvida 2)                      |
| RN07 | **Média diária = gasto ÷ dias passados**    | Soma do gasto dos dias passados dividida pelo número de dias passados do mês, contando os dias sem gasto (Dúvida 3)                               |
| RN08 | **Pico é o dia passado de maior gasto**     | Empate fica com o dia mais cedo; mostra a data e a descrição da maior despesa do dia (Dúvida 5)                                                   |
| RN09 | **Semana começa no domingo**                | A primeira linha começa no domingo da semana do dia 1º; o mês ocupa de 4 a 6 linhas, só as necessárias                                            |
| RN10 | **Dinheiro é centavo inteiro**              | Somas em centavos; `R$ 1.234,56` só na exibição; a média aparece sem centavos ("R$ 196"), como no artboard                                        |
| RN11 | **"Hoje" é o de `America/Sao_Paulo`**       | O mesmo "hoje" da API separa passado e futuro, como na Orçamentos                                                                                 |

## Critérios de aceite

Exemplo (artboard, novembro 2026, hoje 22/11, todas as contas): gasto de R$ 4.312,40 em 22 dias passados, média R$ 196; maior dia 05/11 (aluguel, R$ 1.650,00); 08/11 e 15/11 sem gasto; 23/11 a 30/11 futuros.

| CA   | Dado / Quando / Então                                                                                                                                                                                       | Verificação                                                   |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| CA01 | Dado o desktop, então vejo o widget "Gastos por dia" com "Média R$ 196", o cabeçalho "dom … sáb", a grade do mês com o número de cada dia, "Pico: 05/11 · aluguel" e a legenda "menos … mais" com os 5 tons | teste do componente · manual (artboard)                       |
| CA02 | Dado o celular (390px), então vejo a seção com "média R$ 196", o cabeçalho "D S T Q Q S S" e a grade, sem rolagem horizontal, com pico e legenda conforme a Dúvida 6                                        | teste do componente · manual (mobile)                         |
| CA03 | Dado um mês, então o dia 1º cai na coluna do dia da semana dele, as células antes e depois do mês ficam vazias e a grade tem só as linhas necessárias (novembro 2026: 5 linhas, começando no domingo)       | teste do util                                                 |
| CA04 | Dados os gastos dos dias passados, então cada dia ganha um dos 5 tons (sem gasto e 4 de intensidade) pela regra da Dúvida 2, o dia de maior gasto fica no mais escuro e o número dele fica claro sobre ele  | teste do util · teste do componente                           |
| CA05 | Dados os dias depois de hoje, então eles aparecem com borda tracejada e sem tom, mesmo com despesa lançada para eles (Dúvida 4)                                                                             | teste do util · teste do componente                           |
| CA06 | Dado o mês atual, então a média é o gasto até hoje dividido pelos dias até hoje; num mês passado, pelos dias do mês; num mês futuro, a média não aparece (Dúvida 3)                                         | teste do util · teste do componente                           |
| CA07 | Dado o pico, então ele mostra a data do dia passado de maior gasto e a descrição da maior despesa desse dia; empate fica com o dia mais cedo; sem gasto no mês, o pico não aparece (Dúvida 5)               | teste de rota · teste do util                                 |
| CA08 | Dado o valor de cada dia, então ele é a soma das despesas do dia nas contas do filtro, com transferências e receitas fora e subcategorias dentro                                                            | teste de rota                                                 |
| CA09 | Dado o seletor de período ou o filtro de contas, quando escolho outro mês ou outras contas, então o calendário passa a mostrar esse mês e essas contas                                                      | teste de rota · teste do componente                           |
| CA10 | Dado o desktop, quando passo o ponteiro ou levo o foco a um dia, então vejo o tooltip com a data e o valor ("05/11 · R$ 1.650,00"), ou o texto da Dúvida 7 para dia sem gasto e dia futuro                  | teste do componente · manual                                  |
| CA11 | Dado um dia com despesa, quando clico (ou toco) nele, então abro o extrato daquele dia, só com despesas e com as contas do filtro; o voltar do navegador traz a Visão geral de volta (Dúvida 8)             | teste do util · teste do componente · manual                  |
| CA12 | Dado um mês com transações, mas sem despesas, então o widget mostra a grade toda em "sem gasto" e "Nenhuma despesa em novembro." no lugar do pico (Dúvida 9)                                                | teste do componente                                           |
| CA13 | Dado o estado vazio da T21 (sem contas, ou nenhuma transação), então o widget não aparece (Dúvida 9)                                                                                                        | teste do componente                                           |
| CA14 | Dado que o widget carrega ou falha, então o espaço dele mostra carregando ou erro (com "Tentar de novo"), sem travar o resto da tela                                                                        | teste do componente                                           |
| CA15 | Dada a tela aberta, quando lanço, edito ou excluo uma transação, então o calendário se atualiza sem recarregar a página                                                                                     | teste do componente · manual                                  |
| CA16 | Dado um leitor de tela, então cada dia é lido com a data por extenso e o valor ("5 de novembro, R$ 1.650,00"; "23 de novembro, ainda vai chegar") e os dias com despesa são links; a legenda é decorativa   | teste do componente                                           |
| CA17 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa                                                                                 | `pnpm lint` · `format:check` · `typecheck` · `test` · `build` |

## Comportamento

- **Fluxo:** abre a Visão geral → o calendário mostra o mês do período, com as contas do filtro → passa o ponteiro num dia → vê o valor → clica → extrato daquele dia → volta.
- **Dados de quem:** só despesas e contas do usuário atual.
- **O que aparece:**
  - **Desktop:** cabeçalho com "Gastos por dia" (17px) e "Média R$ 196" (13px, Cinza de apoio); "dom seg ter qua qui sex sáb" em mono 12px; grade de 7 colunas, 4px de espaço, células de 40px com o número em mono 12px no canto superior esquerdo; rodapé em mono 12px com o pico à esquerda e a legenda à direita (quadrados de 12px com borda clara).
  - **Celular:** "Gastos por dia" e "média R$ 196" (minúsculo, como no artboard); "D S T Q Q S S" em 11px centralizado; células de 40px com número em 11px.
  - **Tons:** "sem gasto" é Papel com borda clara; os 4 tons são a tinta em transparências crescentes, como no artboard; no mais escuro o número fica em Papel. Dia futuro: Papel, borda tracejada, número em Cinza de apoio.
  - **Lugar:** desktop, na área de widgets, logo depois de "Gastos por categoria" (dividindo a linha com ele enquanto "Orçamento × realizado" não existe); celular, depois de "Gastos por categoria".
- **Estados do widget:** carregando · erro · vazio do mês (Dúvida 9) · sucesso. Ao trocar período ou contas, o conteúdo anterior pode ficar até chegarem os dados novos, como no resto da tela.
- **Mensagens:** "Gastos por dia", "Média R$ N" / "média R$ N", "Pico: DD/MM · <descrição>", "menos", "mais", "Nenhuma despesa em <mês>.", os textos do tooltip (Dúvida 7); as de carregando e erro ("Não foi possível carregar os gastos por dia.", "Tentar de novo") ficam no plano.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Bloqueia? | Resposta (quem, quando)           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Título.** A issue chama de "Calendário de gastos" e os artboards, de "Gastos por dia". Sugestão: **"Gastos por dia"**, como no design.                                                                                                                                                                                                                                                                                                                                                                                                          | não       | Sugestão aceita (dev, 2026-12-13) |
| 2   | **Como calcular a intensidade.** O artboard usa faixas fixas (até R$ 60, R$ 130, R$ 260), que são dado de exemplo. A issue diz "proporcional ao gasto", mas, proporcional ao maior dia, o aluguel (R$ 1.650) deixaria quase todo o mês no tom mais claro. Sugestão: **4 faixas pelos quartis dos dias passados com gasto** (cada tom fica com cerca de 1/4 desses dias; o maior dia sempre no mais escuro), que resiste a um dia fora da curva e sempre mostra contraste. Alternativas: proporcional ao maior dia (linear) ou escala logarítmica. | sim       | Sugestão aceita (dev, 2026-12-13) |
| 3   | **Média diária.** No artboard, R$ 196 = R$ 4.312,40 ÷ 22 dias (gasto até hoje ÷ dias até hoje, contando os dias sem gasto). Sugestão: **mês atual, gasto até hoje ÷ dias até hoje; mês passado, gasto ÷ dias do mês; mês futuro, sem média**. Alternativa: dividir só pelos dias que tiveram gasto (a média sobe e esconde os dias sem gasto).                                                                                                                                                                                                    | sim       | Sugestão aceita (dev, 2026-12-13) |
| 4   | **Despesa com data futura.** A issue pede borda tracejada nos dias futuros, e a T20 trata despesa futura como comprometido, não gasto. Sugestão: **dia futuro sem tom, fora da média e do pico**, mas com o valor lançado no tooltip e o clique para o extrato (Dúvidas 7 e 8). Alternativa: pintar o dia futuro pelo valor lançado (mistura gasto com previsão).                                                                                                                                                                                 | sim       | Sugestão aceita (dev, 2026-12-13) |
| 5   | **O que o pico mostra.** O artboard mostra "Pico: 05/11 · aluguel" (data e a descrição da maior despesa do dia). Sugestão: **data e a descrição da maior despesa do dia**, como está (empate de dias fica com o mais cedo; empate de despesas no dia, com a lançada primeiro). Alternativa: data e valor do dia ("Pico: 05/11 · R$ 1.650,00").                                                                                                                                                                                                    | não       | Sugestão aceita (dev, 2026-12-13) |
| 6   | **Pico e legenda no celular.** O artboard mobile não tem pico nem legenda, mas a issue pede os dois, sem distinguir tela. Sugestão: **mostrar os dois também no celular**, na mesma linha do desktop (quebra em duas linhas se não couber). Alternativa: seguir o artboard (só a grade).                                                                                                                                                                                                                                                          | não       | Sugestão aceita (dev, 2026-12-13) |
| 7   | **Texto do tooltip.** Sugestão: **dia com gasto "05/11 · R$ 1.650,00"; dia passado sem gasto "08/11 · sem gastos"; dia futuro "23/11 · ainda vai chegar"** (artboard), ou "23/11 · R$ 99,90 previsto" se houver despesa lançada. No celular não há ponteiro: o toque vai direto ao extrato e o valor fica no nome acessível. Alternativa: sem tooltip no dia futuro.                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-12-13) |
| 8   | **O que o clique abre.** Sugestão: **extrato do dia (de = até = a data), só com despesas e com as contas do filtro**, para somar o mesmo valor da célula, como o "Ver tudo" da T23; **só dias com despesa (passados ou futuros) são clicáveis**, para não levar a um extrato vazio. Alternativa: todos os dias clicáveis, sem filtro de tipo.                                                                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-12-13) |
| 9   | **Estados vazios.** Sugestão, como na T23: no estado vazio da T21 (sem contas, ou nenhuma transação) **o widget não aparece**; num mês com transações mas sem despesas, ele aparece com a grade em "sem gasto", média R$ 0 (se houver dias passados) e "Nenhuma despesa em novembro." no lugar do pico.                                                                                                                                                                                                                                           | não       | Sugestão aceita (dev, 2026-12-13) |
