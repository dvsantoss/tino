# Plano — #18 Transferência entre contas

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/18-transferencia-entre-contas`

## Abordagem

- **As mesmas rotas de `/transactions`, com o `type` decidindo o formato.** `POST /transactions` e `PUT /transactions/:id` passam a aceitar dois formatos de corpo (uma _união discriminada_ do zod: o campo `type` diz qual dos dois vale), e `GET /transactions/:id` devolve um dos dois formatos de detalhe. Motivo: o extrato já mostra a transferência como uma transação (linha, filtro de tipo, `?transacao=<id>`), e o web só sabe o tipo depois de buscar o detalhe. Com rotas próprias (`/transfers/:id`), o link do detalhe teria de carregar o tipo, e a tela, de escolher a rota.
- **A transferência é identificada pela ponta de saída.** O extrato já usa o id dela na linha. O detalhe aceita o id de qualquer uma das pontas (CA09), mas sempre responde com o id da saída.
- **As duas pontas mudam juntas ou nenhuma muda** (RN02). Uma instrução SQL sozinha já é atômica: criar grava as duas pontas num só `INSERT` (`createManyAndReturn`) e excluir apaga as duas num só `DELETE` (`deleteMany` pelo `transferId`). Editar são dois `UPDATE` diferentes (contas e sinais diferentes), por isso vai em `prisma.$transaction`. Sem isso, uma falha entre as duas escritas deixaria dinheiro saindo de uma conta sem chegar à outra.
- **A lógica da transferência fica num arquivo próprio do módulo** (`transactions.transfers.ts`). O `transactions.service.ts` só despacha pelo tipo da linha encontrada. Assim, receita e despesa não mudam de comportamento (CA11), e o service não cresce com dois fluxos misturados.
- **Trocar entre transferência e lançamento é recusado na API** (Dúvida 6). Um `PUT` com `type: 'TRANSFER'` numa receita, ou o contrário, responde 400. No web, o detalhe da transferência não mostra o seletor de tipo, e o detalhe de receita ou despesa continua só com Despesa e Receita.
- **Leitura, resumo, filtros, saldos e totais não mudam** (Dúvida 3): o código já deixa a transferência fora do que soma receita e despesa e a soma ao saldo de cada conta. A feature só cobre isso com testes de rota.
- **No web, os formulários continuam com um objeto de valores único** (o "estado plano"): os campos de lançamento e de transferência convivem, e o schema do zod descarta os que não valem para o tipo ao montar o corpo. A conta de origem reaproveita `accountId`; o destino é o campo novo `toAccountId`, o mesmo nome que o extrato já usa (`toAccount`).

Alternativas descartadas: rotas próprias `/transfers` (ver acima); uma tabela de transferências separada (o schema já modela as pontas com `transferId`, e o extrato depende disso); o select de pares do artboard (Dúvida 1).

## O que já existe e será reaproveitado

- **Banco:** `TransactionType.TRANSFER`, a coluna `transfer_id` com índice, e o seed com transferências.
- **API:** `findActiveAccount` (passa a devolver a conta, para o nome do destino na descrição padrão), `transactionParamsSchema`, as regras de `amount`, `date`, `description` e `note` do `transactions.schema.ts`, `listTransactions`, `summarizeTransactions` e `buildStatementWhere` (já tratam a transferência), `getAccountBalances`, e o `startTestServer` com o `createTransfer` dos testes de rota.
- **Web:** `TypeToggle`, `AmountField`, `DateField`, `Select`, os passos `RowButton`/`OptionRow` do celular, `activeAccountsInOrder`, `suggestAccountId`/`saveLastAccountId`, o `DetailForm` da T17 (descartar, excluir com confirmação, painel e tela cheia), `accountOptionsFor`, `invalidateTransactionQueries` e `amountDisplay` (o "⇄ R$" cinza).

## Mudanças por camada

### Banco

Nada muda: sem migration. As consultas novas buscam por `id` e por `transferId`, que já têm índice.

### API

Módulo `modules/transactions`. As rotas são as mesmas; mudam os corpos e as respostas.

| Método   | Caminho             | Muda                                                                             |
| -------- | ------------------- | -------------------------------------------------------------------------------- |
| `POST`   | `/transactions`     | aceita o corpo de transferência; responde `201` com a ponta de saída             |
| `GET`    | `/transactions/:id` | transferência (por qualquer ponta) responde `200 TransferDetail` em vez de 404   |
| `PUT`    | `/transactions/:id` | aceita o corpo de transferência; troca de tipo entre os dois grupos responde 400 |
| `DELETE` | `/transactions/:id` | transferência (por qualquer ponta) apaga as duas pontas e responde `204`         |

**Schemas (`transactions.schema.ts`):**

```ts
const entrySchema = z.object({
  type: z.enum(ENTRY_TYPES),
  amount,
  date,
  description,
  accountId,
  categoryId,
});
const transferSchema = z
  .object({
    type: z.literal('TRANSFER'),
    amount,
    date,
    description,
    accountId /* origem */,
    toAccountId,
  })
  .refine((t) => t.accountId !== t.toAccountId, { path: ['toAccountId'], message: sameAccount });

