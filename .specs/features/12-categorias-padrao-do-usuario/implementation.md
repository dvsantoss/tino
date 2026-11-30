# Implementação — #12 Categorias padrão do usuário

## Estado atual

- **Status:** concluída
- **Atualizado em:** 2026-11-30 · **Branch:** `feat/12-categorias-padrao-do-usuario`
- **Feito:** T01 (função e testes), T02 (seed usa a função), T03 (docs e validação).
- **Falta:** nada. A chamada no cadastro é da T06 (M4); a edição e remoção das categorias é da T13.
- **Próximo passo:** revisar o diff e fazer o commit.

## O que foi implementado

### Banco

Sem migration. Nova função `createDefaultCategories(db, userId)` em `packages/database/src/categories/default-categories.ts`, exportada por `@repo/database`. Cria as 7 de despesa e as 2 de receita, sem pai, com cores de `CATEGORY_COLORS`; compara por tipo e nome e cria só as que faltam. O seed a chama e cria só o extra (4 subcategorias, Reembolso e Outras receitas).

### API

Nada.

### Web

Nada.

## Decisões

| Data       | Decisão                                                           | Por quê                                                         | Quem decidiu |
| ---------- | ----------------------------------------------------------------- | --------------------------------------------------------------- | ------------ |
| 2026-11-30 | Edição de categorias fica na T13, não na T12                      | Uma feature por assunto; a T12 só garante que não há marca      | dev          |
| 2026-11-30 | Função recebe `Pick<DatabaseClient, 'category'>` e devolve `void` | Aceita client e `tx` (seed e T06 usam transação)                | dev (plano)  |
| 2026-11-30 | "Já existe" = mesmo tipo e nome, sem pai                          | Completa um conjunto parcial; uma padrão apagada volta ao rodar | dev (spec)   |

## Tentado e descartado

- Criar só quando o usuário não tem nenhuma categoria — não completa um conjunto parcial.

## Pegadinhas

- Sem índice único em (usuário, nome, tipo, pai): duas chamadas simultâneas poderiam duplicar. Aceito, pois só o cadastro e o seed chamam, em sequência; a regra de nomes repetidos é da T13.
- Rodar a função depois de o usuário apagar uma padrão a recria.
- Os testes do banco exigem o Docker no ar (`pnpm db:up`).

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
|      | nada                 |      |            |                          |

## Critérios de aceite

| CA   | Situação | Evidência                                                           |
| ---- | -------- | ------------------------------------------------------------------- |
| CA01 | ✅       | `default-categories.spec.ts` (cria as 7 de despesa, sem pai)        |
| CA02 | ✅       | `default-categories.spec.ts` (Salário e Freelas)                    |
| CA03 | ✅       | `default-categories.spec.ts` (cores dentro de `CATEGORY_COLORS`)    |
| CA04 | ✅       | `default-categories.spec.ts` (editar e remover como qualquer outra) |
| CA05 | ✅       | `seed.spec.ts` (categorias e extras) e demais testes do seed iguais |
| CA06 | ✅       | `default-categories.spec.ts` (não duplica, recria só a que faltar)  |
| CA07 | ✅       | `default-categories.spec.ts` (outro usuário intacto)                |
| CA08 | ✅       | Validações abaixo                                                   |

## Validações

| Data       | Comando             | Resultado                                  |
| ---------- | ------------------- | ------------------------------------------ |
| 2026-11-30 | `pnpm lint`         | passou                                     |
| 2026-11-30 | `pnpm format:check` | passou (após `prettier --write` nas specs) |
| 2026-11-30 | `pnpm typecheck`    | passou                                     |
| 2026-11-30 | `pnpm test`         | 5 + 20 + 4 + 8 arquivos, todos passando    |

## Divergências do design

- Nenhuma: não há tela nova.

## Como testar

1. `pnpm db:up` e `pnpm db:seed`; abrir `pnpm db:studio` e ver, em `categories`, as 9 padrão sem pai, mais Reembolso, Outras receitas e 4 subcategorias.
2. `pnpm --filter @repo/database test`: os testes da função e do seed passam.

## Para os guidelines

- Nenhuma além do que já foi para o `CLAUDE.md` (item de `packages/`).
