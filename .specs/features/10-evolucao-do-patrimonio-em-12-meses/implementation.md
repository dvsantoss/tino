# Implementação — #10 Evolução do patrimônio em 12 meses

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-01 · **Branch:** `feat/10-evolucao-do-patrimonio-em-12-meses`
- **Feito:** T01–T09 (T07–T09 = tooltip no hover/toque, pedido depois da T06): série de patrimônio na API (`GET /accounts/net-worth-history`), cálculo do gráfico e da variação, `NetWorthChart`, `NetWorthVariation`, tela com carregando/erro juntos, `CLAUDE.md` e as 5 validações da raiz.
- **Falta:** só a verificação manual do dev (CAs ⚠️ abaixo): visual contra o artboard com o seed, 390px e leitor de tela. Nenhum bloqueio.
- **Próximo passo:** o dev segue "Como testar"; depois, commit e PR.

## O que foi implementado

### Banco

- Nada: sem migration. Usa o índice `[userId, date]` de `Transaction` e a relação `Transaction.account`.

### API

- `modules/accounts/accounts.net-worth.ts`: `netWorthHistoryDates(day)` (11 fins de mês anteriores + o dia) e `getNetWorthHistory(userId, day = today())`, com 1 `account.aggregate` (saldo inicial das ativas) e 12 `transaction.aggregate` em paralelo, filtrados por `userId` e `account: { archivedAt: null }`.
- `GET /accounts/net-worth-history` → `{ points: [{ date, amount }] }` (12 itens, centavos com sinal). Mudança de contrato só por adição.

### Web

- **Tooltip (T07–T08):** `netWorthChartCoordinates` e `nearestPointIndex` no util; `NetWorthChart` guarda `activeIndex` e lê o ponteiro (`pointermove`/`pointerdown`/`pointerleave`/`pointercancel`, `touch-pan-y`); `NetWorthTooltip` desenha linha tracejada, marcador de 8px e cartão (mês, ou "hoje" no último ponto, e o patrimônio) em HTML posicionado em %, ao lado da linha e do lado com mais espaço. Tudo `aria-hidden`, sem foco, `pointer-events-none`.

- `services/accounts.ts`: `NetWorthPoint` e `getNetWorthHistory`; `hooks/useNetWorthHistory.ts` com a chave `['accounts', 'net-worth-history']` (sob o prefixo que as mutations já invalidam).
- `utils/net-worth-chart.ts`: `netWorthChartPaths` (viewBox 600×200, margem de 10px), `netWorthVariation` (`up`/`down`/`flat`, valor sempre positivo) e `netWorthMonthLabels`.
- Componentes: `NetWorthChart` (decorativo, `aria-hidden`), `NetWorthVariation` (seta escondida do leitor, "Subiu"/"Caiu" em `sr-only`); `NetWorthSummary` ganha `history` e `border-b border-line`; `AccountsScreen` carrega a série junto e trata carregando/erro para a tela toda.

## Decisões

| Data       | Decisão                                                                     | Por quê                                                                                    | Quem decidiu            |
| ---------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------- |
| 2026-12-01 | Dúvidas 1–7 da spec: todas as sugestões                                     | —                                                                                          | dev                     |
| 2026-12-01 | Plano aprovado: endpoint próprio, soma no banco, SVG próprio, sem migration | ver plano                                                                                  | dev                     |
| 2026-12-01 | Tooltip com mês e patrimônio, toque sim, teclado não (revisão da Dúvida 5)  | Pedido do dev depois de ver a tela; a informação acessível segue na variação               | dev                     |
| 2026-12-01 | Cartão ao lado da linha (não acima do ponto)                                | Acima cortaria no topo e cobriria o quadro Ativos/Passivos; ao lado nunca cobre o marcador | agente, dentro do plano |
| 2026-12-01 | `border-b border-line` na seção Patrimônio                                  | O artboard tem a borda; a T11 deixou sem                                                   | agente, dentro do plano |
| 2026-12-01 | Rótulos alternados no celular com `max-md:invisible`, não `hidden`          | Mantém o espaço e o alinhamento com os pontos                                              | agente, dentro do plano |

## Tentado e descartado

- Nada.

## Pegadinhas

