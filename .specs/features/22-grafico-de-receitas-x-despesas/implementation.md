# Implementação — #22 Gráfico de receitas × despesas (12 meses)

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `feat/22-grafico-de-receitas-x-despesas` (nada commitado)
- **Feito:** T01 a T07 (rota `GET /dashboard/trends`, funções puras, service, hook, tipo de gráfico na URL, invalidação por categoria, moldura do gráfico, seletor, Receitas × despesas, Saldo, Por categoria, tooltip, tabela para leitor de tela, estados). Quality gate completo verde.
- **Falta:** a verificação visual no desktop e no celular, que é do dev (CAs marcados ⚠️). A atualização do `CLAUDE.md` e do `frontend.md` está proposta em "Para os guidelines" e aguarda aprovação.
- **Próximo passo:** o dev confere o roteiro de "Como testar" no navegador e confirma os ⚠️; aprova o texto dos documentos; depois, commit.

## O que foi implementado

### Banco

- Nada. Sem migration e sem mudança no seed (ele já tem 12 meses de receitas e despesas em várias categorias).

### API

- **`GET /dashboard/trends?month=&accounts=`** (`dashboard.trends.ts`), autenticada, com o mesmo `overviewQuerySchema` da `/dashboard/overview`. Devolve `months` (sempre 12, do mais antigo ao da tela, com `income`, `expense` e `balance`), `categories` (principais de despesa com valor na janela) e `expenses` (despesa por mês e categoria principal, sem linhas zeradas).
- **`dashboard.overview.ts`** passou a exportar `resolveOverviewAccounts` (escolha das contas, extraída de dentro do `getDashboardOverview`), `balanceAt` e `monthlyFlows`, este com o parâmetro `previousMonths` (o overview passa 6, o trends passa 11). A resposta da `/dashboard/overview` não mudou, e os specs dela passam sem alteração.
- Saldo por mês: até 12 `aggregate` em paralelo, como o `getNetWorthHistory`; mês que começa depois de hoje fica `null`.
- Por categoria: `groupBy` por `categoryId` e `date`, com as categorias de despesa do usuário; subcategoria vira a principal (`parentId ?? id`) no código.

### Web

- `@repo/shared`: `monthWindowEnd(selecionado, atual, tamanho)` (`periods.ts`), o fim da janela de meses, usado pela API e pelo celular.
- `services/dashboard.ts`: `DashboardTrends` e `getDashboardTrends`. `hooks/useTrends.ts`: chave `['dashboard', 'trends', mês, contas]`, com `keepPreviousData`.
- `useOverviewFilters` devolve `chart` e `setChart` (`router.replace`); `setFilters` preserva o tipo. `serializeOverviewFilters` ganhou o terceiro parâmetro `chart`.
- `useCategoryMutations`: editar e excluir categoria invalidam também `['dashboard']`.
- Funções puras em `domains/dashboard/utils`: `trend-chart-type` (tipos, rótulos, `?grafico=`), `trend-scale` (escala, `axisLabel`, `toPercent`), `trend-months` (12 ou 6 meses, rótulos, `columnAt`), `category-stacks` (top 5 + "Outras"), `balance-line` (pontos e caminhos da linha) e `trend-view` (junta tudo para o tipo escolhido).
- Componentes: `OverviewHero` (layout do hero), `TrendChartSelector`, `TrendLegend`, `TrendChart` (estados e conteúdo do tooltip por tipo), `TrendChartFrame` (eixo, grade, colunas, destaque, rótulos e ponteiro), `IncomeExpenseBars`, `BalanceLineChart`, `CategoryStackedBars`, `TrendTooltip` e `TrendTable` (`sr-only`).
- `BalanceHero` perdeu o espaçamento de seção no desktop (passou para o `OverviewHero`); no celular continua igual.
- `globals.css`: utilidade `bg-hatch-lines` (linhas finas a 135° com `var(--color-hatch)`), a hachura das barras de despesa do artboard.

## Decisões

