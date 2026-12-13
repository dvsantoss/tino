# Implementação — #24 Calendário de gastos

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `feat/24-calendario-de-gastos` (nada commitado)
- **Feito:** T01 a T03 (rota `GET /dashboard/daily`, funções puras, link do dia, widget "Gastos por dia" e integração na Visão geral). Quality gate completo verde.
- **Falta:** a verificação visual no desktop e no celular, o tooltip com ponteiro e com Tab, o voltar do navegador depois do clique e a atualização ao vivo, que são do dev (CAs marcados ⚠️).
- **Próximo passo:** seguir o roteiro de "Como testar" no navegador e confirmar os ⚠️; depois, commit (`/commit-plan`).

## O que foi implementado

### Banco

- Nada. Sem migration (o índice `[userId, date]` atende) e sem mudança no seed.

### API

- `dashboard.daily.ts`: `getDashboardDaily(userId, { month, accounts }, day = today())` → `{ month, today, days, peak }`.
  - `days`: todos os dias do mês, em ordem, com a despesa do dia em centavos positivos (0 sem despesa), futuros incluídos. Um `groupBy` por `date` com `type: 'EXPENSE'`, então subcategoria entra e receita e transferência ficam fora.
  - `peak`: o dia `<= day` de maior despesa (empate, o mais cedo) e a descrição da maior despesa desse dia (`orderBy amount asc, createdAt asc, id asc`); `null` sem despesa até hoje.
  - Contas pelo `resolveOverviewAccounts`: com filtro, só as escolhidas do usuário; sem filtro, todas, inclusive arquivadas.
- `GET /dashboard/daily` autenticada, com `validate({ query: overviewQuerySchema })` e `getDaily` no controller.

### Web

- `services/dashboard.ts`: tipo `DashboardDaily` e `getDashboardDaily`. `hooks/useDailySpending.ts`: query `['dashboard', 'daily', mês, contas]` com `keepPreviousData`.
- `utils/spending-calendar.ts`: `intensityLevels` (tom por posição entre os dias com gasto: `ceil(4 × posição ÷ n)`, empate na posição mais alta), `buildSpendingCalendar` (semanas de domingo a sábado, fase passado/futuro pelo `today` da resposta, tons, média e `hasExpense`), `dayTooltip` e `dayLabel`.
- `utils/statement-links.ts`: `dayStatementHref` (`de` = `ate` = a data, `tipo=despesa`, contas). A função interna `statementHref` passou a receber o `Period`; as duas exportações da T23 não mudaram.
- `components/SpendingCalendar.tsx`: o widget. `<table>` com `border-spacing-1`, cabeçalho com `abbr` dos dias, célula de 40px com o número (`aria-hidden`) e o rótulo em `sr-only`; tons `bg-paper` com borda, `bg-ink/6`, `/16`, `/32`, `/62` (número em `text-paper` no 4); futuro com `border-dashed`; dia com despesa é `<Link>`; tooltip decorativo só no desktop (`group-hover` e `group-focus-within`, alinhado à esquerda nas colunas 0–3 e à direita nas 4–6); rodapé com o pico ou "Nenhuma despesa em <mês>." e a legenda `aria-hidden`; carregando e erro com "Tentar de novo".
- `OverviewScreen.tsx`: `useDailySpending(filters)` e o widget depois de `CategorySpending`, dentro do `OverviewWidgets`.
- `theme.spec.ts`: contraste dos tons compostos sobre Papel (Tinta sobre `ink/6`, `/16`, `/32`; Papel sobre `ink/62`).
- `frontend.md`: os gráficos de verdade também são próprios; o ECharts só entra se um gráfico não couber (candidato: o Sankey).

## Decisões

