# Plano — #82 T52 · Tags nas transações

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/82-tags-nas-transacoes`

## Abordagem

Duas tabelas novas: `tags` (do usuário, com o nome como digitado e uma **chave** normalizada, única por usuário) e `transaction_tags` (o vínculo N:N, apagado em cascata dos dois lados). A transação recebe as tags **por nome** (`tags: string[]`) no `POST` e no `PUT`: a API resolve cada nome pela chave, cria as que faltam e substitui os vínculos, tudo numa transação do banco junto com a gravação da transação. Assim "criar no campo" (RN05) não precisa de rota própria, e id de tag de outro usuário nunca chega pelo corpo (RN01).

A transferência grava os vínculos **nas duas pontas** (RN07), como a issue pede; o extrato e o filtro olham a ponta de saída, como já fazem.

A gestão (listar, renomear, excluir) é um módulo `tags` novo na API e uma aba "Tags" na página Categorias. O autocomplete usa a mesma lista (`GET /tags`, ordenada pelas mais usadas) e filtra no navegador: são poucas tags por usuário, e uma rota de busca só acrescentaria espera a cada tecla.

**Descartadas:**

- Rota `POST /tags` para criar antes de salvar a transação: deixaria tag solta quando o usuário cancela (Dúvida 2).
- Guardar só o nome normalizado: perderia `#São-Paulo` (Dúvida 1).
- Vínculo só na ponta de saída da transferência: mais simples, mas contraria a issue e obrigaria todo leitor futuro (T30, relatórios) a lembrar da regra.

## O que já existe e será reaproveitado

- `authenticate`, `validate`, `NotFoundError`, `ConflictError` e `ValidationError` da API; o módulo `accounts` como modelo de CRUD.
- `buildStatementWhere` (`transactions.filters.ts`): o filtro por tag entra nele, e lista e resumo continuam com o mesmo `where`; a busca ganha o nome da tag no `findIdsByText`, com o mesmo `fold` sem acento.
- `commaList` do `transactions.schema.ts` para `tags=a,b` na query.
- `findStatementItems`, usado pelo extrato e pelas "Últimas transações" da Visão geral: ganha `tags` na resposta (a Visão geral não as mostra; ver "Fora do escopo").
- Web: `Dialog`, `DialogHeader`, `Input`, `Button`, `Tabs`, `FilterFieldset`, `AppliedFilterChip`/`AddFilterChip`, `parseIds` e `FILTER_PARAMS` dos filtros, `invalidateTransactionQueries`.
- O estilo da etiqueta do artboard (`#viagem-recife` com borda `border-line`, 13px) e do botão tracejado "+ tag", que já é o do "+ subcategoria" da `CategoryList`.

## Mudanças por camada

### Banco

```prisma
model Tag {
  id        String   @id @default(uuid(7)) @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  // Como o usuário digitou, sem o "#"
  name      String
  // Minúsculo e sem acento: "#Viagem" e "#viágem" são a mesma tag
  key       String
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  user         User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions TransactionTag[]

  @@unique([userId, key])
  @@map("tags")
}

model TransactionTag {
  transactionId String @map("transaction_id") @db.Uuid
  tagId         String @map("tag_id") @db.Uuid

  // Excluir a transação ou a tag apaga só o vínculo
  transaction Transaction @relation(fields: [transactionId], references: [id], onDelete: Cascade)
  tag         Tag         @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([transactionId, tagId])
  @@index([tagId])
  @@map("transaction_tags")
}
```

`User.tags Tag[]` e `Transaction.tags TransactionTag[]`. Migration **aditiva** (`pnpm db:migrate --name tags`): só cria as duas tabelas. As tabelas ficam em inglês, como as outras (a issue sugeria `transacao_tags`). O `@@id` composto já impede a mesma tag duas vezes numa transação (RN02), e o `onDelete: Cascade` em `tag` cumpre RN06 sem código.

