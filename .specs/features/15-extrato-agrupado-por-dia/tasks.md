# Tarefas — #15 Extrato agrupado por dia

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Formato do período, mensagem e tamanho da página

- **Cobre:** RN02, RN09
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{date-format.ts,date-format.spec.ts,transactions.ts,transactions.spec.ts}`
- **Pronto quando:**
  - `formatDate('2026-12-06', 'monthYear')` devolve "dezembro 2026";
  - `TRANSACTION_MESSAGES.periodInvalid` e `TRANSACTIONS_PAGE_SIZE = 50` estão exportados;
  - os testes passam

## [x] T02 [Back] `validate` com `query` e helper de paginação

- **Cobre:** CA06 (base da paginação)
- **Depende de:** —
- **Arquivos:** `apps/api/src/shared/middlewares/{validate.ts,validate.spec.ts}`, `apps/api/src/shared/pagination/{pagination.ts,pagination.spec.ts}`
- **Pronto quando:**
  - `validate({ query })` responde 400 com a mensagem do campo e deixa em `req.query` o valor convertido (via `Object.defineProperty`, porque o Express 5 não aceita atribuição);
  - `offsetSchema` converte texto em inteiro ≥ 0, com padrão 0;
  - `toPage` corta a linha extra e devolve `nextOffset` (ou `null` no fim);
  - os testes passam

## [x] T03 [Back] Schemas de período e de lista

- **Cobre:** RN02
- **Depende de:** T01, T02
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.schema.ts,transactions.schema.spec.ts}`
- **Pronto quando:**
  - `periodSchema` exige `from` e `to` em `YYYY-MM-DD` e recusa data inexistente e `from > to`, sempre com `periodInvalid`;
  - `listTransactionsSchema` soma o `offset`;
  - os testes passam

## [x] T04 [Back] `GET /transactions` (lista paginada)

- **Cobre:** RN01, RN02, RN03, RN07, RN08, CA01, CA05, CA06, CA08, CA09, CA11
- **Depende de:** T03
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.service.ts,transactions.controller.ts,transactions.routes.ts,transactions.routes.spec.ts}`
- **Pronto quando:**
  - a lista traz só o período, com datas futuras do mês, do dia mais recente ao mais antigo e, no mesmo dia, da criada por último à primeira (com `id` como desempate);
  - a transferência vem uma vez: valor positivo, `account` de origem, `toAccount` de destino e `category: null`;
  - subcategoria vem com `label` "Pai › Sub" (o `categoryLabel` passa a servir também o `createTransaction`), e a nota vem quando existe;
  - conta arquivada continua na lista;
  - com 51 linhas, a primeira página traz 50 e `nextOffset: 50`, e a segunda traz 1 e `nextOffset: null`;
  - outro usuário não vê nada;
  - período ou `offset` inválidos respondem 400;
  - os testes de rota passam

## [x] T05 [Back] `GET /transactions/summary` (resumo e totais dos dias)

- **Cobre:** RN01, RN04, RN05, RN06, CA02, CA03, CA05, CA11
- **Depende de:** T03
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.service.ts,transactions.controller.ts,transactions.routes.ts,transactions.routes.spec.ts}`
- **Pronto quando:**
  - Entradas, Saídas e as contagens somam o período inteiro, além da primeira página;
  - `transferCount` conta cada transferência uma vez e ela não entra em Entradas, Saídas nem no total do dia;
  - o total do dia é receitas − despesas, e o dia só com transferência vem com `total: null`;
  - a rota é declarada antes de qualquer `/transactions/:id`;
  - outro usuário não vê nada;
  - período inválido responde 400;
  - os testes de rota passam

## [x] T06 [Front] Serviço, hooks e utilitários do extrato

- **Cobre:** RN03, RN04, RN07, RN09, CA02, CA04, CA05, CA06, CA08, CA10
- **Depende de:** T01, T04, T05
- **Arquivos:** `apps/web/src/domains/transactions/{services/transactions.ts,hooks/useTransactionList.ts,hooks/useTransactionsSummary.ts,utils/statement-days.ts,utils/statement-days.spec.ts,utils/transaction-display.ts,utils/transaction-display.spec.ts,utils/period-label.ts,utils/period-label.spec.ts}`
- **Pronto quando:**
  - os hooks usam as chaves `['transactions', 'list', period]` e `['transactions', 'summary', period]`, sob o prefixo que o `useCreateTransaction` já invalida;
  - `statement-days` junta as páginas por dia (um dia cortado entre duas páginas vira um só) com o total do resumo;
  - `transaction-display` dá "+R$" verde, "−R$" tinta, "⇄ R$" cinza, "Transferência" com `CATEGORY_COLORS.other`, "Origem → Destino" e "—" no total `null`;
  - `period-label` dá "Dezembro 2026" e "Dez 2026";
  - os testes passam