| Data       | Decisão                                                                             | Por quê                                                                                                            | Quem decidiu           |
| ---------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| 2026-12-13 | As 9 dúvidas da spec seguem as sugestões                                            | —                                                                                                                  | dev                    |
| 2026-12-13 | Rota nova `/dashboard/daily`, com o pico escolhido na API                           | O `summary` do extrato dá o total líquido do dia; a descrição da maior despesa só o banco tem                      | Claude, plano aprovado |
| 2026-12-13 | Sem biblioteca: calendário como `<table>` de células                                | Dia é link de verdade, cores pelos tokens, leitor de tela lê a tabela; o ECharts desenharia num `canvas` sem links | Claude, plano aprovado |
| 2026-12-13 | Rótulo do dia em `sr-only` dentro da célula, não `aria-label`                       | Dia sem despesa é `span`, e `aria-label` em `span` sem papel não é lido de forma confiável                         | Claude                 |
| 2026-12-13 | Contraste dos tons conferido no `theme.spec.ts`, com a mistura de Tinta sobre Papel | Os tons não são tokens próprios; o teste garante os 4,5:1 se a Tinta ou o Papel mudarem                            | Claude                 |

## Tentado e descartado

- Nada.

## Pegadinhas

- O `getByText` do Testing Library normaliza espaços e trata o `NBSP` do `formatBRL` como espaço comum; já o `textContent` e o nome acessível do `getByRole` mantêm o `NBSP`.
- O `eslint --fix` remove o `as` dos valores padrão de um parâmetro desestruturado (regra `no-unnecessary-type-assertion`) e pode estreitar o tipo (`peak` virou "objeto", recusando `null`). Tipe o parâmetro explicitamente em vez de usar `as` no valor padrão.
- Um mês com despesa só no futuro não mostra pico nem "Nenhuma despesa": o rodapé fica só com a legenda.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada                 | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                            |
| ---- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️ não verificado | `SpendingCalendar.spec.tsx` (desktop: "Média R$ 196", cabeçalho, 30 dias, pico, legenda); fidelidade ao `Main.dc.html` fica para o navegador                         |
| CA02 | ⚠️ não verificado | `SpendingCalendar.spec.tsx` (celular: "média", "D S T Q Q S S", pico, legenda, sem tooltip); 390px sem rolagem fica para o navegador                                 |
| CA03 | ✅                | `spending-calendar.spec.ts` (novembro 2026 com 5 linhas, fevereiro 2026 com 4, agosto 2026 com 6 e dia 1 no sábado)                                                  |
| CA04 | ✅                | `spending-calendar.spec.ts` (tons por posição, maior dia no 4, empate, dia único); `SpendingCalendar.spec.tsx` (`data-level`); `theme.spec.ts` (contraste do número) |
| CA05 | ✅                | `spending-calendar.spec.ts` (futuro sem tom, mesmo com despesa); `SpendingCalendar.spec.tsx` (`border-dashed`)                                                       |
| CA06 | ✅                | `spending-calendar.spec.ts` (mês atual R$ 4.312,40 ÷ 22, passado ÷ dias do mês, futuro `null`); `SpendingCalendar.spec.tsx` (mês futuro sem média)                   |
| CA07 | ✅                | `dashboard.daily.spec.ts` (pico até hoje, futuro maior não conta, empate de dias e de despesas, sem pico); `SpendingCalendar.spec.tsx` (texto)                       |
| CA08 | ✅                | `dashboard.daily.spec.ts` (subcategoria dentro, receita e transferência fora, soma = despesa da overview com e sem filtro); `isolation.spec.ts`                      |
| CA09 | ✅                | `dashboard.daily.spec.ts` (contas escolhidas e arquivada sem filtro); `OverviewScreen.spec.tsx` (mês e contas na chamada e no link)                                  |
| CA10 | ⚠️ não verificado | `spending-calendar.spec.ts` (os quatro textos); `SpendingCalendar.spec.tsx` (tooltip do dia); a exibição no hover e no Tab é CSS e fica para o navegador             |
| CA11 | ⚠️ não verificado | `statement-links.spec.ts` (`de` = `ate`, `tipo=despesa`, ida e volta); `SpendingCalendar.spec.tsx` (só dias com despesa são links); o voltar fica para o navegador   |
| CA12 | ✅                | `SpendingCalendar.spec.tsx` ("Média R$ 0", "Nenhuma despesa em novembro.", sem links)                                                                                |
| CA13 | ✅                | `OverviewScreen.spec.tsx` ("nos estados vazios, não mostra o calendário")                                                                                            |
| CA14 | ✅                | `SpendingCalendar.spec.tsx` (carregando; erro com `refetch`)                                                                                                         |
| CA15 | ⚠️ não verificado | `OverviewScreen.spec.tsx` ("lançar uma transação recarrega o calendário"); a atualização na tela fica para o navegador                                               |
| CA16 | ✅                | `spending-calendar.spec.ts` (`dayLabel`); `SpendingCalendar.spec.tsx` (links por nome "5 de novembro, …"; legenda `aria-hidden`)                                     |
| CA17 | ✅                | Validações abaixo                                                                                                                                                    |

