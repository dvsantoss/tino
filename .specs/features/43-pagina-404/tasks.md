# Tarefas — #43 Página 404

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Front] Token Hachura e componente da moeda

- **Cobre:** CA02, CA09 (moeda decorativa), CA10
- **Depende de:** —
- **Arquivos:** `globals.css`, `theme.spec.ts`, `CoinIcon.tsx`, `CoinIcon.spec.tsx`, `ComponentsSection.tsx`
- **Pronto quando:** o `theme.spec.ts` espera o `hatch` e passa; o `CoinIcon` renderiza o SVG do artboard sem hex, decorativo por padrão e com nome quando recebe `label`, com id de hachura único por instância; a vitrine mostra a moeda.

## [x] T02 [Front] Tela 404 e fronteira do app

- **Cobre:** RN02, RN04, CA01, CA03, CA04, CA05, CA06, CA07, CA09
- **Depende de:** T01
- **Arquivos:** `NotFoundScreen.tsx`, `NotFoundScreen.spec.tsx`, `app/not-found.tsx`
- **Pronto quando:** o spec do componente passa; com o build no ar, uma URL inexistente responde 404 com o título "Página não encontrada · tino" e a tela sem rail; uma página temporária de `(app)` que chama `notFound()` mostra a 404 sem moldura (página apagada em seguida).

## [x] T03 [Front] 404 da API vira a tela 404

- **Cobre:** RN01, RN03, CA08
- **Depende de:** T02
- **Arquivos:** `shared/lib/not-found.ts`, `not-found.spec.tsx`, `shared/lib/query-client.ts`, `query-client.spec.ts`, `QueryProvider.tsx`
- **Pronto quando:** os specs passam: `notFoundOn404` lança o erro do Next só no 404, a tela de exemplo do teste troca para a 404 no 404 e mostra o próprio erro no 500, e o `retry` desiste na hora em 404.

## [x] T04 [Docs] Guideline e validação final

- **Cobre:** CA11 e o registro das regras duradouras
- **Depende de:** T01, T02, T03
- **Arquivos:** `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:** o `frontend.md` explica a Hachura, a 404 fora da moldura e o uso de `notFoundOn404`; `lint`, `format:check`, `typecheck`, `test:cov` e `build` passam na raiz; o `implementation.md` registra evidências, divergências e o "Como testar".
