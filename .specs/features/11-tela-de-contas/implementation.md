# Implementação — #11 Tela de Contas

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-28 · **Branch:** `feat/11-tela-de-contas`
- **Feito:** T01–T07: `diffInDays`, saldo/histórico/última transação por conta na API, contrato de `/accounts` com os campos novos, utils da tela, patrimônio, linha da conta com mini-gráfico, composição dos ativos, estado vazio, documentação e as 5 validações da raiz.
- **Falta:** só a verificação manual do dev (CAs ⚠️ abaixo): visual contra o artboard com o seed, 390px e leitor de tela. Nenhum bloqueio.
- **Próximo passo:** o dev segue "Como testar"; depois, commit e PR. Em seguida, a T10 (gráfico de patrimônio de 12 meses).

## O que foi implementado

### Banco

- Nada: sem migration. As consultas usam o índice `[userId, date]` de `Transaction`.

### Shared

- `diffInDays(from, to)` em `dates.ts`: dias corridos pelas datas UTC, negativo se `to` vem antes.

### API

- `modules/accounts/accounts.balances.ts`: `balanceHistoryDates(day)` (6 fins de mês anteriores + o dia) e `getAccountBalances(userId, accounts, day = today())`, com 7 `transaction.groupBy` em paralelo filtrados por `userId` **e** `accountId in [...]`; o de hoje também traz `_max.date`.
- `accounts.service.ts`: `GET`, `POST` e `PATCH /accounts` devolvem `balance`, `balanceHistory` (7 pontos, o último é o `balance`) e `lastTransactionDate`. O `POST` não consulta transações (conta nova: saldo inicial, 7 vezes o mesmo valor, `null`). `DELETE` não mudou.

### Web

- `Account` ganha os 3 campos. Utils puros em `domains/accounts/utils/`: `net-worth`, `asset-composition` (+ `formatShare`), `sparkline`, `last-activity`; `account-groups` ganha `total`.
- Componentes: `NetWorthSummary`, `AccountRow` (saiu do `AccountGroups`), `Sparkline`, `AssetComposition`, `AccountsEmptyState`; `AccountSummary` ganha `detail` (só abaixo de `md`); `AccountsScreen` monta patrimônio + faixa (lista e `<aside>` com a composição) e trata carregando/erro/vazio para a tela toda.

## Decisões

| Data       | Decisão                                                                                                     | Por quê                                                                                     | Quem decidiu            |
| ---------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------- |
| 2026-11-28 | Dúvidas 1–12 da spec: todas as sugestões                                                                    | —                                                                                           | dev                     |
| 2026-11-28 | Plano aprovado: API calcula saldo/histórico; web soma patrimônio e composição; SVG próprio; sem migration   | ver plano                                                                                   | dev                     |
| 2026-11-28 | Patrimônio negativo: o "−" fica antes do "R$" (`−R$ 1.284,90`), em Alerta, e o "R$" segue em Cinza de apoio | Mesma leitura do saldo negativo das linhas; o "R$" sozinho é um `<span>` separado do número | agente, dentro do plano |
| 2026-11-28 | `share` em fração (0–1); a largura da barra usa a fração exata e só o texto arredonda                       | Plano: porcentagens podem não fechar 100,0%                                                 | agente, dentro do plano |
| 2026-11-28 | Quadro Ativos/Passivos: grade de 2 colunas com borda `border-line`, rótulos `type-label` e valores em 22px  | O artboard não foi reaberto nesta sessão; medidas seguem a spec (22px) e os tokens          | agente                  |

## Tentado e descartado

- Nada.

## Pegadinhas

