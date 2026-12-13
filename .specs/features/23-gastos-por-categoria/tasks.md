# Tarefas — #23 Gastos por categoria

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Teste do mês da tela nas despesas da `trends`

- **Cobre:** RN04, RN05, RN06; CA05, CA06, CA07 (parte da API)
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/dashboard/dashboard.trends.spec.ts`
- **Pronto quando:** o spec cobre o mês da tela passado, atual e fora da janela: `expenses` tem linhas desse mês, e a soma delas é igual à `expense` do mesmo mês e contas na `getDashboardOverview`, com transferência fora, data futura dentro e subcategoria na principal; o spec passa sem mudar o service.

## [x] T02 [Front] Funções puras do widget

- **Cobre:** RN03, RN07, RN08, RN09; CA03, CA04, CA08, CA09 (parte das regras)
- **Depende de:** —
- **Arquivos:** `apps/web/src/domains/dashboard/utils/{category-breakdown,category-share,statement-links}.ts` (+ specs)
- **Pronto quando:** cada função tem spec com os casos do plano: o exemplo do artboard (total R$ 4.312,40, 7 fatias, ordem e empate por nome), mês sem despesas, 5 + resto do celular; "38,3%", "38%", "< 0,1%" e "< 1%"; links da categoria (mês, contas, categoria) e do "Ver tudo" (`tipo=despesa`), com e sem `de`/`ate`, lidos de volta pelo `parseStatementFilters`.

## [x] T03 [Front] Widget "Gastos por categoria" e área de widgets

- **Cobre:** RN05, RN11; CA01 a CA03, CA06 a CA15
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/dashboard/components/{OverviewWidgets,CategorySpending}.tsx` (+ `CategorySpending.spec.tsx`), `OverviewScreen.tsx` (+ `OverviewScreen.spec.tsx`)
- **Pronto quando:** o widget aparece abaixo da faixa com transações e some nos estados vazios da T21; o spec do componente cobre desktop e celular (total, contagem, barra, lista com links, "Ver tudo", "Mostrar mais N"), mês sem despesas, carregando, erro com "Tentar de novo" e o nome acessível da barra; o quality gate completo (`lint`, `format:check`, `typecheck`, `test`, `build`) passa; o roteiro de "Como testar" fica no `implementation.md` para a verificação visual do dev (CA01, CA02, CA08 e CA13 ficam ⚠️ até lá).