| Data       | Decisão                                                                             | Por quê                                                                                                                     | Quem decidiu                  |
| ---------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| 2026-12-13 | "Saldo" e "Por categoria" entram nesta feature                                      | Pedido do dev, no lugar do seletor só com o primeiro tipo                                                                   | dev                           |
| 2026-12-13 | Clicar na barra vira a issue #74 (T51)                                              | Fora do escopo da T22                                                                                                       | dev                           |
| 2026-12-13 | Uma rota com as três séries                                                         | Trocar o tipo não busca de novo; a resposta é pequena                                                                       | plano aprovado                |
| 2026-12-13 | Reaproveitar as funções do overview na rota nova                                    | O mês destacado bate com a faixa e com o hero por construção (RN05)                                                         | plano aprovado                |
| 2026-12-13 | Sem biblioteca de gráficos                                                          | Mesmo padrão do `NetWorthChart` e do `PaceChart`; cores e hachura pelos tokens; o ECharts fica para T24/T25, se precisarem  | plano aprovado                |
| 2026-12-13 | "Top 5 + Outras" no web                                                             | Depende da janela visível (12 ou 6 meses)                                                                                   | plano aprovado                |
| 2026-12-13 | `trend-view.ts` e `columnAt` além do plano                                          | Juntar meses, escala e pilhas num lugar só testável; coluna sob o ponteiro (o `nearestPointIndex` é para pontos nas pontas) | Claude, dentro do plano       |
| 2026-12-13 | Janela fixa nos 12 meses até o mês atual, com o mês escolhido marcado no lugar dele | Pedido do dev, no lugar de a janela terminar no mês escolhido                                                               | dev                           |
| 2026-12-13 | Mês fora da janela faz a janela andar o mínimo (`monthWindowEnd` em `@repo/shared`) | Para o mês escolhido nunca ficar invisível; a mesma regra na API e no celular                                               | Claude (a confirmar pelo dev) |
| 2026-12-13 | Guia tracejada no mês apontado e ponto maior no "Saldo"                             | Pedido do dev de "alguma listra" para saber qual mês se está vendo; mesmo padrão do patrimônio de Contas                    | dev pediu; forma a confirmar  |
| 2026-12-13 | Tooltip do "Por categoria" lista as séries (top 5 + "Outras"), não cada categoria   | Mesmas cores da legenda e da barra                                                                                          | Claude (a confirmar pelo dev) |

## Tentado e descartado

- Pontos do "Saldo" como `<circle>` no SVG — o `preserveAspectRatio="none"` estica o círculo; viraram `div` posicionados por porcentagem.

## Pegadinhas

- **O banco precisa estar de pé para os testes da API** (`pnpm db:up`). Nesta sessão o contêiner `tino-db-1` estava parado e todos os testes de API falharam com "Can't reach database server"; depois de subir, passaram.
- **Sem filtro, receitas e despesas incluem conta arquivada; o saldo nunca inclui.** É a regra da T21, e o gráfico a herda por usar as mesmas funções.
- **jsdom não mede elementos:** os testes do ponteiro trocam o `getBoundingClientRect` da área do gráfico, como os do `NetWorthChart`.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                   | Onde                       | Severidade | O que estava sendo feito |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---------- | ------------------------ |
| 2026-12-13 | O `CLAUDE.md` e o `frontend.md` ainda não citam a T21 (rota `/dashboard/overview` e a Visão geral); o texto proposto aguarda aprovação | `CLAUDE.md`, `frontend.md` | baixa      | Fechamento (T08)         |

## Critérios de aceite

