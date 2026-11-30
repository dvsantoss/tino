# Plano — #13 CRUD de categorias e subcategorias

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/13-crud-de-categorias-e-subcategorias`

## Abordagem

- **Sem migration.** O model `Category` já tem tudo (pai, tipo, cor); não há campo novo.
- **A API devolve uma lista plana; o web monta a árvore.** `GET /categories` traz todas as categorias e subcategorias do usuário, cada uma com `parentId`. Agrupar por tipo, ordenar e aninhar é função pura no web (como `groupActiveAccounts`), que também troca o critério de ordem sem mexer na API.
- **A categoria-pai já chega somada.** A API calcula lançamentos e total das subcategorias e do pai juntos (RN10); o web só mostra. Assim a regra "pai = próprio + subcategorias" fica num lugar só, testada com banco.
- **Três números por categoria, duas consultas.** Um `groupBy` por `categoryId` no mês corrente (`monthPeriod(today())`) dá `monthCount` e `monthTotal`; outro, sem período, dá `transactionCount`, que o diálogo de exclusão usa para dizer "N transações serão movidas". Transferência não tem categoria e some sozinha. O total sai positivo: despesa guarda valor negativo, então `monthTotal = -soma` na despesa e `soma` na receita.
- **Subcategoria não tem tipo nem cor próprios.** O corpo do `POST` com `parentId` só leva o nome: a API copia tipo e cor do pai (RN03, RN04). `PATCH` com cor numa categoria-pai atualiza as subcategorias na mesma transação; cor ou tipo enviados para uma subcategoria são recusados (400). Tipo nunca muda no `PATCH`.
- **Excluir é uma rota só, com o destino na query:** `DELETE /categories/:id?moveTo=<id>`. `DELETE` com corpo é frágil (proxies e o próprio axios o tratam de forma irregular), e o destino é parâmetro da ação, não um recurso. Dentro de `prisma.$transaction`: move as transações, apaga os orçamentos da categoria e das subcategorias (Dúvida 8), apaga as subcategorias e depois a categoria (o pai tem `onDelete: NoAction`, então os filhos vão primeiro).
- **Sem transações, `moveTo` é ignorado.** Com transações e sem `moveTo`, responde 400 "Escolha para onde mover as transações.". O web só habilita "Excluir" depois de escolher, mas a API não confia nisso.
- **Nome repetido é checado no service**, sem diferenciar maiúsculas (`mode: 'insensitive'`), dentro do mesmo usuário, tipo e pai. Mesma decisão e mesmo risco aceito da T09 (sem índice único em `lower(name)`, que o Prisma não representa); a T12 já deixou essa regra para cá.
- **Cores: as 8 de `CATEGORY_COLORS`, para qualquer tipo.** A paleta já é do design; limitar receitas à cor verde tiraria escolha sem ganho. O seletor mostra as 8 bolinhas.
- **Abas viram componente `Tabs` em `shared`** (a spec de tokens deixou "abas na T13"): `role="tablist"`, setas do teclado e `aria-selected`.
- **Formulário e exclusão no mesmo `Dialog`**, como a T09: a exclusão é um segundo passo dentro do modal, nunca `confirm()`. O diálogo de categoria pede nome, tipo e cor; o de subcategoria, só o nome; o de edição, nome e cor (tipo fixo, subcategoria só nome).
- **Painel de detalhe enxuto** (Dúvida 1): bolinha, nome e mês, total, Editar e Excluir. No celular ele empilha embaixo da lista; o resto do painel é a #51.
- **Alternativas descartadas:** uma rota `/categories/:id/usage` para a contagem total (mais uma chamada só para um número que a lista já calcula); índice único no banco para nomes (migration com SQL à mão).

## O que já existe e será reaproveitado

- `modules/accounts` como modelo de módulo (rotas → controller → service, `validate`, `findOwned…`, `ensureNameAvailable`, `ConflictError`/`NotFoundError`).
- `createDefaultCategories` (T12): as categorias padrão são o dado de teste e já são categorias comuns (RN06, CA11).
- `monthPeriod` e `today()` de `@repo/shared`; `CATEGORY_COLORS`; `formatBRL`.
- Web: `Dialog`, `Button`, `Input`, `Select`, `Topbar`, `Money`, `PlusIcon`/`CloseIcon`, `api.ts`, `createQueryClient`, `notFoundOn404`; o padrão de `AccountFormDialog` (cabeçalho desktop/mobile, passo de exclusão, erro 409 vira erro do campo).
- Testes de interação com jsdom e testing-library, já instalados na T09.
- O seed, que cria categorias com subcategorias e transações: serve de verificação manual da exclusão com destino.

## Mudanças por camada

### Banco

Nenhuma. Sem migration nem mudança em `schema.prisma`.

### Shared (`@repo/shared`)

`categories.ts`, exportado no `index.ts`, como o `accounts.ts`:

- `CATEGORY_TYPES = ['EXPENSE', 'INCOME']` e o tipo `CategoryType`.
- `CATEGORY_NAME_MAX_LENGTH = 40`.
- `CATEGORY_COLOR_VALUES`: as 8 cores de `CATEGORY_COLORS` como lista (para o `z.enum` e para o seletor).
- `CATEGORY_MESSAGES`: nome obrigatório, nome longo, nome repetido, tipo, cor inválida, subcategoria dentro de subcategoria, cor/tipo de subcategoria, destino obrigatório, destino inválido, não encontrada, e os textos do spec.

### API

Módulo `modules/categories`, montado no `server.ts` depois do `currentUser`, junto de `accountsRouter`. Todas as rotas são autenticadas e filtram por `req.userId`; id de outro usuário (de categoria, pai ou destino) responde 404 e id malformado também (`z.uuid(<não encontrada>)`).

| Método | Rota              | Corpo / query                                   | Resposta                  |
| ------ | ----------------- | ----------------------------------------------- | ------------------------- |
| GET    | `/categories`     | —                                               | 200, lista plana (abaixo) |
| POST   | `/categories`     | `{ name, type, color }` ou `{ name, parentId }` | 201, a categoria          |
| PATCH  | `/categories/:id` | `{ name?, color? }`, ao menos um campo          | 200, a categoria          |
| DELETE | `/categories/:id` | query `moveTo?`                                 | 204                       |

Resposta de cada categoria:

```
{ id, parentId: string | null, name, type, color,
  transactionCount,   // todas as transações, soma as subcategorias
  monthCount,         // lançamentos do mês corrente, soma as subcategorias
  monthTotal }        // centavos, positivo, soma as subcategorias
