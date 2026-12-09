# Implementação — #18 Transferência entre contas

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-09 · **Branch:** `feat/18-transferencia-entre-contas`
- **Feito:** T01–T08. Lint, format, typecheck, testes e build passam na raiz.
- **Falta:** a verificação manual do dev no navegador: CA13 (teclado e foco visível), CA14 (comparação com o artboard) e o toque no celular do CA12. Não há bloqueio externo.
- **Próximo passo:** o dev segue "Como testar", confirma os CAs ⚠️ e faz os commits.

## O que foi implementado

### Banco

Nada muda: sem migration. Usa `TransactionType.TRANSFER` e `transfer_id`, que já existiam.

### API

- **`@repo/shared`:**
  - mensagens `fromAccountRequired`, `toAccountRequired`, `sameAccount` e `typeChangeNotAllowed`;
  - `typeRequired` passou a "Escolha o tipo da transação.";
  - `transferDescription(destino)` → "Transferência para …".
- **Schemas:** `createTransactionSchema` e `updateTransactionSchema` são `z.discriminatedUnion('type', …)`.
  - Na transferência, `accountId` é a origem e `toAccountId` o destino; a mesma conta dá erro em `toAccountId`; a categoria é descartada.
  - No lançamento, `toAccountId` é descartado.
  - `type` ausente ou desconhecido cai em `typeRequired`.
- **`transactions.transfers.ts` (novo):**
  - `createTransfer`: as duas pontas num só `createManyAndReturn`.
  - `getTransfer`: por qualquer ponta, responde com o id da saída.
  - `updateTransfer`: as duas pontas em `prisma.$transaction`, com a regra da conta arquivada por ponta.
  - `deleteTransfer`: um `deleteMany` pelo `transferId`.
  - Pontas quebradas (diferente de uma saída e uma entrada) → 404.
- **`transactions.accounts.ts` (novo):** `findActiveAccount`, que agora devolve `{ id, name }`, saiu do service para cá.
- **`transactions.service.ts`:** `isTransfer` despacha `GET`, `PUT` e `DELETE /:id` pelo tipo da linha. `createTransaction` despacha pelo `type` do corpo. Um `PUT` que troca entre transferência e lançamento → 400 `typeChangeNotAllowed`. Os tipos de resposta viraram `EntryResponse | TransferResponse` e `EntryDetail | TransferDetail`.

### Web

- **Tipos (`services/transactions.ts`):** `CreateTransactionPayload`, `UpdateTransactionPayload`, `Transaction` e `TransactionDetail` em união.
- **Schemas:** `transactionFormSchema` e `editTransactionSchema` em união, espelhando a API. Os valores do formulário são um objeto plano declarado à mão (`TransactionFormValues`, com `toAccountId`), e a saída do zod já é o corpo de cada tipo.
- **Hooks:**
  - `useNewTransactionForm`: `toAccountId`; trocar o tipo limpa categoria e destino; uma origem igual ao destino limpa o destino.
  - `useEditTransactionForm`: os valores da transferência e a mesma regra de origem e destino.
- **`TypeToggle`:** prop `types` (padrão `ENTRY_TYPES`), rótulos em `TYPE_LABELS`, 3 colunas com a Transferência.
- **Modal desktop (`NewTransactionForm`):**
  - Data sozinha na linha;
  - `TransferAccountsField` com os selects "De" e "Para" (o "Para" sem a origem, começando em "Escolher");
  - com menos de 2 contas ativas, o aviso com "Criar conta" e Salvar desabilitado;
  - o valor usa `amountPrefix` ("−R$", "+R$", "R$").
- **Celular (`MobileNewTransactionForm`):** título "Transferência"; as linhas "De" e "Para" abrem os passos `account` e `toAccount`; o mesmo aviso.
- **Detalhe (`TransactionDetail`):**
  - a mesma casca da T17, com cabeçalho "data · Transferência";
  - valor "⇄ R$" em cinza;
  - `TransferAccountFields` (De e Para, com a conta arquivada atual escolhível);
  - sem seletor de tipo e sem histórico;
  - confirmação própria (`confirmDeleteTransfer`) e título "Transferência" no celular.
- **Extrato:** a linha da transferência ganhou o mesmo botão de abrir das outras (`TransactionTable`, `TransactionList`).

## Decisões