### `@repo/shared` — `tags.ts`

Regras que web e API validam iguais:

- `TAG_NAME_MAX_LENGTH = 30`, `MAX_TAGS_PER_TRANSACTION = 10`.
- `normalizeTagName(input): string | null` — tira espaços das pontas e o `#` do começo, troca sequências de espaço por `-`; devolve `null` se ficar vazio, passar de 30 ou tiver algo fora de letra (com acento), número e hífen (`/^[\p{L}\p{N}-]+$/u`).
- `tagKey(name)` — minúsculo e sem acento (`normalize('NFD')` sem as marcas).
- `formatTag(name)` — `#nome`, o único lugar que põe o `#`.
- `TAG_MESSAGES`: `nameInvalid` "Use letras, números e hífen, até 30 caracteres.", `tooMany` "Use até 10 tags por transação.", `nameTaken(name)` "Já existe a tag #nome.", `tagNotFound` "Tag não encontrada.".

### API

**Transações** (mudança de contrato, aditiva):

| Rota                                                         | Mudança                                                                                                                                                                                                                        |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /transactions` e `PUT /transactions/:id`               | Corpo aceita `tags: string[]` (opcional, padrão `[]`). Cada nome passa por `normalizeTagName`, repetidos pela chave saem, mais de 10 é 400. No `PUT`, a lista substitui as tags atuais (o formulário manda tudo, como a nota). |
| `POST` (resposta), `GET /transactions/:id`, `PUT` (resposta) | `tags: { id, name }[]`, em ordem alfabética pela chave                                                                                                                                                                         |
| `GET /transactions`                                          | Cada item com `tags: { id, name }[]`; nova query `tags=<ids>` (lista por vírgula)                                                                                                                                              |
| `GET /transactions/summary`                                  | Nova query `tags=<ids>`                                                                                                                                                                                                        |

- `transactions.tags.ts` (novo): `resolveTags(tx, userId, names)` faz `createMany({ skipDuplicates: true })` pela chave e um `findMany` por `{ userId, key in }` (duas instruções, dentro do `$transaction` de quem chama; o `skipDuplicates` cobre dois lançamentos simultâneos com a mesma tag nova); `replaceTransactionTags(tx, transactionIds, tagIds)` faz `deleteMany` + `createMany` dos vínculos. Também exporta o `select` das tags e o `toTagRefs` para a resposta.
- `createEntry`, `updateEntry`, `createTransfer` e `updateTransfer` passam a rodar dentro de `prisma.$transaction(async (tx) => …)`: a transação e as tags gravam juntas ou nada grava. Na transferência, `replaceTransactionTags` recebe as duas pontas.
- `findStatementItems`, `getEntry` e `getTransfer` incluem `tags: { select: { tag: { select: { id, name, key } } } }` (uma consulta só, sem N+1).
- **Filtro** (`transactions.filters.ts`): `tagCondition(userId, ids)` busca as tags do usuário entre os ids (os de outro usuário somem aqui) e devolve `{ tags: { some: { tagId: { in } } } }`; sem nenhuma válida, o filtro é ignorado (RN09, CA08), como já acontece com conta e categoria.
- **Busca** (Dúvida 9): o `findIdsByText` ganha `OR EXISTS (SELECT 1 FROM transaction_tags tt JOIN tags g ON g.id = tt.tag_id WHERE tt.transaction_id = t.id AND <fold(g.name)> LIKE …)`; o termo perde o `#` do começo antes de virar padrão.

**Módulo `tags`** (novo, todas com `authenticate`):

| Rota               | O que faz                                                                                                                                                                           | Erros                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `GET /tags`        | `{ id, name, transactionCount }[]` do usuário, das mais usadas para as menos (empate pelo nome). A contagem não conta a ponta de entrada da transferência, para bater com o extrato | —                                                    |
| `PUT /tags/:id`    | Renomeia (`{ name }`); trocar só maiúsculas ou acentos do próprio nome vale. Devolve a tag                                                                                          | 400 nome inválido · 404 · 409 `nameTaken` (Dúvida 5) |
| `DELETE /tags/:id` | Apaga a tag; os vínculos vão em cascata (RN06). 204                                                                                                                                 | 404                                                  |

