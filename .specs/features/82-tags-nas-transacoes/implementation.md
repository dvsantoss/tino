# Implementação — #82 Tags nas transações

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-14 · **Branch:** `develop` (ainda sem a branch da feature)
- **Feito:** T01–T11. Banco, API, campo de tags no modal e no detalhe, tags na linha do extrato, filtro por tag, aba "Tags" em Categorias e seed.
- **Falta:** verificação manual do dev (CA13, CA14 e a parte visual da CA12). Nenhum bloqueio externo.
- **Próximo passo:** o dev cria a branch `feat/82-tags-nas-transacoes`, segue o "Como testar" e confirma os ⚠️.

## O que foi implementado

### Banco

- Tabelas `tags` (`name` como digitado, `key` normalizada, única por usuário) e `transaction_tags` (N:N, cascade nos dois lados). Migration `20261214163539_tags`, só aditiva.
- `@repo/shared/tags.ts`: `normalizeTagName`, `tagKey`, `formatTag`, limites (30 caracteres, 10 por transação) e `TAG_MESSAGES`.
- Seed: `viagem-recife`, `namorada` e `trabalho` em transações do mês atual (`SEED_TAGS` em `fixtures.ts`). A `viagem-recife` também está na transferência para a reserva, nas duas pontas.

### API

- `POST`/`PUT /transactions` recebem `tags: string[]` (nomes). Os nomes são resolvidos para tags do usuário (criadas se faltam) e os vínculos trocados na mesma transação do banco (`transactions.tags.ts`). Na transferência, valem para as duas pontas.
- `GET /transactions`, o detalhe e as respostas de criar e editar trazem `tags: [{ id, name }]`.
- Filtro `tags` (ids, OU entre eles) em `GET /transactions` e `/summary`. Id de outro usuário ou desconhecido é ignorado; id malformado dá 400. A busca `q` também acha pelo nome da tag, com ou sem `#`.
- Módulo `/tags`: `GET /tags` (com `transactionCount`, ordenado por uso), `PUT /tags/:id` (renomear, 409 para nome de outra tag) e `DELETE /tags/:id`.

### Web

- Domínio `tags`: services, `useTags`, mutations (invalidam tags, transações e dashboard), `TagInput` (combobox WAI-ARIA), `TagChips`, `TagList`, `TagRenameDialog` e `TagDeleteDialog`.
- Nova transação (desktop e celular): campo "Tags"; "Criar outra" mantém as tags.
- Detalhe: linha "Tags" com as etiquetas e o "+ tag", que abre a edição com o foco no campo.
- Extrato: as tags aparecem abaixo da descrição (até 3, depois "+N").
- Filtros: seção "Tags" no modal, `?tag=` na URL, chip "+ Tag" depois de "+ Valor" só no desktop, e chip aplicado "Tag: #nome" ou "Tag: N tags".
- Categorias: aba "Tags · n" com a lista, renomear e excluir. Com ela ativa, o painel de detalhe da categoria sai.

## Decisões

| Data       | Decisão                                                                                     | Por quê                                                                                  | Quem decidiu |
| ---------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------ |
| 2026-12-14 | As 12 sugestões das Dúvidas da spec                                                         | Aceitas em bloco                                                                         | dev          |
| 2026-12-14 | A API recebe tags por **nome**, não por id                                                  | Cria tag nova e usa existente no mesmo campo; um id de outro usuário nem tem como chegar | agente       |
| 2026-12-14 | Enter com texto digitado cria esse nome; para escolher a sugestão, setas e Enter, ou clique | Enter escolhendo a 1ª sugestão trocaria "viagem" por "Viagem-Recife" sem o usuário pedir | agente       |
| 2026-12-14 | O campo Tags fica por último no modal (desktop e celular), numa linha inteira               | Não há "Repetir" ao lado, como no artboard                                               | agente       |
| 2026-12-14 | Os testes de rota das tags ficam em `transactions.tags.routes.spec.ts`                      | O arquivo de filtros já é grande; tags cobrem criar, editar, ler e filtrar               | agente       |
| 2026-12-14 | Renomear é `PUT /tags/:id` (contas usam `PATCH`)                                            | Segue o plano aprovado; o corpo é o recurso inteiro (só o nome)                          | plano        |
| 2026-12-14 | "+ Tag" some no celular, como "+ Valor"                                                     | A faixa de chips do celular rola; a seção fica no modal "Filtros"                        | agente       |

## Tentado e descartado

- Deduplicar as tags do corpo com `Map` por chave: ficava com a última grafia. Agora fica a primeira.

## Pegadinhas