| Data       | Decisão                                                                                   | Por quê                                                                                                                      | Quem decidiu        |
| ---------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 2026-12-09 | Mesmas rotas de `/transactions`, com união discriminada pelo `type`                       | O link `?transacao=<id>` não sabe o tipo antes de buscar                                                                     | plano (dev aprovou) |
| 2026-12-09 | Criar e excluir em uma instrução SQL; só editar usa `prisma.$transaction`                 | Uma instrução já é atômica; editar são dois `UPDATE` diferentes                                                              | plano (dev aprovou) |
| 2026-12-09 | `findActiveAccount` foi para `transactions.accounts.ts`, não ficou no service             | Evita importação circular: o service importa o arquivo de transferências, e este precisaria importar o service               | agente (desvio)     |
| 2026-12-09 | Os valores do formulário (web) são um tipo declarado à mão, não o `z.input` do schema     | O `z.input` de uma união discriminada é a união dos dois formatos; o formulário guarda um objeto plano (decisão do plano)    | agente              |
| 2026-12-09 | Saiu o `amountToneOf` previsto no plano; ficou só o `amountPrefix`                        | O desktop decide a cor por "é receita?" e o celular tem um terceiro estado (cinza com o campo vazio): a função não teria uso | agente (desvio)     |
| 2026-12-09 | O mesmo `DetailForm` da T17 com a variante da transferência, em vez de um componente novo | Descartar, excluir, painel e tela cheia são iguais                                                                           | plano (dev aprovou) |

## Tentado e descartado

- `$transaction` também em criar e excluir, com um teste de rota de "falha no meio": descartado ainda no plano, porque uma instrução só já é atômica e simular uma falha entre duas escritas num teste com banco real seria artificial.

## Pegadinhas

- **zod 4 e união:** `type` inválido só sai com a mensagem própria se a união recebe `{ error }` no terceiro parâmetro (`TYPE_ERROR`). O `.refine` de contas diferentes é aplicado por último (`withDistinctAccounts`), depois de juntar a `note`, para não depender de `.extend` num objeto já refinado.
- **Estreitamento no TSX:** `const isTransfer = values.type === 'TRANSFER'` não estreita `values.type` para o TypeScript. Onde o ramo precisa de `EntryType` (categorias), a condição é `values.type === 'TRANSFER' ? … : …`, direta no JSX.
- **`/^De/` nos testes** também pega o botão "Despesa": use `/^De(?!spesa)/`.
- **`?transacao=` só aceita uuid** (T17): nos testes de tela, a transferência na URL precisa de um id em formato uuid.
- **`GET /accounts/net-worth-history`** responde `{ points }`, não o array.
- **O patrimônio soma só contas ativas.** Uma transferência entre ativas não o muda (CA04). Editar uma transferência que tem uma ponta numa conta arquivada muda o patrimônio, porque a ponta arquivada não entra na soma. É o comportamento de antes para qualquer lançamento em conta arquivada.
- **O mock do TanStack** recebe um segundo argumento no `mutationFn`. Confira o corpo com `mock.calls[0]?.[0]`, não com `toHaveBeenCalledWith`.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | nada                 | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                   |
| ---- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | `NewTransactionForm.spec` (De e Para no lugar de Categoria e Conta, "R$" sem sinal); a parte visual fica no CA14                                                            |
| CA02 | ✅                | Rota: duas pontas com o mesmo `transferId`, sinais, dados iguais e descrição padrão; componente: corpo enviado (desktop e celular)                                          |
| CA03 | ✅                | Rota: uma linha no extrato; resumo com Entradas, Saídas e total do dia só da despesa; `GET /categories` igual antes e depois                                                |
| CA04 | ✅                | Rota: saldos −150.000 / +150.000 e patrimônio de hoje igual                                                                                                                 |
| CA05 | ✅                | Schemas da API e do web; rota (mesma conta, arquivada, ausente, de outro usuário, valor zero, sem gravar nada); componente (erro no destino)                                |
| CA06 | ✅                | `TransactionsScreen.spec` (clique abre pela URL; painel com De e Para, "⇄ R$", sem tipo nem histórico) e `TransactionDetail.spec`                                           |
| CA07 | ✅                | Rota: as duas pontas mudam juntas, saldos recalculados, descrição vazia pelo destino novo, regra da arquivada; componente: corpo enviado                                    |
| CA08 | ✅                | Rota: `DELETE` pela entrada apaga as duas e os saldos voltam; componente: a confirmação própria                                                                             |
| CA09 | ✅                | Rota: `GET` pela saída e pela entrada com o id da saída; tela: `?transacao=` reabre o painel e destaca a linha                                                              |
| CA10 | ✅                | Rota: outro usuário recebe 404 em `GET`/`PUT`/`DELETE` e não transfere com conta alheia; nada muda                                                                          |
| CA11 | ✅                | Os testes da T14–T17 passam; só mudaram os casos que esperavam 404 para a transferência e o texto de `typeRequired`                                                         |
| CA12 | ⚠️ não verificado | `MobileNewTransactionForm.spec` (título, De e Para, lista sem a origem, salvar); falta o toque real no celular                                                              |
| CA13 | ⚠️ não verificado | Os controles novos são `<button>` e `<select>` nativos com `focus-ring`, mas os testes da transferência usam clique; falta conferir no navegador o teclado e o foco visível |
| CA14 | ⚠️ não verificado | Falta a comparação com `NovaTransacao.dc.html` e `MobileNovaTransacao.dc.html`                                                                                              |
| CA15 | ✅                | Ver Validações                                                                                                                                                              |

