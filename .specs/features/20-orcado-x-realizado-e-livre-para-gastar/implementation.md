# Implementação — #20 Orçado × realizado e livre para gastar

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-11 · **Branch:** `feat/20-orcado-x-realizado-e-livre-para-gastar` (nada commitado)
- **Feito:** T01 a T15 (service e rota `GET /budgets/progress`, seed com despesas futuras, service/hook/invalidação no web, funções puras de linhas, resumo, gráfico, mini-histórico e avisos, bloco "Ritmo do mês", tabela, "Pede atenção", celular, dica no formulário, documentação). Quality gate completo verde.
- **Falta:** só a verificação visual, no celular e o gráfico de verdade, que é do dev (CA08, CA22, CA24 e a animação do CA27 na parte manual).
- **Próximo passo:** o dev roda `pnpm db:seed`, confere o roteiro de "Como testar" no navegador e confirma os ⚠️; depois commit.

## O que foi implementado

### Banco

- Sem migration. Seed: `FUTURE_EXPENSES` (`fixtures.ts`) com a internet (R$ 99,90, Moradia) e um presente (R$ 150,00, Outros, sem orçamento) no último dia do mês atual, e aluguel, condomínio e luz (R$ 1.650,00, Moradia) no dia 5 do mês seguinte. Só entram as que caem depois de hoje e ficam fora do cálculo do saldo inicial (`seed.ts`), então o saldo de hoje não muda.

### API

- `modules/budgets/budgets.progress.ts`: `getBudgetProgress(userId, month, day = today())`. Em paralelo, lê as categorias de despesa, os orçamentos dos 6 meses, um `groupBy(['categoryId', 'date'])` das despesas do 1º dos 6 meses até o fim do mês seguinte e os compromissos do mês (`date > day`). Subcategoria soma na principal; valores em módulo.
- `GET /budgets/progress?month=` (`authenticate` → `validate({ query: monthQuerySchema })`) no `budgets.routes.ts`, controller `getBudgetProgressOfMonth`.

### Web

- **Contas (T15, fora da issue, pedido do dev):** `NetWorthChart` com `animate-chart-reveal` e o cartão com `animate-fade-in`; `Sparkline` com hover (mês e saldo do ponto mais próximo, "hoje" no último) e a mesma revelação; `AssetComposition` com hover na faixa ou na legenda (conta, saldo e fatia) e faixas que crescem em sequência. `sparkline.ts` ganhou `sparklinePoints` e `sparklineLabel`.

- `services/budgets.ts`: tipos `BudgetProgress`, `CategoryProgress`, `MonthHistory`, `Commitment` e `getBudgetProgress`; `hooks/useBudgetProgress.ts` (`['budgets', 'progress', month]`, `keepPreviousData`).
- `invalidateTransactionQueries` também invalida `['budgets']`.
- `utils/budget-rows.ts`: cada linha ganha `spent`, `committed`, `remaining`, `percent`, `level` e `history`; `budgetLevel` e `CAUTION_RATIO`.
- `utils/budget-progress.ts` (`buildProgressSummary`, `progressPhase`), `utils/pace-chart.ts` (`buildPaceChart`, `tickStep`, `tickLabel`), `utils/history-bars.ts` (`buildHistoryBars`), `utils/attention-items.ts` (`buildAttentionItems`, `ATTENTION_MESSAGES`).
- Componentes novos: `PaceSection`, `PaceChart`, `BudgetProgressBar`, `HistoryBars`, `AttentionSection`. Alterados: `BudgetsScreen` (três consultas, carregando e erro juntos), `BudgetTable` (colunas novas, sem a linha "Total orçado"), `BudgetList` (restante, barra e detalhe), `BudgetFormDialog` ("já comprometido").
- `globals.css`: utilidade `bg-hatch-stripes`.

## Decisões

