# Implementação — #26 Widgets: saldo por conta e últimas transações

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `feat/26-saldo-por-conta-e-ultimas-transacoes` (nada commitado)
- **Feito:** T01 a T03: as rotas `GET /dashboard/accounts` e `GET /dashboard/recent`; as funções puras e os links; os widgets "Últimas transações" e "Saldo por conta" na Visão geral (no desktop e no celular, e o "Saldo por conta" também no estado "nenhuma transação" da T21). Validação completa verde.
- **Falta:** a verificação visual (fidelidade aos artboards e linha 2/3 + 1/3) e a atualização ao vivo, que são do dev (CAs marcados ⚠️). Também falta aprovar a atualização do parágrafo de abertura do `CLAUDE.md`.
- **Próximo passo:** seguir o roteiro de "Como testar" no navegador e confirmar os ⚠️; depois, commit (`/commit-plan`).

## O que foi implementado

### Banco

- Nada. Sem migration e sem mudança no seed.

### API

- `dashboard.overview.ts`:
  - `overviewEndDate(month, day)` (hoje no mês atual ou futuro, último dia no passado) saiu de dentro da `getDashboardOverview`, que passou a usá-la;
  - `resolveOverviewAccounts` agora devolve também `accounts` (id, nome, tipo, saldo inicial), em ordem de criação (`createdAt`, `id`).
- `dashboard.accounts.ts`: `getDashboardAccounts` → `{ month, endDate, accounts: [{ id, name, type, balance }] }`. As contas vêm do `resolveOverviewAccounts` (só ativas; com filtro, as escolhidas). O saldo é o inicial mais um `groupBy` por `accountId` até `endDate`, com transferências.
- `dashboard.recent.ts`: `getDashboardRecent` → `{ month, today, items: TransactionListItem[] }`.
  - Período: do dia 1 até `overviewEndDate`. Num mês futuro, a lista volta vazia sem consulta.
  - Contas: com filtro, as resolvidas; sem filtro, nenhuma, então as arquivadas entram, como no extrato.
  - `where`: o `buildStatementWhere` do extrato. As linhas vêm do `findStatementItems` (`take: 6`).
- `transactions.service.ts`: `findStatementItems(userId, where, { skip, take })` saiu do `listTransactions`. É o `findMany` com `LIST_ORDER`, o `include`, as contas de destino das transferências e o mapeamento. O `listTransactions` passou a chamá-la com a paginação; o comportamento não mudou.
- Rotas autenticadas `GET /dashboard/accounts` e `GET /dashboard/recent`, com `overviewQuerySchema`; `getAccounts` e `getRecent` no controller.

### Web

- `services/dashboard.ts`:
  - tipos `AccountBalance`, `DashboardAccounts` e `DashboardRecent`;
  - `getDashboardAccounts` e `getDashboardRecent`.
- `hooks/useAccountBalances.ts` e `hooks/useRecentTransactions.ts`: queries `['dashboard', 'accounts' | 'recent', mês, contas]` com `keepPreviousData`.
- `utils/account-bars.ts`: `buildAccountBars` ordena do maior saldo para o menor (empate por nome) e calcula `fraction` (|saldo| ÷ maior |saldo|), `negative` e `typeLabel`.
- `utils/recent-labels.ts`: `recentDayLabel(date, today)` → "Hoje", "Ontem" ou "20 nov".
- `utils/statement-links.ts`:
  - `monthStatementHref` leva ao extrato do mês e das contas;
  - `transactionDetailHref` leva ao mesmo extrato com `transacao=`;
  - o `statementHref` interno ganhou o `detailId`, repassado ao `serializeStatementFilters`, que já o aceitava.
- `components/RecentTransactions.tsx`:
  - desktop: grade `64px / 1fr / 150px / 120px`, igual ao artboard;
  - celular: amostra, descrição, "Hoje · Alimentação" e o valor;
  - cada linha é um `Link` para o detalhe; os valores e a transferência usam os helpers do extrato;
  - estados carregando, erro e vazio.
- `components/AccountBalances.tsx`:
  - nome, "· tipo", saldo (`Money`, em Alerta quando negativo);
  - trilho `bg-surface-active` com a barra `bg-ink` ou `bg-alert`, `aria-hidden`;
  - estados carregando e erro.
