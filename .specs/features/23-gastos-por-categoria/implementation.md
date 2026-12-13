# Implementação — #23 Gastos por categoria

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `develop` (a `feat/23-gastos-por-categoria` ainda não foi criada; nada commitado)
- **Feito:** T01 a T03 (teste do mês da tela na `trends`, funções puras, widget, área de widgets e integração na Visão geral). Quality gate completo verde.
- **Falta:** a verificação visual no desktop e no celular, o voltar do navegador depois do clique e a atualização ao vivo, que são do dev (CAs marcados ⚠️).
- **Próximo passo:** criar a branch, conferir o roteiro de "Como testar" no navegador e confirmar os ⚠️; depois, commit.

## O que foi implementado

### Banco

- Nada. Sem migration e sem mudança no seed (ele já tem despesas nas 7 categorias padrão).

### API

- Nenhuma rota nova nem contrato alterado. O widget lê a resposta da `GET /dashboard/trends` (T22).
- `dashboard.trends.spec.ts`: teste novo que amarra o que o widget pressupõe. Para o mês da tela passado, atual e fora da janela, com e sem filtro de contas, `expenses` tem linhas desse mês, e a soma delas é igual à `expense` da `getDashboardOverview` (subcategoria na principal, conta arquivada sem filtro, data futura dentro, transferência fora).

### Web

- Funções puras em `domains/dashboard/utils`:
  - `category-breakdown.ts`: `buildCategoryBreakdown(trends, mês)` (fatias do mês, total, parte de cada uma, maior primeiro e empate por nome), `splitVisible` e `MOBILE_VISIBLE_CATEGORIES = 5`.
  - `category-share.ts`: `formatCategoryShare(parte, 'tenths' | 'integer')`, com "< 0,1%" e "< 1%"; a versão com uma casa reaproveita o `formatPercent`.
  - `statement-links.ts`: `categoryStatementHref` e `expensesStatementHref`, montados com o `serializeStatementFilters` do extrato.
- Componentes:
  - `OverviewWidgets`: a área de widgets. No desktop, `flex-wrap` com `gap-px` sobre `bg-line` (as linhas de 1px do artboard); no celular, empilhada.
  - `CategorySpending`: o widget, com as variantes desktop e celular, "Ver tudo →", barra (`role="img"`), lista de links, "Mostrar mais N" no celular (o foco vai para a primeira categoria que aparece) e os estados carregando, erro e mês sem despesas.
- `OverviewScreen`: com transações, monta a área e o widget depois da faixa, com as contas resolvidas pela Visão geral (`overview.filtered ? overview.accountIds : []`) e o `currentMonth` do `useOverviewFilters`.

## Decisões

| Data       | Decisão                                                                         | Por quê                                                                                                             | Quem decidiu           |
| ---------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 2026-12-13 | As 11 dúvidas da spec seguem as sugestões                                       | —                                                                                                                   | dev                    |
| 2026-12-13 | Sem rota nova: o widget lê as despesas por categoria da `GET /dashboard/trends` | Uma só fonte para as somas: o total bate com a faixa e com o gráfico por construção, com um cache e uma invalidação | Claude, plano aprovado |
| 2026-12-13 | O nome acessível de cada linha é um `aria-label` "Moradia, 38,3%, R$ 1.650,00"  | Os três textos estão em `span` lado a lado; sem o rótulo, o leitor de tela juntaria tudo sem pausa                  | Claude                 |
| 2026-12-13 | Linha clicável com sublinhado no nome ao passar o ponteiro                      | O artboard não mostra o estado de hover; o sublinhado segue o "Criar orçamento →" da faixa, sem cor nova            | Claude                 |
| 2026-12-13 | "Mostrar mais N" usa o `Button` secundário `lg` (42px)                          | Alvo de toque no celular; o artboard não tem o botão (Dúvida 1)                                                     | Claude                 |

## Tentado e descartado

- Nada.

## Pegadinhas

