# Tarefas — #21 Visão geral: saldo, KPIs e período

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Rota `GET /dashboard/overview`

- **Cobre:** RN01, RN03 a RN07, RN10 a RN12; CA01, CA02, CA05, CA12, CA13, CA14 (parte da API)
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/dashboard/dashboard.{routes,controller,schema,overview}.ts` (+ `dashboard.overview.spec.ts`, `dashboard.routes.spec.ts`, `dashboard.schema.spec.ts`), `apps/api/src/server.ts`, `apps/api/src/isolation.spec.ts`
- **Pronto quando:** a rota responde o formato do plano; os testes do service (com "hoje" fixo) cobrem o saldo no mês atual, passado e futuro, o filtro de contas, a transferência entre conta filtrada e de fora, a conta ignorada no filtro, os fluxos do mês inteiro sem transferências, o `history` de 6 meses e o `hasTransactions`; a rota dá 400 com mês ou conta malformados e 401 sem sessão; o `isolation.spec.ts` e o `route-coverage.spec.ts` passam.

## [x] T02 [Front] Funções puras da Visão geral

- **Cobre:** RN05, RN07, RN08, RN11; CA03, CA04, CA06, CA07, CA08, CA14 (parte da URL)
- **Depende de:** —
- **Arquivos:** `apps/web/src/domains/dashboard/utils/{overview-filters,balance-variation,month-comparison,savings-rate,percent,overview-labels}.ts` (+ specs)
- **Pronto quando:** cada função tem spec com os casos do plano: variação que sobe, cai, zero, sem percentual com início `<= 0`, passado e futuro; tons pelo efeito no bolso e anterior zerado; taxa de 37,0%, negativa, sem receita e média; "18,1%" e "−5,2%"; mês inválido e uuid malformado descartados da URL; "1 – 30 nov 2026", "1 conta", "2 contas".

## [x] T03 [Front] Service, hooks, filtros na URL e invalidação

- **Cobre:** RN02, RN03; CA01, CA11, CA12, CA17
- **Depende de:** T01 (formato da resposta), T02 (`overview-filters`)
- **Arquivos:** `apps/web/src/domains/dashboard/services/dashboard.ts`, `apps/web/src/domains/dashboard/hooks/{useOverview,useOverviewFilters}.ts`, `apps/web/src/domains/transactions/hooks/useCreateTransaction.ts`, `apps/web/src/domains/accounts/hooks/useAccountMutations.ts`
- **Pronto quando:** `useOverview` busca com mês e contas e mantém os dados anteriores ao trocar; `useOverviewFilters` lê e grava `?mes=` e `?conta=`, com o mês atual fora da URL; lançar, editar ou excluir uma transação e criar, editar ou arquivar uma conta invalidam `['dashboard']`; `typecheck` passa.

## [x] T04 [Front] Saldo, faixa de indicadores e livre para gastar

- **Cobre:** RN04, RN05, RN07 a RN09; CA02 a CA10, CA16, CA19
- **Depende de:** T02, T03
- **Arquivos:** `apps/web/src/domains/dashboard/components/{OverviewScreen,BalanceHero,OverviewStats,FreeToSpendCell}.tsx` (+ `OverviewScreen.spec.tsx`), `apps/web/src/app/(app)/page.tsx`
- **Pronto quando:** a página monta o `OverviewScreen` com `Suspense`; o teste do componente mostra os valores do exemplo do artboard (saldo, variação, Receitas, Despesas, Taxa, Livre), o livre sem orçamento com "Criar orçamento →", o carregando e o erro com "Tentar de novo" que refaz todas as consultas, e as setas lidas como "Subiu"/"Caiu"; desktop e celular seguem o `Main` e o `MobileDashboard` (tamanhos 64/48px e 28/22px, celular sem centavos).

## [x] T05 [Front] Seletor de período e filtro de contas

- **Cobre:** RN02, RN03, RN12; CA01, CA11, CA12, CA14, CA19
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/dashboard/components/{PeriodButton,PeriodDialog,AccountFilterButton,AccountFilterDialog}.tsx`, `OverviewScreen.tsx` (+ spec)
- **Pronto quando:** na topbar do desktop aparecem "1 – 30 nov 2026", "Todas as contas" e "Nova transação"; no celular, "Novembro 2026" no cabeçalho e o filtro de contas na linha abaixo; escolher um mês no `PeriodDialog` ou contas no `AccountFilterDialog` muda a URL e todos os blocos (teste do componente); o botão de contas mostra "Todas as contas", o nome da conta ou "2 contas"; conta arquivada não aparece no filtro; os botões têm nome acessível.

## [x] T06 [Front] Estado vazio

- **Cobre:** CA15
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/dashboard/components/OverviewEmptyState.tsx`, `OverviewScreen.tsx` (+ spec)
- **Pronto quando:** sem conta ativa, a tela mostra "Comece criando uma conta" com o link para `/contas`; com contas e nenhuma transação, mostra o saldo e "Nenhuma transação ainda" com o botão que abre o "Nova transação"; um mês sem transação, para quem tem outras, mostra a faixa com R$ 0,00 (teste do componente).

## [x] T07 [Front] Verificação no celular e nos artboards

- **Cobre:** CA02 (visual), CA18
- **Depende de:** T04, T05, T06
- **Arquivos:** `implementation.md` (Como testar e Divergências do design)
- **Pronto quando:** o "Como testar" lista os passos manuais (desktop contra o `Main.dc.html`; 390px contra o `MobileDashboard.dc.html`, sem rolagem horizontal) e as divergências estão registradas (espaço do gráfico até a T22, avatar do celular, linha do filtro no celular, estado vazio). Os CAs ficam ⚠️ até o dev confirmar no navegador.

## [~] T08 [Docs] Fechamento e quality gate

- **Cobre:** CA20
- **Depende de:** T01 a T07
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`, `spec.md`
- **Pronto quando:** `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz, com o resultado no `implementation.md`; o texto de atualização do `CLAUDE.md` (rota `/dashboard/overview` e a Visão geral) e do `frontend.md` (domínio `dashboard`) foi proposto ao dev; a spec está como Implementada.
