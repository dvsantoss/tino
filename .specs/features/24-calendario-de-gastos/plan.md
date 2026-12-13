# Plano — #24 Calendário de gastos

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/24-calendario-de-gastos`

## Abordagem

- **Rota nova `GET /dashboard/daily?month=&accounts=`, com a soma de cada dia feita no servidor.** Nenhuma resposta existente serve: a `GET /transactions/summary` dá o total **líquido** do dia (receita + despesa), e a `trends` só tem o total por mês. A rota usa a mesma query (`overviewQuerySchema`) e o mesmo `resolveOverviewAccounts` da Visão geral, então o filtro de contas e as contas arquivadas se comportam como na faixa e na T23 (RN04).
- **A API também escolhe o pico.** O pico pede a descrição da maior despesa do dia, que só o banco tem; devolver a lista de despesas para o web escolher seria levar dado bruto ao cliente. A API devolve o pico pronto (data, valor do dia e descrição), já restrito aos dias até o `today()` dela (Dúvidas 4 e 5).
- **O web faz a conta de exibição.** A grade (semanas e colunas), os tons, a média, os textos do tooltip e os links são **funções puras** em `domains/dashboard/utils`, sobre os totais que a API mandou, como o percentual da T23. Passado e futuro são separados pelo `today` da **resposta**, nunca pelo relógio do navegador (regra do `frontend.md`, "Gasto × comprometido").
- **Tons por posição (quartis), não por faixas fixas (Dúvida 2).** Os dias passados com gasto são ordenados; o tom de um dia é `ceil(4 × posição ÷ total de dias com gasto)`, em que a posição é quantos dias gastaram até esse valor (empate fica com a posição mais alta, então valores iguais têm o mesmo tom). Cada tom fica com cerca de 1/4 dos dias, o maior dia é sempre o tom 4, e um mês com um dia só de gasto pinta esse dia no 4.
- **Sem biblioteca de gráficos.** O calendário é uma tabela de células HTML com classes do Tailwind: cada dia é um link de verdade (clique, foco, voltar do navegador), os tons vêm dos tokens (`bg-ink/6` a `bg-ink/62`) e o leitor de tela lê a tabela. O ECharts desenharia num `canvas`, sem links, pediria as cores em string no JS (esbarra na regra "hex só no `globals.css`") e somaria centenas de KB. Fica descartado também para esta tarefa; a única candidata restante é o Sankey (T25). O `frontend.md` é atualizado com isso.
- **Mesmo padrão de cache e espera da T23.** A query `['dashboard', 'daily', mês, contas]` fica sob `['dashboard']`, que lançar, editar e excluir transação (e mexer em contas e categorias) já invalida (CA15). O widget recebe o resultado da query por prop e tem carregando e erro próprios.
- **Descartado:** reaproveitar a `trends` acrescentando os dias (a resposta de 12 meses cresceria para um dado que só o calendário usa) e calcular os dias no web a partir do extrato (a issue proíbe somar no cliente, e o extrato é paginado).

## O que já existe e será reaproveitado

- **API:** `overviewQuerySchema` (mês e contas), `resolveOverviewAccounts` (contas válidas do usuário; sem filtro, `null`, para as arquivadas entrarem), `authenticate`, `validate`; `toDbDate`, `fromDbDate`, `monthKeyToDate`, `monthEnd`, `addDays`, `today` de `@repo/shared`; `startTestServer` e `sessionCookie` nos testes de rota.
- **Web:** `useOverviewFilters`, `DASHBOARD_QUERY_KEY` e a invalidação de `['dashboard']`; `OverviewWidgets` (área de widgets da T23, que recebe o novo widget como filho); `statement-links.ts` (com `serializeStatementFilters` e `defaultFilters` do extrato); `formatDate` (`numericDayMonth` = "05/11", `longDay` = "5 de novembro", `month` = "novembro"), `formatBRL` (com `withCents: false` para a média), `dayOfWeek`, `daysInMonth` de `@repo/shared`; `Money`, `Button`; o padrão de carregando, erro e "Tentar de novo" do `CategorySpending`.

## Mudanças por camada

### Banco

Nada. Sem migration; o índice `[userId, date]` de `Transaction` atende a consulta do mês. O seed já tem despesas espalhadas pelo mês atual e despesas futuras no fim dele, o que mostra dias passados, futuros e sem gasto.

### API

Módulo `dashboard`, rota **autenticada** `GET /dashboard/daily`, query `overviewQuerySchema` (`month` obrigatório `YYYY-MM`, `accounts` opcional separado por vírgula; inválido → 400 com as mensagens já existentes).

`dashboard.daily.ts`:

```ts
export type DailyAmount = { date: IsoDate; amount: number }; // despesa do dia, positiva; 0 sem despesa
export type DailyPeak = { date: IsoDate; amount: number; description: string };