```

- **`categories.schema.ts`:** `createCategorySchema` (com `superRefine`: sem `parentId`, exige `type` e `color`; com `parentId`, ignora e descarta os dois), `updateCategorySchema` (`name` e `color` parciais, `refine` de ao menos um campo; sem `type`), `categoryParamsSchema`, `deleteCategoryQuerySchema` (`moveTo` uuid opcional). O corpo passa por `validate`, que descarta campos extras.
- **`categories.service.ts`:** `listCategories`, `createCategory`, `updateCategory`, `deleteCategory`, mais `findOwnedCategory` e `ensureNameAvailable`. Regras:
  - criar com `parentId`: o pai precisa ser do usuário (404) e não ter pai (400 "Subcategorias não podem ter subcategorias."); tipo e cor vêm do pai;
  - editar cor de subcategoria: 400; de categoria-pai: atualiza o pai e as subcategorias numa transação;
  - nome repetido: 409 com a mensagem do campo;
  - excluir: reúne os ids (categoria e subcategorias), conta as transações, valida `moveTo` (do usuário, mesmo tipo, fora desses ids), e executa a sequência da Abordagem dentro de `prisma.$transaction`.
- **`categories.totals.ts`:** os dois `groupBy`, a soma das subcategorias no pai e o sinal do total por tipo (função pura testável sem banco).
- **`categories.controller.ts` e `categories.routes.ts`:** só leem a requisição, como `accounts`.
- **Erros:** `ValidationError` 400, `NotFoundError` 404, `ConflictError` 409 (nome repetido). Sem classe nova.

### Web

- **Rota:** `app/(app)/categorias/page.tsx` renderiza `CategoriesScreen` (mantém o `metadata`).
- **`shared/components/Tabs.tsx`:** abas acessíveis, com contagem no rótulo ("Despesas · 7").
- **`domains/categories/`:**
  - `services/categories.ts`: tipos e chamadas (`listCategories`, `createCategory`, `updateCategory`, `deleteCategory(id, moveTo?)`).
  - `hooks/useCategories.ts` e `hooks/useCategoryMutations.ts`: query e mutações; toda mutação invalida a chave `['categories']`.
  - `schemas/category-form.schema.ts`: nome, tipo e cor, com as constantes e mensagens de `@repo/shared`; `toCategoryFormErrors`, como no de contas.
  - `utils/category-tree.ts`: por tipo, categorias de primeiro nível ordenadas pelo maior `monthTotal` (empate por nome) com as subcategorias dentro (também por total); contagem das abas; seleção inicial e seleção após exclusão (Dúvida 13).
  - `utils/delete-targets.ts`: opções de destino da exclusão (mesmo tipo, sem a excluída nem as subcategorias dela; rótulo "Pai › Sub").
  - `components/CategoriesScreen.tsx`: Topbar com "Nova categoria", abas, lista, painel e diálogos; estados carregando · vazio por aba · erro.
  - `components/CategoryList.tsx` e `CategoryRow.tsx`: cabeçalho de colunas com o nome do mês (de `today()`), linhas com bolinha, nome, "Lanç." e total, subcategorias sob a selecionada e "+ subcategoria".
  - `components/CategoryDetail.tsx`: painel enxuto com Editar e Excluir.
  - `components/CategoryFormDialog.tsx`: criar categoria, criar subcategoria e editar; passo de exclusão com o destino (`Select`) e os avisos; erro 409 vira erro do campo nome.
  - `components/ColorPicker.tsx`: grupo de opções (`role="radiogroup"`) com as 8 cores, uma marcada, navegável por teclado.
- **Artboard:** `Categorias.dc.html`, coluna da esquerda completa e coluna da direita enxuta. Sem artboard do formulário e do mobile: formulário segue o `AccountFormDialog`; no celular a lista ocupa a largura toda e o painel empilha embaixo (Dúvidas 11 e 12).
- **Moeda:** `Money`/`formatBRL` para totais; nada de valor do artboard no código.

## Arquivos

| Ação    | Arquivo                                                               | Motivo                                                    |
| ------- | --------------------------------------------------------------------- | --------------------------------------------------------- |
| criar   | `packages/shared/src/categories.ts` (+ `categories.spec.ts`)          | Tipos, limites e mensagens iguais no web e na API         |
| alterar | `packages/shared/src/index.ts`                                        | Exportar `categories.ts`                                  |
| criar   | `apps/api/src/modules/categories/categories.schema.ts` (+ `.spec.ts`) | Validação de entrada                                      |
| criar   | `apps/api/src/modules/categories/categories.totals.ts` (+ `.spec.ts`) | Soma de lançamentos e totais, com o pai somando as subs   |
| criar   | `apps/api/src/modules/categories/categories.service.ts`               | Regras de negócio e acesso ao banco                       |
| criar   | `apps/api/src/modules/categories/categories.controller.ts`            | Leitura da requisição e resposta                          |
| criar   | `apps/api/src/modules/categories/categories.routes.ts` (+ `.spec.ts`) | Rotas e testes de rota com banco                          |
| alterar | `apps/api/src/server.ts`                                              | Montar `categoriesRouter`                                 |
| criar   | `apps/web/src/shared/components/Tabs.tsx` (+ `Tabs.spec.tsx`)         | Abas reutilizáveis                                        |
| alterar | `apps/web/src/domains/design/components/ComponentsSection.tsx`        | Mostrar as abas na vitrine `/design`                      |
| criar   | `apps/web/src/domains/categories/**`                                  | Serviço, hooks, schema, utils e componentes (lista acima) |
| alterar | `apps/web/src/app/(app)/categorias/page.tsx`                          | Montar `CategoriesScreen`                                 |
| alterar | `CLAUDE.md`                                                           | Registrar o CRUD de categorias na visão geral             |
| alterar | `.specs/guidelines/frontend.md`                                       | Registrar o `Tabs` entre os componentes base              |

## Testes

**API** (`categories.routes.spec.ts`, com banco `tino_test`, cada teste com o próprio usuário):

- Listar traz as categorias do usuário com `monthCount`, `monthTotal` e `transactionCount`; o pai soma as subcategorias; transação de outro mês não entra no mês mas entra em `transactionCount`; transferência não aparece (CA12).
- Criar categoria e subcategoria (tipo e cor herdados); subcategoria dentro de subcategoria e pai de outro usuário recusados (CA01, CA02, CA03, CA15).
- Renomear; trocar a cor do pai atualiza as subcategorias; cor numa subcategoria recusada (CA04, CA05).
- Nome repetido: 409 no mesmo tipo e nível; igual em tipo ou pai diferente passa; ignora maiúsculas e espaços (CA06).
- Excluir sem transações leva as subcategorias; com transações sem `moveTo` dá 400; com `moveTo` move as transações da categoria e das subcategorias, apaga orçamentos e subcategorias; destino de outro tipo, da própria categoria, de uma subcategoria dela ou de outro usuário recusado (CA07, CA09, CA10, CA15).
- Editar e excluir uma categoria vinda de `createDefaultCategories` (CA11).
- Id de outro usuário e id malformado respondem 404 (CA15).

**API, unidade:** `categories.schema.spec.ts` (regras do corpo, ao menos um campo), `categories.totals.spec.ts` (soma do pai e sinal por tipo) e `categories.spec.ts` em `shared` (constantes coerentes com o banco).

**Web:**

- `category-tree.spec.ts` e `delete-targets.spec.ts` (ordem por total e por nome, contagem das abas, seleção inicial e após excluir, destinos válidos).
- `category-form.schema.spec.ts` (mensagens iguais às da API).
- `Tabs.spec.tsx` (seleção por clique e por teclado, `aria-selected`).
- `CategoriesScreen.spec.tsx` com jsdom e `vi.mock` do service: criar, criar subcategoria, editar, 409 vira erro no campo, excluir sem e com transações (botão desabilitado até escolher o destino, seletor só com destinos válidos), alternar abas, estado vazio, erro com "Tentar de novo" sem perder o digitado (CA01 a CA10, CA12 a CA14, CA16).

**Só manual, pelo dev:** CA17 (teclado e foco voltando ao botão, o jsdom não tem inércia nem foco real), CA18 (fidelidade ao artboard) e a parte visual de CA05, CA08 e CA13. Ficam ⚠️ no `implementation.md` até a confirmação.

**CA19:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                                         | Mitigação                                                                                                                  |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Excluir deixa o banco pela metade se algo falhar no meio (transações movidas, categoria viva) | Tudo dentro de `prisma.$transaction`; teste de exclusão confere o estado final                                             |
| Excluir categoria apaga orçamento sem o usuário ver (Dúvida 8)                                | O aviso do diálogo diz que subcategorias saem junto; orçamento ainda não tem tela (M5), então não há dado visível a perder |
| Dois cadastros simultâneos do mesmo nome duplicam (sem índice único)                          | Aceito, como na T09: app de um usuário só por vez; a regra continua checada no service                                     |
| `monthTotal` mistura devolução e compra na mesma categoria                                    | Aceito: o total é a soma líquida do mês; a T14 define se há transação de devolução                                         |
| Mover transações de uma categoria enorme é lento                                              | Um `updateMany` por consulta, não um laço; sem paginação necessária neste volume                                           |
| Destino de outro tipo deixaria uma despesa numa categoria de receita                          | A API valida o tipo do destino; o seletor do web só lista o mesmo tipo                                                     |

**Rollback:** não há migration nem dado alterado fora das exclusões pedidas pelo usuário. Reverter é remover o módulo `categories`, a linha do `server.ts`, o domínio no web e o `Tabs`. Uma exclusão feita não volta (sem lixeira); isso está no aviso do diálogo.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa
- [x] Mudança de contrato de API — rotas novas (`/categories`); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
