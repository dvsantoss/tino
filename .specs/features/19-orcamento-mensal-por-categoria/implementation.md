# Implementação — #19 Definir orçamento mensal por categoria

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-10 · **Branch:** `feat/19-orcamento-mensal-por-categoria` (nada commitado)
- **Feito:** T01 a T11 (migration e seed, `MonthKey` e constantes, API completa de orçamentos, serviço/hooks/utils/schema do web, tela com tabela e lista, formulário, modal de cópia com "Desfazer", documentação).
- **Falta:** só a verificação visual, no celular e de teclado, que é do dev (CA19, CA20, CA21). Nenhum trabalho de código pendente.
- **Próximo passo:** o dev roda `pnpm db:seed` (o banco local ainda tem os orçamentos no sentido antigo, só no primeiro mês), confere o roteiro de "Como testar" no navegador e confirma os ⚠️; depois commit.

## O que foi implementado

### Banco

- `Budget.month` (coluna `month`, `@db.Date`, sempre dia 1) no lugar de `startMonth`/`start_month`; chave única `(userId, categoryId, month)`.
- Migration `20261211022152_budget_month`: `RENAME COLUMN` e `RENAME INDEX`, sem `DROP`. Aplicada no banco local (as 6 linhas existentes ficaram) e no `tino_test` pelo `global-setup`.
- Seed: os 6 orçamentos de `BUDGETS` em cada mês de `buildMonths` (72 linhas), num `createMany`.

### API

- `modules/budgets/`: `budgets.schema.ts`, `budgets.service.ts`, `budgets.controller.ts`, `budgets.routes.ts`, montado no `server.ts` depois de `categoriesRouter`.
- `GET /budgets?month=` (orçamentos do mês), `GET /budgets/months?from=&count=` (total e quantidade por mês, vazios zerados), `PUT /budgets` (`{ months: [{ month, budgets }] }`, 1 a 12 meses, cada um substituído por inteiro) e `POST /budgets/copy` (`{ from, to, replace }` → `{ copied, before }`).
- Categoria aceita: do usuário (senão 404), de despesa e de 1º nível (senão 400). Escritas e a checagem de categorias dentro de `prisma.$transaction`.
- Destinos da cópia: entre `from + 1` e `from + 12`, validados no schema; origem vazia é 400.

### Web

- `domains/budgets/`: `services/budgets.ts`; `hooks/{useBudgets,useBudgetMonths,useBudgetMutations,useBudgetMonth}.ts`; `utils/{budget-month,budget-rows,copy-selection}.ts`; `schemas/budget-form.schema.ts`; componentes `BudgetsScreen`, `MonthStepper`, `BudgetTable`, `BudgetList`, `BudgetFormDialog`, `CopyBudgetDialog`, `CategorySwatch`.
- `app/(app)/orcamentos/page.tsx` monta a tela dentro de `<Suspense>` (o mês vem de `useSearchParams`).
- `shared/utils/amount-input.ts`: máscara de valor (`formatTypedAmount`, `digitsToAmount`, vindas do teclado das transações) e `addToAmount`, usada no "+" de R$ 10 do formulário.
- `shared/components/Dialog.tsx` ganhou `size` (`md` 600px, `lg` 760px) e `icons.tsx` o `CheckIcon`.
- `useDeleteCategory` também invalida `['budgets']`.
- Em `@repo/shared`: `periods.ts` (`MonthKey`, `isMonthKey`, `toMonthKey`, `monthKeyToDate`, `shiftMonthKey`) e `budgets.ts` (`BUDGET_COPY_MONTHS`, `MAX_BUDGET_AMOUNT`, `BUDGET_MESSAGES`).

## Decisões