| Data       | Decisão                                                                                                                                                                                  | Por quê                                                                                                                                                    | Quem decidiu                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| 2026-12-11 | Livre exatamente zero mostra "Livre para gastar…" com R$ 0,00 e sem valor diário; só o negativo vira "Passou do orçamento em"                                                            | "Passou do orçamento em R$ 0,00" seria falso; o CA06 agrupa zero e negativo, a Dúvida 5 fala só do negativo                                                | dev                           |
| 2026-12-11 | "VAI PASSAR" com um lançamento usa a descrição como está: "Internet de R$ 99,90 vence dia 28…", em vez de "A internet…"                                                                  | Gerar artigo e minúscula a partir de uma descrição livre erraria em muitos casos                                                                           | agente                        |
| 2026-12-11 | Mês anterior acima do orçamento no mini-histórico em `bg-alert/50`, não no `#D9A08A` do artboard                                                                                         | Não há token para esse tom; cor só mora no `globals.css`, e o alerta a 50% sobre o Papel dá praticamente o mesmo                                           | agente                        |
| 2026-12-11 | Datas do gráfico: 1º, 8, 15, 22 e o último dia; no mês atual, a data fixa a até 2 dias de hoje sai e entra "hoje"                                                                        | Evita rótulos colados; o artboard só mostra o caso de hoje = 22                                                                                            | agente                        |
| 2026-12-11 | Legenda do gráfico ganhou "Comprometido" (pontilhado)                                                                                                                                    | A linha nova precisa de legenda                                                                                                                            | agente                        |
| 2026-12-11 | Valor por dia arredondado para baixo (centavos) e exibido sem centavos; distância do ritmo com centavos no desktop e sem no celular                                                      | Como os artboards ("R$ 31 por dia", "R$ 899,07" × "R$ 899")                                                                                                | agente                        |
| 2026-12-11 | "VAI PASSAR" sem gasto diz "Lazer ainda não teve gasto." e, com gasto abaixo de 1%, "já usou menos de 1%", em vez de "já usou 0%"                                                        | "Já usou 0%" apareceu na tela num mês sem gasto e não informa nada                                                                                         | dev (apontou), agente (texto) |
| 2026-12-11 | Área do gasto acumulado em `fill-ink/10`, mais escura que os 6% do artboard                                                                                                              | Pedido do dev: a sombra estava clara demais na tela                                                                                                        | dev                           |
| 2026-12-11 | Hover nos gráficos no padrão do `NetWorthChart` (dia mais próximo, cartão ao lado da linha, toque no celular) e animação de entrada por `clip-path` e `scale`, todas com `motion-reduce` | Pedido do dev; o padrão do tooltip já existia em Contas. `clip-path` em vez de `stroke-dashoffset` porque as linhas usam `non-scaling-stroke` e tracejados | dev (pedido), agente (forma)  |
| 2026-12-11 | Na legenda da composição, só a amostra de cor esmaece; o texto fica inteiro                                                                                                              | Texto a 40% de opacidade ficaria abaixo de 4,5:1 (regra de contraste do `frontend.md`)                                                                     | agente                        |
| 2026-12-11 | `chart-reveal` termina em `inset(-10%)`, não `inset(0)`                                                                                                                                  | Com `inset(0)` o recorte ficaria ativo e cortaria as pontas arredondadas da mini-linha, que vazam do SVG (`overflow-visible`)                              | agente                        |
| 2026-12-11 | Área do gasto acumulado volta a `fill-ink/6`, como o artboard; desfaz os 10%                                                                                                             | Pedido do dev: mesmo tom do gráfico de patrimônio de Contas (5%)                                                                                           | dev                           |

## Tentado e descartado

- Um helper que recalculava a soma do comprometido para achar o início do degrau — trocado por guardar o total gasto antes dos degraus.

## Pegadinhas

