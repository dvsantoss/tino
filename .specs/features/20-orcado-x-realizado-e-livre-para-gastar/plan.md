# Plano — #20 Orçado × realizado e livre para gastar

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/20-orcado-x-realizado-e-livre-para-gastar`

## Abordagem

- **A API soma; o web calcula.** Uma rota nova, `GET /budgets/progress?month=`, devolve só agregados do mês: gasto e comprometido por categoria principal, o histórico de 6 meses (gasto e orçamento de cada mês), os totais por dia das categorias orçadas, os compromissos do mês e o total já lançado para o mês seguinte. Livre, ideal, ritmo, percentuais, cores, gráfico e avisos saem de **funções puras no web** (`utils/`), como o `buildBudgetRows` da T19 e o `net-worth-chart` da T10. Assim cada regra da spec tem um teste unitário barato, e a API não duplica a leitura de categorias (o web já tem `GET /categories` em cache).
- **Gasto e comprometido não são gravados.** A API separa pelo `today()` (`America/Sao_Paulo`) na hora da leitura: `date <= hoje` é gasto, `date > hoje` é comprometido. É o que faz o compromisso virar gasto sozinho (RN03), do mesmo jeito que o saldo da T11 ignora o futuro. A resposta traz o `today` usado, e o web calcula com ele, para os dois lados nunca discordarem na virada da meia-noite.
- **Comprometido é do mês da data (RN13).** Toda soma do mês da tela filtra `date` dentro do mês; o mês seguinte só entra como um número à parte (`nextMonthCommitted`), usado pelo aviso "Próximo mês".
- **Gráfico em SVG próprio**, com os caminhos calculados por função pura, como o `NetWorthChart`. Sem biblioteca: o `frontend.md` reserva o ECharts para a T21.
- **Descartado:** calcular tudo na API (o livre, os avisos e o gráfico). A resposta ficaria acoplada a textos e cores da tela, e as regras de exibição (mês passado, futuro e sem orçamento) seriam testadas só por rota.

## O que já existe e será reaproveitado

- `@repo/shared`: `today`, `monthPeriod`, `lastMonths`, `monthStart`, `daysInMonth`, `parseIsoDate`, `addDays`, `diffInDays`, `toDbDate`/`fromDbDate`, `MonthKey` e helpers (`isMonthKey`, `shiftMonthKey`, `monthKeyToDate`, `toMonthKey`), `formatBRL`, `formatDate`.
- API: `authenticate`, `validate`, `monthQuerySchema` (já valida `?month=`), o client `prisma`, `startTestServer` e `sessionCookie`; a soma por categoria principal com as subcategorias segue o `transactions.history.ts`.
- Web: `BudgetsScreen`, `BudgetTable`, `BudgetList`, `BudgetFormDialog`, `CategorySwatch`, `MonthStepper`, `useBudgetMonth`, `buildBudgetRows`, `BUDGETS_QUERY_KEY`; `Money`, `Button`, `Topbar`, `useMediaQuery`; o padrão de gráfico do `NetWorthChart` (grade tracejada, `viewBox 600×200`, `vectorEffect="non-scaling-stroke"`).
- `invalidateTransactionQueries` (transações): ganha o prefixo de orçamentos.

## Mudanças por camada

### Banco

Sem migration nem mudança no `schema.prisma`. As consultas usam o índice que já existe em `transactions (user_id, date)`.

**Seed** (`packages/database/src/seed`): hoje o seed corta tudo que cai depois de hoje ("para não haver lançamento futuro"). Entra uma lista nova, `FUTURE_EXPENSES`, de despesas sempre futuras, com o dia calculado a partir de hoje:

- No mês atual: "Internet" de R$ 99,90 em Moradia no último dia do mês (o aviso "vai estourar" do artboard) e uma despesa em uma categoria sem orçamento (o aviso "sem orçamento"), quando ainda houver dia depois de hoje.
- No mês seguinte: "Aluguel" R$ 1.400,00, "Condomínio" R$ 180,00 e "Conta de luz" R$ 70,00 em Moradia, no dia 5 (o aviso "Janeiro já tem R$ 1.650,00 comprometidos").
- Ficam fora do cálculo do saldo inicial das contas: o saldo de hoje das telas não muda.

### API

Arquivo novo no módulo `budgets`, por responsabilidade (`backend.md`): `budgets.progress.ts`.

**Rota:** `GET /budgets/progress?month=YYYY-MM`, autenticada (`authenticate` → `validate({ query: monthQuerySchema })`). Query inválida é 400 com `BUDGET_MESSAGES.monthInvalid`, como no `GET /budgets`.

**Resposta** (centavos positivos, datas `YYYY-MM-DD`):

```ts
type BudgetProgress = {
  month: MonthKey;
  today: IsoDate; // o "hoje" usado na separação
  // Toda categoria de despesa de 1º nível do usuário, com as subcategorias somadas
  categories: {
    categoryId: string;
    spent: number; // despesas do mês com date <= today
    committed: number; // despesas do mês com date > today
    // Os 6 meses até o da tela, do mais antigo ao atual; só gasto (date <= today)
    history: { month: MonthKey; spent: number; budget: number | null }[];
  }[];
  // Dias do mês com despesa nas categorias orçadas no mês, em ordem; o web separa por today
  daily: { date: IsoDate; amount: number }[];
  // Despesas do mês com date > today, por data; categoryId já é a categoria principal
  commitments: {
    id: string;
    date: IsoDate;
    description: string;
    amount: number;
    categoryId: string;
  }[];
  // Despesas do mês seguinte com date > today (RN13: não entram em nada do mês da tela)
  nextMonthCommitted: number;
};
```

**Service** (`getBudgetProgress(userId, month, day = today())`, o `day` por parâmetro como em `accounts.balances.ts`, para o teste controlar o "hoje"):

1. Categorias de despesa do usuário (`id`, `parentId`) → mapa subcategoria → principal.
2. Orçamentos dos 6 meses até o da tela (`budget.findMany`, `month in […]`).
3. Um `transaction.groupBy({ by: ['categoryId', 'date'] })` com `userId`, `type: 'EXPENSE'` e `date` do 1º dia do mais antigo dos 6 meses até o fim do mês seguinte, com `_sum.amount`. Dele saem gasto e comprometido do mês, o histórico, o `daily` e o `nextMonthCommitted`. Valores em módulo (`Math.abs`), como no histórico da T17.
4. `transaction.findMany` das despesas do mês com `date > day` (`id`, `date`, `description`, `amount`, `categoryId`), ordenadas por `date` e `id`, para os `commitments`.

Tudo filtra por `userId` (RN01) e por `type: 'EXPENSE'` (RN04: receita e transferência ficam de fora). Leitura sem escrita: sem `$transaction`.

**Contrato:** rota nova, aditiva; nada muda nas rotas da T19.

### Web

**Service e hook** (`domains/budgets`):

- `services/budgets.ts`: tipos `BudgetProgress` e `getBudgetProgress(month)`.
- `hooks/useBudgetProgress.ts`: `queryKey: [...BUDGETS_QUERY_KEY, 'progress', month]`, `placeholderData: keepPreviousData`.
- `invalidateTransactionQueries` passa a invalidar `BUDGETS_QUERY_KEY`: criar, editar ou excluir uma transação muda o gasto e o comprometido.

**Funções puras** (`domains/budgets/utils`):

- `budget-rows.ts` — `buildBudgetRows(categories, budgets, progress?)` ganha, por linha, `spent`, `committed`, `remaining` (orçado − gasto − comprometido, RN08), `percent` (gasto ÷ orçado, RN09), `level` (`'ok' | 'caution' | 'alert'`: acima de 100% alerta, de 90% a 100% aviso) e `history`. Sem orçamento: `remaining`, `percent` e `level` nulos (RN10). A ordem da T19 não muda.
- `budget-progress.ts` — `buildProgressSummary(rows, progress)`: `phase` (`'past' | 'current' | 'future'`, comparando `month` com `toMonthKey(today)`), `budgeted`, `spent`, `committed`, `free` (RN05, só categorias orçadas), `daysLeft` (de hoje ao fim do mês, **com hoje**, Dúvida 4; no futuro, os dias do mês todo), `dailyAllowance` (`free ÷ daysLeft`, arredondado para baixo em centavos; nulo se `free <= 0` ou no passado), `idealToDate` (`budgeted × dia ÷ dias do mês`, arredondado; só no mês atual, RN07), `paceDiff` (`spent − idealToDate`) e `todayMarker` (dia ÷ dias do mês, só no mês atual).
- `pace-chart.ts` — `buildPaceChart(progress, summary)`: caminhos no `viewBox 600×200` (gasto acumulado até hoje, área, comprometido pontilhado em degraus até o dia de cada lançamento, ritmo ideal, limite do mês, linha de hoje), as marcas do eixo (em milhares, `4k`) e as datas (1º, 8, 15, hoje e último dia; no passado e no futuro, sem "hoje"). Escala até o maior entre orçado e gasto + comprometido, com folga.
- `history-bars.ts` — `buildHistoryBars(history, level)`: altura relativa ao maior valor (gasto ou orçamento) e tom de cada barra (Dúvida 10: o mês da tela em tinta ou alerta; os anteriores em névoa ou em alerta claro quando passaram do orçamento daquele mês).
- `attention-items.ts` — `buildAttentionItems(rows, progress, summary)`: a lista da "Pede atenção", na ordem da Dúvida 9, cada item com `tag`, `tone` e `text`. Textos em `MESSAGES` no próprio arquivo:
  - **PASSOU** — "Alimentação passou R$ 120,40 do orçamento, com 8 dias ainda pela frente." (no passado, sem "com N dias"; no último dia, "no último dia do mês").
  - **VAI PASSAR** — gasto ≤ orçado e gasto + comprometido > orçado. Um lançamento: "Moradia já usou 97%. A internet de R$ 99,90 vence dia 28 e vai estourar em R$ 49,90." Vários: "Moradia já usou 97%. R$ 349,90 já lançados vão estourar em R$ 299,90." Sem gasto, a primeira frase vira "Lazer ainda não teve gasto."; com gasto abaixo de 1%, "Lazer já usou menos de 1%."
  - **NN%** — 90% a 100% sem estouro previsto: "Assinaturas em 93%."
  - **SEM ORÇAMENTO** — categoria sem orçamento com comprometido: "Viagem tem R$ 800,00 lançados para 15/12 e não tem orçamento." (vários: "em 3 lançamentos até 28/12").
  - **PRÓXIMO MÊS** — só no mês atual e com `nextMonthCommitted > 0`: "Janeiro já tem R$ 1.650,00 comprometidos."
  - Vazio: "Nada pede atenção em dezembro."
  - Lembrete (RN12, Dúvida 11), sempre no rodapé da seção: "Comprometido são despesas já lançadas com data futura. Se uma não for acontecer, exclua-a em Transações."

**Componentes** (`domains/budgets/components`):

- `PaceSection` — o bloco "Ritmo do mês" (`<section aria-label="Ritmo do mês">`):
  - Rótulo por fase: "Livre para gastar até 31/12" (atual), "Livre para gastar em janeiro" (futuro), "Sobrou em novembro" ou "Passou do orçamento em novembro" (passado). Livre negativo no atual e no futuro: "Passou do orçamento em" e o valor em `text-alert`, sem valor diário (Dúvida 5).
  - Valor grande ("R$" pequeno em `text-muted` + número em `type-figure`, 64px desktop, 52px celular).
  - Frase: "Cerca de R$ 31 por dia." (sem centavos, como o artboard) + "Você está R$ 899,07 acima do ritmo ideal." (`text-alert`) ou "abaixo" (tinta). Só o valor diário no futuro; nenhuma frase no passado. A frase do maior gasto fica de fora (Dúvida 8).
  - Cartões: Orçado, Gasto, Comprometido e Ideal até hoje (desktop; o Ideal só no mês atual). No celular, Orçado, Gasto e Usado (gasto ÷ orçado), como o artboard.
  - Mês sem orçamento (Dúvida 7): no lugar do bloco, "Defina o orçamento de janeiro para ver quanto ainda pode gastar." com "Copiar do mês anterior" (se houver origem) e "Editar orçamento".
- `PaceChart` — o gráfico, `aria-hidden` (a frase do ritmo é a informação, como no `NetWorthChart`); altura 220px no desktop e 120px no celular, sem eixo nem legenda no celular, como o artboard.
- `BudgetProgressBar` — a barra: gasto em tinta (ou alerta acima de 100%), comprometido em seguida com a hachura, até o fim da barra, e o marcador de hoje (só no mês atual). 8px no desktop, 6px no celular. A hachura é uma utilidade nova em `globals.css` (`bg-hatch-stripes`, um `repeating-linear-gradient` com `--color-hatch`), porque cor só mora lá.
- `HistoryBars` — as 6 barras (96×28px), `aria-hidden`.
- `BudgetTable` — colunas Categoria, Orçado, Gasto (com "+ R$ 99,90 comprometido" em `type-note` quando houver), Restante ("−R$ 120,40" quando negativo), Progresso (barra + percentual) e 6 meses. Restante e percentual em `text-alert`/`text-caution` pelo `level`. Sem orçamento: gasto e comprometido, "—" no restante e "Definir orçamento" ocupando Progresso e 6 meses (`colSpan`), como o artboard. A linha "Total orçado" da T19 sai: o total vira o cartão Orçado.
- `BudgetList` (celular) — por linha: nome, "restam R$ X" ou "passou R$ X" (com a cor do `level`), a barra e "R$ 1.650,00 de R$ 1.700,00 · 97%" + " · + R$ 99,90 comprometido". Sem orçamento: gasto (se houver) e "Definir orçamento".
- `AttentionSection` — título "Pede atenção", itens com a etiqueta de borda colorida (`text-alert`/`text-caution`; "SEM ORÇAMENTO" e "PRÓXIMO MÊS" em `text-muted`) e o lembrete. Largura total no desktop (a "Sugestão" é da T33); no celular, abaixo da lista (Dúvida 12).
- `BudgetFormDialog` — recebe o comprometido de cada linha e mostra "já comprometido: R$ 99,90" (`type-note text-muted`) abaixo do campo quando for maior que zero.
- `BudgetsScreen` — chama `useBudgetProgress(month)`; carregando e erro passam a considerar as três consultas (o "Tentar de novo" refaz as três). Ordem: topbar → `PaceSection` → tabela ou lista → `AttentionSection`.

**Interação e animação** (pedido do dev depois da entrega, CA26 e CA27), no padrão do `NetWorthChart`:

- `buildPaceChart` ganha `points` (um por dia: total acumulado, `kind` gasto ou comprometido, ideal do dia e coordenadas) e `nearestDay(offsetX, width, days)`.
- `PaceChart` guarda o dia ativo (`onPointerMove`/`onPointerDown`, some no `onPointerLeave`) e mostra o `PaceTooltip`: linha tracejada, ponto (cheio no gasto, vazado no comprometido) e cartão com a data ("hoje · 10/12"), "Gasto" ou "Com o comprometido" e "Ritmo ideal". Continua `aria-hidden`: a frase do ritmo é a informação.
- `HistoryBars`: cada mês é alvo do hover; o cartão, à esquerda das barras, mostra "nov 2026" e "R$ X de R$ Y" (ou "· sem orçamento"), e os outros meses esmaecem.
- Animações em `globals.css` (`chart-reveal`, `grow-x`, `grow-y`, `fade-in`): o gráfico se revela da esquerda para a direita (`clip-path`), as barras de progresso crescem (o comprometido 300 ms depois do gasto) e as dos 6 meses sobem em sequência. Todas com `motion-reduce:animate-none`; o `PaceChart` leva `key` do mês para reanimar ao trocar de mês.

**Artboards:** `Orcamentos.dc.html` e `MobileOrcamentos.dc.html`. As diferenças (4º cartão, comprometido na célula e na barra, linha "Total orçado" removida, "Pede atenção" no celular, frase do maior gasto, aviso de recorrência, "Sugestão" ausente) vão para "Divergências do design" no `implementation.md`.

## Arquivos

| Ação    | Arquivo                                                                                                              | Motivo                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| criar   | `apps/api/src/modules/budgets/budgets.progress.ts`                                                                   | Soma de gasto, comprometido, histórico, dias e compromissos |
| criar   | `apps/api/src/modules/budgets/budgets.progress.spec.ts`                                                              | Service com o "hoje" controlado                             |
| alterar | `apps/api/src/modules/budgets/budgets.controller.ts` · `budgets.routes.ts`                                           | `GET /budgets/progress`                                     |
| alterar | `apps/api/src/modules/budgets/budgets.routes.spec.ts` · `apps/api/src/isolation.spec.ts`                             | Rota, 400, 401 e isolamento                                 |
| alterar | `packages/database/src/seed/{fixtures,seed}.ts` · `seed.spec.ts`                                                     | Despesas futuras                                            |
| alterar | `apps/web/src/domains/budgets/services/budgets.ts`                                                                   | Tipo e chamada da rota nova                                 |
| criar   | `apps/web/src/domains/budgets/hooks/useBudgetProgress.ts`                                                            | Consulta do mês                                             |
| alterar | `apps/web/src/domains/transactions/hooks/useCreateTransaction.ts`                                                    | Invalidar orçamentos                                        |
| alterar | `apps/web/src/domains/budgets/utils/budget-rows.ts` (+ spec)                                                         | Gasto, comprometido, restante, percentual, nível            |
| criar   | `apps/web/src/domains/budgets/utils/{budget-progress,pace-chart,history-bars,attention-items}.ts` (+ specs)          | Regras da spec em funções puras                             |
| criar   | `apps/web/src/domains/budgets/components/{PaceSection,PaceChart,BudgetProgressBar,HistoryBars,AttentionSection}.tsx` | Blocos novos                                                |
| alterar | `apps/web/src/domains/budgets/components/{BudgetsScreen,BudgetTable,BudgetList,BudgetFormDialog}.tsx` (+ specs)      | Colunas, lista, dica e montagem                             |
| alterar | `apps/web/src/shared/styles/globals.css`                                                                             | Utilidade `bg-hatch-stripes`                                |
| alterar | `CLAUDE.md` · `.specs/guidelines/frontend.md`                                                                        | Rota e tela novas; padrão do comprometido                   |

## Testes

- **`budgets.progress.spec.ts`** (service com `day` fixo): gasto até hoje e comprometido depois, com subcategorias somadas na principal (CA01); a mesma despesa vira gasto ao mudar o `day` (CA02); receita e transferência fora de tudo (CA03); mês futuro todo comprometido, inclusive em categoria sem orçamento (CA16); despesa do mês seguinte só em `nextMonthCommitted` (CA17); mês passado sem comprometido (CA18); histórico de 6 meses com o orçamento de cada mês e `null` sem orçamento (CA11); `daily` só com categorias orçadas; `commitments` com a categoria principal.
- **`budgets.routes.spec.ts`**: 200 com o formato, 400 com mês inválido, 401 sem sessão. **`isolation.spec.ts`**: transações e orçamentos do outro usuário não entram (CA20). O `route-coverage.spec.ts` já cobre a rota nova.
- **Utils do web**: `budget-rows.spec.ts` (restante, percentual, níveis nas bordas 89,9%/90%/100%/100,1%, sem orçamento; CA09, CA10, CA12); `budget-progress.spec.ts` (livre só das orçadas, valor diário com hoje, negativo, fases, ideal; CA04 a CA07, CA16, CA18); `pace-chart.spec.ts` (pontos acumulados, degraus do comprometido, escala, datas; CA08); `history-bars.spec.ts` (CA11); `attention-items.spec.ts` (cada aviso, ordem, singular e plural, próximo mês só no atual, vazio; CA13 a CA15, CA17).
- **Componentes** (`BudgetsScreen.spec.tsx`, jsdom, services mockados, `vi.useFakeTimers({ toFake: ['Date'] })`): bloco e cartões no atual, passado, futuro e sem orçamento; colunas e "+ comprometido"; lista no celular com "Pede atenção" (CA22); erro com "Tentar de novo" (CA23); dica "já comprometido" no formulário (CA19).
- **Seed** (`seed.spec.ts`): despesas futuras no mês atual e no seguinte, e saldo de hoje das contas igual ao de antes (CA21).
- **Só manual:** CA24 (comparação com os artboards) e a parte visual do CA08 e do CA22 (gráfico e celular de verdade).

## Riscos e rollback

| Risco                                                                                    | Mitigação                                                                                              |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Web e API discordarem do "hoje" na virada do dia                                         | O web calcula com o `today` da resposta, não com o próprio relógio                                     |
| Tela aberta passando da meia-noite fica com o gasto de ontem                             | Aceito: recarregar ou qualquer mutação atualiza; o `useBudgetMonth` já fixa o mês do mesmo jeito       |
| Compromisso cancelado e não excluído reduz o livre                                       | Lembrete na tela (RN12); status "previsto/pago" fica para uma issue própria, se for preciso            |
| Consulta de 6 meses + mês seguinte ficar pesada                                          | Um `groupBy` só, por índice `(user_id, date)`; volume de um usuário é pequeno. Medir se o seed crescer |
| Seed com data futura mudar o saldo de hoje das contas                                    | As futuras ficam fora do cálculo do saldo inicial; o teste do seed confere                             |
| Mês sem dia depois de hoje (hoje = último dia) deixa o seed sem compromisso no mês atual | O seed só grava a do mês atual quando há dia depois de hoje; as do mês seguinte sempre entram          |

**Rollback:** sem migration. Reverter o código remove a rota (aditiva) e as telas voltam ao estado da T19; o seed volta a não ter lançamentos futuros (rodar `pnpm db:seed`).

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa (gráfico em SVG próprio)
- [x] Mudança de contrato de API — **rota nova** `GET /budgets/progress` (aditiva, autenticada); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
