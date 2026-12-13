# Tarefas — #25 Sankey "para onde foi o dinheiro"

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Rota `GET /dashboard/flow` com receitas e despesas por categoria e subcategoria

- **Cobre:** RN01, RN02, RN03, RN04, RN05, RN06, RN08, RN10; CA04, CA05, CA06, CA08 (lado da API)
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/dashboard/dashboard.flow.ts` (+ `.spec.ts`), `dashboard.controller.ts`, `dashboard.routes.ts` (+ `.spec.ts`)
- **Pronto quando:** a rota exige sessão, valida `month` e `accounts` e devolve `income`, `expenses` e `subcategoryExpenses` em centavos positivos, ordenados do maior para o menor; as somas batem com `income` e `expense` da overview no mesmo mês e contas; os testes de `dashboard.flow.spec.ts`, `dashboard.routes.spec.ts` e `route-coverage.spec.ts` passam.

## [x] T02 [Front] Funções puras: nós do fluxo e layout do Sankey

- **Cobre:** RN03, RN05, RN07, RN09, RN10, RN11; CA02, CA03, CA06, CA07 (lógica)
- **Depende de:** T01 (formato da resposta)
- **Arquivos:** `apps/web/src/domains/dashboard/services/dashboard.ts`, `utils/money-flow.ts` (+ `.spec.ts`), `utils/sankey-layout.ts` (+ `.spec.ts`)
- **Pronto quando:** `buildMoneyFlow` ordena, agrupa (até 5 destinos e 3 fontes), cria "Sobrou" ou "Do saldo" e troca para subcategorias; `layoutSankey` reproduz as medidas do artboard em 900px, escala pela largura, mantém barras de pelo menos 1px e rótulos a 16px ou mais um do outro; os testes passam.

## [x] T03 [Front] Widget "Para onde foi o dinheiro" na Visão geral

- **Cobre:** CA01, CA03, CA06, CA07, CA09, CA10, CA11, CA12, CA13, CA14, CA15
- **Depende de:** T02
- **Arquivos:** `apps/web/src/shared/hooks/useElementWidth.ts` (+ `.spec.ts`), `shared/styles/globals.css`, `domains/dashboard/hooks/useMoneyFlow.ts`, `components/SankeyDiagram.tsx`, `components/MoneyFlow.tsx` (+ `.spec.tsx`), `components/OverviewScreen.tsx` (+ `.spec.tsx`), `.specs/guidelines/frontend.md`
- **Pronto quando:** o widget aparece só no desktop, numa linha inteira depois do calendário, com a alternância, o diagrama, a tabela para leitor de tela e os estados carregando, erro e vazio; some no estado vazio da T21 e no celular (sem chamar a rota); os testes do componente e da tela passam; `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz. A verificação visual e a atualização ao vivo ficam ⚠️ para o dev.