- `OverviewScreen.tsx`:
  - desktop: depois do Sankey, "Saldo por conta" à esquerda e "Últimas transações" à direita;
  - celular: "Saldo por conta" e depois "Últimas transações" (a mesma ordem, sem condicional);
  - no estado "nenhuma transação", um `OverviewWidgets` só com o "Saldo por conta", abaixo do convite.

## Decisões

| Data       | Decisão                                                                                                | Por quê                                                                                | Quem decidiu           |
| ---------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------- |
| 2026-12-13 | Dúvidas 1 a 10 da spec com as sugestões                                                                | Spec aprovada "com o recomendado"                                                      | dev                    |
| 2026-12-13 | Larguras `flex-[2_1_620px]` e `flex-[1_1_340px]` (o plano dizia 480 e 280px)                           | São as do artboard; o plano foi corrigido                                              | agente (implementação) |
| 2026-12-13 | Link do detalhe pelo `serializeStatementFilters(…, detailId)`, sem concatenar a query na mão           | O serializador já tratava o `transacao=` e a codificação; uma só forma de montar a URL | agente (implementação) |
| 2026-12-13 | Lados invertidos no desktop: "Saldo por conta" à esquerda (1/3) e "Últimas transações" à direita (2/3) | Pedido depois da implementação                                                         | dev                    |

## Tentado e descartado

- Concatenar `&transacao=` depois do `monthStatementHref`: funcionava, mas duplicava o que o serializador já faz.

## Pegadinhas

- O rótulo de subcategoria do extrato é "Alimentação › Mercado" (com "›"), e o widget mostra o mesmo.
- O `formatBRL` usa espaço não separável depois de "R$": nos testes, normalize o `aria-label` e o `textContent` (`replaceAll(' ', ' ')`).
- `buildStatementWhere` exige `q`, `categories` e `types` no objeto (o tipo vem do zod, com chaves obrigatórias que aceitam `undefined`).

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                                                                                                                                                        | Onde                                                             | Severidade | O que estava sendo feito |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------- | ------------------------ |
| 2026-12-13 | O "Saldo inicial" do formulário de conta não usava a máscara de valor dos outros formulários (vírgula e milhar automáticos). **Corrigido a pedido do dev:** `formatTypedSignedAmount` em `shared/utils/amount-input.ts` (a mesma máscara, mantendo o "−" do começo, porque saldo inicial pode ser negativo) | `apps/web/src/domains/accounts/components/AccountFormDialog.tsx` | baixa      | Revisão da T26 pelo dev  |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                          |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️ não verificado | `OverviewScreen.spec.tsx`: depois do Sankey, "Saldo por conta" e depois "Últimas transações". Falta a aparência no navegador (dev) |
| CA02 | ✅                | `account-bars.spec.ts` (ordem e tipos do exemplo) · `AccountBalances.spec.tsx` · `dashboard.accounts.spec.ts` (saldos)             |
| CA03 | ✅                | `account-bars.spec.ts` (1; ≈ 0,575; ≈ 0,031) · `AccountBalances.spec.tsx` (larguras 100%, 57,5%, 3,1%)                             |
| CA04 | ✅                | `account-bars.spec.ts` · `AccountBalances.spec.tsx` ("−R$ 1.284,90" em Alerta, barra `bg-alert`, por último)                       |
| CA05 | ✅                | `dashboard.accounts.spec.ts`: soma = `balance.end` da overview no mês atual, num passado e com filtro; mês passado no último dia   |
| CA06 | ✅                | `dashboard.recent.spec.ts` (as 6, ordem e desempate) · `RecentTransactions.spec.tsx` (data, descrição, amostra, valor com sinal)   |
| CA07 | ✅                | `dashboard.recent.spec.ts`: a despesa do dia 23 fica fora com hoje em 22                                                           |
| CA08 | ✅                | `dashboard.recent.spec.ts` (uma linha com `toAccount`) · `RecentTransactions.spec.tsx` ("Conta corrente → Carteira")               |
| CA09 | ✅                | testes de mês e filtro nas duas rotas · `OverviewScreen.spec.tsx` (chamadas com o mês e as contas da URL)                          |
| CA10 | ⚠️ não verificado | `RecentTransactions.spec.tsx`: link com `transacao=<id>`. Falta abrir o painel no navegador (dev)                                  |
| CA11 | ✅                | `RecentTransactions.spec.tsx` ("Ver extrato →" com mês e contas) · `AccountBalances.spec.tsx` ("Contas →" = `/contas`)             |
| CA12 | ✅                | `RecentTransactions.spec.tsx`: "Nenhuma transação em novembro até hoje."                                                           |
| CA13 | ✅                | `OverviewScreen.spec.tsx`: sem transações, só "Saldo por conta"; sem contas, nenhum                                                |
| CA14 | ✅                | carregando e erro com "Tentar de novo" nos dois specs de componente                                                                |
| CA15 | ⚠️ não verificado | `OverviewScreen.spec.tsx`: invalidar transações recarrega as duas rotas; contas já invalidam `['dashboard']`. Falta ao vivo (dev)  |
| CA16 | ⚠️ não verificado | `RecentTransactions.spec.tsx` (celular) · `OverviewScreen.spec.tsx` (última seção). Falta a aparência no navegador (dev)           |
| CA17 | ✅                | seções com título (`getByRole('region', { name })`), lista de links com nome completo, barras `aria-hidden`                        |
| CA18 | ✅                | Validações abaixo                                                                                                                  |