| Data       | Decisão                                                                                                                                                                                                             | Por quê                                                                                            | Quem decidiu |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-10 | Cada mês é independente (modelo B), com cópia para vários meses                                                                                                                                                     | Dúvida 1 da spec                                                                                   | dev          |
| 2026-12-10 | A cópia sai do mês anterior; destinos são o mês da tela e os 11 seguintes                                                                                                                                           | Dúvida 10 da spec                                                                                  | dev          |
| 2026-12-10 | Comprometido (despesa futura já lançada), avisos e dica "já comprometido" vão para a T20                                                                                                                            | Conversa sobre lançamentos futuros; registrado na issue #20                                        | dev          |
| 2026-12-10 | Demais dúvidas (2 a 9, 11, 12) seguem as sugestões da spec                                                                                                                                                          | Aceitas pelo dev                                                                                   | dev          |
| 2026-12-10 | Migration escrita à mão, sem `migrate dev --create-only`                                                                                                                                                            | O Docker estava desligado; o SQL do Prisma foi gerado offline com `migrate diff` só para comparar  | agente       |
| 2026-12-10 | Variante `size="lg"` no `Dialog` e `CheckIcon` em `shared`                                                                                                                                                          | O modal de cópia tem 760px e o `cn` não resolve `max-w` conflitantes; o ícone de check não existia | agente       |
| 2026-12-10 | `CategorySwatch` próprio do domínio de orçamentos                                                                                                                                                                   | A bolinha aparece na tabela, na lista, no formulário e no modal                                    | agente       |
| 2026-12-10 | Formulário pergunta "Descartar as alterações?" antes de sair com alteração                                                                                                                                          | Regra do `frontend.md` para formulários                                                            | agente       |
| 2026-12-10 | Campos de valor do orçamento com a máscara das transações e um "+" que soma R$ 10 a cada toque; `formatTypedAmount` e `digitsToAmount` saíram de `transactions/utils/keypad.ts` para `shared/utils/amount-input.ts` | Pedido do dev: mesmo padrão em todos os campos de valor                                            | dev          |
| 2026-12-10 | Hooks de mutação passam só o payload ao service (`(months) => saveBudgets(months)`)                                                                                                                                 | O TanStack Query manda um segundo argumento (contexto) ao `mutationFn`, que chegaria ao service    | agente       |

## Tentado e descartado

- SQL gerado pelo Prisma para a troca de nome — `DROP COLUMN "start_month"` + `ADD COLUMN "month"`: apagaria os orçamentos (conferido com `prisma migrate diff --from-schema … --to-schema … --script`).
- `autoFocus` no campo da categoria de "Definir orçamento" — o `showModal()` roda depois e leva o foco para o primeiro controle; trocado por `requestAnimationFrame`, como no `FiltersDialog`.

## Pegadinhas

