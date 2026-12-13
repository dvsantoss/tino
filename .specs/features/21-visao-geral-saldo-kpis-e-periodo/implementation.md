# Implementação — #21 Visão geral: saldo, KPIs e período

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `feat/21-visao-geral-saldo-kpis-e-periodo` (nada commitado)
- **Feito:** T01 a T08 (rota `GET /dashboard/overview`, funções puras, service, hooks, filtros na URL e invalidação, saldo, faixa de indicadores, livre para gastar, seletor de período, filtro de contas, estado vazio). Quality gate completo verde.
- **Falta:** a verificação visual no desktop e no celular, que é do dev (CA02 na parte visual, CA15 na parte visual, CA18). A atualização do `CLAUDE.md` e do `frontend.md` está proposta na resposta e aguarda aprovação.
- **Próximo passo:** o dev confere o roteiro de "Como testar" no navegador e confirma os ⚠️; aprova o texto dos documentos; depois, commit.

## O que foi implementado

### Banco

- Nada. Sem migration e sem mudança no seed (ele já tem 12 meses de receitas e despesas).

### API

- `modules/dashboard/dashboard.schema.ts`: `overviewQuerySchema` (`month` obrigatório; `accounts` como lista de uuids separada por vírgula, sem repetidos, vazia = ausente).
- `modules/dashboard/dashboard.overview.ts`: `getDashboardOverview(userId, { month, accounts }, day = today())`. Lê as contas ativas, cruza com o filtro (o que não é conta ativa do usuário é ignorado; se nada sobrar, valem todas) e, em paralelo, calcula o saldo no dia anterior ao 1º e no fim do mês (ou hoje), um `groupBy(['date', 'type'])` de receitas e despesas dos 6 meses anteriores até o fim do mês, e se o usuário tem alguma transação.
- `GET /dashboard/overview` (`authenticate` → `validate({ query })`) no `dashboard.routes.ts`, montado no `server.ts`.

### Web

- `domains/dashboard/services/dashboard.ts` (tipos e `getDashboardOverview`), `hooks/useOverview.ts` (`['dashboard', 'overview', month, accountIds]`, `keepPreviousData`), `hooks/useOverviewFilters.ts` (`?mes=` e `?conta=` na URL, mês atual fixo enquanto a tela está aberta).
- `utils/`: `percent.ts`, `balance-variation.ts`, `month-comparison.ts`, `savings-rate.ts`, `overview-labels.ts` e `overview-filters.ts`, todos com spec.
- `components/`: `OverviewScreen` (junta as cinco consultas num só estado de carregando e erro), `BalanceHero`, `OverviewStats` e `StatCell`, `FreeToSpendCell` (sobre o `ProgressSummary` da T20), `PeriodButton` e `PeriodDialog` (ano com setas e grade de 12 meses), `AccountFilterButton` e `AccountFilterDialog` (`CheckboxRow` do extrato) e `OverviewEmptyState`.
- `app/(app)/page.tsx` monta o `OverviewScreen` com `Suspense`.
- `invalidateTransactionQueries` e as mutações de contas também invalidam `['dashboard']`.

## Decisões

| Data       | Decisão                                                                                   | Por quê                                                                                                     | Quem decidiu      |
| ---------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------- |
| 2026-12-13 | Dúvidas 1 a 9 da spec seguem as sugestões                                                 | Aprovação da spec                                                                                           | dev               |
| 2026-12-13 | A API devolve só somas; percentuais, taxa, média, textos e cores são funções puras no web | Mesmo padrão da T20; cada regra ganha teste unitário barato e a resposta não fica presa à tela              | dev (plano)       |
| 2026-12-13 | Livre para gastar reaproveita os hooks e as funções da T20, sem ir na rota nova           | O valor fica igual ao da tela Orçamentos por construção (RN09); a regra mora num lugar só                   | dev (plano)       |
| 2026-12-13 | Sem filtro, Receitas e Despesas incluem contas arquivadas; o saldo, não                   | Bate com o resumo do extrato e com Orçamentos; o saldo segue o patrimônio (só ativas)                       | dev (plano)       |
| 2026-12-13 | Mês inválido na API responde a mensagem que já existe, "Informe um mês válido."           | Reaproveita `BUDGET_MESSAGES.monthInvalid` em vez de criar outra para o mesmo erro                          | agente (premissa) |
| 2026-12-13 | O número do saldo usa Plex Mono 500 (não 800)                                             | Só os pesos 400 e 500 da Plex Mono são carregados; 800 seria um negrito falso do navegador                  | agente (premissa) |
| 2026-12-13 | Os diálogos de período e contas usam o tamanho padrão do `Dialog`                         | O `frontend.md` pede variante, não `className`, para mudar a largura; não vale criar uma variante para isso | agente (premissa) |