- `getAccountBalances` recebe `day` para testar com data fixa; nos testes de rota use datas relativas a `today()`.
- Datas lidas do banco: `_max.date` volta como `Date` à meia-noite UTC; passa por `fromDbDate`.
- Transação futura fica fora do saldo, do histórico e do "atualizado" (Dúvida 9). Se o seed rodar antes do dia 22, o saldo não bate com o artboard.
- `AccountsScreen.spec.tsx`: o texto do estado vazio e a lista de títulos (`h2`) mudaram por desenho (agora há "Patrimônio líquido" e "Composição dos ativos"); os demais testes da T09 seguem iguais, só com os campos novos nas fixtures. `Money` usa espaço não separável depois de "R$": nos testes, normalize com `replaceAll(' ', ' ')`.
- `type-data` (13px) é sobrescrito por `text-[14px] font-medium` no saldo e no total do grupo; confirmado no CSS do build que a ordem da cascata deixa o 14px ganhar.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada encontrado      | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                          |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CA01 | ✅                | `accounts.balances.spec.ts` "soma receitas e despesas" · `accounts.routes.spec.ts` "calcula saldo, histórico e última transação até hoje"                          |
| CA02 | ✅                | `accounts.balances.spec.ts` "a transferência tira de uma conta e põe na outra" · `net-worth.spec.ts` "transferência entre contas não muda o patrimônio"            |
| CA03 | ✅                | `accounts.balances.spec.ts` e `accounts.routes.spec.ts` (transação futura fora)                                                                                    |
| CA04 | ✅ (manual ⚠️)    | `net-worth.spec.ts` "exemplo da spec" · `AccountsScreen.spec.tsx` "patrimônio, ativos e passivos do exemplo"; seed no navegador pendente                           |
| CA05 | ✅                | `AccountsScreen.spec.tsx` "patrimônio negativo leva "−" e a cor de Alerta"                                                                                         |
| CA06 | ✅                | `account-groups.spec.ts` "soma o saldo de cada grupo" · `AccountsScreen.spec.tsx` "total de cada grupo"                                                            |
| CA07 | ✅ (manual ⚠️)    | `AccountsScreen.spec.tsx` (saldo do cartão "−R$ 1.284,90" em Alerta, colunas); Plex Mono e alinhamento só no navegador                                             |
| CA08 | ✅ (manual ⚠️)    | `accounts.balances.spec.ts` (histórico acumulado, último = saldo) · `sparkline.spec.ts` · `AccountsScreen.spec.tsx` (SVG); aparência do traço só no navegador      |
| CA09 | ✅                | `last-activity.spec.ts` · `diffInDays` em `dates.spec.ts` · `AccountsScreen.spec.tsx` ("hoje", "sem transações", "12 nov 2025")                                    |
| CA10 | ✅ (manual ⚠️)    | `asset-composition.spec.ts` (58,9 · 33,9 · 5,4 · 1,8) · `AccountsScreen.spec.tsx` "a composição tem a barra nomeada"; cores e proporção no navegador               |
| CA11 | ✅                | `asset-composition.spec.ts` "com 5 ou mais ativos"                                                                                                                 |
| CA12 | ✅                | `AccountsScreen.spec.tsx` "sem saldo positivo, a composição mostra a mensagem"                                                                                     |
| CA13 | ✅                | `net-worth.spec.ts`, `account-groups.spec.ts`, `asset-composition.spec.ts` (arquivada fora) · `AccountsScreen.spec.tsx` "arquivada fica fora dos totais"           |
| CA14 | ✅                | `AccountsScreen.spec.tsx` "sem contas ativas, o estado vazio abre o formulário"; troca para a tela completa após criar: por construção (mesma invalidação do CA15) |
| CA15 | ✅                | `AccountsScreen.spec.tsx` "depois de criar uma conta, a lista é buscada de novo" (as mutações da T09 invalidam `['accounts']`)                                     |
| CA16 | ✅                | `accounts.balances.spec.ts` "ignora a transação de outro usuário" · `accounts.routes.spec.ts` (transação de outro usuário fora)                                    |
| CA17 | ✅                | `AccountsScreen.spec.tsx` "carregando e erro não mostram número nenhum" e os testes da T09                                                                         |
| CA18 | ⚠️ não verificado | Barra com `role="img"` e nome, SVG `aria-hidden`: testados. Leitura real no leitor de tela, só manual                                                              |
| CA19 | ⚠️ não verificado | Manual em 390px                                                                                                                                                    |
| CA20 | ✅                | Validações abaixo                                                                                                                                                  |

## Validações

| Data       | Comando             | Resultado                                                  |
| ---------- | ------------------- | ---------------------------------------------------------- |
| 2026-11-28 | `pnpm lint`         | ok (sai 0)                                                 |
| 2026-11-28 | `pnpm format:check` | ok                                                         |
| 2026-11-28 | `pnpm typecheck`    | ok (sai 0)                                                 |
| 2026-11-28 | `pnpm test`         | shared 280 · web 151 · database 18 · api 64 — todos passam |
| 2026-11-28 | `pnpm build`        | ok                                                         |

## Divergências do design

- `Contas.dc.html` — o artboard não foi reaberto nesta sessão (sem navegador, por regra do dev): o quadro Ativos/Passivos e o painel de composição seguem as medidas da spec e dos tokens. Conferir o visual contra o artboard no teste manual.
- Sem artboard do estado vazio e do celular: seguem as Dúvidas 4, 7 e 12 da spec.

## Como testar

1. `pnpm db:up`, `pnpm db:reset` (seed do Davi) e `pnpm dev`. O seed só bate com o artboard se rodar a partir do dia 22 do mês.
2. `/contas`: "Patrimônio líquido" R$ 17.145,65, Ativos R$ 18.430,55, Passivos R$ 1.284,90; "Contas bancárias" R$ 7.240,30 e "Cartões de crédito" −R$ 1.284,90 no cabeçalho; cada linha com mini-gráfico, "atualizado" e saldo (o cartão em vermelho, com o traço também em vermelho).
3. "Composição dos ativos": barra de 4 faixas (Reserva 58,9% · Conta corrente 33,9% · Conta digital 5,4% · Carteira 1,8%), cores Tinta, Cinza, Hachura e Névoa.
4. Arquive a Reserva: ela some dos totais e da composição e aparece em "Arquivadas". Desarquive: volta.
5. Crie uma conta nova (ex.: "Teste", Dinheiro, 10,00): aparece em "Dinheiro" com "sem transações" e o patrimônio sobe R$ 10,00 sem recarregar.
6. Arquive tudo (ou use um usuário sem contas): aparece "Nenhuma conta por aqui" com "Nova conta", que abre o formulário.
7. **Celular (390px):** nada transborda; o número do patrimônio em 48px; linha com conta e saldo, "Conta corrente · hoje" na segunda linha; composição abaixo da lista.
8. **Leitor de tela:** a barra é anunciada como "Distribuição do saldo entre as contas"; o mini-gráfico é ignorado.

## Para os guidelines

- Já subiu: largura de dado em `style` e mini-gráfico sem biblioteca (`frontend.md`); o `CLAUDE.md` cita o saldo calculado das contas.