| CA   | Situação       | Evidência                                                                                                                                                                         |
| ---- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅ (⚠️ visual) | `OverviewScreen.spec.tsx` (três botões, "Receitas × despesas" escolhido); comparação com o artboard é manual                                                                      |
| CA02 | ✅             | `OverviewScreen.spec.tsx` (`replace` com `?grafico=saldo`, tipo lido da URL), `trend-chart-type.spec.ts`, `overview-filters.spec.ts`                                              |
| CA03 | ✅ (⚠️ visual) | `TrendChart.spec.tsx` (coluna com `bg-surface`, "nov 26", guia ao apontar, ponto maior no "Saldo"), `trend-months.spec.ts`                                                        |
| CA04 | ✅             | `dashboard.trends.spec.ts` (janela até o mês atual, mês da tela no lugar dele, janela que anda para mês de fora), `periods.spec.ts`, `trend-months.spec.ts`, `trend-view.spec.ts` |
| CA05 | ✅             | `dashboard.trends.spec.ts` (filtro nas três séries, conta de fora ignorada)                                                                                                       |
| CA06 | ✅             | `trend-scale.spec.ts`                                                                                                                                                             |
| CA07 | ✅ (⚠️ 390px)  | `TrendChart.spec.tsx` (6 meses, sem eixo), `OverviewScreen.spec.tsx` (seção entre saldo e faixa); rolagem é manual                                                                |
| CA08 | ✅             | `TrendChart.spec.tsx` (carregando, erro, "Tentar de novo"), `OverviewScreen.spec.tsx` (saldo e faixa ficam)                                                                       |
| CA09 | ✅             | `OverviewScreen.spec.tsx` (sem transações, sem seletor nem gráfico)                                                                                                               |
| CA10 | ✅             | `OverviewScreen.spec.tsx` (lançar transação refaz o gráfico); categorias invalidam `['dashboard']` por construção                                                                 |
| CA11 | ✅             | `TrendChart.spec.tsx` e `OverviewScreen.spec.tsx` (tabelas por tipo, grupo "Tipo de gráfico", `aria-pressed`)                                                                     |
| CA12 | ✅             | `pnpm lint`, `format:check`, `typecheck`, `test` e `build` (Validações)                                                                                                           |
| CA13 | ✅ (⚠️ visual) | `TrendChart.spec.tsx` (eixo "8k6k4k2k", 12 meses); aparência das barras é manual                                                                                                  |
| CA14 | ✅             | `dashboard.trends.spec.ts` (igual ao overview, inclusive data futura e arquivada), `OverviewScreen.spec.tsx`                                                                      |
| CA15 | ✅ (⚠️ toque)  | `TrendChart.spec.tsx` (tooltip com o mês e os valores); toque no celular é manual                                                                                                 |
| CA16 | ✅             | `dashboard.trends.spec.ts` (zero nos meses vazios), `TrendChart.spec.tsx` (R$ 0,00)                                                                                               |
| CA17 | ✅             | `dashboard.trends.spec.ts` (fim do mês, hoje no mês atual)                                                                                                                        |
| CA18 | ✅             | `dashboard.trends.spec.ts` (ponto do mês = `balance.end` do overview, atual e passado)                                                                                            |
| CA19 | ✅             | `dashboard.trends.spec.ts` (`null` depois de hoje), `balance-line.spec.ts`, `TrendChart.spec.tsx` (10 pontos)                                                                     |
| CA20 | ✅             | `trend-scale.spec.ts`, `balance-line.spec.ts`, `TrendChart.spec.tsx` (rótulo negativo no eixo)                                                                                    |
| CA21 | ✅             | `dashboard.trends.spec.ts` (transferência e data futura)                                                                                                                          |
| CA22 | ✅             | `TrendChart.spec.tsx` ("Novembro 2026 · em 22/11", "Saldo R$ 18.430,55")                                                                                                          |
| CA23 | ✅             | `category-stacks.spec.ts`, `TrendChart.spec.tsx` (segmentos)                                                                                                                      |
| CA24 | ✅             | `dashboard.trends.spec.ts` (soma das categorias = despesas do mês)                                                                                                                |
| CA25 | ✅             | `dashboard.trends.spec.ts` (subcategoria na principal, com nome e cor dela)                                                                                                       |
| CA26 | ✅             | `category-stacks.spec.ts`                                                                                                                                                         |
| CA27 | ✅ (⚠️ visual) | `TrendChart.spec.tsx` (`TrendLegend` com as categorias e "Outras")                                                                                                                |
| CA28 | ✅             | `TrendChart.spec.tsx` (categorias, maior primeiro, e total)                                                                                                                       |

## Validações

| Data       | Comando                                                                    | Resultado                                                                                                                                                   |
| ---------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | `pnpm lint`                                                                | ✅ sem erros                                                                                                                                                |
| 2026-12-13 | `pnpm format:check`                                                        | ✅ (depois de formatar o `spec.md`)                                                                                                                         |
| 2026-12-13 | `pnpm typecheck`                                                           | ✅ database, web e api                                                                                                                                      |
| 2026-12-13 | `pnpm test`                                                                | ✅ shared 396 · database 39 · web 759 · api 491                                                                                                             |
| 2026-12-13 | `pnpm build`                                                               | ✅ web e api; `bg-hatch-lines` presente no CSS gerado                                                                                                       |
| 2026-12-13 | Revisão (janela fixa e guia): `lint`, `format:check`, `typecheck`, `build` | ✅                                                                                                                                                          |
| 2026-12-13 | Revisão: `pnpm --filter web test` · `@repo/shared test`                    | ✅ web 760 · shared 398                                                                                                                                     |
| 2026-12-13 | Revisão: specs da API do dashboard e `isolation.spec.ts`                   | ✅ 38 (antes de o banco parar)                                                                                                                              |
| 2026-12-13 | Revisão: `pnpm test` na raiz                                               | ❌ o contêiner `tino-db-1` foi parado por fora durante a rodada (`Exited (0)`); `@repo/database` e `apps/api` precisam ser rodados de novo com `pnpm db:up` |