## Tentado e descartado

- Usar o `OverviewQuery` (tipo inferido do zod) como parâmetro do service — depois do `transform`, o `accounts` vira obrigatório (podendo ser `undefined`) e os testes não compilavam; o service recebe um tipo próprio, `OverviewFilters`, com `accounts?`.

## Pegadinhas

- Testes de componente comparam o texto com o NBSP do `formatBRL`: escreva a constante como `' '`, não com o caractere colado (um espaço comum passa despercebido).
- O `OverviewScreen` chama três consultas de orçamento; num teste, mocke `@/domains/budgets/services/budgets` e `@/domains/categories/services/categories` além do service da visão geral.
- O `useCreateTransaction.spec.tsx` confere a lista exata de chaves invalidadas: chave nova entra lá também.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada encontrado      | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação                     | Evidência                                                                                                 |
| ---- | ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                           | `overview-filters.spec.ts` (sem nada = mês atual e todas); `OverviewScreen.spec.tsx` (chamada com `[]`)   |
| CA02 | ✅ dados · ⚠️ visual         | `dashboard.overview.spec.ts` (igual ao `getNetWorthHistory`); `OverviewScreen.spec.tsx`; visual com o dev |
| CA03 | ✅                           | `balance-variation.spec.ts`; `OverviewScreen.spec.tsx` ("↑ … (16,0%) desde 1º de novembro")               |
| CA04 | ✅                           | `balance-variation.spec.ts` (início 0 e negativo sem percentual)                                          |
| CA05 | ✅                           | `dashboard.overview.spec.ts` (mês inteiro, sem transferências); `OverviewScreen.spec.tsx`                 |
| CA06 | ✅                           | `month-comparison.spec.ts`; `OverviewScreen.spec.tsx` (`text-positive` nas duas)                          |
| CA07 | ✅                           | `month-comparison.spec.ts`; `OverviewScreen.spec.tsx` ("Sem receitas em outubro")                         |
| CA08 | ✅                           | `savings-rate.spec.ts`; `OverviewScreen.spec.tsx` ("37,0%", "—")                                          |
| CA09 | ✅                           | `OverviewScreen.spec.tsx` ("Até 30/11 · cerca de R$ 111 por dia", com as funções da T20)                  |
| CA10 | ✅                           | `OverviewScreen.spec.tsx` ("Sem orçamento" e "Criar orçamento →" para `/orcamentos?mes=2026-11`)          |
| CA11 | ✅                           | `OverviewScreen.spec.tsx` (outubro no `PeriodDialog` → `/?mes=2026-10`; URL com mês → consulta do mês)    |
| CA12 | ✅                           | `dashboard.overview.spec.ts` (filtro no saldo e nos fluxos); `OverviewScreen.spec.tsx` (URL e botão)      |
| CA13 | ✅                           | `dashboard.overview.spec.ts` (transferência para conta fora do filtro)                                    |
| CA14 | ✅                           | `dashboard.overview.spec.ts` (arquivada, de outro e inexistente ignoradas); `overview-filters.spec.ts`    |
| CA15 | ✅ comportamento · ⚠️ visual | `OverviewScreen.spec.tsx` (sem conta, sem transação e "Nova transação" abrindo o modal)                   |
| CA16 | ✅                           | `OverviewScreen.spec.tsx` (erro sem números e "Tentar de novo")                                           |
| CA17 | ✅                           | `OverviewScreen.spec.tsx` (invalidação recarrega); `useCreateTransaction.spec.tsx`                        |
| CA18 | ⚠️ não verificado            | Manual em 390px ("Como testar", passo 5)                                                                  |
| CA19 | ✅                           | `OverviewScreen.spec.tsx` ("Subiu"/"Caiu" no texto; botões "Período: …" e "Contas: …")                    |
| CA20 | ✅                           | Quality gate abaixo                                                                                       |

