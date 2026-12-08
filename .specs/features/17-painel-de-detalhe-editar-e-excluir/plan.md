# Plano — #17 Painel de detalhe: editar e excluir

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/17-painel-de-detalhe-editar-e-excluir`

## Abordagem

- **Três rotas novas na API, todas aditivas:** `GET /transactions/:id` (o detalhe, já com o histórico da categoria), `PUT /transactions/:id` (salva o formulário inteiro) e `DELETE /transactions/:id`. Nenhuma rota existente muda.
- **`PUT` com o corpo inteiro, não `PATCH` parcial.** O formulário sempre manda todos os campos (tipo, valor, data, descrição, conta, categoria, nota), e as regras dependem umas das outras: a categoria tem que ser do tipo, e o sinal do valor vem do tipo. Validar o conjunto todo de uma vez reaproveita o schema de criação (`createTransactionSchema` + `note`) e evita o caso "mudei só o tipo e a categoria antiga ficou incoerente".
- **O histórico vem dentro do detalhe**, num campo `categoryHistory`. É uma requisição só para abrir o painel, e depois de salvar (trocando a categoria ou a data) o detalhe é buscado de novo e o histórico vem junto. A API devolve só os números dos 6 meses; a frase ("já está 21% acima da média") é montada no web por uma função pura, porque depende de "hoje" e é texto de interface.
- **Transferência fica de fora também na API:** as três rotas respondem 404 ("Transação não encontrada.") para uma ponta de transferência. Assim nenhuma chamada edita só uma das pontas antes da T18 (Dúvida 7).
- **Detalhe na URL:** `?transacao=<id>`, ao lado dos filtros da T16. Abrir faz `push` (o voltar fecha); trocar de linha com o detalhe aberto e fechar fazem `replace`. Um id que a API responde com 404 apaga o parâmetro calado (Dúvida 8). Não usamos o `notFoundOn404`, que trocaria a tela inteira pela 404.
- **Um conteúdo, duas cascas:** `TransactionDetail` é o formulário com o histórico e as confirmações. No desktop ele fica num `<aside>` à direita da lista (Dúvida 10); no celular, dentro do `Dialog` em tela cheia (Dúvida 1). A escolha é por `useMediaQuery`, como a tabela e a lista da T15, para não duplicar campos no DOM.
- **Confirmações são passos dentro do painel** (excluir e descartar), sem `confirm()` nem outro modal (Dúvidas 2 e 6, regra do `frontend.md`).

Alternativas descartadas: reaproveitar o modal de Nova transação para editar (era a alternativa da Dúvida 3); salvar a cada campo (Dúvida 2); uma rota separada para o histórico (seria uma segunda requisição e uma segunda invalidação, para algo que só aparece junto do detalhe).

## O que já existe e será reaproveitado

- **API:** `findActiveAccount` e `findCategoryOfType` (a mesma validação do lançamento), `categoryLabel` (descrição vazia vira o nome da categoria), `validate` com `params` (id malformado vira 404), `lastMonths`/`monthPeriod` de `@repo/shared` para os 6 meses e o `startTestServer` nos testes de rota.
- **Web:** `transactionFormSchema` (valor, data, descrição, conta e categoria com as mensagens de `TRANSACTION_MESSAGES`), `TypeToggle`, `Input`, `Select`, `Button`, `Dialog`, `DialogHeader`, `Money`, `categoryOptions`/`categoryLabel`, `useAccounts`, `useCategories`, `useMediaQuery`, o `apiMessage` de `useNewTransactionForm` (erro de campo vindo da API) e as chaves de invalidação de `useCreateTransaction`.
- **Extrato:** `TransactionTable` e `TransactionList` ganham o clique; o `note` já vem em `GET /transactions` e a tabela já o mostra embaixo da descrição.

## Mudanças por camada

### Banco

Nada muda. A coluna `note` já existe (`String?`) e nenhuma consulta nova precisa de índice: o detalhe busca por `id` e o histórico usa o índice `[userId, date]`.

### API

Módulo `modules/transactions`. As rotas entram **depois** de `/transactions/summary`, que já está antes de qualquer `/:id`.

| Método   | Caminho             | Entrada                                          | Saída                   |
| -------- | ------------------- | ------------------------------------------------ | ----------------------- |
| `GET`    | `/transactions/:id` | `params: { id }`                                 | `200 TransactionDetail` |
| `PUT`    | `/transactions/:id` | `params: { id }`, corpo `UpdateTransactionInput` | `200 TransactionDetail` |
| `DELETE` | `/transactions/:id` | `params: { id }`                                 | `204`, sem corpo        |

- **Filtro por usuário:** toda busca é `findFirst({ where: { id, userId, type: { in: ENTRY_TYPES } } })`. De outro usuário, inexistente ou transferência → `NotFoundError(TRANSACTION_MESSAGES.transactionNotFound)`. `transactionParamsSchema` usa `z.uuid(transactionNotFound)` para o id malformado também virar 404.
- **`updateTransactionSchema`** = os campos de `createTransactionSchema` + `note`: texto com `trim`, até `TRANSACTION_NOTE_MAX_LENGTH` (500), vazio vira `null`.
- **`updateTransaction(userId, id, input)`:**
  1. Busca a transação (404 como acima).
  2. Conta: se for a mesma de hoje, aceita mesmo arquivada (Dúvida 9, RN04); se mudou, passa por `findActiveAccount` (arquivada → 400 `accountArchived`, de outro usuário → 404).
  3. Categoria por `findCategoryOfType` (do tipo novo, RN03).
  4. Grava com o sinal do tipo e a descrição vazia como o nome da categoria, como na criação. Em seguida devolve o detalhe.
- **`deleteTransaction(userId, id)`:** busca (404) e apaga.
- **`TransactionDetail`:**

  ```ts
  {
    id, type: EntryType, amount /* com sinal */, date, description, note: string | null,
    account: { id, name, archived: boolean },
    category: { id, label /* "Lazer › Shows" */, color },
    categoryHistory: {
      name: string;   // a categoria principal ("Lazer")
      color: string;  // a cor da categoria principal
      months: { month: IsoDate /* dia 1 */, total: number /* centavos ≥ 0 */ }[]; // 6, do mais antigo ao mês da transação
    },
  }
  ```

- **Histórico (`transactions.history.ts`):** `lastMonths(6, date)` dá os 6 meses que terminam no mês da transação. A consulta busca as transações do usuário no tipo da transação, na categoria principal e nas subcategorias dela, dentro do período. Um `groupBy` por `date` soma o valor, e o código junta os dias por mês, com o valor sem sinal (Dúvida 5, RN06). Meses sem lançamento entram com `0`.
- **Novas constantes em `@repo/shared` (`transactions.ts`):** `TRANSACTION_NOTE_MAX_LENGTH = 500`, `TRANSACTION_MESSAGES.noteTooLong` ("Use até 500 caracteres.") e `TRANSACTION_MESSAGES.transactionNotFound` ("Transação não encontrada.").

### Web

**URL e estado** (`domains/transactions`):

- `utils/statement-filters.ts`: `DETAIL_PARAM = 'transacao'`. `serializeStatementFilters` passa a manter o parâmetro do detalhe, para que trocar um filtro não feche o painel.
- `hooks/useTransactionDetailParam.ts`: lê o id válido da URL (uuid; o resto é ignorado) e expõe `open(id)` (`push`, ou `replace` se já houver um aberto) e `close()` (`replace`).
- `services/transactions.ts`: `getTransaction(id)`, `updateTransaction(id, payload)`, `deleteTransaction(id)` e o tipo `TransactionDetail`.
- `hooks/useTransactionDetail.ts`: `useQuery(['transactions', 'detail', id])`, desligado sem id. A chave fica sob o prefixo `transactions` e por isso é invalidada junto com o extrato.
- `hooks/useUpdateTransaction.ts` e `hooks/useDeleteTransaction.ts`: invalidam as mesmas chaves de `useCreateTransaction` (contas, categorias, transações). As três passam a usar uma função comum, `invalidateTransactionQueries`, criada no mesmo arquivo do `TRANSACTIONS_QUERY_KEY`.
- `schemas/edit-transaction.schema.ts`: `transactionFormSchema.extend({ note })`, com o mesmo limite e a mesma mensagem da API.
- `hooks/useEditTransactionForm.ts`: os valores iniciais vêm do detalhe (valor sem sinal, formatado como no campo); `isDirty` compara com o inicial; `submit`, `reset` e `changeType` (que limpa a categoria, como no lançamento); um erro de campo vindo da API (400/404) aparece no campo, como no lançamento. Depois de salvar, os valores iniciais passam a ser os gravados.
- `utils/category-history.ts` (puro): as barras (altura em % do maior mês e a cor só no mês da transação) e a frase. A frase compara o mês com a média dos 5 anteriores: "acima" ou "abaixo" com a porcentagem arredondada, "na média" com menos de 5% de diferença, "já está" quando o mês é o atual e "ficou" nos outros; sem lançamentos nos 5 anteriores, a frase não aparece. Exemplo: "Novembro já está 21% acima da média de Lazer."

**Componentes** (`domains/transactions/components`), conforme `Transacoes.dc.html`:

- `TransactionDetail.tsx`, o conteúdo inteiro, de cima para baixo:
  - O cabeçalho com a data (um campo de data com a aparência de "21 nov 2026") · conta e o "×" (só no desktop).
  - O `TypeToggle`.
  - A descrição (18px) e o valor (Archivo 800, 40px), como campos sem borda até receber foco e com o sinal conforme o tipo.
  - Categoria e Conta como `Select`, com altura 40px e a amostra de cor na categoria. Contas ativas, mais a arquivada atual marcada "(arquivada)".
  - Nota (`textarea`, 3 linhas, "Adicionar uma nota…").
  - `CategoryHistory`.
  - O rodapé, que alterna entre três estados: `Excluir` (vermelho), ou `Cancelar · Salvar` quando há alteração, ou a confirmação ("Excluir esta transação? Não dá para desfazer." / "Descartar as alterações?").
  - Estados: carregando, erro com "Tentar de novo", salvando e excluindo (botões desabilitados), erro ao salvar.
- `CategoryHistory.tsx`: "Histórico em Lazer", 6 barras de 56px de altura com `title` e o valor no texto para leitor de tela (uma lista com "jun: R$ 340,00"…), e a frase.
- `TransactionDetailPanel.tsx` (desktop): um `<aside aria-label="Detalhes da transação">` com borda à esquerda, `w-85` (340px), `sticky top-0` e altura da tela com rolagem própria. Ao abrir, o foco vai para o painel; Esc (`onKeyDown` do próprio painel) e o "×" fecham, perguntando antes se houver alteração; ao fechar, o foco volta à linha.
- `TransactionDetailDialog.tsx` (celular): o `Dialog` com `DialogHeader` "Voltar · Transação · Salvar". O "Salvar" só aparece com alteração. O `cancel` do `<dialog>` (Esc ou o voltar do Android) é interceptado quando há alteração pendente, para perguntar antes.
- `DialogHeader.tsx` (`shared`): ganha a prop opcional `cancelLabel` (padrão "Cancelar"), para o "Voltar". Os usos atuais não mudam.
- `TransactionTable.tsx` e `TransactionList.tsx`: receita e despesa ganham um `<button>` na descrição, esticado por cima da linha toda (`relative` na linha e `after:absolute after:inset-0` no botão). Assim a linha inteira é clicável e o teclado chega a ela com Tab e Enter. A linha aberta ganha `bg-surface-active` (`#E2DFD7`, o destaque do artboard) e `aria-current="true"`. A transferência continua sem botão (Dúvida 7).
- `TransactionsScreen.tsx`: no desktop, o conteúdo vira duas colunas (o extrato à esquerda, com `min-w-0`, e o painel quando há id na URL); no celular, o `TransactionDetailDialog`. Trocar de linha ou fechar com alteração pendente passa pela pergunta de descartar: o pedido fica guardado até a resposta.