## Validações

| Data       | Comando             | Resultado                                       |
| ---------- | ------------------- | ----------------------------------------------- |
| 2026-12-13 | `pnpm lint`         | ✅ (um erro do meu spec corrigido)              |
| 2026-12-13 | `pnpm format:check` | ✅                                              |
| 2026-12-13 | `pnpm typecheck`    | ✅                                              |
| 2026-12-13 | `pnpm test`         | ✅ api 550 · web 900 · shared 398 · database 39 |
| 2026-12-13 | `pnpm build`        | ✅                                              |

## Divergências do design

- `Main.dc.html`:
  - Sem a caixa "Fatura do cartão · vence …" (Dúvida 5).
  - O subtítulo da conta é o tipo, não "Banco principal" (Dúvida 3).
  - Subcategoria aparece como "Alimentação › Mercado", como no extrato.
  - Transferência como no extrato: amostra cinza, "De → Para" e "⇄ R$ …" em cinza (Dúvida 6).
  - Lados invertidos: "Saldo por conta" à esquerda e "Últimas transações" à direita (pedido do dev).
- `MobileDashboard.dc.html`:
  - 6 linhas em vez de 5;
  - "Saldo por conta" também no celular, antes das últimas transações (Dúvida 9).

## Como testar

1. `pnpm db:up && pnpm db:seed`, `pnpm dev`. Entrar com o usuário do seed e abrir a Visão geral no desktop (1440px). Esperado: depois do Sankey, uma linha com "Saldo por conta" (1/3) à esquerda e "Últimas transações" (2/3) à direita (o `Main.dc.html` tem os lados ao contrário; a inversão foi pedida pelo dev). As 6 transações vão até hoje, sem as despesas futuras do seed no fim do mês. As contas aparecem do maior saldo para o menor, com a barra cheia na maior.
2. Somar os saldos de "Saldo por conta" e comparar com o Saldo total do hero: devem ser iguais. Trocar para o mês passado: os dois mudam, e a soma continua igual.
3. Filtrar uma conta: os dois widgets passam a mostrar só ela; uma transferência dela aparece numa linha só, com "De → Para".
4. Clicar numa linha: abre `/transacoes` do mês com o painel de detalhe daquela transação. "Ver extrato →" abre o extrato do mês e das contas; "Contas →" abre a tela Contas.
5. Lançar uma despesa com data de hoje pelo botão "Nova transação": ela aparece no topo das "Últimas transações", e o saldo da conta cai, sem recarregar a página. Arquivar uma conta na tela Contas e voltar: ela some de "Saldo por conta".
6. Escolher um mês futuro: "Nenhuma transação em <mês> até hoje."
7. Celular (390px): "Saldo por conta" e depois "Últimas transações" como a última seção, com "Hoje · Alimentação" e "Ver todas →", no layout do `MobileDashboard.dc.html`.
8. Com um usuário novo (cadastro) que tem conta mas nenhuma transação: abaixo do convite "Nenhuma transação ainda" aparece "Saldo por conta" com os saldos iniciais. Conferir que o espaçamento entre os dois blocos fica bom.

## Para os guidelines

- Parágrafo de abertura do `CLAUDE.md`: incluir as rotas `GET /dashboard/accounts` (saldo de cada conta ativa na data do Saldo total) e `GET /dashboard/recent` (as 6 últimas do mês até hoje, pelo `where` do extrato) e os widgets "Últimas transações" e "Saldo por conta" (proposto ao dev).