- O `formatBRL` separa "R$" do número com espaço não separável (` `). Teste que procura nome acessível ou texto com valor precisa usar o `NBSP`, como os specs da Visão geral já fazem.
- Gráfico e widget leem a mesma consulta: um erro na `trends` mostra dois "Tentar de novo", e qualquer um deles recupera os dois. O teste "erro no gráfico" do `OverviewScreen.spec.tsx` foi ajustado para isso.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada                 | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                                        |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️ não verificado | `CategorySpending.spec.tsx` (desktop: total, contagem, barra, linhas, "Ver tudo"); fidelidade ao `Main.dc.html` fica para o navegador                                                                            |
| CA02 | ⚠️ não verificado | `CategorySpending.spec.tsx` (celular: total no cabeçalho, percentual inteiro, 5 linhas, "Mostrar mais 2"); 390px fica para o navegador                                                                           |
| CA03 | ✅                | `CategorySpending.spec.tsx` (7 trechos na ordem da lista, largura e cor); `category-breakdown.spec.ts` (parte de cada uma)                                                                                       |
| CA04 | ✅                | `category-breakdown.spec.ts` (ordem do artboard e empate pelo nome)                                                                                                                                              |
| CA05 | ✅                | `dashboard.trends.spec.ts` (subcategoria na principal, com nome e cor, desde a T22, e no teste novo)                                                                                                             |
| CA06 | ✅                | `dashboard.trends.spec.ts` (teste novo: soma do mês = despesa da visão geral, data futura dentro, transferência fora)                                                                                            |
| CA07 | ✅                | `dashboard.trends.spec.ts` (mês dentro e fora da janela, com e sem contas); `OverviewScreen.spec.tsx` (contas da URL nos links)                                                                                  |
| CA08 | ⚠️ não verificado | `statement-links.spec.ts` (mês, contas e categoria; ida e volta pelo `parseStatementFilters`); `OverviewScreen.spec.tsx` (`href`); o voltar fica para o navegador                                                |
| CA09 | ✅                | `statement-links.spec.ts` e `CategorySpending.spec.tsx` (`tipo=despesa`)                                                                                                                                         |
| CA10 | ✅                | `CategorySpending.spec.tsx` (mês sem despesas, desktop e celular)                                                                                                                                                |
| CA11 | ✅                | `OverviewScreen.spec.tsx` ("nos estados vazios, não mostra os gastos por categoria")                                                                                                                             |
| CA12 | ✅                | `CategorySpending.spec.tsx` (carregando e erro com `refetch`); `OverviewScreen.spec.tsx` (erro com saldo e faixa na tela)                                                                                        |
| CA13 | ⚠️ não verificado | Por construção: a `trends` fica sob `['dashboard']`, invalidada por transações e categorias (`OverviewScreen.spec.tsx`, "lançar uma transação recarrega o gráfico"); a atualização na tela fica para o navegador |
| CA14 | ✅                | `CategorySpending.spec.tsx` (barra com nome acessível; links com categoria, percentual e valor)                                                                                                                  |
| CA15 | ✅                | Validações abaixo                                                                                                                                                                                                |

## Validações

| Data       | Comando             | Resultado                                                                                |
| ---------- | ------------------- | ---------------------------------------------------------------------------------------- |
| 2026-12-13 | `pnpm lint`         | ✅ sem erros                                                                             |
| 2026-12-13 | `pnpm format:check` | ✅                                                                                       |
| 2026-12-13 | `pnpm typecheck`    | ✅ web, api e database                                                                   |
| 2026-12-13 | `pnpm test:cov`     | ✅ shared 398, database 39, web 788 (105 arquivos), api 493 (38 arquivos); nenhuma falha |
| 2026-12-13 | `pnpm build`        | ✅ web e api                                                                             |

## Divergências do design

- `MobileDashboard.dc.html` — botão "Mostrar mais N" depois das 5 primeiras categorias; o artboard só tem as 5, sem acesso às outras (Dúvida 1).
- `Main.dc.html` — enquanto o Sankey (T25) não existe, o widget ocupa a largura da área sozinho (Dúvida 9).
- `MobileDashboard.dc.html` — a seção "Orçamentos" entre a faixa e o widget não existe ainda (não é desta feature); o widget vem logo depois da faixa.

## Como testar

1. `pnpm db:up`, `pnpm db:seed` e `pnpm dev`; entre com o usuário do seed em `http://localhost:3000/entrar`.
2. **Desktop (≥ 768px):** na Visão geral, abaixo da faixa, o widget "Gastos por categoria" mostra o total igual à célula Despesas, "em N categorias", a barra colorida e a lista do maior para o menor, com percentual de uma casa. Compare com o `Main.dc.html` (espaçamentos, tamanhos, cores).
3. Clique numa categoria: abre `/transacoes` filtrado por ela, e o resumo do extrato bate com o valor da linha. Volte pelo navegador: a Visão geral volta como estava.
4. Clique em "Ver tudo →": extrato do mês só com despesas, com total igual ao do widget.
5. Troque o período para outro mês e escolha uma conta no filtro: o widget acompanha, e os links levam o mês e a conta.
6. Escolha um mês sem despesas (ex.: um mês futuro distante, se houver transações): "R$ 0,00" e "Nenhuma despesa em <mês>.".
7. Com a tela aberta, lance uma despesa nova (tecla `N`): o widget se atualiza sem recarregar.
8. **Celular (390px, DevTools):** total ao lado do título, barra com todas as categorias, 5 linhas com percentual inteiro e "Mostrar mais 2"; ao tocar, as outras aparecem e o foco vai para a primeira delas. Sem rolagem horizontal.
9. **Teclado:** Tab percorre "Ver tudo →" e as linhas, com o foco visível.

## Para os guidelines

- Proposta para o `CLAUDE.md` (parágrafo de abertura), na parte da Visão geral: acrescentar "o widget Gastos por categoria abaixo da faixa (despesas do mês por categoria principal, lidas da `/dashboard/trends`, com links para o extrato filtrado)".
- Proposta para o `frontend.md` (seção Dados): "**Widget da Visão geral reaproveita a consulta que já existe** quando os dados já estão nela (ex.: Gastos por categoria lê a `/dashboard/trends`): uma soma, um cache e uma invalidação, e o número não diverge do gráfico. Link para o extrato filtrado sai do `serializeStatementFilters` (`dashboard/utils/statement-links.ts`), nunca de uma string montada à mão."