export const createTransactionSchema = z.discriminatedUnion('type', [entrySchema, transferSchema]);
export const updateTransactionSchema = z.discriminatedUnion('type', [
  entrySchema.extend({ note }),
  transferSchema.extend({ note }), // com o mesmo refine
]);
```

- O `type` ausente ou inválido continua com `typeRequired`, que passa a ser "Escolha o tipo da transação."
- Na transferência, `accountId` ausente → `fromAccountRequired`; `toAccountId` ausente → `toAccountRequired`.

**Services:**

- `transactions.service.ts`:
  - `createTransaction(userId, input)`: `TRANSFER` → `createTransfer`; senão, o fluxo de hoje.
  - `getTransaction`, `updateTransaction`, `deleteTransaction`: buscam a linha por `{ id, userId }`. Uma ponta de transferência vai para o arquivo de transferências; receita e despesa seguem como hoje. Inexistente ou de outro usuário → 404.
  - `updateTransaction`: se a linha é transferência e o corpo não é (ou o contrário) → `ValidationError(typeChangeNotAllowed)`.
- `transactions.transfers.ts` (novo):
  - `findTransferLegs(userId, id)`: acha a linha `{ id, userId, type: 'TRANSFER' }`, depois as pontas `{ userId, transferId }`. Sem exatamente uma saída (`amount < 0`) e uma entrada → 404, porque o dado está quebrado e não deve ser editado pela metade.
  - `createTransfer(userId, input)`: `findActiveAccount` nas duas contas (de outro usuário → 404 `accountNotFound`; arquivada → 400 `accountArchived`). Em seguida, num só `createManyAndReturn`, grava as duas pontas com o mesmo `transferId` (`crypto.randomUUID()`, como o seed), a mesma data, descrição e nota, e o valor com o sinal da ponta. A descrição vazia vira `Transferência para ${destino.name}` (Dúvida 7).
  - `getTransfer(userId, id)`: monta o `TransferDetail`.
  - `updateTransfer(userId, id, input)`: cada ponta segue a regra da conta arquivada da T17. Se a conta mudou, ela precisa estar ativa; se é a mesma, pode estar arquivada (RN04). As duas pontas são atualizadas dentro de `prisma.$transaction`: contas, valor com o sinal da ponta, data, descrição (a vazia vira a padrão, com o destino novo) e nota.
  - `deleteTransfer(userId, id)`: `deleteMany({ where: { userId, transferId } })`, um só `DELETE`.

**Respostas:**

```ts
type TransferResponse = {
  id /* ponta de saída */;
  type: 'TRANSFER';
  amount /* positivo */;
  date;
  description;
  accountId;
  toAccountId;
};

type TransferDetail = {
  id: string; // sempre a ponta de saída
  type: 'TRANSFER';
  amount: number; // valor transferido, positivo (como no extrato)
  date: IsoDate;
  description: string;
  note: string | null;
  account: { id; name; archived }; // origem
  toAccount: { id; name; archived }; // destino
};