- **O web usa o `today` da resposta**, nunca o `today()` local, em fases, ideal, dias que faltam e marcador.
- **Despesa do mês seguinte** só entra em `nextMonthCommitted` (RN13); o `groupBy` vai até o fim do mês seguinte só por causa dela.
- **Seed:** os testes que comparam com as telas olham só as transações até hoje (`rows`); as futuras ficam em `future`. Bancos locais antigos não têm despesas futuras: rode `pnpm db:seed`.
- **jsdom arredonda `style.width`** para 4 casas: compare com `parseFloat(...)` e `toBeCloseTo`.
- **NBSP no `formatBRL`:** nos testes, troque ` ` por espaço antes de comparar texto.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
|      | nada                 |      |            |                          |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                      |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CA01 | ✅                | `budgets.progress.spec.ts` (subcategoria na principal, gasto × comprometido) · `budgets.routes.spec.ts` · `BudgetsScreen.spec.tsx` (tabela)                                    |
| CA02 | ✅                | `budgets.progress.spec.ts` ("passa a despesa de comprometido para gasto quando a data chega")                                                                                  |
| CA03 | ✅                | `budgets.progress.spec.ts` (receita e transferência fora de tudo)                                                                                                              |
| CA04 | ✅                | `budget-progress.spec.ts` · `BudgetsScreen.spec.tsx` ("com livre positivo…")                                                                                                   |
| CA05 | ✅                | `budget-progress.spec.ts` (acima e abaixo) · `BudgetsScreen.spec.tsx` (frase em alerta)                                                                                        |
| CA06 | ✅                | `budget-progress.spec.ts` (zero sem valor diário) · `BudgetsScreen.spec.tsx` ("Passou do orçamento em", valor em alerta; zero com "Livre para gastar" e sem valor diário)      |
| CA07 | ✅                | `BudgetsScreen.spec.tsx` (4 cartões no atual; sem "Ideal" no passado e no futuro)                                                                                              |
| CA08 | ⚠️ parte manual   | `pace-chart.spec.ts` (pontos, degraus, ideal, limite, hoje, eixo, datas); o desenho fica para o navegador                                                                      |
| CA09 | ✅ / ⚠️ visual    | `BudgetsScreen.spec.tsx` (barra com gasto, hachura e hoje; colunas)                                                                                                            |
| CA10 | ✅                | `budget-rows.spec.ts` (bordas 89,9/90/100/100,1%) · `BudgetsScreen.spec.tsx` (cores do restante)                                                                               |
| CA11 | ✅                | `budgets.progress.spec.ts` (histórico com o orçamento de cada mês) · `history-bars.spec.ts` · `BudgetsScreen.spec.tsx`                                                         |
| CA12 | ✅                | `BudgetsScreen.spec.tsx` (Lazer: gasto, comprometido, "—", "Definir orçamento") · `budget-progress.spec.ts` (fora do livre)                                                    |
| CA13 | ✅                | `attention-items.spec.ts` · `BudgetsScreen.spec.tsx`                                                                                                                           |
| CA14 | ✅                | `attention-items.spec.ts` (sem orçamento, próximo mês) · `BudgetsScreen.spec.tsx`                                                                                              |
| CA15 | ✅                | `BudgetsScreen.spec.tsx` ("Nada pede atenção em novembro.")                                                                                                                    |
| CA16 | ✅                | `budgets.progress.spec.ts` (mês futuro) · `BudgetsScreen.spec.tsx` ("Livre para gastar em janeiro")                                                                            |
| CA17 | ✅                | `budgets.progress.spec.ts` (só em `nextMonthCommitted`) · `attention-items.spec.ts`                                                                                            |
| CA18 | ✅                | `budgets.progress.spec.ts` (mês passado) · `BudgetsScreen.spec.tsx` ("Sobrou em novembro")                                                                                     |
| CA19 | ✅                | `BudgetsScreen.spec.tsx` ("já comprometido" no formulário)                                                                                                                     |
| CA20 | ✅                | `isolation.spec.ts` (acompanhamento de cada um) · `budgets.progress.spec.ts`                                                                                                   |
| CA21 | ✅                | `seed.spec.ts` ("despesas futuras", saldo de hoje igual)                                                                                                                       |
| CA22 | ✅ / ⚠️ visual    | `BudgetsScreen.spec.tsx` (celular: livre, cartões, lista, "Pede atenção"); conferir no aparelho                                                                                |
| CA23 | ✅                | `BudgetsScreen.spec.tsx` (erro em orçamentos e no acompanhamento, "Tentar de novo")                                                                                            |
| CA24 | ⚠️ não verificado | manual (dev)                                                                                                                                                                   |
| CA25 | ✅                | validações abaixo                                                                                                                                                              |
| CA26 | ✅                | `PaceChart.spec.tsx` (dia, gasto, comprometido, ideal, toque e saída) · `HistoryBars.spec.tsx` (mês, orçamento, sem orçamento) · `pace-chart.spec.ts` (`points`, `nearestDay`) |
| CA27 | ⚠️ parte manual   | `PaceChart.spec.tsx` (classes de animação e `motion-reduce`); o movimento em si só no navegador                                                                                |