## [x] T07 [Front] Tela no desktop: período, resumo e tabela

- **Cobre:** RN05, RN06, CA01, CA02, CA03, CA04, CA05, CA08, CA09
- **Depende de:** T06
- **Arquivos:** `apps/web/src/domains/transactions/components/{TransactionsScreen.tsx,TransactionsScreen.spec.tsx,PeriodChip.tsx,TransactionsSummary.tsx,TransactionTable.tsx}`, `apps/web/src/app/(app)/transacoes/page.tsx`
- **Pronto quando:**
  - a página segue o `Transacoes.dc.html`, sem busca, chips de filtro, "Importar extrato", seleção e painel: topbar com "Nova transação", etiqueta do período, resumo em 34px com as contagens ("N lançamentos", "N transações · M transferências") e tabela com cabeçalho do dia (dia e total), descrição com nota, categoria com bolinha, conta e valor;
  - os testes passam

## [x] T08 [Front] Tela no celular: resumo arredondado e lista

- **Cobre:** CA04, CA07
- **Depende de:** T07
- **Arquivos:** `apps/web/src/domains/transactions/components/{TransactionList.tsx,TransactionsSummary.tsx,PeriodChip.tsx,TransactionsScreen.tsx,TransactionsScreen.spec.tsx}`
- **Pronto quando:**
  - abaixo de 768px (`useMediaQuery`) a tela segue o `MobileTransacoes.dc.html`: chip "Dez 2026", resumo em três colunas com reais inteiros sem "R$", cabeçalho do dia "SÁB · 22 NOV" e itens com bolinha, descrição, "Categoria · Conta" (com reticências) e valor;
  - a linha não é clicável;
  - os testes passam

## [x] T09 [Front] Estados e "Carregar mais"

- **Cobre:** CA06, CA10, CA12, CA13
- **Depende de:** T07, T08
- **Arquivos:** `apps/web/src/domains/transactions/components/{TransactionsScreen.tsx,TransactionsEmptyState.tsx,TransactionsScreen.spec.tsx}`
- **Pronto quando:**
  - carregando mostra "Carregando transações…";
  - o vazio mostra "Nenhuma transação em {mês}." com "Nova transação", que abre o modal também no celular;
  - o erro mostra a mensagem e "Tentar de novo", que refaz lista e resumo;
  - "Carregar mais" acrescenta as linhas nos dias certos, mostra "Carregando…", some no fim e, se falhar, avisa sem perder a lista;
  - invalidar `['transactions']` faz lista e resumo buscarem de novo;
  - os testes passam

## [x] T10 [Docs] Documentação e validação final

- **Cobre:** CA14, CA15
- **Depende de:** T01 a T09
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/backend.md`, `implementation.md`
- **Pronto quando:**
  - o `CLAUDE.md` cita `GET /transactions`, `GET /transactions/summary` e a página Transações;
  - o `backend.md` cita o `validate` com `query` e o helper de paginação;
  - `lint`, `format:check`, `typecheck` e `test` passam;
  - o `implementation.md` registra as evidências e as divergências do design ("Origem → Destino" e a linha sem link);
  - CA14 e a parte visual de CA01, CA04, CA07, CA10 e CA12 ficam ⚠️ até o dev conferir no navegador

## Cobertura dos CAs

| CA   | Tarefas            |
| ---- | ------------------ |
| CA01 | T04, T07           |
| CA02 | T05, T06, T07      |
| CA03 | T05, T07           |
| CA04 | T06, T07, T08      |
| CA05 | T04, T05, T06, T07 |
| CA06 | T02, T04, T06, T09 |
| CA07 | T08                |
| CA08 | T04, T06, T07      |
| CA09 | T04, T07           |
| CA10 | T06, T09           |
| CA11 | T04, T05           |
| CA12 | T09                |
| CA13 | T09                |
| CA14 | T10 (manual, dev)  |
| CA15 | T10                |