Arquivos no formato do `accounts`: `tags.routes.ts`, `.controller.ts`, `.service.ts`, `.schema.ts` (params com `z.uuid(TAG_MESSAGES.tagNotFound)`), montados no `server.ts`. Busca por id sempre com `userId` (404 para tag de outro usuário). A contagem usa `_count` filtrado da relação (`transactions: { where: { transaction: { NOT: { type: 'TRANSFER', amount: { gt: 0 } } } } }`); a ordenação é no JS.

### Web

**Domínio novo `domains/tags`:**

- `services/tags.ts` (`listTags`, `renameTag`, `deleteTag`, tipo `Tag`) e `hooks/useTags.ts` (`TAGS_QUERY_KEY = ['tags']`), `hooks/useTagMutations.ts` (renomear e excluir invalidam tags, `TRANSACTIONS_QUERY_KEY` e `DASHBOARD_QUERY_KEY`).
- `utils/tag-options.ts`: dado o texto e as tags, as sugestões (chave contém o texto, na ordem de uso, sem as já escolhidas, até 8) e se cabe "Criar #nome" (nome válido e nenhuma com a mesma chave). Função pura, testada sem tela.
- `components/TagInput.tsx`: campo com etiquetas (`#nome` + botão "×" com `aria-label="Remover #nome"`) e um `<input role="combobox">` com `aria-expanded`, `aria-controls` e `aria-activedescendant` para a `listbox` de sugestões (padrão combobox da WAI-ARIA). Enter ou vírgula confirma a opção ativa (ou o texto, se válido), setas navegam, Esc fecha a lista, Backspace no campo vazio remove a última. O valor é `string[]` de nomes. Nome inválido mostra `TAG_MESSAGES.nameInvalid` como `error` do campo; na 11ª tag, `tooMany`. Props `label`, `value`, `onChange`, `inputRef` (para o "+ tag" focar).
- `components/TagChips.tsx`: as etiquetas só para leitura, reaproveitada pelo detalhe.
- `components/TagList.tsx`, `TagRenameDialog.tsx`, `TagDeleteDialog.tsx`: a aba "Tags" (abaixo).

**Nova transação** (`NovaTransacao.dc.html`, CA01, CA02, CA12, CA14):

- `transaction-form.schema.ts` e `useNewTransactionForm`: `tags: string[]` nos valores, mandado no `POST`; "Criar outra" mantém as tags junto com tipo, contas e data (Dúvida 10).
- `NewTransactionForm`: `TagInput` com o label "Tags" depois de Categoria (ou de De/Para). O artboard põe "Tags" ao lado de "Repetir"; sem "Repetir" (T28), o campo ocupa a linha inteira (divergência registrada no `implementation.md`).
- `MobileNewTransactionForm`: o mesmo campo abaixo da categoria ou de De/Para (Dúvida 3).

**Detalhe** (`Transacoes.dc.html`, CA03 a CA05):

- `edit-transaction.schema.ts` e `useEditTransactionForm`: `tags` nos valores, vindas do detalhe e mandadas no `PUT`; mexer nas tags conta como alteração para o aviso de "descartar".
- `TransactionDetail`: linha "Tags" depois de Conta (ou de Para) e antes de Nota, com as etiquetas e o botão tracejado "+ tag"; o "+ tag" mostra o `TagInput` e o foca. Vale para receita, despesa e transferência, no painel e na tela cheia do celular.

**Extrato** (CA06, Dúvida 7):