## Validações

| Data       | Comando             | Resultado                                                    |
| ---------- | ------------------- | ------------------------------------------------------------ |
| 2026-12-09 | `pnpm lint`         | sem erros                                                    |
| 2026-12-09 | `pnpm format:check` | "All matched files use Prettier code style!"                 |
| 2026-12-09 | `pnpm typecheck`    | shared, database, web e api: Done                            |
| 2026-12-09 | `pnpm test`         | shared 332 · web 440 · database 28 · api 272, todos passando |
| 2026-12-09 | `pnpm build`        | web compilado e api "Build complete"                         |

## Divergências do design

- `NovaTransacao.dc.html`: o select único "De → para" com pares prontos virou dois selects, "De" e "Para", na linha onde ficaria a Categoria; a Data fica sozinha na linha dela (Dúvida 1).
- `MobileNovaTransacao.dc.html`: o artboard não tem campos de transferência; as linhas Categoria e Conta viram "De" e "Para" (Dúvida 2).
- Detalhe da transferência: não há artboard. Segue o painel da T17 com "⇄ R$" em cinza, como no extrato (Dúvida 5).

## Como testar

1. `pnpm db:up`, `pnpm db:reset` (seed) e `pnpm dev`. Abra Transações e anote o saldo de "Conta corrente" e de "Conta digital" em Contas.
2. **Desktop:** tecla `N` → "Transferência". Confira: sem Categoria, valor "R$" sem sinal e em tinta, Data sozinha, "De" com a conta sugerida e "Para" em "Escolher" sem a origem. Compare com `NovaTransacao.dc.html` (CA01, CA14).
3. Digite 500,00, escolha "Para: Conta digital" e salve só com o teclado (Tab, setas e `Ctrl+Enter`), conferindo o foco visível em cada campo (CA13).
4. No extrato: uma linha "Transferência para Conta digital", "Conta corrente → Conta digital" e "⇄ R$ 500,00". Entradas, Saídas e o total do dia não mudam (CA03). Em Contas: corrente −500 e digital +500, com o patrimônio igual (CA04).
5. Abra a linha da transferência (clique ou Enter): "data · Transferência", "⇄ R$ 500,00", De e Para, Nota, sem seletor de tipo e sem histórico (CA06). Mude o valor para 200,00 e o destino, salve e confira os saldos (CA07).
6. Recarregue a página com o detalhe aberto: ele reabre (CA09). "Excluir" → a mensagem da transferência → "Excluir": a linha some e os saldos voltam (CA08).
7. Tente "De" e "Para" iguais (o "Para" esconde a origem; troque a origem para a conta do destino e veja o destino limpar). Salve sem destino e veja "Escolha a conta de destino." (CA05).
8. **Celular (< 768px):** "+" → "Transferência": título "Transferência", linhas De e Para, teclado numérico; salve (CA12). Compare com `MobileNovaTransacao.dc.html`.
9. Arquive contas até sobrar uma ativa: "Transferência" mostra o aviso com "Criar conta" e Salvar desabilitado (Dúvida 8).

## Para os guidelines

- Subiu para o `CLAUDE.md`: a regra "transferência não é receita nem despesa: move saldo, não patrimônio" e o estado atual das rotas e telas.
- Subiu para o `backend.md`: escrita em mais de uma linha é tudo ou nada (uma instrução, ou `prisma.$transaction`) e onde mora a lógica da transferência.
