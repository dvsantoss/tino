# Tarefas — #11 Tela de Contas

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] `diffInDays`

- **Cobre:** CA09
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{dates.ts,dates.spec.ts}`
- **Pronto quando:** `diffInDays` conta dias corridos no mesmo dia, na virada de mês e de ano, em ano bissexto e com `to` antes de `from`; os testes passam

## [x] T02 [Back] Saldo, histórico e última transação por conta

- **Cobre:** RN01–RN03, CA01–CA03, CA08, CA16
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/accounts/{accounts.balances.ts,accounts.balances.spec.ts}`
- **Pronto quando:** `balanceHistoryDates` devolve os 6 fins de mês anteriores e o dia; `getAccountBalances`, com dia fixo, soma receitas, despesas e as duas pontas da transferência, deixa de fora transações futuras e de outro usuário, acumula o histórico (o último ponto é o `balance`) e traz a última data; conta sem transações fica com o saldo inicial; os testes passam

## [x] T03 [Back] Contrato de `/accounts` com os campos novos

- **Cobre:** RN02, CA01, CA03, CA08, CA09, CA16
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/accounts/{accounts.service.ts,accounts.routes.spec.ts}`
- **Pronto quando:** `GET`, `POST` e `PATCH` devolvem `balance`, `balanceHistory` (7 pontos) e `lastTransactionDate`; conta nova sai com o saldo inicial e `null`; editar o saldo inicial desloca o `balance`; os testes da T09 continuam passando

## [x] T04 [Front] Tipo `Account` e cálculos da tela

- **Cobre:** RN04–RN07, CA04–CA06, CA08–CA13
- **Depende de:** T01, T03
- **Arquivos:** `apps/web/src/domains/accounts/services/accounts.ts`, `apps/web/src/domains/accounts/utils/{net-worth,asset-composition,sparkline,last-activity,account-groups}.ts` e os `.spec.ts` de cada um
- **Pronto quando:** os utils dão os números do exemplo da spec (patrimônio, totais, porcentagens), classificam pelo sinal, deixam as arquivadas de fora, agrupam "Outras contas" a partir de 5 ativos, desenham o caminho do mini-gráfico e formatam o "atualizado"; os testes passam

## [x] T05 [Front] Patrimônio e linha da conta

- **Cobre:** CA04–CA09, CA18
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/accounts/components/{NetWorthSummary,AccountRow,Sparkline,AccountSummary,AccountGroups}.tsx`
- **Pronto quando:** a seção "Patrimônio" mostra o destaque (com "−" e Alerta se negativo) e o quadro Ativos/Passivos; o cabeçalho do grupo tem o total; a linha tem as 4 colunas a partir de `md` e 2 abaixo, com o "atualizado" ao lado do tipo; o mini-gráfico é decorativo

## [x] T06 [Front] Composição, estado vazio e montagem da tela

- **Cobre:** CA10, CA12–CA15, CA17–CA19
- **Depende de:** T05
- **Arquivos:** `apps/web/src/domains/accounts/components/{AssetComposition,AccountsEmptyState,AccountsScreen,AccountsScreen.spec}.tsx`
- **Pronto quando:** a tela monta patrimônio, lista e composição como no artboard; sem ativos, a composição mostra a mensagem; sem contas ativas, aparece o estado vazio, cujo "Nova conta" abre o formulário; carregando e erro valem para a tela toda; depois de uma mutação, os números se atualizam; os testes da T09 e os novos passam

## [x] T07 [Docs] Documentação e validação final

- **Cobre:** CA20
- **Depende de:** T01–T06
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:** o guideline registra a largura de dado em `style` e o mini-gráfico sem biblioteca; o `CLAUDE.md` cita o saldo calculado; `lint`, `format:check`, `typecheck`, `test` e `build` passam