- `transaction-display.ts`: `tagsDisplay(tags)` → `"#viagem-recife #namorada +2"` (até 3 nomes).
- `TransactionTable` e `TransactionList`: uma linha `type-note text-muted` com as tags abaixo da descrição, junto da nota; a transferência é uma linha só, então aparece uma vez.

**Filtros** (CA07, CA08, Dúvida 8):

- `statement-filters.ts`: `tagIds` em `StatementFilters`, `FILTER_PARAMS.tags = 'tag'`, lido com `parseIds`; `toStatementQuery` manda `tags`.
- `filters/sections.ts`: `'tag'` depois de `'amount'`; `filters/TagSection.tsx` com caixas de seleção das tags do usuário (`useTags`), ou "Nenhuma tag ainda." sem tags.
- `StatementToolbar`: chip "+ Tag" depois de "+ Valor" só no desktop, como "+ Valor"; chip aplicado pelo `filter-labels.ts`: "Tag: #nome" ou "Tag: N tags", contando só ids que estão em `useTags` (id de outro usuário na URL não vira chip).

**Aba "Tags" em Categorias** (CA09, CA10, Dúvida 4):

- `CategoryList`/`CategoriesScreen`: as abas viram Despesas · n, Receitas · n e **Tags · n**; com "Tags" ativa, o painel mostra a `TagList` no lugar da lista de categorias, e o painel de detalhe da categoria some.
- `TagList`: linhas com `#nome`, a contagem no lugar de "Lanç." e os botões "Renomear" e "Excluir"; vazia: "Nenhuma tag ainda. Crie uma no campo Tags de uma transação."
- `TagRenameDialog`: `Dialog` com `Input` "Nome", salva com `PUT`; o 409 aparece no campo.
- `TagDeleteDialog`: confirmação "Excluir #nome? Ela sai de N transações; as transações continuam.", no modelo do `CategoryDeleteDialog`.

**Cache:** `invalidateTransactionQueries` passa a invalidar também `TAGS_QUERY_KEY` (tag nova e contagens mudam ao lançar, editar ou excluir).

### Seed (Dúvida 12)

`packages/database/src/seed`: tags `viagem-recife`, `namorada` e `trabalho`, cada uma em transações de duas ou mais categorias, e `viagem-recife` também numa transferência.

## Arquivos

| Ação    | Arquivo                                                                                              | Motivo                                       |
| ------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| alterar | `packages/database/prisma/schema.prisma` + migration `*_tags`                                        | `Tag`, `TransactionTag`                      |
| criar   | `packages/shared/src/tags.ts` + `tags.spec.ts`; alterar `index.ts`                                   | Regras do nome, chave, limites e mensagens   |
| criar   | `apps/api/src/modules/transactions/transactions.tags.ts`                                             | Resolver nomes e trocar vínculos             |
| alterar | `transactions.schema.ts`, `.service.ts`, `.transfers.ts`, `.filters.ts`                              | `tags` no corpo, na resposta, filtro e busca |
| criar   | `apps/api/src/modules/tags/tags.{routes,controller,service,schema}.ts` + specs                       | Listar, renomear, excluir                    |
| alterar | `apps/api/src/server.ts`                                                                             | Montar o `tagsRouter`                        |
| criar   | `apps/web/src/domains/tags/{services,hooks,utils,components}/…`                                      | Domínio novo                                 |
| alterar | `domains/transactions/{schemas,hooks,components,utils,services}/…` (form, detalhe, extrato, filtros) | Tags nas telas de transação                  |
| alterar | `domains/categories/components/{CategoriesScreen,CategoryList}.tsx`                                  | Aba "Tags"                                   |
| alterar | `packages/database/src/seed/…`                                                                       | Tags de exemplo                              |
| alterar | `CLAUDE.md`                                                                                          | Rotas e telas novas no parágrafo de abertura |

## Testes