- **Renomear campo no Prisma não é renomear coluna.** Sem o `RENAME` à mão, o Prisma recria a coluna vazia (registrado no `backend.md`).
- **Bancos locais antigos** ficam com um orçamento por categoria só no primeiro mês do histórico (sentido antigo). Rode `pnpm db:seed` para ter os 12 meses.
- **Foco depois do `showModal`**: nos testes, espere o foco assentar (`waitFor`) antes de digitar, senão o quadro seguinte rouba o foco no meio do `user.type` (helper `openEditForm` no `BudgetsScreen.spec.tsx`).
- **`keepPreviousData` no mês anterior**: ao trocar de mês, o dado do "mês anterior" pode ser o de outro mês por um instante; a tela só usa a origem da cópia quando `data.month` é o mês certo.
- **Erro de valor no formulário quase não aparece na tela**: com a máscara, não dá para digitar zero nem passar de 9 dígitos; as mensagens seguem cobertas pelo schema (web e API).
- **Testes do web não têm `jest-dom`**: use `textContent`, `.disabled`, `getAttribute` e as consultas genéricas (`getByRole<HTMLButtonElement>`).

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                 | Onde                                              | Severidade | O que estava sendo feito              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ---------- | ------------------------------------- |
| 2026-12-10 | `autoFocus` no campo de nome provavelmente perde para o `showModal()` (mesma causa do item acima), deixando o foco no primeiro botão | `CategoryFormDialog.tsx`, `AccountFormDialog.tsx` | baixa      | Foco do formulário de orçamento (T09) |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                      |
| ---- | ----------------- | -------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | `budgets.routes.spec.ts` (GET do mês) · `BudgetsScreen.spec.tsx` (tabela, mês e total)                         |
| CA02 | ✅                | `BudgetsScreen.spec.tsx` ("sem orçamento definido", "—", "Definir orçamento"; mês vazio com todas a definir)   |
| CA03 | ✅                | `budgets.routes.spec.ts` (PUT define e altera) · `BudgetsScreen.spec.tsx` (Definir e salvar)                   |
| CA04 | ✅                | `budgets.routes.spec.ts` (mês seguinte vem vazio; PUT não toca em outro mês)                                   |
| CA05 | ✅                | `budgets.routes.spec.ts` (categoria fora da lista e lista vazia) · `BudgetsScreen.spec.tsx` (apagar o valor)   |
| CA06 | ✅                | `budgets.schema.spec.ts` · `budgets.routes.spec.ts` (nada gravado) · `budget-form.schema.spec.ts` · tela       |
| CA07 | ✅                | `budgets.routes.spec.ts` (receita, subcategoria, outro usuário, inexistente)                                   |
| CA08 | ✅                | `BudgetsScreen.spec.tsx` (seta muda a URL; mês da URL carrega) · `budget-month.spec.ts`                        |
| CA09 | ✅                | `budgets.routes.spec.ts` (`/budgets/months`) · `CopyBudgetDialog.spec.tsx` (origem, 12 meses, estados)         |
| CA10 | ✅                | `CopyBudgetDialog.spec.tsx` (atalhos, clique, resumo, botão) · `copy-selection.spec.ts`                        |
| CA11 | ✅                | `budgets.routes.spec.ts` (cópia para meses vazios) · `CopyBudgetDialog.spec.tsx` (payload)                     |
| CA12 | ✅                | `budgets.routes.spec.ts` (com e sem `replace`) · `CopyBudgetDialog.spec.tsx`                                   |
| CA13 | ✅                | `CopyBudgetDialog.spec.tsx` (vazio e só meses mantidos desabilitam)                                            |
| CA14 | ✅                | `budgets.routes.spec.ts` (`before` no PUT desfaz) · `CopyBudgetDialog.spec.tsx` (Desfazer)                     |
| CA15 | ✅                | `BudgetsScreen.spec.tsx` (desabilitado sem orçamento no mês anterior, habilitado com)                          |
| CA16 | ✅                | `budgets.routes.spec.ts` · `isolation.spec.ts`                                                                 |
| CA17 | ✅                | `seed.spec.ts` (6 orçamentos em cada um dos 12 meses)                                                          |
| CA18 | ✅                | `BudgetsScreen.spec.tsx` (erro ao carregar com retry; erro ao salvar mantém o digitado) · modal mantém seleção |
| CA19 | ⚠️ não verificado | Manual, dev: teclado, Esc e foco voltando ao botão (o jsdom não tem foco real do `<dialog>`)                   |
| CA20 | ⚠️ não verificado | `BudgetsScreen.spec.tsx` cobre a lista e o seletor no celular; a navegação real é manual, dev                  |
| CA21 | ⚠️ não verificado | Manual, dev: comparar com os artboards                                                                         |
| CA22 | ✅                | Validações abaixo                                                                                              |

## Validações

| Data       | Comando             | Resultado                                                       |
| ---------- | ------------------- | --------------------------------------------------------------- |
| 2026-12-10 | `pnpm lint`         | passa                                                           |
| 2026-12-10 | `pnpm format:check` | passa                                                           |
| 2026-12-10 | `pnpm typecheck`    | passa (shared, database, api, web)                              |
| 2026-12-10 | `pnpm test`         | 1.458 testes passam (shared 396, web 586, database 37, api 439) |
| 2026-12-10 | `pnpm build`        | passa; `/orcamentos` estática                                   |

## Divergências do design

