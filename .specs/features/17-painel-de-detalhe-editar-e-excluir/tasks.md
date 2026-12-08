# Tarefas — #17 Painel de detalhe: editar e excluir

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Limite da nota e mensagens

- **Cobre:** CA05, CA09
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{transactions.ts,transactions.spec.ts}`
- **Pronto quando:**
  - `TRANSACTION_NOTE_MAX_LENGTH` (500), `TRANSACTION_MESSAGES.noteTooLong` e `TRANSACTION_MESSAGES.transactionNotFound` estão exportados;
  - os testes passam

## [x] T02 [Back] Schemas do id e da edição

- **Cobre:** RN02, CA04, CA05, CA10
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.schema.ts,transactions.schema.spec.ts}`
- **Pronto quando:**
  - `transactionParamsSchema` recusa id malformado com a mensagem de não encontrada;
  - `updateTransactionSchema` = campos da criação + `note` (trim, até 500, vazia → `null`);
  - os testes passam

## [x] T03 [Back] Histórico da categoria

- **Cobre:** RN06, RN07, CA07
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.history.ts,transactions.history.spec.ts}`
- **Pronto quando:**
  - devolve 6 meses terminando no mês da transação, do mais antigo ao mais novo;
  - soma a categoria principal e as subcategorias, só no tipo da transação, sem sinal;
  - mês vazio vem com 0 e nada de outro usuário entra;
  - os testes passam

## [x] T04 [Back] Rotas de detalhe, edição e exclusão

- **Cobre:** RN01–RN05, CA01, CA03–CA07, CA09, CA10, CA12
- **Depende de:** T02, T03
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.service.ts,transactions.controller.ts,transactions.routes.ts,transactions.detail.routes.spec.ts}`
- **Pronto quando:**
  - `GET`, `PUT` e `DELETE /transactions/:id` atendem o contrato do plano;
  - outro usuário, inexistente, id malformado e transferência → 404, sem mudar nada;
  - a conta arquivada só é aceita quando já era a da transação;
  - os cenários de rota do plano passam e os testes da T14–T16 continuam passando

## [x] T05 [Front] Services, hooks de dados e URL do detalhe

- **Cobre:** CA03, CA06, CA08, CA09
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/transactions/{services/transactions.ts,hooks/useCreateTransaction.ts,hooks/useTransactionDetail.ts,hooks/useUpdateTransaction.ts,hooks/useDeleteTransaction.ts,hooks/useTransactionDetailParam.ts,utils/statement-filters.ts,utils/statement-filters.spec.ts}`
- **Pronto quando:**
  - as três chamadas e o tipo `TransactionDetail` existem;
  - criar, editar e excluir invalidam contas, categorias e transações por uma função comum;
  - `?transacao=` é lido (id inválido ignorado) e mantido ao trocar um filtro;
  - os testes passam

## [x] T06 [Front] Formulário de edição e histórico (lógica)

- **Cobre:** RN02, RN03, CA03–CA05, CA07, CA11
- **Depende de:** T05
- **Arquivos:** `apps/web/src/domains/transactions/{schemas/edit-transaction.schema.ts,schemas/edit-transaction.schema.spec.ts,hooks/useEditTransactionForm.ts,hooks/useEditTransactionForm.spec.tsx,utils/category-history.ts,utils/category-history.spec.ts}`
- **Pronto quando:**
  - o schema aceita e limita a nota com as mensagens da API;
  - o hook parte do detalhe, sabe se há alteração, limpa a categoria ao trocar o tipo, mostra no campo o erro da API e, depois de salvar, adota o gravado;
  - `category-history` monta as barras e a frase (acima, abaixo, na média, "já está" × "ficou", sem frase sem histórico);
  - os testes passam

## [x] T07 [Front] Conteúdo do detalhe

- **Cobre:** CA01, CA03–CA07, CA14
- **Depende de:** T06
- **Arquivos:** `apps/web/src/domains/transactions/components/{TransactionDetail.tsx,TransactionDetail.spec.tsx,CategoryHistory.tsx}`, `apps/web/src/shared/components/DialogHeader.tsx`
- **Pronto quando:**
  - o conteúdo segue `Transacoes.dc.html` (sem tags, parcelas, Dividir e Anexar);
  - "Cancelar · Salvar" só com alteração; excluir e descartar são passos no rodapé;
  - carregando, erro, salvando e excluindo têm estado próprio;
  - o `DialogHeader` aceita `cancelLabel` sem mudar os usos atuais;
  - os testes passam

## [x] T08 [Front] Painel, diálogo e linhas clicáveis

- **Cobre:** CA01, CA02, CA08, CA09, CA11–CA14
- **Depende de:** T07
- **Arquivos:** `apps/web/src/domains/transactions/components/{TransactionDetailPanel.tsx,TransactionDetailDialog.tsx,TransactionTable.tsx,TransactionList.tsx,TransactionsScreen.tsx,TransactionsScreen.spec.tsx}`
- **Pronto quando:**
  - clique e Enter numa receita ou despesa abrem o detalhe (painel no desktop, diálogo no celular) e destacam a linha; a transferência não abre;
  - Esc e "×" fecham, perguntando antes se houver alteração; trocar de linha também pergunta;
  - `?transacao=` reabre o detalhe e um 404 apaga o parâmetro;
  - os testes passam

## [x] T09 [Docs] Documentação e validação final

- **Cobre:** CA15
- **Depende de:** T08
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:**
  - o `CLAUDE.md` cita as rotas novas e o painel de detalhe;
  - o `frontend.md` registra o detalhe por parâmetro na URL e o 404 calado em painel;
  - `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam e o `implementation.md` está completo