## Arquivos

| Ação    | Arquivo                                                                         | Motivo                                                         |
| ------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| alterar | `packages/shared/src/transactions.ts` (+ `.spec.ts`)                            | limite da nota e mensagens `noteTooLong`/`transactionNotFound` |
| alterar | `apps/api/src/modules/transactions/transactions.schema.ts` (+ `.spec.ts`)       | `transactionParamsSchema` e `updateTransactionSchema`          |
| alterar | `apps/api/src/modules/transactions/transactions.service.ts`                     | `getTransaction`, `updateTransaction`, `deleteTransaction`     |
| criar   | `apps/api/src/modules/transactions/transactions.history.ts` (+ `.spec.ts`)      | os 6 meses da categoria                                        |
| alterar | `apps/api/src/modules/transactions/transactions.controller.ts`                  | três handlers                                                  |
| alterar | `apps/api/src/modules/transactions/transactions.routes.ts`                      | três rotas, depois de `/summary`                               |
| criar   | `apps/api/src/modules/transactions/transactions.detail.routes.spec.ts`          | testes de rota do detalhe, da edição e da exclusão             |
| alterar | `apps/web/src/domains/transactions/services/transactions.ts`                    | três chamadas e o tipo `TransactionDetail`                     |
| alterar | `apps/web/src/domains/transactions/hooks/useCreateTransaction.ts`               | `invalidateTransactionQueries` comum                           |
| criar   | `apps/web/src/domains/transactions/hooks/useTransactionDetail.ts`               | consulta do detalhe                                            |
| criar   | `apps/web/src/domains/transactions/hooks/useUpdateTransaction.ts`               | mutação de edição                                              |
| criar   | `apps/web/src/domains/transactions/hooks/useDeleteTransaction.ts`               | mutação de exclusão                                            |
| criar   | `apps/web/src/domains/transactions/hooks/useTransactionDetailParam.ts`          | `?transacao=` na URL                                           |
| criar   | `apps/web/src/domains/transactions/hooks/useEditTransactionForm.ts` (+ spec)    | estado, alteração pendente e envio                             |
| criar   | `apps/web/src/domains/transactions/schemas/edit-transaction.schema.ts` (+ spec) | formulário com nota                                            |
| alterar | `apps/web/src/domains/transactions/utils/statement-filters.ts` (+ spec)         | `DETAIL_PARAM` mantido ao trocar filtro                        |
| criar   | `apps/web/src/domains/transactions/utils/category-history.ts` (+ spec)          | barras e frase do histórico                                    |
| criar   | `apps/web/src/domains/transactions/components/TransactionDetail.tsx` (+ spec)   | conteúdo do detalhe                                            |
| criar   | `apps/web/src/domains/transactions/components/CategoryHistory.tsx`              | barras e frase                                                 |
| criar   | `apps/web/src/domains/transactions/components/TransactionDetailPanel.tsx`       | casca do desktop                                               |
| criar   | `apps/web/src/domains/transactions/components/TransactionDetailDialog.tsx`      | casca do celular                                               |
| alterar | `apps/web/src/domains/transactions/components/TransactionTable.tsx`             | linha clicável e destacada                                     |
| alterar | `apps/web/src/domains/transactions/components/TransactionList.tsx`              | linha clicável e destacada                                     |
| alterar | `apps/web/src/domains/transactions/components/TransactionsScreen.tsx` (+ spec)  | duas colunas, detalhe e pergunta de descartar                  |
| alterar | `apps/web/src/shared/components/DialogHeader.tsx`                               | `cancelLabel` opcional                                         |
| alterar | `CLAUDE.md` e `.specs/guidelines/frontend.md`                                   | rotas novas; painel por URL e 404 calado em painel             |