- `Orcamentos.dc.html` — a tabela tem só Categoria e Orçado, mais a coluna da ação "Definir orçamento" e uma linha "Total orçado"; Gasto, Restante, Progresso, 6 meses, "Livre para gastar", gráfico, "Pede atenção" e "Sugestão" são da T20/T33 (Dúvida 3).
- `Orcamentos.dc.html` — o subtítulo da categoria é a lista das subcategorias em ordem alfabética, como estão gravadas ("Delivery, Mercado"), não uma frase escrita à mão.
- `MobileOrcamentos.dc.html` — o seletor de mês fica numa faixa abaixo da topbar (o artboard não tem), e "Copiar do mês anterior" no topo do formulário (Dúvida 9). O "Editar" tem 42px (`Button size="lg"`), não 44px.
- `OrcamentosCopiar.dc.html` — a origem é o mês anterior ao da tela ("Copiar o orçamento de novembro" com a tela em dezembro) e a grade começa no mês da tela; o artboard copia do mês da tela para os seguintes (Dúvida 10).
- `OrcamentosCopiar.dc.html` — rótulo "Para quais meses" no lugar de "Próximos 12 meses", atalho extra "Só este mês" e o mês da tela marcado de início, no lugar dos 3 seguintes (Dúvida 11).
- `OrcamentosCopiar.dc.html` — o status "mantém o atual" num mês marcado usa Névoa, não o `#E0A44A` (cor de categoria, não é token de texto).
- `OrcamentosCopiar.dc.html` — no celular (sem artboard), o modal ocupa a tela e a grade tem 3 colunas.
- Formulário de orçamento — sem artboard (Dúvida 4): `Dialog` com uma linha por categoria (bolinha, nome e valor) e o total ao vivo no rodapé.

## Como testar

Antes: `pnpm db:seed` e entrar com o usuário de exemplo (hoje = dezembro de 2026).

1. **Tabela:** abra `/orcamentos`. Aparecem "DEZ 2026", as 6 categorias do seed com os valores do design (Moradia R$ 1.700,00 no topo), as categorias sem orçamento no fim com "sem orçamento definido" e "Definir orçamento", e o "Total orçado" R$ 4.300,00.
2. **Definir:** clique em "Definir orçamento" numa categoria sem orçamento. O cursor já está no campo dela; digite `250` e salve. A linha sobe para as orçadas e o total vira R$ 4.550,00.
3. **Máscara, "+" e remover:** em "Editar orçamento", digite `123456` num campo vazio: aparece `1.234,56` enquanto digita (letras são ignoradas). Toque três vezes no "+" de um campo vazio: vira `30,00`. Apague o valor de Lazer e salve: Lazer vai para o fim, sem orçamento.
4. **Descartar:** abra "Editar orçamento", mude um valor e aperte Esc. A pergunta "Descartar as alterações?" aparece; "Continuar editando" mantém o valor.
5. **Meses independentes:** vá para "JAN 2027" pela seta. A URL ganha `?mes=2027-01` e todas as categorias aparecem sem orçamento. Recarregue: continua em janeiro. O voltar do navegador leva a dezembro.
6. **Copiar:** em janeiro, clique em "Copiar do mês anterior". O modal mostra "Copiar o orçamento de dezembro", o total e as categorias de dezembro, e a grade de JAN/27 a DEZ/27 com janeiro marcado. Clique em "Próximos 3" e em "Copiar para 3 meses". Aparece "Orçamento copiado para 3 meses" com JAN/27 · FEV/27 · MAR/27.
7. **Desfazer:** clique em "Desfazer". Aparece "Cópia desfeita…", e janeiro volta a ficar sem orçamento ao concluir.
8. **Substituir:** copie para janeiro de novo, edite um valor em janeiro, volte a copiar com janeiro marcado. Sem "Substituir…", a caixa diz "mantém o atual" e o botão fica desabilitado; marcando, diz "vai substituir".
9. **Sem origem:** vá para um mês cujo anterior não tem orçamento (ex.: `?mes=2027-06` sem cópias): "Copiar do mês anterior" fica desabilitado.
10. **Teclado (CA19):** com Tab, abra os dois modais, marque meses com Enter/Espaço, feche com Esc; o foco volta ao botão que abriu.
11. **Celular (CA20):** em largura de celular, o mês fica abaixo da topbar, a lista mostra o valor por categoria, "Editar" abre o formulário em tela cheia com "Copiar do mês anterior" no topo, e o modal de cópia tem 3 colunas.
12. **Design (CA21):** compare com `Orcamentos.dc.html`, `MobileOrcamentos.dc.html` e `OrcamentosCopiar.dc.html`, considerando as divergências acima.

## Para os guidelines

- `backend.md`: "Orçamento é por mês" e como renomear coluna sem perder dados — **feito**.
- `frontend.md`: `OrcamentosCopiar.dc.html` na tabela, a variante `size="lg"` do `Dialog` e o foco inicial depois do `showModal` — **feito**.
- `CLAUDE.md`: rotas `/budgets` e a página Orçamentos na visão geral — **feito**.