## Validações

| Data       | Comando             | Resultado                                                                                |
| ---------- | ------------------- | ---------------------------------------------------------------------------------------- |
| 2026-12-13 | `pnpm lint`         | ✅ sem erros                                                                             |
| 2026-12-13 | `pnpm format:check` | ✅                                                                                       |
| 2026-12-13 | `pnpm typecheck`    | ✅ web, api e database                                                                   |
| 2026-12-13 | `pnpm test:cov`     | ✅ shared 398, database 39, web 821 (107 arquivos), api 510 (39 arquivos); nenhuma falha |
| 2026-12-13 | `pnpm build`        | ✅ web e api                                                                             |

## Divergências do design

- `MobileDashboard.dc.html` — pico e legenda também no celular; o artboard só tem a grade (Dúvida 6).
- `Main.dc.html` e `MobileDashboard.dc.html` — o tooltip é um cartão próprio, que aparece também com o foco do teclado, em vez do `title` nativo do artboard; no celular não há tooltip (Dúvida 7).
- `Main.dc.html` — cabeçalho e grade numa só `<table>`: os 14px entre eles viram 4px de `border-spacing` + 10px de `padding` no cabeçalho.
- `Main.dc.html` — "Orçamento × realizado" ainda não existe; o calendário divide a linha com "Gastos por categoria".

## Como testar

1. `pnpm db:up`, `pnpm db:seed` e `pnpm dev`; entre com o usuário do seed em `http://localhost:3000/entrar`.
2. **Desktop (≥ 768px):** na Visão geral, ao lado de "Gastos por categoria", o widget "Gastos por dia" mostra "Média R$ N", "dom … sáb", a grade do mês com tons, os dias depois de hoje tracejados, "Pico: DD/MM · <descrição>" e a legenda. Compare com o `Main.dc.html`.
3. Passe o ponteiro num dia com gasto: "05/11 · R$ 1.650,00". Num dia sem gasto: "DD/MM · sem gastos". Num futuro: "ainda vai chegar" ou "R$ X previsto". O cartão não pode sair do widget nas colunas das pontas.
4. **Teclado:** Tab percorre só os dias com despesa, com foco visível e o tooltip aparecendo.
5. Clique num dia com gasto: abre `/transacoes` daquele dia, só com despesas, e o total do extrato bate com o tooltip. Volte pelo navegador: a Visão geral volta como estava.
6. Troque o período (mês passado: sem tracejado e média pelos dias do mês; mês futuro: tudo tracejado e sem média) e escolha uma conta no filtro: o calendário acompanha.
7. Com a tela aberta, lance uma despesa para hoje (tecla `N`): o dia escurece e a média muda sem recarregar.
8. **Celular (390px, DevTools):** "média R$ N", "D S T Q Q S S", células de 40px, pico e legenda (podem quebrar em duas linhas), sem rolagem horizontal; tocar num dia com gasto abre o extrato.

## Para os guidelines

- Proposta para o `CLAUDE.md` (parágrafo de abertura), junto das rotas: "`GET /dashboard/daily?month=` (despesa de cada dia do mês, futuros incluídos, e o pico até hoje com a descrição da maior despesa)" e, nas telas, "o widget Gastos por dia na Visão geral (calendário do mês com tons por quartil, média, pico e links para o extrato do dia)".
- Proposta para o `frontend.md` (seção de dados ou de gráficos): "**Intensidade relativa é por posição, não por faixa fixa nem proporcional ao máximo**: um valor fora da curva (o aluguel) não pode apagar o resto. Modelo: `intensityLevels` em `dashboard/utils/spending-calendar.ts`. Tom com transparência sobre Papel entra no `theme.spec.ts` (`tint`) para o contraste do texto ficar garantido."