## Testes

- **Rota** (`transactions.detail.routes.spec.ts`, com banco):
  - `GET` devolve o detalhe com conta, categoria e histórico (CA01, CA07).
  - `GET`, `PUT` e `DELETE` de outro usuário, inexistente, id malformado ou transferência → 404, e nada muda (CA09, CA10, CA12).
  - `PUT` grava todos os campos. Trocar o tipo inverte o sinal. A descrição vazia vira o nome da categoria. A nota é gravada, alterada e apagada, e a busca da T16 passa a achá-la (CA03, CA05).
  - `PUT` com o valor zerado, a data inválida, a categoria do outro tipo ou uma conta arquivada nova → 400 com a mensagem do campo. A conta arquivada que já era a dela passa (CA04, RN04).
  - `DELETE` → 204, e a transação some do extrato e do resumo (CA06).
- **Histórico** (`transactions.history.spec.ts`): 6 meses terminando no mês da transação; soma da principal com as subcategorias; só o tipo da transação; meses vazios com 0; nada de outro usuário (CA07).
- **Schemas:** o da API (nota vazia → `null`, nota longa, id malformado) e o do web (CA04, CA05).
- **Utils:** `category-history` (barras; acima, abaixo e na média; "já está" × "ficou"; sem frase sem histórico) e `statement-filters` (mantém `transacao`, ignora id inválido) (CA07, CA08, CA09).
- **Componentes (jsdom, services mockados):**
  - `TransactionDetail`: mostra os dados; "Salvar" só com alteração; trocar o tipo limpa a categoria; o erro aparece no campo; excluir pede confirmação, e cancelar não chama a API (CA03 a CA06).
  - `TransactionsScreen`:
    - O clique e o Enter na linha abrem o painel e a URL ganha `transacao`, e a linha fica destacada (CA01, CA13).
    - No celular abre o diálogo (CA02).
    - Trocar de linha ou fechar com alteração pede para descartar (CA11).
    - Uma URL com `transacao` abre o detalhe (CA08), e um 404 apaga o parâmetro (CA09).
    - A transferência não abre (CA12).