## Divergências do design

- `Main.dc.html` / `MobileDashboard.dc.html` — **"Saldo" e "Por categoria" não têm artboard**: a linha segue o gráfico de patrimônio de Contas, e as barras empilhadas usam a largura das duas barras de receitas × despesas.
- `MobileDashboard.dc.html` — o seletor tem **três botões** (o artboard tem dois), com largura pelo conteúdo para "Receitas × despesas" caber numa linha (Dúvida 13).
- `MobileDashboard.dc.html` — no "Por categoria", a **legenda fica abaixo do gráfico** (o artboard do celular não tem legenda).
- `Main.dc.html` — o `title` de cada mês virou o **tooltip** no estilo dos de Contas e Orçamentos (Dúvida 6).
- Os dois — **carregando, erro e vazio** do gráfico não têm artboard (Dúvidas 8 e 9).
- Os dois — a **guia tracejada no mês apontado** e o ponto maior no "Saldo" não estão no artboard (pedido do dev, Dúvida 16).
- `Main.dc.html` — a hachura da legenda usa o mesmo espaçamento de 5px das barras (o artboard usa 4px na legenda).

## Como testar

Com `pnpm db:up`, `pnpm db:seed` e `pnpm dev`, entrar com o usuário do seed.

1. **Desktop (≥ 768px), comparar com o `Main.dc.html`:** à direita do saldo, o seletor "Receitas × despesas · Saldo · Por categoria" (o primeiro em tinta) e a legenda; abaixo, 12 meses com barras cheias e hachuradas, eixo em "k" e o mês atual com fundo destacado e rótulo "dez 26" (ou o mês de hoje).
2. Passar o ponteiro pelos meses: o cartão mostra o mês por extenso com receitas e despesas, do lado com mais espaço. As barras do mês atual batem com as células Receitas e Despesas da faixa.
3. Clicar em **Saldo**: a URL ganha `?grafico=saldo`, a legenda some e aparece a linha com área; o ponto do mês atual é o saldo do hero, e o cartão diz "em <hoje>". Passar o ponteiro: a guia tracejada acompanha o mês e o ponto dele cresce. Trocar o período para um mês passado: **os meses do gráfico não mudam**, a marcação vai para o mês escolhido no lugar dele, e o ponto dele é o saldo do hero naquele mês. Escolher um mês de mais de 11 meses atrás ou um futuro: a janela anda só o necessário para mostrá-lo.
4. Clicar em **Por categoria**: barras empilhadas com as cores das categorias e "Outras" (cinza) se houver mais de 5; a legenda lista as séries; o cartão lista as categorias do mês, maior primeiro, e o total, que bate com Despesas.
5. Escolher uma conta no filtro: os três gráficos mudam junto com o resto da tela. Lançar uma transação pelo "Nova transação": o gráfico atualiza sem recarregar. Mudar a cor de uma categoria em Categorias e voltar: a cor muda no "Por categoria".
6. **Celular (390px), comparar com o `MobileDashboard.dc.html`:** a seção do gráfico fica entre o saldo e a grade, com os três botões na largura toda, 6 meses, sem eixo e sem rolagem horizontal; tocar num mês abre o cartão.
7. **Leitor de tela:** o grupo "Tipo de gráfico" anuncia o botão pressionado, e a tabela tem os valores do tipo escolhido.
8. **Vazio:** um usuário com conta e sem transações não vê o seletor nem o gráfico.

## Para os guidelines

- **`CLAUDE.md` (o que já existe):** acrescentar `GET /dashboard/trends?month=&accounts=` (os 12 meses até o da tela, com receitas, despesas e saldo de cada mês e as despesas por categoria principal, com o filtro de contas da Visão geral) e, na página Visão geral, o gráfico com o seletor "Receitas × despesas · Saldo · Por categoria" (`?grafico=`). Junto, o texto pendente da T21 (rota `/dashboard/overview` e a página).
- **`frontend.md`:** trocar "A biblioteca de gráficos só entra para gráficos de verdade (ECharts, na T21)" por "Gráfico é SVG e `div` próprios, com escala, geometria e rótulos em funções puras (modelos: `NetWorthChart`, `PaceChart`, `TrendChart`). Uma biblioteca só entra quando o desenho não couber nisso (candidata: ECharts, para Sankey e calendário)". E: "Gráfico desenhado é `aria-hidden`; os valores vão numa tabela `sr-only` (`TrendTable`) quando nenhum texto da tela os repete."
