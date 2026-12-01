# Tarefas — #14 Lançar receita ou despesa

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Constantes, mensagens e `addDays`

- **Cobre:** RN02, RN03, RN07, RN09
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{transactions.ts,transactions.spec.ts,dates.ts,dates.spec.ts,index.ts}`
- **Pronto quando:** `@repo/shared` exporta `TRANSACTION_TYPES`, `ENTRY_TYPES`, `MAX_TRANSACTION_AMOUNT`, `TRANSACTION_DESCRIPTION_MAX_LENGTH`, `TRANSACTION_MESSAGES` e `addDays`; os testes confirmam que os tipos batem com o enum do banco e que `addDays` atravessa virada de mês, de ano e o 29/02

## [x] T02 [Back] Schema de criação

- **Cobre:** RN02, RN03, RN07, RN09, CA04, CA13
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.schema.ts,transactions.schema.spec.ts}`
- **Pronto quando:** o schema aceita `{ type, amount, date, description?, accountId, categoryId }`; recusa Transferência, valor zero, negativo, decimal ou acima do teto, data inexistente ou fora do formato, descrição longa e ids malformados, cada um com a mensagem de `TRANSACTION_MESSAGES`; descrição só com espaços vira ausente; os testes passam

## [x] T03 [Back] `POST /transactions`

