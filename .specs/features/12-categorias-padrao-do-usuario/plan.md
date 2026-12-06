# Plano — #12 Categorias padrão do usuário

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/12-categorias-padrao-do-usuario`

## Abordagem

- **A função mora no `@repo/database`.** `createDefaultCategories(db, userId)` fica em `packages/database/src/categories/`, exportada pelo `index.ts`. O pacote já é a casa do acesso ao banco, e tanto o seed (aqui) quanto a API (T06, na M4) conseguem importá-la. Alternativa descartada: pôr em `apps/api`, que obrigaria o seed a importar código da API.
- **Recebe o client como parâmetro.** O seed roda dentro de uma transação (`tx`), e a T06 também vai querer criar o usuário e as categorias juntos. O tipo é `Pick<DatabaseClient, 'category'>`, que aceita o client e o `tx`.
- **Idempotência por consulta (Dúvida 3).** Busca as categorias do usuário sem pai, descarta da lista padrão as de mesmo nome e tipo e cria o resto com um `createMany`. Sem índice único novo: não há migration (ver riscos).
- **Retorno `void` (Dúvida 4).**
- **A lista padrão é uma constante do módulo**, com os nomes e as chaves de `CATEGORY_COLORS`. Receitas usam `income`; despesas, uma cor cada. São as mesmas cores que o seed já usa, então as telas de exemplo não mudam.
- **O seed passa a chamar a função (Dúvida 1).** O `seed.ts` chama `createDefaultCategories(tx, userId)`, lê as categorias criadas para preencher o mapa nome → id e cria **só o extra** por cima: as subcategorias (herdam a cor do pai) e as receitas Reembolso e Outras receitas. As listas `EXPENSE_CATEGORIES` e `INCOME_CATEGORIES` do `fixtures.ts` viram `SEED_SUBCATEGORIES` e `SEED_EXTRA_INCOME_CATEGORIES`, só com esse extra.

## O que já existe e será reaproveitado

- `CATEGORY_COLORS` de `@repo/shared`.
- O model `Category` (com `parentId`, `type` e `color`) e o índice por `userId`.
- `createTestClient` e `uniqueEmail` (`testing/test-client.ts`) e o padrão do `seed.spec.ts`.

## Mudanças por camada

### Banco

Nenhuma migration. O schema não muda.

### API

Nenhuma. A T06 chama a função no cadastro.

### Web

Nenhuma.

### Pacote `@repo/database`

```ts
// categories/default-categories.ts
export const DEFAULT_CATEGORIES: { name: string; type: 'EXPENSE' | 'INCOME'; color: string }[];
export async function createDefaultCategories(
  db: Pick<DatabaseClient, 'category'>,
  userId: string,
): Promise<void>;
```

| Despesa     | Cor (`CATEGORY_COLORS`) | Receita | Cor      |
| ----------- | ----------------------- | ------- | -------- |
| Moradia     | `housing`               | Salário | `income` |
| Alimentação | `food`                  | Freelas | `income` |
| Transporte  | `transport`             |         |          |
| Lazer       | `leisure`               |         |          |
| Saúde       | `health`                |         |          |
| Assinaturas | `subscriptions`         |         |          |
| Outros      | `other`                 |         |          |

## Arquivos

| Ação    | Arquivo                                                       | Motivo                                                      |
| ------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| criar   | `packages/database/src/categories/default-categories.ts`      | Lista padrão e `createDefaultCategories`                    |
| criar   | `packages/database/src/categories/default-categories.spec.ts` | CA01–CA04, CA06, CA07                                       |
| alterar | `packages/database/src/index.ts`                              | Exporta a função                                            |
| alterar | `packages/database/src/seed/fixtures.ts`                      | Listas viram só o extra do seed                             |
| alterar | `packages/database/src/seed/seed.ts`                          | Chama a função e cria o extra por cima                      |
| alterar | `packages/database/src/seed/seed.spec.ts`                     | CA05: as categorias padrão existem e as telas seguem iguais |
| alterar | `CLAUDE.md`                                                   | Menciona a função no item de `packages/` (se couber)        |

## Testes

- **`default-categories.spec.ts`** (banco `tino_test`, usuários com `uniqueEmail`):
  - cria as 7 de despesa e as 2 de receita, todas sem pai (CA01, CA02);
  - toda cor pertence a `CATEGORY_COLORS` (CA03);
  - editar e remover uma padrão funciona como em qualquer categoria, sem marca no registro (CA04);
  - rodar duas vezes mantém 9 categorias; apagar uma e rodar de novo recria só ela; categoria do usuário com outro nome não é tocada (CA06);
  - rodar para um usuário não altera outro (CA07).
- **`seed.spec.ts`:** as 9 padrão existem para o usuário de dev e os totais das telas continuam os mesmos (CA05); o spec existente já cobre os números.
- **CA08:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                                                                   | Mitigação                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Duas chamadas simultâneas para o mesmo usuário podem duplicar, porque não há índice único em (usuário, nome, tipo, pai) | Aceito: a função só roda no cadastro e no seed, ambos sequenciais. Uma regra de unicidade pertence à T13, que define nomes repetidos |
| O `tx` do seed não bater com `Pick<DatabaseClient, 'category'>` por causa do `$extends`                                 | Verificar no `typecheck`; se não bater, tipar com o tipo do `tx` da transação                                                        |
| Mexer em `fixtures.ts` e `seed.ts` alterar os dados de exemplo                                                          | O `seed.spec.ts` já confere saldos, totais e séries; ele precisa passar sem alterar nenhum valor                                     |

Rollback: reverter os arquivos acima; não há migration nem dado em produção.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão

Nenhuma é necessária.
