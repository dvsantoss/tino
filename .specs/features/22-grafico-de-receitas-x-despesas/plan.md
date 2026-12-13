# Plano — #22 Gráfico de receitas × despesas (12 meses)

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/22-grafico-de-receitas-x-despesas`

## Abordagem

- **Uma rota com as três séries.** `GET /dashboard/trends?month=&accounts=` devolve, para os 12 meses até o mês atual (com o mês da tela marcado no lugar dele; revisão de 2026-12-13), receitas, despesas e saldo de cada mês e as despesas de cada categoria principal por mês. Trocar o tipo de gráfico **não faz outra consulta**: os três tipos saem da mesma resposta, que já está em cache. A resposta fica pequena (12 meses × poucas categorias), e as somas continuam no servidor, como pede a issue.
- **A API soma; o web desenha.** Escala do eixo, rótulos, os 6 meses do celular, o "top 5 + Outras" e a geometria das barras e da linha são **funções puras no web**, como na T21 (`balance-variation`) e na T20 (`pace-chart`). O "top 5" depende da janela visível (12 no desktop, 6 no celular), por isso fica no web: ele só reagrupa linhas que a API já somou.
- **O mês destacado bate com o resto da tela por construção (RN05).** A rota nova usa **as mesmas funções** do `dashboard.overview.ts` para escolher as contas, somar receitas e despesas por mês e calcular o saldo numa data. Assim a barra do mês não tem como divergir da faixa, nem o ponto do saldo do hero. Para isso, três funções privadas do overview passam a ser exportadas, e a soma por mês passa a receber quantos meses olhar (hoje é fixo em 6).
- **Sem biblioteca de gráficos (SVG e `div` próprios).** O `frontend.md` previa o ECharts para "gráficos de verdade", mas os dois gráficos de verdade que já existem (`NetWorthChart` e `PaceChart`, com escala e tooltip) foram feitos sem biblioteca, e o artboard desenha as barras como `div`. Com SVG próprio, a hachura, as cores e as fontes vêm dos tokens do Tailwind (o ECharts pinta num `canvas` e pede as cores como strings em JS, o que esbarra na regra "hex só no `globals.css`"), sem somar umas centenas de KB ao bundle. **O ECharts fica para o Sankey e o calendário (T24, T25)**, se eles precisarem. O `frontend.md` é atualizado com isso.
- **Tipo de gráfico na URL** (`?grafico=saldo|categorias`, Dúvida 14), lido e gravado pelo `useOverviewFilters` junto com mês e contas, para trocar o mês não perder o tipo. Trocar o tipo usa `router.replace`.
- **Descartado:** uma rota por tipo, buscada só ao escolher o tipo (três rotas e três esperas para pouca economia); o "top 5" calculado na API (ficaria errado no celular, com 6 meses); e reaproveitar o `GET /accounts/net-worth-history` para o "Saldo" (não tem filtro de contas nem segue o mês da tela).

## O que já existe e será reaproveitado

- **API:** do `dashboard.overview.ts`, a escolha das contas (ativas do usuário, filtro com descarte silencioso de conta estranha), o `balanceAt` e o `monthlyFlows`; o `overviewQuerySchema` (mesma query: `month` e `accounts`); `authenticate`, `validate`, `startTestServer`, `sessionCookie`; `@repo/shared`: `shiftMonthKey`, `monthKeyToDate`, `monthEnd`, `toMonthKey`, `toDbDate`/`fromDbDate`, `today`.
- **Web:** `useOverviewFilters` e `overview-filters.ts` (mês e contas na URL); `DASHBOARD_QUERY_KEY`, já invalidado por transações e contas; `tickStep` de `budgets/utils/pace-chart.ts` (passo "redondo" do eixo); o padrão de ponteiro e tooltip do `NetWorthChart`/`NetWorthTooltip` (`nearestPointIndex`, cartão do lado com mais espaço, `aria-hidden`); `Money`, `Button`, `useMediaQuery`; `formatBRL` e `formatDate` (`monthYear` → "Novembro 2026", `numericDayMonth` → "22/11").

## Mudanças por camada

### Banco

Sem migration nem mudança no `schema.prisma`. As consultas usam os índices existentes em `transactions (user_id, date)` e `categories (user_id)`. O seed já tem 12 meses de receitas e despesas em várias categorias e não muda.

### API

**Rota:** `GET /dashboard/trends?month=YYYY-MM&accounts=<uuid>,<uuid>`, autenticada (`authenticate` → `validate({ query: overviewQuerySchema })`), no `dashboard.routes.ts`. Mesmos erros da `/dashboard/overview`: mês inválido ou conta malformada → 400; conta de outro usuário, arquivada ou inexistente → ignorada (se nada sobrar, todas).

**Resposta** (centavos, do mês mais antigo ao da tela):

```ts
type DashboardTrends = {
  month: MonthKey;
  today: IsoDate;
  // Sempre 12, até o mês atual; anda o mínimo para incluir um mês da tela fora da janela
  months: {
    month: MonthKey;
    income: number; // mês inteiro, inclusive data futura; positivo
    expense: number; // idem
    // Saldo no último dia do mês (no mês atual, hoje); null para mês depois de hoje
    balance: number | null;
  }[];
  // Categorias principais de despesa com algum valor na janela
  categories: { id: string; name: string; color: string }[];
  // Despesa de cada categoria principal em cada mês; sem linhas zeradas
  expenses: { month: MonthKey; categoryId: string; amount: number }[];
};
```

**Service** `dashboard.trends.ts` → `getDashboardTrends(userId, { month, accounts }, day = today())`:

1. **Contas:** a mesma escolha do overview (função extraída, `resolveOverviewAccounts`): `accountIds`, `filtered` e o saldo inicial somado.
2. **Receitas e despesas** (RN02, RN05, RN07): `monthlyFlows(userId, month, filtered ? accountIds : null, 11)`, a mesma do overview, agora com o número de meses anteriores por parâmetro (o overview passa 6). Sem filtro, entram as contas arquivadas, exatamente como a faixa.
3. **Saldo** (RN08): para cada mês até o atual, `balanceAt(..., data)` com `data` = último dia do mês ou `day` no mês atual; mês depois de `day` → `null`. São até 12 `aggregate` em paralelo, como o `getNetWorthHistory`. Todos os tipos entram (transferência move o saldo); data futura fica de fora porque a data de corte é no máximo `day`.
4. **Por categoria** (RN09): `transaction.groupBy({ by: ['categoryId', 'date'] })` com `type: 'EXPENSE'`, o mesmo filtro de contas do passo 2 e as datas da janela; junto, as categorias de despesa do usuário (`id`, `parentId`, `name`, `color`). No código, cada `categoryId` vira a categoria principal (`parentId ?? id`), e as somas são agrupadas por mês e categoria principal (valor positivo). `categories` traz só as principais que aparecem em `expenses`, com o nome e a cor da principal.

Tudo filtra por `userId` (RN01). Só leitura.

**Alteração no `dashboard.overview.ts`** (necessária para o RN05, sem mudar a resposta da `/dashboard/overview`): exportar `balanceAt`, `monthlyFlows` (com o parâmetro `previousMonths`) e a escolha das contas, extraída para `resolveOverviewAccounts`. Os testes existentes do overview continuam valendo e passam a proteger as duas rotas.

**Contrato:** rota nova, aditiva.

### Web

**Service e hook** (`domains/dashboard`):

- `services/dashboard.ts`: tipo `DashboardTrends` e `getDashboardTrends(filters)` (manda `accounts` só com filtro, como o overview).
- `hooks/useTrends.ts`: `queryKey: [...DASHBOARD_QUERY_KEY, 'trends', month, accountIds]`, `placeholderData: keepPreviousData`. Chamado no `OverviewScreen` **em paralelo** com o overview, mas fora da lista de consultas que seguram a tela: carregando e erro dele ficam no espaço do gráfico (Dúvida 8).
- `hooks/useOverviewFilters.ts`: passa a devolver `chart` e `setChart` (`router.replace`); `setFilters` preserva o `chart`.
- `useCategoryMutations.ts`: editar e excluir categoria passam a invalidar também `DASHBOARD_QUERY_KEY` (nome e cor aparecem no gráfico; excluir move despesas de categoria). Transações e contas já invalidam (CA10).

**Funções puras** (`domains/dashboard/utils`, cada uma com spec):

- `trend-chart-type.ts`: `TrendChartType = 'income-expense' | 'balance' | 'categories'`, rótulos ("Receitas × despesas", "Saldo", "Por categoria") e `parseTrendChart(params)` / o trecho `grafico=` da URL (padrão omitido, valor inválido ignorado). `overview-filters.ts` passa a serializar o `chart` junto.
- `trend-scale.ts`: `trendScale(values)` → `{ min, max, ticks: { value, label }[] }`. Topo e fundo em múltiplos do `tickStep` (com `min` 0 quando não há negativo), 4 marcas, escala mínima com tudo zero (Dúvida 7). `axisLabel(cents)` → "8k", "2,5k", "500", "1,2M", "−2k". `toPercent(value, scale)` → posição de 0 a 100 para altura e topo.
- `trend-months.ts`: `visibleMonths(months, isDesktop)` (12 ou os 6 últimos) e `monthAxisLabel(month, isSelected, isDesktop)` → "nov 26" no destacado do desktop, "dez" nos demais e no celular.
- `category-stacks.ts`: `buildCategoryStacks(visible, trends, limit = 5)` → `{ series: { id, name, color | null }[], stacks: { month, total, segments: { seriesId, amount }[] }[] }`. As 5 categorias com mais despesa na janela visível, na ordem do total (a maior embaixo); o resto soma em "Outras" (`color: null`), que só existe se houver mais de 5 (CA23, CA26). O `total` de cada mês é a soma dos segmentos.
- `balance-line.ts`: `balanceLinePoints(visible, scale)` → coordenadas `x` (centro da coluna) e `y` dos meses com saldo, e `balanceLinePaths` → `line` e `area` (área até a linha do zero), parando no último mês não nulo (CA19, CA20).

**Componentes** (`domains/dashboard/components`):

- `OverviewHero` — substitui o uso direto do `BalanceHero` no `OverviewContent`. **Desktop:** `<section aria-label="Saldo e fluxo mensal">` com a linha "saldo à esquerda · seletor + legenda à direita, alinhados ao fim" e, abaixo, o gráfico (`gap-7`, padding `32px 32px 28px` do artboard). **Celular:** o saldo e, abaixo, `<section aria-label="Receitas e despesas">` com o seletor e o gráfico (padding `16px 20px 22px`). O `BalanceHero` perde o próprio padding de seção (passa a ser só o bloco do saldo). O gráfico só aparece quando o overview tem transações (CA09); o estado "sem contas" segue igual.
- `TrendChartSelector` — `role="group"` com `aria-label="Tipo de gráfico"`, três `button` com `aria-pressed`; escolhido em `bg-ink text-paper`, os outros em `text-muted`, separados por `border-l border-line` (34px no desktop; 44px e `flex-1` no celular, Dúvida 13).
- `TrendLegend` — por tipo: quadrado `bg-ink` "Receitas" e quadrado hachurado "Despesas"; nada no "Saldo"; no "Por categoria", um quadrado por série com `style={{ backgroundColor }}` e "Outras" em `bg-mist`. No celular, aparece só no "Por categoria", abaixo do gráfico (o artboard do celular não tem legenda).
- `TrendChart` — escolhe o estado: carregando ("Carregando gráfico…", `role="status"`), erro ("Não foi possível carregar o gráfico." e "Tentar de novo", que refaz só o `useTrends`) e sucesso; a altura do gráfico (260px / 170px) é reservada nos três para a tela não pular. No sucesso, monta o `TrendChartFrame` com o corpo do tipo escolhido e a `TrendTable`.
- `TrendChartFrame` — o que os três tipos têm em comum: eixo à esquerda (só no desktop, 34px, mono 12px), linhas de grade tracejadas `border-line` nas marcas (e a linha do zero sólida quando há negativo), colunas dos meses com a destacada em `bg-surface`, rótulos dos meses (`text-ink` no destacado, `text-muted` nos outros) e o ponteiro: `onPointerMove`/`onPointerDown` escolhem a coluna mais próxima (`nearestPointIndex`) e mostram o `TrendTooltip`. Todo o desenho é `aria-hidden`.
- `IncomeExpenseBars` — por coluna, barra `bg-ink` e barra hachurada (`border border-hatch border-b-0` + a utilidade nova `bg-hatch-lines`), `w-[30%] max-w-5.5` com `gap-1` no desktop e `w-3.5` com `gap-0.75` no celular; altura por `style={{ height }}`.
- `BalanceLineChart` — SVG com `viewBox` e `preserveAspectRatio="none"`, linha `stroke-ink` e área suave como o `NetWorthChart`, e um ponto por mês com saldo.
- `CategoryStackedBars` — uma barra por coluna (largura das duas barras de receitas × despesas juntas), segmentos de baixo para cima na ordem das séries, com `style={{ height, backgroundColor }}`; "Outras" em `bg-mist`.
- `TrendTooltip` — cartão `border-line bg-paper` como o do patrimônio: título "Novembro 2026" e linhas por tipo: "Receitas" / "Despesas" (Dúvida 6); "Saldo" com "em 22/11" no mês atual (Dúvida 11); as categorias com valor no mês, maior primeiro, e "Total" (Dúvida 12). Valores com `Money`.
- `TrendTable` — `<table className="sr-only">` com `caption` do tipo ("Receitas e despesas dos últimos 12 meses"), uma linha por mês visível e as colunas do tipo; no "Por categoria", mês, total e as séries (Dúvida 10, CA11).

**Estilo:** a hachura do artboard nas barras (linhas finas a 135°) é diferente das listras do comprometido (`bg-hatch-stripes`, 2px a −45°). Entra no `globals.css` a utilidade `bg-hatch-lines` com `var(--color-hatch)`, sem hex novo. As cores das categorias vêm do dado, por `style` (regra "cor de categoria é dado").

**Artboards:** `Main.dc.html` (hero com seletor, legenda e barras) e `MobileDashboard.dc.html` (seção "Receitas e despesas"). Vão para "Divergências do design" no `implementation.md`: "Saldo" e "Por categoria" sem artboard; o terceiro botão no celular; a legenda do "Por categoria" no celular; os estados carregando, erro e vazio do gráfico; o tooltip no lugar do `title`.

**Revisão de 2026-12-13 (pedido do dev):** a janela passou a terminar no mês atual, com o fim calculado por `monthWindowEnd(selecionado, atual, tamanho)` em `@repo/shared` (`periods.ts`), usado pela API (12 meses) e pelo celular (6 dentro dos 12). Ao apontar um mês, o `TrendChartFrame` desenha uma guia vertical tracejada, e o `BalanceLineChart` aumenta o ponto do mês (o overlay virou `renderOverlay(activeIndex)`).

## Arquivos

| Ação    | Arquivo                                                                                                                                                                                                                           | Motivo                                                          |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| criar   | `apps/api/src/modules/dashboard/dashboard.trends.ts` (+ `dashboard.trends.spec.ts`)                                                                                                                                               | Séries dos 12 meses                                             |
| alterar | `apps/api/src/modules/dashboard/dashboard.overview.ts`                                                                                                                                                                            | Exportar contas, saldo e somas por mês para a rota nova         |
| alterar | `apps/api/src/modules/dashboard/dashboard.{routes,controller}.ts` (+ `dashboard.routes.spec.ts`)                                                                                                                                  | `GET /dashboard/trends`                                         |
| alterar | `apps/api/src/isolation.spec.ts`                                                                                                                                                                                                  | Dados de outro usuário fora do gráfico                          |
| alterar | `apps/web/src/domains/dashboard/services/dashboard.ts`                                                                                                                                                                            | Tipo e chamada da rota                                          |
| criar   | `apps/web/src/domains/dashboard/hooks/useTrends.ts`                                                                                                                                                                               | Consulta do gráfico                                             |
| alterar | `apps/web/src/domains/dashboard/hooks/useOverviewFilters.ts` · `utils/overview-filters.ts` (+ spec)                                                                                                                               | Tipo de gráfico na URL                                          |
| criar   | `apps/web/src/domains/dashboard/utils/{trend-chart-type,trend-scale,trend-months,category-stacks,balance-line}.ts` (+ specs)                                                                                                      | Regras do gráfico em funções puras                              |
| criar   | `apps/web/src/domains/dashboard/components/{OverviewHero,TrendChart,TrendChartSelector,TrendLegend,TrendChartFrame,IncomeExpenseBars,BalanceLineChart,CategoryStackedBars,TrendTooltip,TrendTable}.tsx` (+ `TrendChart.spec.tsx`) | Gráfico                                                         |
| alterar | `apps/web/src/domains/dashboard/components/{OverviewScreen,BalanceHero}.tsx` (+ `OverviewScreen.spec.tsx`)                                                                                                                        | Encaixar o gráfico no hero                                      |
| alterar | `apps/web/src/domains/categories/hooks/useCategoryMutations.ts`                                                                                                                                                                   | Invalidar `DASHBOARD_QUERY_KEY`                                 |
| alterar | `apps/web/src/shared/styles/globals.css`                                                                                                                                                                                          | Utilidade `bg-hatch-lines`                                      |
| alterar | `CLAUDE.md` · `.specs/guidelines/frontend.md` · `.specs/guidelines/backend.md` (se couber)                                                                                                                                        | Rota nova, decisão da biblioteca, padrão do gráfico (ao fechar) |

## Testes

- **`dashboard.trends.spec.ts`** (service com `day` fixo): 12 meses do mais antigo ao da tela, mês sem lançamento com zero (CA16); receitas e despesas do mês da tela iguais às do `getDashboardOverview` com os mesmos filtros, inclusive data futura e conta arquivada sem filtro (CA14, RN05, RN07); filtro de contas nas três séries e conta estranha ignorada (CA05); saldo no fim de cada mês, saldo de hoje no mês atual igual ao `balance.end` do overview, mês passado igual ao hero com ele escolhido, mês futuro `null` e data futura fora (CA17, CA18, CA19); transferência entre conta filtrada e de fora muda o saldo e não entra em receitas, despesas nem categorias (CA21, RN02); despesa em subcategoria soma na principal, `categories` só com as que têm valor e com nome e cor da principal (CA25); soma das categorias do mês = despesas do mês (CA24).
- **`dashboard.routes.spec.ts`**: 200 com o formato, 400 com mês ou conta malformados, 401 sem sessão. **`isolation.spec.ts`**: contas, transações e categorias de outro usuário não entram (RN01). O `route-coverage.spec.ts` já cobre a rota nova. Os specs do overview continuam passando sem mudança.
- **Utils do web:** `trend-scale.spec.ts` (0 a 8k do exemplo, topo redondo acima do maior, negativos com zero, tudo zero, "1,2M", "−2k"; CA06, CA20); `trend-months.spec.ts` (12 e 6 meses, "nov 26" só no destacado do desktop; CA03, CA07); `category-stacks.spec.ts` (top 5 pela janela visível, "Outras" só com mais de 5, total por mês, ordem; CA23, CA26); `balance-line.spec.ts` (linha para no último mês com saldo, área até o zero; CA19); `trend-chart-type.spec.ts` e `overview-filters.spec.ts` (padrão omitido, inválido ignorado, trocar o mês preserva o tipo; CA02).
- **Componente** (`TrendChart.spec.tsx` e `OverviewScreen.spec.tsx`, jsdom, services mockados, data fixa): seletor com os três botões e `aria-pressed`, trocar tipo muda gráfico, legenda e URL (CA01, CA02); destaque e rótulos (CA03); trocar mês e contas refaz a consulta (CA04, CA05); carregando e erro com "Tentar de novo" sem esconder saldo e faixa (CA08); sem transações, nem seletor nem gráfico (CA09); invalidação depois de lançar uma transação (CA10); tabela para leitor de tela com os valores do tipo escolhido (CA11, CA13, CA14); tooltip ao apontar um mês, nos três tipos (CA15, CA22, CA28); legenda das categorias (CA27); 6 meses e sem eixo no celular (CA07).
- **Só manual:** comparação com os artboards (CA01, CA13), celular em 390px sem rolagem horizontal (CA07), tooltip por toque e a aparência de "Saldo" e "Por categoria".
- **Quality gate:** `pnpm lint`, `format:check`, `typecheck`, `test` e `build` na raiz (CA12).

## Riscos e rollback

| Risco                                                                | Mitigação                                                                                                                                                                 |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Barra do mês diferente da faixa, ou ponto do saldo diferente do hero | As duas rotas usam as mesmas funções; um teste compara a saída das duas com os mesmos filtros                                                                             |
| Mexer no overview quebrar a T21                                      | A mudança é só exportar e parametrizar; os testes do overview ficam como estão e precisam passar                                                                          |
| Até 15 consultas por chamada (12 saldos + 2 `groupBy` + contas)      | Mesmo padrão do patrimônio, com índice por `(user_id, date)` e em paralelo; se pesar, uma consulta única com janela fica para depois (Redis é a candidata do `CLAUDE.md`) |
| Muitas categorias deixarem o "Por categoria" ilegível                | Top 5 + "Outras", pela janela visível                                                                                                                                     |
| Cor de categoria parecida com a de outra no empilhado                | Aceito: as cores são escolhas do usuário em `CATEGORY_COLORS`; o tooltip e a tabela dão os nomes                                                                          |
| Mais uma consulta no carregamento da Visão geral                     | Em paralelo com o overview e com estados próprios, sem atrasar saldo e faixa                                                                                              |

**Rollback:** sem migration. Reverter o código remove a rota (aditiva) e o gráfico; a `/dashboard/overview` continua com a mesma resposta.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa (gráficos em SVG e `div` próprios; o ECharts fica para T24/T25, se precisarem)
- [x] Mudança de contrato de API — **rota nova** `GET /dashboard/trends` (aditiva, autenticada); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