type TransactionDetail = EntryDetail /* o de hoje */ | TransferDetail;
```

**Novas mensagens em `@repo/shared` (`TRANSACTION_MESSAGES`):**

- `fromAccountRequired`: "Escolha a conta de origem."
- `toAccountRequired`: "Escolha a conta de destino."
- `sameAccount`: "Escolha contas diferentes."
- `typeChangeNotAllowed`: "Não dá para trocar entre transferência e receita ou despesa. Exclua e lance de novo."
- `typeRequired` muda para "Escolha o tipo da transação."

Também entra `transferDescription(toAccountName)` em `@repo/shared`, usada pela API e pelo placeholder do campo Descrição no web.

### Web

**Tipos e chamadas (`services/transactions.ts`):**

- `CreateTransactionPayload` vira união: `EntryPayload` (o de hoje) ou `TransferPayload { type: 'TRANSFER'; amount; date; description?; accountId; toAccountId }`.
- `UpdateTransactionPayload` é a mesma união, com `note`.
- `TransactionDetail` vira `EntryDetail | TransferDetail`.

**Formulário de criação:**

- `schemas/transaction-form.schema.ts`: `transactionFormSchema` vira `z.discriminatedUnion('type', [entryForm, transferForm])`, com o mesmo `refine` de contas diferentes. Os valores (`TransactionFormValues`) são um objeto plano, `{ type: TransactionType; amount; description; date; accountId; toAccountId; categoryId }`. O zod descarta o campo que não vale para o tipo (`categoryId` na transferência, `toAccountId` no lançamento), e a saída já é o corpo que a API espera. Os erros ganham `toAccountId`.
- `hooks/useNewTransactionForm.ts`: os valores começam com `toAccountId: ''`. `changeType` aceita `TransactionType`: trocar de tipo limpa a categoria (como hoje) e o destino. Ao trocar a origem, o destino é limpo se ficar igual a ela. `saveLastAccountId` guarda a origem também na transferência.
- `components/TypeToggle.tsx`: ganha a prop `types` (padrão `ENTRY_TYPES`) e o rótulo "Transferência". Com 3 tipos, vira `grid-cols-3`, como no artboard.
- `utils/transaction-display.ts`: `amountPrefix(type)` devolve "−R$", "+R$" ou "R$", e `amountToneOf(type)` devolve verde, tinta ou tinta. O modal, o celular e o detalhe usam os dois no lugar do `isIncome` de cada componente.
- `components/NewTransactionForm.tsx` (desktop), com `types={TRANSACTION_TYPES}` no seletor. Na transferência (Dúvida 1):
  - o valor fica sem sinal e em tinta;
  - a linha Data · Conta vira Data sozinha (meia largura);
  - no lugar de Categoria entra `TransferAccountsField`: uma grade de 2 colunas com os `Select` "De" e "Para". O "Para" lista as contas ativas menos a origem e começa em "Escolher";
  - com menos de duas contas ativas, o campo dá lugar ao aviso com o link "Criar conta" (`/contas`), e Salvar fica desabilitado (Dúvida 8).
- `components/MobileNewTransactionForm.tsx` (Dúvida 2): o título "Transferência" e o valor sem sinal. As linhas Categoria e Conta viram "De" e "Para", cada uma abrindo um passo com a lista de contas (os passos `account` e `toAccount`; o segundo esconde a origem). Com menos de duas contas ativas, o aviso entra no lugar das linhas.
- `NewTransactionHost.tsx`: sem mudança de lógica. Só confere que a lista de contas passada ao formulário é a de ativas.

**Detalhe (`components/TransactionDetail.tsx`, Dúvida 5):** o `DetailForm` da T17 ganha a variante da transferência, sem um componente novo, porque descartar, excluir, painel e tela cheia são os mesmos.

- `schemas/edit-transaction.schema.ts`: a mesma união de `transactionFormSchema`, com a `note` nas duas variantes.
- `hooks/useEditTransactionForm.ts`: `toEditValues` preenche `toAccountId` (vazio no lançamento) e `categoryId` (vazio na transferência). `changeType` só existe para receita e despesa.
- Na transferência, o `DetailForm`:
  - mostra o cabeçalho "21 nov 2026 · Transferência";
  - esconde o seletor de tipo;
  - mostra o valor com o prefixo "⇄ R$", em cinza (`text-muted`);
  - troca Categoria e Conta pelos `Select` "De" e "Para", cada um com `accountOptionsFor` da própria ponta (a conta arquivada atual continua escolhível);
  - não mostra o `CategoryHistory`;
  - no celular, usa o título "Transferência";
  - pede a confirmação de exclusão com `DETAIL_MESSAGES.confirmDeleteTransfer`: "Excluir esta transferência? As duas contas voltam ao saldo anterior. Não dá para desfazer."
- `components/TransactionTable.tsx` e `TransactionList.tsx`: a transferência ganha o mesmo botão de abrir das outras linhas (sai a exceção da T17, CA12 dela).

**Cache:** criar, editar e excluir já chamam `invalidateTransactionQueries` (contas, categorias e transações). Isso cobre os saldos das duas contas e o patrimônio sem mudança.

## Arquivos

| Ação    | Arquivo                                                                              | Motivo                                                                                    |
| ------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| alterar | `packages/shared/src/transactions.ts` (+ `.spec.ts`)                                 | mensagens novas e `transferDescription`                                                   |
| alterar | `apps/api/src/modules/transactions/transactions.schema.ts` (+ `.spec.ts`)            | uniões discriminadas de criação e edição                                                  |
| criar   | `apps/api/src/modules/transactions/transactions.transfers.ts`                        | criar, ler, editar e excluir as duas pontas                                               |
| alterar | `apps/api/src/modules/transactions/transactions.service.ts`                          | despacho pelo tipo; `findActiveAccount` devolve a conta; tipos de resposta                |
| criar   | `apps/api/src/modules/transactions/transactions.transfers.routes.spec.ts`            | testes de rota da transferência, saldos, patrimônio, resumo e outro usuário               |
| alterar | `apps/api/src/modules/transactions/transactions.detail.routes.spec.ts`               | o caso "transferência responde 404" vira "abre" e "troca de tipo responde 400"            |
| alterar | `apps/web/src/domains/transactions/services/transactions.ts`                         | payloads e detalhe em união                                                               |
| alterar | `apps/web/src/domains/transactions/schemas/transaction-form.schema.ts` (+ spec)      | união com a transferência e `toAccountId`                                                 |
| alterar | `apps/web/src/domains/transactions/schemas/edit-transaction.schema.ts` (+ spec)      | união com a nota                                                                          |
| alterar | `apps/web/src/domains/transactions/hooks/useNewTransactionForm.ts`                   | `toAccountId`, troca de tipo e de origem                                                  |
| alterar | `apps/web/src/domains/transactions/hooks/useEditTransactionForm.ts` (+ spec)         | valores iniciais da transferência                                                         |
| alterar | `apps/web/src/domains/transactions/utils/transaction-display.ts` (+ spec)            | `amountPrefix` e `amountToneOf`                                                           |
| alterar | `apps/web/src/domains/transactions/components/TypeToggle.tsx`                        | prop `types` e "Transferência"                                                            |
| alterar | `apps/web/src/domains/transactions/components/NewTransactionForm.tsx` (+ spec)       | campos De e Para e o aviso de contas                                                      |
| alterar | `apps/web/src/domains/transactions/components/MobileNewTransactionForm.tsx` (+ spec) | linhas e passos De e Para                                                                 |
| alterar | `apps/web/src/domains/transactions/components/TransactionDetail.tsx` (+ spec)        | variante da transferência                                                                 |
| alterar | `apps/web/src/domains/transactions/components/TransactionTable.tsx`                  | a transferência abre o detalhe                                                            |
| alterar | `apps/web/src/domains/transactions/components/TransactionList.tsx`                   | a transferência abre o detalhe                                                            |
| alterar | `apps/web/src/domains/transactions/components/TransactionsScreen.spec.tsx`           | o clique na transferência abre o detalhe                                                  |
| alterar | `CLAUDE.md`                                                                          | rotas com transferência; regra "transferência não é receita nem despesa"                  |
| alterar | `.specs/guidelines/backend.md`                                                       | escrita que muda mais de uma linha com instruções diferentes vai em `prisma.$transaction` |

## Testes

- **Rota** (`transactions.transfers.routes.spec.ts`, com banco):
  - `POST` grava duas pontas com o mesmo `transferId`, a saída negativa na origem e a entrada positiva no destino, com a mesma data, descrição e nota. A descrição vazia vira "Transferência para …" (CA02).
  - Depois do `POST`: `GET /transactions` mostra uma linha "origem → destino"; `GET /transactions/summary` não muda Entradas, Saídas nem o total do dia; `GET /categories` não muda os totais (CA03).
  - Depois do `POST`: em `GET /accounts`, a origem cai e o destino sobe no valor; `GET /accounts/net-worth-history` não muda (CA04).
  - `POST` com a mesma conta, conta arquivada, conta ausente ou conta de outro usuário → 400/404 e nenhuma linha gravada (CA05, CA10).
  - `GET` pela saída e pela entrada devolve o mesmo detalhe, com o id da saída (CA06, CA09).
  - `PUT` muda valor, data, descrição, nota, origem e destino nas duas pontas. A arquivada que já era da ponta passa; uma arquivada nova → 400 (CA07, RN04).
  - `PUT` trocando o tipo para receita, ou uma receita para transferência → 400, e nada muda (Dúvida 6).
  - `DELETE` pela entrada apaga as duas pontas, e os saldos voltam (CA08).
  - De outro usuário: `GET`, `PUT` e `DELETE` → 404, e nada muda (CA10).
- **Schemas:** API e web. União por tipo; mesma conta → erro em `toAccountId`; o lançamento ignora `toAccountId`, e a transferência ignora `categoryId` (CA05).
- **Utils:** `amountPrefix`, `amountToneOf` e `transferDescription`.
- **Componentes (jsdom, services mockados):**
  - `NewTransactionForm`: "Transferência" troca Categoria e Conta por De e Para, e o valor fica sem sinal (CA01). Salvar envia o corpo da transferência (CA02). Mesma conta mostra o erro no campo (CA05). Com uma conta só, o aviso aparece e Salvar fica desabilitado (Dúvida 8). Despesa e receita continuam iguais (CA11).
  - `MobileNewTransactionForm`: título "Transferência"; as linhas De e Para abrem a lista, e o "Para" esconde a origem (CA12).
  - `TransactionDetail`: a transferência abre sem seletor de tipo e sem histórico, com De e Para (CA06). Salvar manda o corpo da transferência (CA07). Excluir pede a confirmação da transferência (CA08).
  - `TransactionsScreen`: o clique e o Enter na linha da transferência abrem o detalhe (CA06, CA13).
- **Só manual (dev):** CA13 (foco visível no navegador), CA14 (comparação com o artboard) e a parte de toque do CA12.
- **CA15:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                                                  | Mitigação                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Uma transferência gravada pela metade (uma ponta só) por falha entre as duas escritas                  | Criar e excluir são uma instrução SQL cada; editar vai em `prisma.$transaction`. Conferido na revisão de código, sem teste de falha injetada |
| Dado antigo com uma ponta só ou três pontas (não deveria existir: só o seed grava hoje)                | `findTransferLegs` responde 404 em vez de editar pela metade; a linha continua no extrato como hoje                                          |
| A união no `POST`/`PUT` muda as mensagens de erro de lançamento (o zod troca a mensagem do `type`)     | Os testes de rota e de schema da T14 e da T17 continuam rodando sem mudança de expectativa, exceto o texto novo do `typeRequired`            |
| Um link aberto com o id da ponta de entrada não destaca a linha no extrato (a linha usa o id da saída) | Aceito: o detalhe abre normalmente, e os links gerados pela tela sempre usam a saída                                                         |
| O estado plano do formulário deixa a categoria velha voltar ao trocar de tipo e voltar                 | `changeType` limpa a categoria e o destino, como hoje já limpa a categoria                                                                   |

**Rollback:** não há migration nem mudança de dado. Reverter o código basta. As transferências criadas pela tela ficam no banco com o mesmo formato das do seed, que o extrato de antes já mostrava.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa
- [x] Mudança de contrato de API — `POST` e `PUT /transactions` aceitam o corpo de transferência; `GET`, `PUT` e `DELETE /transactions/:id` passam a responder para a transferência (antes, 404); `typeRequired` muda de texto. O formato de receita e despesa não muda
- [ ] Mudança em autenticação ou sessão — não precisa