## Validações

| Data       | Comando             | Resultado                                                                             |
| ---------- | ------------------- | ------------------------------------------------------------------------------------- |
| 2026-12-11 | `pnpm lint`         | ok                                                                                    |
| 2026-12-11 | `pnpm format:check` | ok                                                                                    |
| 2026-12-11 | `pnpm typecheck`    | ok (4 pacotes)                                                                        |
| 2026-12-11 | `pnpm test:cov`     | ok — shared 396, database 39, web 659, api 455 testes (depois do hover e da animação) |
| 2026-12-11 | `pnpm build`        | ok                                                                                    |

## Divergências do design

- `Orcamentos.dc.html` — 4º cartão "Comprometido"; "+ R$ X comprometido" na célula Gasto; hachura na barra; "Comprometido" na legenda (Dúvida 1).
- `Orcamentos.dc.html` — sem a linha "Total orçado" da T19 (o total é o cartão Orçado); sem a frase do maior gasto (Dúvida 8); sem o aviso de cobrança recorrente; sem "Sugestão para dezembro" (T33): "Pede atenção" ocupa a largura toda.
- `Orcamentos.dc.html` — etiqueta "VAI PASSAR" no lugar de "97%" quando o comprometido estoura (Dúvida 9); a frase traz "Cerca de R$ X por dia." também no desktop.
- `Orcamentos.dc.html` — mês anterior acima do orçamento em `bg-alert/50` (ver Decisões).
- `MobileOrcamentos.dc.html` — "restam"/"passou" descontam o comprometido (RN08); detalhe com " · + R$ X comprometido"; "Pede atenção" abaixo da lista (Dúvida 12); sem "Sugestão".

## Como testar

1. `pnpm db:up`, `pnpm db:seed` e `pnpm dev`; entre com o usuário do seed e abra Orçamentos.
2. Mês atual: "Livre para gastar até <último dia>" (ou "Passou do orçamento em", em vermelho), "Cerca de R$ X por dia." e a distância do ritmo; cartões Orçado, Gasto, Comprometido (R$ 99,90 da internet) e Ideal até hoje; gráfico com o gasto acumulado, o degrau pontilhado no último dia, o ritmo ideal tracejado, o limite vermelho e a linha de hoje.
3. Tabela: Moradia com "+ R$ 99,90 comprometido", hachura depois do gasto e o marcador de hoje; Outros com gasto, "—" e "Definir orçamento"; 6 meses com barrinhas.
4. "Pede atenção": "VAI PASSAR" para Moradia, "SEM ORÇAMENTO" para Outros (presente), "PRÓXIMO MÊS" com R$ 1.650,00 e o lembrete de excluir.
5. Avance para o mês seguinte: tudo comprometido, convite para definir o orçamento; volte dois meses: "Sobrou em…" ou "Passou do orçamento em…", sem hoje.
6. "Editar orçamento": "já comprometido: R$ 99,90" sob Moradia.
7. Lance uma despesa de hoje: o gasto e o livre mudam sem recarregar. Lance uma para depois de amanhã: entra no comprometido.
8. Celular (até 767px): livre, gráfico compacto, cartões Orçado/Gasto/Usado, lista com barra e detalhe, "Pede atenção" abaixo.
9. Passe o mouse no gráfico de ritmo: linha tracejada, ponto e cartão com o dia, "Gasto" (ou "Com o comprometido" depois de hoje) e "Ritmo ideal"; nos 6 meses, o cartão com o mês e "R$ X de R$ Y", e os outros meses esmaecem. No celular, toque no gráfico.
10. Recarregue e troque de mês: o gráfico se desenha da esquerda para a direita e as barras crescem. Com "reduzir movimento" ligado no sistema, tudo aparece pronto.
11. Contas: o gráfico de patrimônio se desenha ao abrir; passe o mouse na mini-linha de uma conta (mês e saldo, "hoje" no último ponto) e na barra de composição ou na legenda (conta, saldo e %; as outras faixas esmaecem). As faixas crescem ao abrir.
12. Teclado: Tab percorre só botões ("Definir orçamento", topbar); gráfico e barras não recebem foco.

## Para os guidelines

- Gasto × comprometido e o `today` vindo da API: registrado no `frontend.md` (2026-12-11).