- **Só manual (dev):** CA13 (foco visível, foco de volta à linha e Esc no navegador de verdade; o jsdom não tem foco do `<dialog>`), CA14 (comparação com o artboard), a parte de celular de CA02 (tela cheia) e CA08 (recarregar e outra aba).
- **CA15:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                                        | Mitigação                                                                                                                  |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Com o painel aberto, a lista fica estreita entre 768px e ~1100px (a tabela tem `min-w-180`)  | A tabela já rola na horizontal dentro da coluna (Dúvida 10 aceita); verificar à mão em 1024px                              |
| Fechar faz `replace`, então o "voltar" depois de fechar passa por um passo igual ao anterior | Aceito: é o mesmo comportamento de remover um filtro; alternativa (`router.back()`) quebra quando o link foi aberto direto |
| O formulário fica com dados velhos se o detalhe for buscado de novo com edição pendente      | Os valores iniciais só são trocados quando não há alteração pendente ou logo depois de salvar                              |
| `PUT` com transação apagada em outra aba                                                     | Responde 404; o detalhe mostra "Transação não encontrada." no lugar do erro genérico e fecha ao clicar em fechar           |
| O `cancel` do `<dialog>` (Esc no celular) fecharia sem perguntar                             | `preventDefault` no `cancel` quando há alteração pendente, testado no componente                                           |

**Rollback:** não há migration. As três rotas são novas: reverter o código basta, e nenhum dado muda de formato. A nota gravada continua na coluna que já existia.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa
- [x] Mudança de contrato de API — **aditiva**: `GET`, `PUT` e `DELETE /transactions/:id`; nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