export type DashboardDaily = {
  month: MonthKey;
  today: IsoDate;
  days: DailyAmount[]; // todos os dias do mês, em ordem, futuros incluídos (o "previsto" do tooltip)
  peak: DailyPeak | null; // dia até hoje com maior despesa; null sem despesa até hoje
};

export async function getDashboardDaily(
  userId,
  { month, accounts },
  day = today(),
): Promise<DashboardDaily>;
```

- **Dias:** um `prisma.transaction.groupBy({ by: ['date'], where: { userId, type: 'EXPENSE', accountId?, date: mês }, _sum: { amount } })`; o valor do dia é `−_sum.amount`. Subcategoria entra porque a soma é por dia, sem olhar a categoria; transferência e receita ficam fora pelo `type` (RN02, RN03). Os dias sem linha saem com 0.
- **Pico:** entre os dias `<= day`, o de maior valor; empate, o mais cedo. Depois, um `findFirst` das despesas desse dia (mesmo filtro de contas), `orderBy: [{ amount: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }]` (o mais negativo é o maior gasto; empate, a lançada primeiro), só com `description`.
- **Dados do usuário:** todo `where` leva `userId`; conta de outro usuário no filtro já cai fora no `resolveOverviewAccounts` (RN01).
- `dashboard.controller.ts`: `getDaily`, igual ao `getTrends`. `dashboard.routes.ts`: a rota com `authenticate` e `validate({ query: overviewQuerySchema })` (o `route-coverage.spec.ts` confere o `authenticate`).

### Web

**Service e hook:**

- `services/dashboard.ts`: tipo `DashboardDaily` (o mesmo da API) e `getDashboardDaily({ month, accountIds })`, como o `getDashboardTrends`.
- `hooks/useDailySpending.ts`: `useQuery({ queryKey: [...DASHBOARD_QUERY_KEY, 'daily', month, accountIds], placeholderData: keepPreviousData })`.

**Funções puras** (`domains/dashboard/utils/spending-calendar.ts`):

```ts
type IntensityLevel = 0 | 1 | 2 | 3 | 4;
type CalendarDay = {
  date: IsoDate;
  day: number;
  phase: 'past' | 'future'; // past = até o today da resposta
  amount: number;
  level: IntensityLevel | null; // null no futuro
};
type SpendingCalendar = {
  weeks: (CalendarDay | null)[][]; // linhas de domingo a sábado; null fora do mês
  average: number | null; // centavos; null sem dia passado (mês futuro)
  hasExpense: boolean; // algum dia (passado ou futuro) com despesa
  pastTotal: number;
};

