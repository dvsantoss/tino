# Plano — #23 Gastos por categoria

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/23-gastos-por-categoria`

## Abordagem

- **Sem rota nova: o widget lê a resposta da `GET /dashboard/trends` que a tela já busca.** Ela traz `expenses` (despesa de cada categoria principal em cada mês da janela, já somada no servidor, com subcategoria na principal e o mesmo filtro de contas) e `categories` (nome e cor das principais). O mês da tela está **sempre** dentro da janela (`monthWindowEnd` anda a janela para incluí-lo), então as linhas do widget são as de `expenses` com `month` igual ao da tela. As somas continuam no servidor, como pede a issue; o web só filtra o mês, ordena e calcula a parte de cada uma no total.
- **RN05 vale por construção.** A soma das categorias do mês já é, por teste da T22 (CA24 dela, `dashboard.trends.spec.ts`), igual à despesa do mês, que vem do mesmo `monthlyFlows` da célula Despesas: mesmo filtro de contas, transferência fora e data futura dentro (Dúvida 6). O total do widget é essa soma, então a lista sempre fecha com o total.
- **Mesmo cache, mesma espera do gráfico.** A query `['dashboard', 'trends', mês, contas]` já está em cache e já é invalidada por transações, contas e categorias (T22). O widget recebe o resultado da query por prop e tem carregando e erro próprios dentro do espaço dele (Dúvida 8); o "Tentar de novo" chama o `refetch` da mesma query, que também tira o gráfico do erro.
- **A API soma; o web arruma.** Ordem (maior primeiro, empate por nome), percentual, "< 0,1%", as 5 primeiras do celular e os links para o extrato são **funções puras** em `domains/dashboard/utils`, testadas sem tela, como na T22.
- **Links para o extrato montados pelo serializador do extrato.** Os links usam o `serializeStatementFilters` de `transactions/utils/statement-filters.ts`, para não duplicar os nomes dos parâmetros (`de`, `ate`, `categoria`, `conta`, `tipo`). São `<Link>` do Next: navegação comum, o voltar retorna (CA08).
- **Descartado:** uma rota `GET /dashboard/categories?month=&accounts=` só para o widget. Seria uma segunda consulta com as mesmas somas que a `trends` já faz, um segundo cache para invalidar e o risco de os dois números divergirem. O custo da decisão é o acoplamento: se a `trends` deixar de trazer o mês da tela, o widget quebra. Isso fica protegido por um teste (ver Riscos).

## O que já existe e será reaproveitado

- **API:** `GET /dashboard/trends` inteira, sem mudança (`dashboard.trends.ts`), com os testes de subcategoria na principal, filtro de contas, transferência, data futura e soma das categorias igual à despesa do mês.
- **Web:** `useTrends` (já chamado no `OverviewScreen`, com `keepPreviousData`); `DashboardTrends` (`services/dashboard.ts`); `useOverviewFilters` (mês e contas); a invalidação de `['dashboard']` por transações, contas e categorias; `serializeStatementFilters`, `defaultFilters` e o tipo `StatementFilters` do extrato; `monthPeriod`, `monthKeyToDate`, `today`, `formatDate(..., 'month')` ("novembro") de `@repo/shared`; `Money`, `Button`, `useMediaQuery`; o padrão de carregando e erro do `TrendChart`.

## Mudanças por camada

### Banco

Nada. Sem migration e sem mudança no seed (ele já tem despesas nas 7 categorias padrão em todos os meses).

### API

Nada. Nenhuma rota nova, nenhum contrato alterado. Um teste novo na `dashboard.trends.spec.ts` garante o que o widget pressupõe (ver Testes).

### Web

**Funções puras** (`apps/web/src/domains/dashboard/utils/`):

- `category-breakdown.ts`:

  ```ts
  type CategorySlice = { id: string; name: string; color: string; amount: number; share: number };
  type CategoryBreakdown = { month: MonthKey; total: number; slices: CategorySlice[] };

  // Linhas do mês da tela; maior primeiro, empate por nome (localeCompare 'pt-BR')
  function buildCategoryBreakdown(trends: DashboardTrends, month: MonthKey): CategoryBreakdown;

  // Celular: as 5 primeiras e o resto, aberto por "Mostrar mais N" (Dúvida 1)
  const MOBILE_VISIBLE_CATEGORIES = 5;
  function splitVisible(slices, limit): { visible: CategorySlice[]; hidden: CategorySlice[] };
  ```

  `share` = `amount / total` (0 a 1); com `total` 0 não há fatias. Categoria sem linha no mês não entra (RN08).

- `category-share.ts`: `formatCategoryShare(share, precision: 'tenths' | 'integer')` → "38,3%" / "38%", com "< 0,1%" e "< 1%" para o que arredondaria a zero sem ser zero (Dúvida 3). Arredondamento simples; a soma pode dar 100,1%. O "38,3%" reaproveita o `formatPercent` de `utils/percent.ts`.
- `statement-links.ts`:
  - `categoryStatementHref({ month, accountIds, categoryId }, currentMonth)` → `/transacoes?de=2026-11-01&ate=2026-11-30&conta=…&categoria=<id>` (Dúvida 4).
  - `expensesStatementHref({ month, accountIds }, currentMonth)` → `/transacoes?…&tipo=despesa` (Dúvida 5).
  - Os dois partem de `defaultFilters`, trocam o período por `monthPeriod(monthKeyToDate(month))` e serializam com `serializeStatementFilters`; o mês atual fica sem `de`/`ate`, como no extrato. `accountIds` são os que a Visão geral resolveu (`overview.filtered ? overview.accountIds : []`), não os brutos da URL: conta estranha já caiu fora.

**Componentes** (`apps/web/src/domains/dashboard/components/`):

- `OverviewWidgets.tsx`: a área de widgets do artboard (desktop: `flex flex-wrap gap-px bg-line border-b border-line`; cada widget com fundo `bg-paper`). No celular, as seções empilham com `border-b border-line`, como no `MobileDashboard`. Recebe os widgets como `children`, para a T24 a T26 só acrescentarem (Dúvida 9).
- `CategorySpending.tsx`: o widget. Props: `query: UseQueryResult<DashboardTrends>`, `month`, `accountIds`, `currentMonth`, `isDesktop`.
  - **Desktop** (`flex-[1_1_340px] min-w-0 px-8 py-6`, `gap-4.5`): `<h2>` "Gastos por categoria" (`type-section-title`) e `<Link>` "Ver tudo →" (`type-data text-muted`); total (`Money`, 28px) e "em N categorias" / "em 1 categoria"; barra `h-3.5 gap-0.5`; lista.
  - **Celular** (`px-5 py-6`, `gap-3.5`): título e total (18px) na mesma linha; barra `h-3`; lista com as 5 primeiras e o botão "Mostrar mais N" (`Button` secundário, `useState` local; some depois de aberto).
  - **Barra:** `role="img"` com `aria-label="Distribuição dos gastos por categoria"`; um `div` por fatia, com `style={{ width, backgroundColor }}` (largura e cor são dado, como no `frontend.md`).
  - **Linha da lista:** um `<Link>` por categoria ocupando a linha (`py-2 border-b border-surface-active`, foco com `focus-ring`): amostra 8×8 (`style={{ backgroundColor }}`), nome, percentual (`type-data text-muted`, mono) e valor (mono 13px, `w-23` no desktop e `w-22` no celular, à direita). O texto da linha já dá ao leitor de tela categoria, percentual e valor (CA14); a amostra é `aria-hidden`.
  - **Estados:** `query.isPending` → "Carregando gastos por categoria…" (`role="status"`); `query.isError` → "Não foi possível carregar os gastos por categoria." e "Tentar de novo" (`role="alert"`); total 0 → "Nenhuma despesa em novembro." (Dúvida 7) sem barra nem lista; senão, o conteúdo. O título fica visível em todos os estados.
- `OverviewScreen.tsx`: no `OverviewContent`, quando `overview.hasTransactions`, monta `<OverviewWidgets><CategorySpending …/></OverviewWidgets>` depois do `OverviewStats`. No estado vazio da T21 o widget não aparece (CA11).

**Invalidação (CA13):** nada novo. Lançar, editar e excluir transação e editar e excluir categoria já invalidam `['dashboard']`, que cobre a `trends`.

## Arquivos

| Ação    | Arquivo                                                                          | Motivo                                             |
| ------- | -------------------------------------------------------------------------------- | -------------------------------------------------- |
| criar   | `apps/web/src/domains/dashboard/utils/category-breakdown.ts` (+ `.spec.ts`)      | Fatias do mês, ordem, parte do total, 5 do celular |
| criar   | `apps/web/src/domains/dashboard/utils/category-share.ts` (+ `.spec.ts`)          | Percentual com uma casa ou inteiro, "< 0,1%"       |
| criar   | `apps/web/src/domains/dashboard/utils/statement-links.ts` (+ `.spec.ts`)         | Links da categoria e do "Ver tudo" para o extrato  |
| criar   | `apps/web/src/domains/dashboard/components/OverviewWidgets.tsx`                  | Área de widgets abaixo da faixa                    |
| criar   | `apps/web/src/domains/dashboard/components/CategorySpending.tsx` (+ `.spec.tsx`) | O widget, com estados e as duas larguras           |
| alterar | `apps/web/src/domains/dashboard/components/OverviewScreen.tsx` (+ `.spec.tsx`)   | Monta a área e o widget; some no estado vazio      |
| alterar | `apps/api/src/modules/dashboard/dashboard.trends.spec.ts`                        | Garante o mês da tela na janela, que o widget usa  |

## Testes

- **`category-breakdown.spec.ts`:** o exemplo do artboard (7 categorias, total R$ 4.312,40, Moradia primeiro, Assinaturas por último); só o mês pedido entra; empate decidido pelo nome; mês sem linhas → total 0 e nenhuma fatia; `splitVisible` com 7 (5 + 2), com 5 (nada escondido) e com 3.
- **`category-share.spec.ts`:** 38,3% e 38%; 0,0004 → "< 0,1%"; 0,004 → "< 1%" no inteiro e "0,4%" com uma casa; 1 → "100,0%" e "100%".
- **`statement-links.spec.ts`:** mês passado com `de`/`ate`; mês atual sem eles; com e sem contas; `categoria=` com o id; `tipo=despesa` no "Ver tudo"; o resultado volta igual pelo `parseStatementFilters` (ida e volta).
- **`CategorySpending.spec.tsx`** (jsdom, query falsa por prop): desktop com total, "em 7 categorias", barra com 7 trechos na ordem da lista, linhas com percentual de uma casa e `href` do extrato, "Ver tudo →" com `tipo=despesa`; celular com total no cabeçalho, sem "Ver tudo", percentual inteiro, 5 linhas e "Mostrar mais 2" que mostra as outras; "em 1 categoria"; mês sem despesas; carregando; erro com "Tentar de novo" chamando o `refetch`; nome acessível da barra.
- **`OverviewScreen.spec.tsx`:** o widget aparece com transações e some nos dois estados vazios da T21.
- **`dashboard.trends.spec.ts`:** para um mês da tela passado, atual e fora da janela, `expenses` traz linhas desse mês, e a soma delas é igual à `expense` do mesmo mês na `/dashboard/overview` (amarra a RN05 ao contrato que o widget usa).
- **Só manual:** a aparência fiel aos artboards no desktop e no celular, a largura do widget sozinho na área (Dúvida 9), o voltar do navegador depois do clique (CA08) e a atualização depois de lançar uma transação (CA13, além do teste de invalidação que já existe).

## Riscos e rollback

| Risco                                                             | Mitigação                                                                                                            |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A `trends` mudar a janela e deixar de trazer o mês da tela        | Teste novo na `dashboard.trends.spec.ts` com mês atual, passado e fora da janela                                     |
| Erro da `trends` derrubar o gráfico e o widget juntos             | Aceito: é a mesma consulta. Cada um mostra o próprio erro, e um "Tentar de novo" recupera os dois                    |
| Trecho de categoria pequena some na barra (0,1% de 1100px é ~1px) | Aceito, como no artboard: o valor continua na lista. Sem largura mínima, para a barra não deixar de ser proporcional |
| Widget sozinho na largura toda fica esticado no desktop até a T25 | Aceito com a Dúvida 9; a área já nasce com o `flex` do artboard, e a T25 só acrescenta o Sankey                      |

Rollback: só código do web e um teste da API. Reverter os commits basta; sem migration nem contrato.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa
- [ ] Mudança de contrato de API — não precisa
- [ ] Mudança em autenticação ou sessão — não precisa