## Validações

| Data       | Comando             | Resultado                                           |
| ---------- | ------------------- | --------------------------------------------------- |
| 2026-12-13 | `pnpm lint`         | ✅ sem erros                                        |
| 2026-12-13 | `pnpm format:check` | ✅                                                  |
| 2026-12-13 | `pnpm typecheck`    | ✅                                                  |
| 2026-12-13 | `pnpm test:cov`     | ✅ shared 396, database 39, web 716, api 478 testes |
| 2026-12-13 | `pnpm build`        | ✅ api e web (`/` estática, como as outras telas)   |

## Divergências do design

- `Main.dc.html` — o gráfico ao lado do saldo e o seletor "Receitas × despesas · Saldo · Por categoria" não entram: são da T22. O saldo ocupa a linha sozinho até lá.
- `Main.dc.html` — o botão "Buscar ou perguntar… ⌘K" não entra (fora do escopo da spec).
- `MobileDashboard.dc.html` — o avatar do cabeçalho não entra: a moldura do celular já tem o "Mais", como nas outras telas.
- `MobileDashboard.dc.html` — o filtro de contas não existe no artboard; entrou numa linha abaixo do cabeçalho (Dúvida 3).
- `MobileDashboard.dc.html` — o artboard só põe "Receitas" no estilo de rótulo (mono, caixa alta) e os outros três em texto comum; todos usam o rótulo, como no desktop.
- Período e contas abrem um modal (`Dialog`), que os artboards não mostram; o estado vazio também não tem artboard (Dúvida 9).

## Como testar

1. `pnpm db:up`, `pnpm db:seed`, subir API e web e entrar com o usuário do seed. Abrir a Visão geral (`/`).
2. **Desktop (≥ 768px):** comparar com o `Main.dc.html`. Topbar com "1 – 31 dez 2026", "Todas as contas" e "Nova transação"; "Saldo total · N contas", o valor igual ao patrimônio da tela Contas e a variação "desde 1º de dezembro"; faixa com Receitas, Despesas, Taxa de poupança e Livre para gastar (o mesmo valor de Orçamentos).
3. Clicar no período, ir para o mês anterior: a URL ganha `?mes=`, a variação passa a dizer "em novembro" e a comparação, "vs outubro". Num mês futuro, o saldo é o de hoje e sem variação.
4. Clicar em "Todas as contas", marcar uma conta e aplicar: o botão mostra o nome, o rótulo diz "1 conta", e saldo e fluxos mudam. Lançar uma transação pelo "Nova transação": os números atualizam sem recarregar.
5. **Celular (390px):** comparar com o `MobileDashboard.dc.html`. Cabeçalho com a marca e "Dezembro 2026"; a linha do filtro de contas; saldo em 48px; grade 2×2 sem centavos nos fluxos; sem rolagem horizontal.
6. **Vazio:** um usuário novo (criar conta em `/criar-conta`) vê "Comece criando uma conta"; depois de criar uma conta, vê o saldo e "Nenhuma transação ainda" com o botão que abre o "Nova transação".

## Para os guidelines

- **`CLAUDE.md` (o que já existe):** acrescentar `GET /dashboard/overview?month=&accounts=` (saldo no início e no fim do mês e receitas e despesas do mês e dos 6 anteriores, com filtro de contas ativas) e a página Visão geral (saldo com variação, faixa Receitas · Despesas · Taxa de poupança · Livre para gastar, período e contas na URL, `?mes=` e `?conta=`, e estado vazio).
- **`frontend.md`:** "Visão geral (`domains/dashboard`): os widgets das T22 a T26 recebem o `OverviewFilters` do `useOverviewFilters` e entram na chave `['dashboard', …]`, que transações e contas já invalidam. Valor que existe em outra tela (o livre para gastar) é reaproveitado com os hooks e as funções dela, nunca recalculado."