function buildSpendingCalendar(daily: DashboardDaily): SpendingCalendar;
function intensityLevels(amounts: number[]): IntensityLevel[]; // a regra por posição (Dúvida 2)
function dayTooltip(day: CalendarDay): string; // "05/11 · R$ 1.650,00", "08/11 · sem gastos", "23/11 · ainda vai chegar", "23/11 · R$ 99,90 previsto"
function dayLabel(day: CalendarDay): string; // leitor de tela: "5 de novembro, R$ 1.650,00" / "23 de novembro, ainda vai chegar"
```

- **Semanas (RN09):** a primeira linha começa com `dayOfWeek(dia 1)` células vazias; a última é completada até sábado. Só as linhas necessárias (4 a 6).
- **Média (RN07, Dúvida 3):** `pastTotal ÷ dias passados`, arredondada ao centavo; dias passados = todos no mês passado, até `today` no atual, nenhum no futuro (`null`). A tela mostra sem centavos ("R$ 196").

**Link para o extrato** (`statement-links.ts`): `dayStatementHref({ date, accountIds }, currentMonth)` → `/transacoes?de=2026-11-05&ate=2026-11-05&conta=…&tipo=despesa` (Dúvida 8). A função interna `statementHref` passa a receber o `Period` em vez do mês; as duas exportações da T23 continuam com a mesma assinatura e o mesmo resultado (cobertas pelos testes que já existem).

**Componente** `components/SpendingCalendar.tsx`. Props: `query: UseQueryResult<DashboardDaily>`, `accountIds`, `currentMonth`, `isDesktop`.

- **Moldura:** a mesma `section` da T23 (desktop `flex-[1_1_340px] min-w-0 px-8 py-6 gap-3.5`; celular `px-5 py-6 gap-3 border-b border-line`), com `<h2>` "Gastos por dia" (`type-section-title`) e a média à direita (13px, `text-muted`): "Média R$ 196" no desktop, "média R$ 196" no celular; sem média no mês futuro.
- **Grade:** `<table>` com `table-fixed`, `border-separate` e `border-spacing-1` (os 4px do artboard; margem negativa de 4px para alinhar as bordas). `<thead>` com "dom … sáb" (mono 12px) ou "D S T Q Q S S" (11px, centralizado), cada `<th>` com `abbr` do nome inteiro. Cada dia é uma célula de 40px com o número (mono 12px, 11px no celular) no canto, `aria-hidden`, e o `dayLabel` em `sr-only`:
  - tom 0: `bg-paper border border-surface-active`; tons 1 a 4: `bg-ink/6`, `bg-ink/16`, `bg-ink/32`, `bg-ink/62`, sem borda; número em `text-ink`, e em `text-paper` no tom 4;
  - futuro: `bg-paper border border-dashed border-line text-muted`;
  - **com despesa** (passado ou futuro): o conteúdo é um `<Link>` com `focus-ring` que ocupa a célula; sem despesa, um `<span>`.
- **Tooltip (desktop, Dúvida 7):** um `span` `aria-hidden` dentro da célula, com o `dayTooltip`, que aparece em `group-hover` e `group-focus-within` (cartão `bg-paper border border-line font-mono text-xs`, acima da célula). Decorativo, porque o `dayLabel` já leva o mesmo conteúdo ao leitor de tela; no celular não é renderizado (o toque vai direto ao extrato).
- **Rodapé (desktop e celular, Dúvida 6):** mono 12px, `text-muted`, `flex-wrap justify-between`: à esquerda "Pico: 05/11 · aluguel", ou "Nenhuma despesa em novembro." sem despesa no mês (Dúvida 9); à direita a legenda "menos ■■■■■ mais" (quadrados de 12px com borda `surface-active`), `aria-hidden`. Mês com despesa só no futuro: sem pico e sem a mensagem.
- **Estados:** carregando → "Carregando gastos por dia…" (`role="status"`); erro → "Não foi possível carregar os gastos por dia." e "Tentar de novo" (`role="alert"`, chama o `refetch`); o título fica em todos.

**Integração** (`OverviewScreen.tsx`): `const daily = useDailySpending(filters)` ao lado do `useTrends`, e `<SpendingCalendar …/>` logo depois do `CategorySpending` dentro do `OverviewWidgets`. Some com ele no estado vazio da T21 (CA13).

**Contraste dos tons** (texto sobre o fundo composto em Papel): `text-ink` sobre `ink/32` ≈ 7,8:1; `text-paper` sobre `ink/62` ≈ 4,8:1; `text-muted` sobre Papel já está no `theme.spec.ts`. Os dois pares novos entram no `theme.spec.ts` se ele aceitar cor composta; senão, ficam registrados no `implementation.md`.

**Documentação:** `frontend.md` (a frase "a biblioteca de gráficos só entra para gráficos de verdade (ECharts, na T21)" passa a dizer que nenhum gráfico usou biblioteca até aqui e que o ECharts segue candidato só para o Sankey) e o parágrafo de abertura do `CLAUDE.md` (rota `GET /dashboard/daily` e o widget), propostos ao dev no fechamento.

## Arquivos

| Ação    | Arquivo                                                                          | Motivo                                                     |
| ------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| criar   | `apps/api/src/modules/dashboard/dashboard.daily.ts` (+ `.spec.ts`)               | Despesa de cada dia do mês e o pico                        |
| alterar | `apps/api/src/modules/dashboard/dashboard.controller.ts`                         | `getDaily`                                                 |
| alterar | `apps/api/src/modules/dashboard/dashboard.routes.ts` (+ `.spec.ts`)              | Rota autenticada `GET /dashboard/daily`                    |
| alterar | `apps/web/src/domains/dashboard/services/dashboard.ts`                           | Tipo e chamada da rota                                     |
| criar   | `apps/web/src/domains/dashboard/hooks/useDailySpending.ts`                       | Query com cache sob `['dashboard']`                        |
| criar   | `apps/web/src/domains/dashboard/utils/spending-calendar.ts` (+ `.spec.ts`)       | Semanas, tons, média, tooltip e rótulo                     |
| alterar | `apps/web/src/domains/dashboard/utils/statement-links.ts` (+ `.spec.ts`)         | `dayStatementHref`                                         |
| criar   | `apps/web/src/domains/dashboard/components/SpendingCalendar.tsx` (+ `.spec.tsx`) | O widget, com estados e as duas larguras                   |
| alterar | `apps/web/src/domains/dashboard/components/OverviewScreen.tsx` (+ `.spec.tsx`)   | Monta o widget depois de "Gastos por categoria"            |
| alterar | `.specs/guidelines/frontend.md`                                                  | Sem biblioteca de gráficos; ECharts só candidato ao Sankey |

## Testes

- **`dashboard.daily.spec.ts`** (banco de teste): `days` tem todos os dias do mês, em ordem, com 0 nos sem despesa; a soma de `days` é igual à `expense` da `getDashboardOverview` no mesmo mês e contas; subcategoria entra; receita e transferência ficam fora; com filtro, só as contas escolhidas; sem filtro, conta arquivada entra; dados de outro usuário não entram; despesa futura aparece no dia dela; pico: maior dia até hoje, uma despesa futura maior não vira pico, empate fica com o dia mais cedo, a descrição é a da maior despesa do dia e, no empate, a lançada primeiro; mês sem despesa até hoje ou mês futuro → `peak: null`.
- **`dashboard.routes.spec.ts`:** `GET /dashboard/daily` sem sessão → 401; `month` inválido → 400; com sessão → 200 com `month`, `today`, `days` e `peak`.
- **`spending-calendar.spec.ts`:** novembro 2026 (5 linhas, dia 1 no domingo, 5 células vazias no fim); fevereiro 2026 (4 linhas exatas); agosto 2026 (dia 1 no sábado, 6 linhas); tons: o exemplo do artboard, maior dia no 4, valores iguais com o mesmo tom, um dia só no 4, zero no 0, futuro `null`; média do mês atual (R$ 4.312,40 ÷ 22), passado (÷ dias do mês) e futuro (`null`); os quatro textos do tooltip e os rótulos.
- **`statement-links.spec.ts`:** `dayStatementHref` com `de` = `ate` = a data, `tipo=despesa` e as contas; ida e volta pelo `parseStatementFilters`; os testes da T23 continuam passando sem mudança.
- **`SpendingCalendar.spec.tsx`** (jsdom, query falsa): desktop com "Média R$ 196", cabeçalho, número de células, tons (por `data-level`), dia futuro tracejado, pico e legenda; dia com despesa é link com o `href` do extrato e dia sem despesa não é; tooltip no hover só no desktop; `sr-only` com o rótulo; celular com "média", "D S T Q Q S S", pico e legenda; mês futuro sem média; mês sem despesa com a mensagem; carregando; erro com "Tentar de novo" chamando o `refetch`.
- **`OverviewScreen.spec.tsx`:** o widget aparece com transações e some nos estados vazios da T21.
- **Só manual:** a aparência fiel aos artboards no desktop e no celular, os dois widgets dividindo a linha no desktop, o tooltip ao passar o ponteiro e com Tab, o voltar do navegador depois do clique (CA11) e a atualização depois de lançar uma transação (CA15, além da invalidação que já existe).

## Riscos e rollback

| Risco                                                                   | Mitigação                                                                                                       |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Total do calendário divergir da célula Despesas                         | Teste que compara a soma de `days` com a `expense` da overview no mesmo mês e contas                            |
| Web e API discordarem de "hoje" na virada do dia                        | O web usa o `today` da resposta, nunca o próprio relógio                                                        |
| Tooltip cortado na borda do widget (primeira linha, colunas das pontas) | Cartão acima da célula, alinhado à esquerda nas colunas da esquerda e à direita nas da direita; conferir manual |
| Mês de 6 linhas deixar o widget mais alto que o vizinho                 | Aceito: a área usa `flex-wrap` e o fundo de linhas do artboard; cada widget tem a altura do próprio conteúdo    |
| Dois widgets na linha deixarem o calendário estreito em telas médias    | `flex-[1_1_340px]` quebra para a linha de baixo abaixo de ~700px úteis, como no artboard                        |

Rollback: rota nova e aditiva, sem migration e sem mudança nas rotas existentes. Reverter os commits basta.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa (sem biblioteca de gráficos)
- [ ] Mudança de contrato de API — não precisa (rota nova, autenticada; nenhuma existente muda)
- [ ] Mudança em autenticação ou sessão — não precisa
