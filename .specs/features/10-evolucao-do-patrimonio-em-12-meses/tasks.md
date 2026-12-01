# Tarefas — #10 Evolução do patrimônio em 12 meses

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Datas e soma da série

- **Cobre:** RN01, RN02, RN03, RN04, RN05, RN06, RN08
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/accounts/{accounts.net-worth.ts,accounts.net-worth.spec.ts}`
- **Pronto quando:** `netWorthHistoryDates(day)` devolve os 11 fins de mês anteriores e o dia (acerta fevereiro e a virada de ano); `getNetWorthHistory(userId, day)` soma o saldo inicial das contas ativas e as transações delas até cada data, ignora arquivadas, transação futura e dados de outro usuário, e dá série constante para conta sem transações; os testes passam

## [x] T02 [Back] `GET /accounts/net-worth-history`

- **Cobre:** RN01, CA01, CA02, CA03, CA04, CA05, CA06
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/accounts/{accounts.controller.ts,accounts.routes.ts,accounts.routes.spec.ts}`
- **Pronto quando:** a rota responde `{ points: [{ date, amount }] }` com 12 pontos em ordem; o último ponto é igual à soma dos `balance` das contas ativas de `GET /accounts`; transferência não muda nenhum ponto; os testes de rota passam

## [x] T03 [Front] Serviço, hook e cálculo do gráfico

- **Cobre:** RN07, CA08, CA10, CA11, CA12
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/accounts/{services/accounts.ts,hooks/useNetWorthHistory.ts,utils/net-worth-chart.ts,utils/net-worth-chart.spec.ts}`
- **Pronto quando:** o serviço chama a rota nova e o hook usa a chave sob `ACCOUNTS_QUERY_KEY`; o util devolve o caminho da linha e da área (escala do menor ao maior valor, margem de 10px, série constante no meio, série que cruza o zero), a variação (`up`, `down`, `flat`, valor sempre positivo) e os rótulos dos meses; os testes passam

## [x] T04 [Front] Componente do gráfico

- **Cobre:** CA10, CA12, CA15, CA16
- **Depende de:** T03
- **Arquivos:** `apps/web/src/domains/accounts/components/{NetWorthChart.tsx,NetWorthChart.spec.tsx}`
- **Pronto quando:** o gráfico tem 200px (140px abaixo de `md`), 3 linhas tracejadas, linha e área como no artboard e 12 rótulos; abaixo de `md` os rótulos alternam, sempre com o último; SVG e rótulos ficam `aria-hidden`; os testes passam

## [x] T05 [Front] Variação e montagem na tela

- **Cobre:** CA07, CA09, CA13, CA14, CA15
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/accounts/components/{NetWorthSummary.tsx,AccountsScreen.tsx,AccountsScreen.spec.tsx}` (e o componente da linha de variação)
- **Pronto quando:** a linha de variação aparece abaixo do número (↑ em Positivo, ↓ em Alerta, "Sem variação…" em Cinza de apoio, com "Subiu"/"Caiu" para leitor de tela); o gráfico entra na seção; a tela mostra carregando ou erro se qualquer das duas consultas estiver pendente ou falhar, e "Tentar de novo" refaz as duas; mutation de conta atualiza o gráfico; os testes da T09 e da T11 continuam passando

## [x] T06 [Docs] Documentação e validações da raiz

- **Cobre:** CA17
- **Depende de:** T05
- **Arquivos:** `CLAUDE.md`, `.specs/features/10-evolucao-do-patrimonio-em-12-meses/implementation.md`
- **Pronto quando:** o `CLAUDE.md` cita a série de 12 meses do patrimônio; `lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz; o `implementation.md` lista os CAs que dependem da verificação manual do dev (visual, 390px e leitor de tela)

## [x] T07 [Front] Coordenadas e ponto mais próximo

- **Cobre:** RN09, CA18
- **Depende de:** T03
- **Arquivos:** `apps/web/src/domains/accounts/utils/{net-worth-chart.ts,net-worth-chart.spec.ts}`
- **Pronto quando:** `netWorthChartCoordinates` devolve o x e o y de cada ponto e o caminho da linha continua idêntico; `nearestPointIndex` devolve o ponto mais próximo do mouse e fica limitado às pontas; os testes passam

## [x] T08 [Front] Tooltip do gráfico

- **Cobre:** RN09, CA18, CA19, CA20, CA21
- **Depende de:** T07
- **Arquivos:** `apps/web/src/domains/accounts/components/{NetWorthChart.tsx,NetWorthTooltip.tsx,NetWorthChart.spec.tsx}`
- **Pronto quando:** mover o ponteiro mostra linha, marcador e cartão com mês e patrimônio do ponto mais próximo (último = "hoje", negativo com "−"); sair do gráfico some; o cartão é `aria-hidden`, sem foco e sem deslocar o layout; `touch-action: pan-y` na área; os testes passam

## [x] T09 [Docs] Revalidar e registrar

- **Cobre:** CA17
- **Depende de:** T08
- **Arquivos:** `.specs/features/10-evolucao-do-patrimonio-em-12-meses/implementation.md`
- **Pronto quando:** `lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz; o `implementation.md` registra o tooltip, as decisões e os CAs ⚠️ (visual do hover e toque no celular)

## Cobertura dos CAs

| CA   | Tarefas  |
| ---- | -------- |
| CA01 | T02      |
| CA02 | T02      |
| CA03 | T02      |
| CA04 | T02      |
| CA05 | T02      |
| CA06 | T02      |
| CA07 | T05      |
| CA08 | T03, T05 |
| CA09 | T05      |
| CA10 | T03, T04 |
| CA11 | T03      |
| CA12 | T03, T04 |
| CA13 | T05      |
| CA14 | T05      |
| CA15 | T04, T05 |
| CA16 | T04      |
| CA17 | T06, T09 |
| CA18 | T07, T08 |
| CA19 | T08      |
| CA20 | T08      |
| CA21 | T08      |