- **Cobre:** RN01, RN02, RN04, RN05, RN06, RN08, RN10, RN11, CA04, CA06, CA10, CA11, CA12, CA13, CA14, CA20
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.service.ts,transactions.controller.ts,transactions.routes.ts,transactions.routes.spec.ts}`, `apps/api/src/server.ts`
- **Pronto quando:**
  - despesa grava negativo e receita positivo, com a data enviada;
  - conta arquivada e categoria de outro tipo respondem 400;
  - conta ou categoria de outro usuário respondem 404, sem gravar nada;
  - subcategoria do tipo certo é aceita e aparece no `GET /categories` na subcategoria e no pai;
  - descrição vazia grava "Categoria" ou "Pai › Sub";
  - data futura não muda o `balance` do `GET /accounts`;
  - os testes de rota passam

## [x] T04 [Front] Moldura: contexto do modal, "+" da tab bar e hooks de `shared`

- **Cobre:** CA02, CA08 (parte do atalho)
- **Depende de:** —
- **Arquivos:** `apps/web/src/shared/components/layout/{NewTransactionContext.tsx,TabBar.tsx,TabBar.spec.tsx}`, `apps/web/src/shared/utils/navigation.ts`, `apps/web/src/shared/hooks/{useMediaQuery.ts,useMediaQuery.spec.ts,useKeyboardShortcut.ts,useKeyboardShortcut.spec.ts}`, `apps/web/src/app/(app)/layout.tsx`, `apps/web/src/app/(app)/transacoes/nova/page.tsx` (remover)
- **Pronto quando:**
  - o "+" da tab bar é botão e chama `open()`; `NEW_TRANSACTION_HREF` e a página `/transacoes/nova` saíram;
  - o layout de `(app)` monta o provider;
  - `useKeyboardShortcut` ignora campo editável, modificadores e `<dialog open>`;
  - `useMediaQuery` acompanha a mudança do `matchMedia`;
  - os testes passam

## [x] T05 [Front] Serviço, mutação, schema e utilitários

- **Cobre:** RN02, RN03, RN04, RN06, RN07, RN09, RN10, RN11, CA02, CA04, CA05, CA10, CA11, CA13, CA20
- **Depende de:** T01
- **Arquivos:** `apps/web/src/domains/transactions/{services/transactions.ts,hooks/useCreateTransaction.ts,schemas/transaction-form.schema.ts,schemas/transaction-form.schema.spec.ts,utils/keypad.ts,utils/keypad.spec.ts,utils/quick-dates.ts,utils/quick-dates.spec.ts,utils/default-account.ts,utils/default-account.spec.ts,utils/category-options.ts,utils/category-options.spec.ts}`
- **Pronto quando:**
  - o schema tem as mesmas mensagens da API;
  - o teclado monta "760,00" a partir de `7`,`6`,`0`,`0`,`0`, apaga com `⌫` e para no teto;
  - Hoje e Ontem saem certos com `now` às 22h de 30/11 em São Paulo, e o rótulo do celular é "Ontem, 30 nov";
  - a conta sugerida é a última usada se ainda estiver ativa, senão a primeira ativa;
  - as opções de categoria são só do tipo, e as subcategorias são as da escolhida, com o rótulo "Pai › Sub";
  - a mutação invalida `['accounts']`, `['categories']` e `['transactions']`;
  - os testes passam

## [x] T06 [Front] Modal do desktop

- **Cobre:** RN04, RN05, RN11, CA01, CA03, CA04, CA05, CA06, CA07, CA09, CA10, CA16, CA20
- **Depende de:** T03, T04, T05
- **Arquivos:** `apps/web/src/domains/transactions/{hooks/useNewTransactionForm.ts,components/NewTransactionForm.tsx,components/TypeToggle.tsx,components/CategoryChips.tsx,components/NewTransactionForm.spec.tsx}`
- **Pronto quando:**
  - o modal segue o artboard, sem os campos fora de escopo: tipo Despesa/Receita, valor grande com "−R$"/"+R$" (verde na receita), descrição, data (Hoje · Ontem · calendário), conta, chips de categoria e a fileira de subcategorias, e o rodapé com "Criar outra", Cancelar e Salvar `⌘↵`;
  - abre com Despesa e Hoje marcados e o foco no valor;
  - valor vazio ou zero não envia e mostra o erro;
  - trocar o tipo limpa a categoria;
  - `Ctrl+Enter` envia;
  - "Criar outra" mantém tipo, conta e data, limpa o resto e mostra o aviso;
  - erro da API mantém o digitado;
  - os testes passam

## [x] T07 [Front] Tela cheia do celular

- **Cobre:** RN11, CA02, CA04, CA10, CA20
- **Depende de:** T06
- **Arquivos:** `apps/web/src/domains/transactions/components/{MobileNewTransactionForm.tsx,MobileNewTransactionForm.spec.tsx}`
- **Pronto quando:**
  - a tela segue o artboard, sem a linha Parcelas: cabeçalho "Cancelar · Nova despesa/Nova receita · Salvar", tipo, valor, campo de descrição, linhas Categoria/Conta/Data e o teclado numérico;
  - cada linha abre o seu passo com "Voltar"; o de categoria lista as subcategorias recuadas;
  - Salvar envia e fecha;
  - os testes passam

## [x] T08 [Front] Host, botão nas topbars e atalho `N`

- **Cobre:** RN06, CA01, CA08, CA11, CA15
- **Depende de:** T04, T06, T07
- **Arquivos:** `apps/web/src/domains/transactions/components/{NewTransactionHost.tsx,NewTransactionHost.spec.tsx,NewTransactionButton.tsx}`, `apps/web/src/app/(app)/layout.tsx`, `apps/web/src/app/(app)/page.tsx`, `apps/web/src/app/(app)/transacoes/page.tsx`
- **Pronto quando:**
  - Visão geral e Transações têm o botão "Nova transação" na topbar (só no desktop);
  - `N` abre o modal, mas não com foco num campo;
  - o host escolhe desktop ou celular, carrega contas ativas e categorias e trata os estados carregando · sem contas · sem categorias do tipo (mensagem com link) · erro;
  - salvar grava a última conta usada;
  - os testes passam

## [x] T09 [Docs] Documentação e validação final

- **Cobre:** CA17, CA18, CA19
- **Depende de:** T01 a T08
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:**
  - o `CLAUDE.md` cita o `POST /transactions` e o modal na moldura;
  - o guideline cita o `NewTransactionContext`, o `useMediaQuery` e o atalho `N`;
  - `lint`, `format:check`, `typecheck` e `test` passam;
  - o `implementation.md` registra as evidências;
  - CA17, CA18 e a parte visual de CA01, CA02, CA06 e CA20 ficam ⚠️ até o dev conferir no navegador

## Cobertura dos CAs

| CA   | Tarefas           |
| ---- | ----------------- |
| CA01 | T06, T08          |
| CA02 | T04, T05, T07     |
| CA03 | T06               |
| CA04 | T02, T03, T05–T07 |
| CA05 | T05, T06          |
| CA06 | T03, T06          |
| CA07 | T06               |
| CA08 | T04, T08          |
| CA09 | T06               |
| CA10 | T03, T05–T07      |
| CA11 | T03, T05, T08     |
| CA12 | T03               |
| CA13 | T02, T03, T05     |
| CA14 | T03               |
| CA15 | T08               |
| CA16 | T06               |
| CA17 | T09 (manual, dev) |
| CA18 | T09 (manual, dev) |
| CA19 | T09               |
| CA20 | T03, T05–T07      |