- `tags.spec.ts` (shared): `normalizeTagName` (`#`, espaços, acento aceito, símbolo recusado, 30/31 caracteres), `tagKey`.
- `transactions.tags.routes.spec.ts` (API, novo): criar com tag nova e existente por outra grafia (CA02); `PUT` substitui e remove sem apagar a tag (CA03); transferência com as mesmas tags nas duas pontas, na criação e na edição (CA05); 11 tags e nome inválido são 400; detalhe e lista trazem `tags`.
- `transactions.filters.routes.spec.ts`: filtro por uma e por duas tags (OU), somado a outro filtro (E), resumo acompanha (CA07); id inexistente ou de outro usuário ignorado (CA08); busca por `viagem` e `#viagem` (Dúvida 9).
- `tags.routes.spec.ts` (novo): lista ordenada com contagem sem a ponta de entrada; renomear, renomear só a grafia, 409, 404 de outro usuário (CA09); excluir tira das transações e mantém as transações (CA10).
- `src/isolation.spec.ts`: as três rotas de `/tags` com a sessão de outro usuário (CA11); `route-coverage.spec.ts` passa sem mudança em `PUBLIC_ROUTES`.
- Web: `tag-options.spec.ts`; `TagInput.spec.tsx` (sugestões sem acento, teclado, criar, remover, Backspace, limite; CA01, CA13 no que dá para testar); `NewTransactionForm.spec.tsx` e `MobileNewTransactionForm.spec.tsx` mandam `tags` e "Criar outra" mantém (CA02, CA12); `TransactionDetail.spec.tsx` com "+ tag" e o `PUT` (CA04); `TransactionsScreen.spec.tsx` com as tags na linha (CA06); `statement-filters.spec.ts`, `filter-labels.spec.ts` e `FiltersDialog.spec.tsx` com a seção e o `?tag=` (CA07, CA08); `CategoriesScreen.spec.tsx` com a aba, renomear com 409 e excluir (CA09, CA10).
- **Só manual:** CA13 (leitor de tela anunciando as sugestões), CA14 (comparação com o artboard) e a parte visual de CA12.

## Riscos e rollback

| Risco                                                                   | Mitigação                                                                                                |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Dois lançamentos ao mesmo tempo criando a mesma tag nova                | `createMany({ skipDuplicates })` na chave única e `findMany` depois, dentro do `$transaction`            |
| Transferência com tags diferentes nas pontas (dado quebrado)            | Só `replaceTransactionTags` grava vínculos, e sempre com as duas pontas; teste de rota confere as duas   |
| `PUT` de um cliente antigo sem `tags` apagaria as tags                  | O único cliente é o web desta mesma versão, que sempre manda `tags`; registrado no `implementation.md`   |
| Lista do extrato mais lenta com o `include` das tags                    | Uma consulta extra por página (o Prisma busca os vínculos de todas as linhas juntas); índice em `tag_id` |
| Mover create/update para `$transaction` mudar algum comportamento atual | Os specs de rota existentes de transações e transferências continuam passando sem alteração              |

**Rollback:** reverter os commits e aplicar uma migration que faz `DROP TABLE transaction_tags; DROP TABLE tags;`. Nenhuma coluna existente muda, então transações, contas e categorias não são afetadas, e o contrato só ganhou campos (o web anterior ignora `tags`).

## Fora do escopo encontrado

- As "Últimas transações" da Visão geral passam a receber `tags` da API, mas não as mostram (a issue deixa tags fora do dashboard).

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — tabelas `tags` e `transaction_tags` (aditiva)
- [ ] Nova dependência — não precisa
- [ ] Mudança de contrato de API — `tags` no corpo e na resposta de `POST`/`PUT /transactions`, nas respostas de `GET /transactions` e `GET /transactions/:id`, query `tags` em `GET /transactions` e `/summary`; rotas novas autenticadas `GET /tags`, `PUT /tags/:id`, `DELETE /tags/:id`
- [ ] Mudança em autenticação ou sessão — não precisa