- `getNetWorthHistory` recebe `day` para testar com data fixa; nos testes de rota use datas relativas a `today()`.
- Arquivar ou criar uma conta reescreve o passado do gráfico (Dúvida 2): é por desenho, não bug.
- Seed rodado antes do dia 22 não bate com os R$ 7.945,65 do artboard (mesma pegadinha da T11).
- Nos testes de texto com `Money`, normalize o espaço não separável: `replaceAll(' ', ' ')`.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada encontrado      | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                          |
| ---- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | `accounts.routes.spec.ts` "devolve 12 pontos em ordem, terminando hoje" · `accounts.net-worth.spec.ts` (datas)                                                                                     |
| CA02 | ✅                | `accounts.routes.spec.ts` "o último ponto é a soma dos saldos das contas ativas" · `accounts.net-worth.spec.ts` "acumula"                                                                          |
| CA03 | ✅                | `accounts.net-worth.spec.ts` e `accounts.routes.spec.ts` "a transferência entre contas não muda nenhum ponto"                                                                                      |
| CA04 | ✅                | `accounts.net-worth.spec.ts` e `accounts.routes.spec.ts` "deixa de fora a transação futura"                                                                                                        |
| CA05 | ✅                | `accounts.net-worth.spec.ts` e `accounts.routes.spec.ts` "deixa de fora a conta arquivada"                                                                                                         |
| CA06 | ✅                | `accounts.net-worth.spec.ts` e `accounts.routes.spec.ts` "não conta contas nem transações de outro usuário"                                                                                        |
| CA07 | ✅ (manual ⚠️)    | `NetWorthSummary.spec.tsx` "alta" (↑, valor, `text-positive`); Plex Mono 13px e cor só no navegador                                                                                                |
| CA08 | ✅                | `net-worth-chart.spec.ts` (`down`) · `NetWorthSummary.spec.tsx` "queda" (↓, valor sem sinal, `text-alert`)                                                                                         |
| CA09 | ✅                | `NetWorthSummary.spec.tsx` "variação zero"                                                                                                                                                         |
| CA10 | ✅ (manual ⚠️)    | `net-worth-chart.spec.ts` (escala, área) · `NetWorthChart.spec.tsx` (linha, área, 3 linhas de grade); fidelidade ao artboard no navegador                                                          |
| CA11 | ✅                | `net-worth-chart.spec.ts` "série constante vira reta em y=100"                                                                                                                                     |
| CA12 | ✅                | `net-worth-chart.spec.ts` (rótulos) · `NetWorthChart.spec.tsx` "mostra o mês de cada um dos 12 pontos"                                                                                             |
| CA13 | ✅                | `AccountsScreen.spec.tsx` "depois de mudar uma conta, busca a série de novo" (chave sob o prefixo invalidado)                                                                                      |
| CA14 | ✅                | `AccountsScreen.spec.tsx` "enquanto a série carrega…" e "se a série falha…" (erro e "Tentar de novo" refazem as duas)                                                                              |
| CA15 | ⚠️ não verificado | Gráfico `aria-hidden` e "Subiu/Caiu" em `sr-only`: testados. Leitura real no leitor de tela, só manual                                                                                             |
| CA16 | ⚠️ não verificado | Rótulos alternados (`max-md:invisible`) e altura 140px testados por classe; sem transbordo em 390px só manual                                                                                      |
| CA18 | ✅ (manual ⚠️)    | `net-worth-chart.spec.ts` (coordenadas, ponto mais próximo) · `NetWorthChart.spec.tsx` "mostra o mês e o patrimônio do ponto mais próximo", "no último ponto, mostra hoje"; aparência no navegador |
| CA19 | ✅                | `NetWorthChart.spec.tsx` "some quando o mouse sai"                                                                                                                                                 |
| CA20 | ⚠️ não verificado | `NetWorthChart.spec.tsx` "o toque também mostra o cartão" e `touch-pan-y` na área; arrastar no celular e a rolagem vertical só manual                                                              |
| CA21 | ✅                | `NetWorthChart.spec.tsx` "é decorativo, e o negativo aparece com −"; sem deslocar o layout: por construção (`absolute`)                                                                            |
| CA17 | ✅                | Validações abaixo                                                                                                                                                                                  |

## Validações

| Data       | Comando             | Resultado                                                   |
| ---------- | ------------------- | ----------------------------------------------------------- |
| 2026-12-01 | `pnpm lint`         | ok (sai 0)                                                  |
| 2026-12-01 | `pnpm format:check` | ok, depois de formatar os docs da feature                   |
| 2026-12-01 | `pnpm typecheck`    | ok (sai 0)                                                  |
| 2026-12-01 | `pnpm test`         | shared 283 · web 231 · database 25 · api 120 — todos passam |
| 2026-12-01 | `pnpm build`        | ok                                                          |

## Como testar

1. `pnpm db:up && pnpm db:seed && pnpm dev`; abra http://localhost:3000/contas.
2. Confira contra o artboard `Contas.dc.html`: variação "↑ R$ … nos últimos 12 meses" em verde sob o número, gráfico de 200px com 3 linhas tracejadas e rótulos dos meses.
3. Em 390px: gráfico de 140px, rótulos alternados, nada transborda.
4. Arquive uma conta com saldo e veja o gráfico e a variação mudarem sem recarregar.
5. Passe o mouse no gráfico: cartão com mês e patrimônio, linha e marcador no ponto mais próximo; nas pontas o cartão não corta; no celular, arraste o dedo sobre o gráfico e confirme que a página ainda rola na vertical.
6. Com leitor de tela: a variação é lida como "Subiu R$ … nos últimos 12 meses" e o gráfico é ignorado.

## Divergências do design

- `Contas.dc.html` — lido hoje pelo código do artboard (sem navegador, por regra do dev). A escala do gráfico vem do menor ao maior valor da série (o artboard usa 8.000–18.000 fixo por ser estático). Sem artboard de celular, variação negativa ou zero: seguem as Dúvidas 3 e 6 da spec.
