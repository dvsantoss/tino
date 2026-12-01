# Plano — #10 Evolução do patrimônio em 12 meses

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Implementado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/10-evolucao-do-patrimonio-em-12-meses`

## Abordagem

- **Endpoint próprio para a série.** `GET /accounts/net-worth-history` devolve os 12 pontos já somados. Não entra no `GET /accounts`: aquele já devolve 7 datas por conta (mini-gráfico) e a série da T10 tem outras 12 datas e outro uso. Assim o contrato da T11 não muda.
- **A API soma, a web desenha.** Cada ponto é `Σ saldo inicial das contas ativas + Σ transações das contas ativas até a data`, calculado no banco com 1 `account.aggregate` e 12 `transaction.aggregate` em paralelo (mesmo estilo do `getAccountBalances` da T11). Não precisa de SQL cru.
- **Patrimônio = soma com sinal.** Ativos − passivos é igual à soma dos saldos, então a série não classifica ativo/passivo e o último ponto bate com `summarizeNetWorth().netWorth` (CA02).
- **SVG próprio**, como o `Sparkline` da T11 (sem biblioteca de gráfico, sem nova dependência). Caminho no `viewBox 0 0 600 200` com `preserveAspectRatio="none"` e `vector-effect: non-scaling-stroke`, como no artboard.
- **Invalidação de graça.** A query usa a chave `['accounts', 'net-worth-history']`, que está sob o prefixo `ACCOUNTS_QUERY_KEY`; todas as mutations de conta já invalidam esse prefixo, então o gráfico atualiza sem mexer em `useAccountMutations` (CA13).
- **Descartado:** campo `netWorthHistory` dentro do `GET /accounts` (infla toda leitura da lista e mistura dois usos) e série calculada na web a partir do `balanceHistory` por conta (as datas não batem: 7 pontos de 6 meses contra 12 de 11 meses).

## O que já existe e será reaproveitado

- `monthEnd`, `addMonths`, `today`, `toDbDate`, `fromDbDate`, `formatDate(…, 'shortMonth')` de `@repo/shared`.
- Padrão de `accounts.balances.ts` (`balanceHistoryDates`, consultas em paralelo, `day` injetável para testes).
- `summarizeNetWorth` (para o teste de que o último ponto = patrimônio em destaque), `Money` (`tone`), tokens `text-positive`, `text-alert`, `text-muted`, `border-line`, `type-data`.
- `sparklinePath` como referência de escala (aqui com margem de 10px em cima e embaixo, como o artboard).
- Helpers de teste de rota e de usuário do `accounts.routes.spec.ts`; mocks de serviço do `AccountsScreen.spec.tsx`.

## Mudanças por camada

### Banco

Nada: sem migration. Usa o índice `[userId, date]` de `Transaction` e a relação `Transaction.account`.

### API

Módulo `accounts` (já autenticado pelo `currentUser`, sem rota pública).

- **`accounts.net-worth.ts`** (novo):
  - `netWorthHistoryDates(day)`: os 11 fins de mês anteriores (`monthEnd(addMonths(day, i - 11))`, `i` de 0 a 10) + `day`.
  - `getNetWorthHistory(userId, day = today())`: `initial = account.aggregate(_sum.initialBalance, where { userId, archivedAt: null })` e, por data, `transaction.aggregate(_sum.amount, where { userId, account: { archivedAt: null }, date: { lte: toDbDate(date) } })`. Cada ponto = `initial + soma`. O filtro por `userId` vale nas duas consultas (RN01).
- **Rota:** `GET /accounts/net-worth-history` em `accounts.routes.ts`, sem params nem body (nada a validar). Não conflita com `/accounts/:id`, que só existe para `PATCH` e `DELETE`.
- **Controller:** `getNetWorthHistory` chama o service e responde 200.
- **Resposta:** `{ points: [{ date: 'YYYY-MM-DD', amount: number }] }` (12 itens, do mais antigo para o mais recente; `amount` em centavos com sinal).
- **Erros:** só os genéricos do `errorHandler`; não há id nem entrada do usuário.

### Web

- **`services/accounts.ts`:** tipo `NetWorthPoint = { date: IsoDate; amount: number }` e `getNetWorthHistory()`.
- **`hooks/useNetWorthHistory.ts`:** `useQuery({ queryKey: [...ACCOUNTS_QUERY_KEY, 'net-worth-history'], queryFn })`.
- **`utils/net-worth-chart.ts`** (puro, sem React):
  - `netWorthChartPaths(points)` → `{ line, area }`: x = `i * 600 / (n − 1)`, y entre 10 (maior) e 190 (menor); série constante → y = 100 (CA11); `area = line + ' L600 200 L0 200 Z'`. Arredonda a 2 casas, como o `sparklinePath`.
  - `netWorthVariation(points)` → `{ direction: 'up' | 'down' | 'flat'; amount: number }` com `amount` sempre ≥ 0 (último − primeiro; RN07).
  - `netWorthMonthLabels(points)` → `formatDate(date, 'shortMonth')` de cada ponto (sem `toLocaleString`).
- **`components/NetWorthChart.tsx`:** contêiner `relative h-35 md:h-50` (140px / 200px), 3 linhas tracejadas a 25/50/75% (`border-dashed border-line`), SVG `aria-hidden` com a área (`fill-ink/5`) e a linha (Tinta, 2px, `non-scaling-stroke`), e os rótulos abaixo (`flex justify-between`, mono 12px, `text-muted`). No celular, os rótulos de posição par a partir do último ficam `max-md:invisible` (um sim, um não, sempre o último), mantendo o espaço para não desalinhar dos pontos. Rótulos dentro do bloco `aria-hidden`, já que só fazem sentido com o gráfico (CA15).
- **`components/NetWorthVariation.tsx`** (ou trecho do `NetWorthSummary`): linha mono 13px abaixo do número. `up`: `↑ R$ …` em `text-positive`; `down`: `↓ R$ …` em `text-alert`; `flat`: "Sem variação nos últimos 12 meses" em `text-muted`, sem seta. A seta fica `aria-hidden` e há um `sr-only` "Subiu"/"Caiu" antes do valor (CA15).
- **`NetWorthSummary.tsx`:** recebe `history: NetWorthPoint[]`; a `<section>` vira coluna com `gap-6` (linha do número + quadro Ativos/Passivos, como hoje, com a variação sob o número; e o `NetWorthChart` embaixo), mantendo `px-5 pt-8 pb-6 md:px-8`. Conferir contra o artboard se a borda inferior da seção (`border-b border-line`) já existe; se não, incluir.
- **`AccountsScreen.tsx`:** usa `useNetWorthHistory()` além de `useAccounts()`. Carregando se qualquer um estiver pendente; erro se qualquer um falhar, e "Tentar de novo" refaz os dois; sucesso só com os dois (CA14, sem número ou gráfico parcial). Passa `history.data.points` ao `AccountsContent` → `NetWorthSummary`. O estado vazio (sem contas ativas) não mostra gráfico.

## Arquivos

| Ação    | Arquivo                                                                       | Motivo                                                        |
| ------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------- |
| criar   | `apps/api/src/modules/accounts/accounts.net-worth.ts`                         | Datas e soma da série                                         |
| criar   | `apps/api/src/modules/accounts/accounts.net-worth.spec.ts`                    | Testes de datas e do cálculo                                  |
| alterar | `apps/api/src/modules/accounts/accounts.routes.ts`                            | Nova rota                                                     |
| alterar | `apps/api/src/modules/accounts/accounts.controller.ts`                        | Novo handler                                                  |
| alterar | `apps/api/src/modules/accounts/accounts.routes.spec.ts`                       | Testes de rota (isolamento, transferência, futuro, arquivada) |
| alterar | `apps/web/src/domains/accounts/services/accounts.ts`                          | Tipo e chamada                                                |
| criar   | `apps/web/src/domains/accounts/hooks/useNetWorthHistory.ts`                   | Query da série                                                |
| criar   | `apps/web/src/domains/accounts/utils/net-worth-chart.ts` e `.spec.ts`         | Caminho, variação e rótulos                                   |
| criar   | `apps/web/src/domains/accounts/components/NetWorthChart.tsx` e `.spec.tsx`    | Gráfico                                                       |
| alterar | `apps/web/src/domains/accounts/components/NetWorthSummary.tsx`                | Variação e gráfico na seção                                   |
| alterar | `apps/web/src/domains/accounts/components/AccountsScreen.tsx` (+ `.spec.tsx`) | Segunda query; estados da tela; mocks da nova chamada         |
| alterar | `CLAUDE.md`                                                                   | Citar a série de 12 meses na lista do que já existe           |

## Testes

- **`accounts.net-worth.spec.ts`:** `netWorthHistoryDates` (12 datas, fevereiro e virada de ano, como o spec das datas da T11) e `getNetWorthHistory` com `day` fixo: saldo inicial + transações até cada data; conta sem transações vira série constante.
- **`accounts.routes.spec.ts`:** 12 pontos em ordem (CA01); último ponto = soma dos `balance` das contas ativas de `GET /accounts` (CA02); transferência não muda nenhum ponto (CA03); transação futura fora (CA04); conta arquivada fora (CA05); transações de outro usuário não entram (CA06). Datas relativas a `today()`, como a T11.
- **`net-worth-chart.spec.ts`:** escala mín./máx. com margem de 10px, série constante no meio, série que cruza o zero, `up`/`down`/`flat`, rótulos (CA08, CA10, CA11, CA12).
- **Componentes:** `NetWorthChart` (12 rótulos, SVG `aria-hidden`, 3 linhas de grade) e `NetWorthSummary` (variação nos três casos com texto e tom, leitura "Subiu/Caiu"; CA07, CA09, CA15). `AccountsScreen`: carregando e erro com qualquer uma das duas queries, e atualização após mutation (CA13, CA14); os testes da T09 e da T11 seguem iguais, só com o mock da nova chamada.
- **Só verificação manual (⚠️ até o dev confirmar):** fidelidade visual contra o artboard com o seed (CA07, CA10), 390px (CA16) e leitor de tela (CA15). Evidência automática: `curl` na API e o CSS/HTML servido, sem abrir navegador.

## Riscos e rollback

| Risco                                                                         | Mitigação                                                                                               |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Número em destaque e último ponto divergirem durante o refetch (duas queries) | As duas são invalidadas pelo mesmo prefixo; a tela só mostra sucesso com ambas carregadas; teste CA02   |
| Rótulos desalinhados dos pontos (`justify-between` com larguras diferentes)   | Mesmo critério do artboard; no celular os rótulos escondidos usam `invisible` para manter o espaço      |
| Seed rodado antes do dia 22 não bater com os 7.945,65 do artboard             | Já documentado na T11 (Dúvida 9); a verificação manual considera isso                                   |
| Custo: 13 consultas por abertura da tela                                      | Todas indexadas e em paralelo; se pesar, uma consulta agrupada por mês entra numa feature de desempenho |

**Rollback:** sem migration; remover a rota, o módulo `accounts.net-worth.ts` e os componentes novos volta a tela ao estado da T11. O contrato muda só por adição (rota nova).

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [x] Mudança de contrato de API (só adição: `GET /accounts/net-worth-history`)
- [ ] Mudança em autenticação ou sessão

## Adendo — tooltip no gráfico (revisão de 2026-12-01)

**Abordagem.** Interação 100% no web, sem API nova: os 12 pontos já trazem data e valor (RN09). O cartão, a linha e o marcador são **HTML posicionado em %** sobre o contêiner do gráfico, não elementos do SVG: o SVG usa `preserveAspectRatio="none"`, que achataria um círculo.

- **`utils/net-worth-chart.ts`:** novo `netWorthChartCoordinates(points)` → `{ x, y }` por ponto no viewBox (a mesma conta que hoje está dentro de `netWorthChartPaths`, que passa a usá-lo) e `nearestPointIndex(offsetX, width, count)` → índice do ponto mais próximo, limitado a `0..count-1`.
- **`components/NetWorthChart.tsx`:** estado `activeIndex: number | null`; `onPointerMove`/`onPointerDown` calculam o índice pelo `getBoundingClientRect`, `onPointerLeave`/`onPointerCancel` limpam. A área do gráfico ganha `touch-action: pan-y` para o dedo arrastar no horizontal e a página ainda rolar na vertical (CA20). Renderiza `NetWorthTooltip` quando há índice.
- **`components/NetWorthTooltip.tsx` (novo):** linha vertical tracejada, marcador de 8px e cartão. Posição por `left: x%` e `top: y%`; o cartão usa `-translate-x-1/2`, e nas duas pontas se alinha à borda (`translate-x-0` / `-translate-x-full`). Rótulo: `formatDate(date, 'shortMonthYear')`; o último ponto mostra "hoje". Valor com `Money` (sinal "−" no negativo), `pointer-events-none` e `aria-hidden`.
- **Acessibilidade:** o bloco inteiro segue `aria-hidden`, sem foco; nada muda para leitor de tela (CA21).

**Arquivos:** alterar `net-worth-chart.ts` e `.spec.ts`, `NetWorthChart.tsx` e `.spec.tsx`; criar `NetWorthTooltip.tsx`; atualizar `implementation.md`.

**Testes:** util (coordenadas batem com o caminho; `nearestPointIndex` nas pontas, no meio e fora do intervalo); componente (mover o ponteiro mostra mês e valor do ponto certo, sair some, último ponto = "hoje", negativo com "−", cartão `aria-hidden`). No jsdom o `getBoundingClientRect` é simulado; se o evento de ponteiro perder `clientX`, o teste dispara pelo helper de índice. CA18 (aparência) e CA20 (toque e rolagem) ficam ⚠️ até a verificação manual.

**Riscos:** o cartão cortar nas pontas (alinhado à borda) e o dedo roubar a rolagem da página (`touch-action: pan-y`). **Rollback:** reverter os três arquivos; sem migration e sem mudança de contrato.