- O `prisma migrate dev` do Prisma 7 **não** gera o client: rode `pnpm -F @repo/database exec prisma generate` depois de mudar o schema.
- O banco de teste `tino_test` só recebe as migrations no setup dos testes de `@repo/database`. Depois de uma migration nova, rode `pnpm -F @repo/database test` antes dos testes da API (senão: 500 "table tags does not exist").
- Os testes da web não têm jest-dom: use `getAttribute`, `.value` e `toBeTruthy`.
- Respostas de transação comparadas com `toEqual` exato precisam de `tags: []`.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
|      | Nada                 |      |            |                          |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                              |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CA01 | ✅                | `TagInput.spec.tsx` (sugestões sem acento/maiúscula, teclado e mouse), `NewTransactionForm.spec.tsx`                                                                                                   |
| CA02 | ✅                | `transactions.tags.routes.spec.ts` (cria, reusa pela chave), `TagInput.spec.tsx` (`#Viagem` → existente)                                                                                               |
| CA03 | ✅                | `transactions.tags.routes.spec.ts` (PUT troca e a tag continua), `TagInput.spec.tsx` (× e Backspace)                                                                                                   |
| CA04 | ✅                | `TransactionDetail.spec.tsx` (linha "Tags", "+ tag", salvar)                                                                                                                                           |
| CA05 | ✅                | `transactions.tags.routes.spec.ts` (transferência nas duas pontas, criar e editar)                                                                                                                     |
| CA06 | ✅                | `TransactionsScreen.spec.tsx` (desktop, celular e transferência uma vez), `transaction-display.spec.ts`                                                                                                |
| CA07 | ✅                | `transactions.tags.routes.spec.ts` (OU, com outros filtros, resumo), `FiltersDialog.spec.tsx`, `TransactionsScreen.spec.tsx` ("Tag: #viagem")                                                          |
| CA08 | ✅                | `statement-filters.spec.ts` (vai e volta na URL, id inválido), `TransactionsScreen.spec.tsx` (tag desconhecida sem chip), rota (id de outro usuário ignorado)                                          |
| CA09 | ✅                | `tags.routes.spec.ts` (renomear, 409), `CategoriesScreen.spec.tsx` (erro no campo, nome inválido)                                                                                                      |
| CA10 | ✅                | `tags.routes.spec.ts` (exclui e a transação continua), `CategoriesScreen.spec.tsx` (confirmação com a contagem)                                                                                        |
| CA11 | ✅                | `isolation.spec.ts`, `tags.routes.spec.ts`, `transactions.tags.routes.spec.ts`. Como a API recebe nomes, "id de outro usuário" vira: o mesmo nome cria a tag do próprio usuário, sem tocar na do outro |
| CA12 | ⚠️ parte visual   | `MobileNewTransactionForm.spec.tsx` e os testes do detalhe e do modal cobrem o comportamento; a aparência no celular fica para o dev                                                                   |
| CA13 | ⚠️ não verificado | Combobox com `aria-expanded`, `aria-activedescendant`, `aria-label` nas remoções, coberto em teste; foco visível e leitor de tela são manuais                                                          |
| CA14 | ⚠️ não verificado | Manual (dev)                                                                                                                                                                                           |
| CA15 | ✅                | Validações abaixo                                                                                                                                                                                      |

## Validações

| Data       | Comando             | Resultado                                                    |
| ---------- | ------------------- | ------------------------------------------------------------ |
| 2026-12-14 | `pnpm lint`         | sem erros                                                    |
| 2026-12-14 | `pnpm format:check` | todos os arquivos no estilo                                  |
| 2026-12-14 | `pnpm typecheck`    | sem erros                                                    |
| 2026-12-14 | `pnpm test:cov`     | shared 404 · database 40 · api 602 · web 969, todos passando |
| 2026-12-14 | `pnpm build`        | web compilado; API buildada                                  |

## Divergências do design

- Artboards de Nova transação e detalhe: o campo Tags segue o artboard; não há "Repetir" ao lado, então ocupa a linha toda.
- Filtro, chip de tag e aba "Tags" não têm artboard: foram feitos com os componentes dos filtros e da lista de categorias que já existem.

## Como testar

1. `pnpm db:migrate` (se ainda não rodou), depois `pnpm db:reset` e `pnpm dev`. Entre com o usuário do seed.
2. Transações: no mês atual, "Corrida por app" mostra `#viagem-recife` abaixo da descrição, e a transferência "Para reserva de emergência" mostra a tag uma vez.
3. Clique em "+ Tag" → marque `#namorada` → Aplicar. Só as transações dela aparecem, o resumo acompanha e o chip mostra "Tag: #namorada". Recarregue a página: o filtro continua (`?tag=` na URL).
4. Busque `#trabalho`: aparece o "Freela · landing page".
5. Tecla `N`: no campo Tags, digite "viag". A sugestão `#viagem-recife` aparece; use ↓ e Enter. Digite "praia" e vírgula: vira `#praia`. Backspace no campo vazio remove a última. Salve e confira na linha.
6. Abra uma transação: na linha "Tags", remova uma pelo × e adicione pelo "+ tag". Salve.
7. Categorias → aba "Tags": renomeie `#praia` para "trabalho" (erro no campo), depois para "praia-2026" (ok). Exclua: a mensagem diz de quantas transações ela sai; as transações continuam.
8. Celular (DevTools): o campo está no Nova transação em tela cheia, a seção "Tags" no modal Filtros, e não há "+ Tag" nos chips.
9. Teclado e leitor de tela (CA13) e comparação com os artboards (CA14).

## Para os guidelines

- Campos de múltipla escolha com criação seguem o `TagInput` (combobox WAI-ARIA, sugestões com `aria-activedescendant`).
- Ao criar migration: `prisma generate` e `pnpm -F @repo/database test` antes da API (pode subir para `backend.md`).
