# Tarefas — #18 Transferência entre contas

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Mensagens e descrição padrão da transferência

- **Cobre:** RN03, RN08, CA05
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{transactions.ts,transactions.spec.ts}`
- **Pronto quando:**
  - `TRANSACTION_MESSAGES` tem `fromAccountRequired`, `toAccountRequired`, `sameAccount` e `typeChangeNotAllowed`, e `typeRequired` é "Escolha o tipo da transação.";
  - `transferDescription('Conta digital')` devolve "Transferência para Conta digital" (Dúvida 7);
  - os testes passam

## [x] T02 [Back] Schemas de criação e edição com a transferência

- **Cobre:** RN03, RN08, CA05
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.schema.ts,transactions.schema.spec.ts}`
- **Pronto quando:**
  - `createTransactionSchema` e `updateTransactionSchema` são uniões discriminadas por `type` (lançamento | transferência);
  - na transferência: origem e destino obrigatórios, com as mensagens próprias; mesma conta → erro em `toAccountId`; `categoryId` é descartado;
  - no lançamento: `toAccountId` é descartado e as regras de hoje continuam;
  - os testes de schema da T14 e da T17 continuam passando (só o texto de `typeRequired` muda)

## [x] T03 [Back] Criar, ler, editar e excluir as duas pontas

- **Cobre:** RN01, RN02, RN04–RN07, CA02–CA10, CA11
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.transfers.ts,transactions.service.ts,transactions.transfers.routes.spec.ts,transactions.detail.routes.spec.ts}`
- **Pronto quando:**
  - `POST` grava as duas pontas num só `createManyAndReturn` e responde com a ponta de saída;
  - `GET /:id` abre a transferência pelo id de qualquer ponta e responde com o id da saída;
  - `PUT /:id` atualiza as duas pontas em `prisma.$transaction`, com a regra da conta arquivada por ponta; trocar entre transferência e lançamento → 400;
  - `DELETE /:id` apaga as duas pontas num só `deleteMany`;
  - dado com pontas quebradas (diferente de uma saída e uma entrada) → 404;
  - os testes de rota provam que o extrato mostra uma linha, que resumo e totais de categoria não mudam, que os saldos se movem e que o patrimônio não muda;
  - outro usuário → 404 sem mudar nada;
  - os testes da T14–T17 continuam passando, com o caso "transferência → 404" trocado pelos novos

## [x] T04 [Front] Tipos, schemas e utils da transferência (lógica)

- **Cobre:** RN03, RN08, CA02, CA05, CA07
- **Depende de:** T03
- **Arquivos:** `apps/web/src/domains/transactions/{services/transactions.ts,schemas/transaction-form.schema.ts,schemas/transaction-form.schema.spec.ts,schemas/edit-transaction.schema.ts,schemas/edit-transaction.schema.spec.ts,utils/transaction-display.ts,utils/transaction-display.spec.ts}`
- **Pronto quando:**
  - payloads e `TransactionDetail` são uniões (lançamento | transferência);
  - os schemas do web espelham os da API: valores planos com `toAccountId`, e a saída já é o corpo certo de cada tipo;
  - `amountPrefix` e `amountToneOf` dão "−R$"/"+R$"/"R$" e as cores de cada tipo;
  - os testes passam

## [x] T05 [Front] Transferência no modal (desktop)

- **Cobre:** CA01, CA02, CA05, CA11, CA13, CA14
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/transactions/{components/TypeToggle.tsx,components/NewTransactionForm.tsx,components/NewTransactionForm.spec.tsx,hooks/useNewTransactionForm.ts}`
- **Pronto quando:**
  - o seletor tem Despesa · Receita · Transferência em 3 colunas, como no artboard;
  - na transferência: valor sem sinal e em tinta, Data em meia largura, os selects "De" e "Para" no lugar da Categoria; o "Para" esconde a origem (Dúvida 1);
  - trocar o tipo limpa a categoria e o destino; trocar a origem para a conta do destino limpa o destino;
  - com menos de duas contas ativas, o aviso com "Criar conta" aparece e Salvar fica desabilitado (Dúvida 8);
  - despesa e receita continuam como na T14;
  - os testes passam

## [x] T06 [Front] Transferência no modal (celular)

- **Cobre:** CA12, CA13
- **Depende de:** T05
- **Arquivos:** `apps/web/src/domains/transactions/components/{MobileNewTransactionForm.tsx,MobileNewTransactionForm.spec.tsx}`
- **Pronto quando:**
  - na transferência, o título é "Transferência" e o valor fica sem sinal;
  - as linhas "De" e "Para" abrem a lista de contas, e o "Para" esconde a origem (Dúvida 2);
  - o aviso de contas insuficientes aparece no lugar das linhas;
  - os testes passam

## [x] T07 [Front] Detalhe da transferência e linha clicável

- **Cobre:** RN02, RN04, CA06–CA09, CA13, CA14
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/transactions/{hooks/useEditTransactionForm.ts,hooks/useEditTransactionForm.spec.tsx,components/TransactionDetail.tsx,components/TransactionDetail.spec.tsx,components/TransactionTable.tsx,components/TransactionList.tsx,components/TransactionsScreen.spec.tsx}`
- **Pronto quando:**
  - clique e Enter na linha da transferência abrem o detalhe (painel ou tela cheia);
  - o detalhe mostra "data · Transferência", o valor "⇄ R$" em cinza, os selects De e Para (com a arquivada atual escolhível), a nota, e não mostra o seletor de tipo nem o histórico (Dúvidas 5 e 6);
  - salvar manda o corpo da transferência; excluir pede a confirmação própria da transferência;
  - o título no celular é "Transferência";
  - os testes passam

## [x] T08 [Docs] Documentação e validação final

- **Cobre:** CA15
- **Depende de:** T03, T06, T07
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/backend.md`, `implementation.md`
- **Pronto quando:**
  - o `CLAUDE.md` cita a transferência nas rotas e ganha, em "Regras do domínio", a regra "transferência não é receita nem despesa: move saldo, não patrimônio" (Dúvida 3);
  - o `backend.md` registra que uma escrita que muda mais de uma linha com instruções diferentes vai em `prisma.$transaction`;
  - `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam, e o `implementation.md` está completo
