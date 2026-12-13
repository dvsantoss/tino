# Implementação — #25 Sankey "para onde foi o dinheiro"

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `feat/25-sankey-para-onde-foi-o-dinheiro` (nada commitado)
- **Feito:** T01 a T03 (rota `GET /dashboard/flow`, funções puras dos nós e do layout, widget "Para onde foi o dinheiro" no desktop, numa linha inteira depois do calendário). Quality gate completo verde.
- **Falta:** a verificação visual no desktop (fidelidade ao artboard, rótulos legíveis de 768 a 1440px, contorno dos rótulos) e a atualização ao vivo, que são do dev (CAs marcados ⚠️).
- **Próximo passo:** seguir o roteiro de "Como testar" no navegador e confirmar os ⚠️; depois, commit (`/commit-plan`).

## O que foi implementado

### Banco

- Nada. Sem migration (o índice `[userId, date]` atende) e sem mudança no seed.

### API

- `dashboard.flow.ts`: `getDashboardFlow(userId, { month, accounts })` → `{ month, income, expenses, subcategoryExpenses }`, cada item `{ id, name, color, amount }` em centavos positivos.
  - Um `groupBy` por `categoryId` com `type` em receita e despesa, no mês inteiro (futuros incluídos), e um `findMany` das categorias do usuário. Cada grupo vai para a principal (`parentId ?? id`): receita em `income`; despesa em `expenses` e, pela categoria lançada, em `subcategoryExpenses` (a lançada direto na principal fica como item da principal).
  - Itens zerados fora; ordem do maior para o menor, empate por nome (`localeCompare` `pt-BR`).
  - Contas pelo `resolveOverviewAccounts`: com filtro, só as escolhidas do usuário; sem filtro, todas, inclusive arquivadas.
- `GET /dashboard/flow` autenticada, com `validate({ query: overviewQuerySchema })` e `getFlow` no controller.

### Web

- `services/dashboard.ts`: tipos `FlowItem`, `DashboardFlow` e `getDashboardFlow`. `hooks/useMoneyFlow.ts`: query `['dashboard', 'flow', mês, contas]` com `keepPreviousData` e `enabled` só no desktop.
- `utils/money-flow.ts`: `buildMoneyFlow(flow, detail)` (nós das fontes e dos destinos, "Sobrou" ou "Do saldo", `total` = maior entre receitas e despesas; `null` sem receita nem despesa) e `groupLabel` ("Saúde, outros e assinaturas" / "Outras N categorias"). Até 5 destinos de despesa e 3 fontes; acima disso, os maiores e um grupo.
- `utils/sankey-layout.ts`: `layoutSankey(flow, width)` com as medidas do artboard (meio de 250px, barras de 8px, 20px entre fontes, 10px entre destinos, colunas centralizadas, meio em `width × 330/900`), barras de pelo menos 1px, faixas com `bandPath` (a curva do artboard) e rótulos (fonte em duas linhas a partir de 40px, "Entradas" e o total, destinos "nome · valor" à direita), afastados 16px no mínimo e dentro do desenho. `flowValue` formata em reais inteiros.
- `shared/hooks/useElementWidth.ts`: largura do elemento por `ResizeObserver`, num `useLayoutEffect` (mede antes da pintura); sem observador, fica no valor inicial.
- `globals.css`: utilidade `svg-label-halo` (`paint-order: stroke`, contorno de Papel de 3px).
- `components/SankeyDiagram.tsx`: o SVG (faixas, barras e rótulos) na largura medida, com nome-resumo e a tabela `sr-only` De → Para → Valor.
- `components/MoneyFlow.tsx`: o widget (`basis-full`: linha inteira), com a alternância Categorias/Subcategorias (`aria-pressed`, estado local) e os estados carregando, erro e vazio.
- `OverviewScreen.tsx`: `useMoneyFlow(filters, isDesktop)` e `<MoneyFlow>` como último filho do `OverviewWidgets`, depois do calendário, só no desktop.

## Decisões

| Data       | Decisão                                                                                                                    | Por quê                                                                                                                       | Quem decidiu   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 2026-12-13 | Spec: as 10 sugestões das Dúvidas                                                                                          | Só desktop, até 5 destinos e 3 fontes, "Do saldo", futuros dentro, alternância fora da URL, sem "Contas", reais inteiros etc. | dev            |
| 2026-12-13 | SVG próprio, sem ECharts; ECharts sai das candidatas                                                                       | Layout de 3 colunas fixas é simples; `canvas` sem texto, cores em JS e peso no bundle                                         | plano aprovado |
| 2026-12-13 | Uma resposta com categorias e subcategorias                                                                                | A alternância não faz nova requisição nem precisa de parâmetro                                                                | plano aprovado |
| 2026-12-13 | Largura medida em vez de `viewBox` fixo                                                                                    | O texto fica em 13 e 14px reais em qualquer largura do desktop                                                                | plano aprovado |
| 2026-12-13 | Contorno de Papel nos rótulos                                                                                              | Cinza de apoio sobre as faixas fica entre 3,5 e 4,3:1; com o contorno, a letra fica sobre Papel                               | plano aprovado |
| 2026-12-13 | Sankey numa linha inteira, depois do calendário (`basis-full`, último filho da área)                                       | Pedido do dev depois da implementação                                                                                         | dev            |
| 2026-12-13 | Hover com destaque + cartão e clique para o extrato em todas as partes ("Sobrou" e "Do saldo": receitas e despesas do mês) | Pedido do dev depois da implementação; troca a Dúvida 9                                                                       | dev            |
| 2026-12-13 | SVG passa de `role="img"` a `role="group"`                                                                                 | Os links dentro de uma imagem somem para o leitor de tela                                                                     | implementação  |
| 2026-12-13 | Teto dos rótulos arredondado para baixo (`labelBottom`)                                                                    | O arredondamento a 0,1px podia passar o último rótulo 0,05px do limite                                                        | implementação  |

## Tentado e descartado

- Nada além do registrado no plano (ECharts, `d3-sankey`, receitas na `trends`, agrupar na API).

## Pegadinhas

- **`getByText` normaliza o espaço não separável do nó, não o da busca:** `findByText('Sobrou · R$ 2.538')` não acha; escreva com espaço comum. O `formatBRL` usa NBSP entre "R$" e o número.
- **`style.fill` vence a classe `fill-*`:** nós com cor gravada (categoria, grupo, "Do saldo") vão por `style`; tinta e verde, por classe, sem `style`.
- O `ResizeObserver` avisa logo ao começar a observar; por isso o hook não lê a largura à mão no efeito (o lint de `setState` em efeito reclamaria).

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada                 | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                               |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️ não verificado | `MoneyFlow.spec.tsx` (alternância e os 11 rótulos do exemplo); `OverviewScreen.spec.tsx` (depois de "Gastos por dia"); fidelidade ao artboard no navegador                                              |
| CA02 | ✅                | `money-flow.spec.ts` (exemplo do artboard: 4 categorias, "Saúde, outros e assinaturas" R$ 744,00 e "Sobrou"); `MoneyFlow.spec.tsx` (rótulos)                                                            |
| CA03 | ✅                | `sankey-layout.spec.ts` (escala única, alturas proporcionais, 1px mínimo); `MoneyFlow.spec.tsx` (cor do destino, cinza do grupo, verde, tinta)                                                          |
| CA04 | ✅                | `dashboard.flow.spec.ts` (somas = `income` e `expense` da overview, com e sem filtro, futuro dentro, transferência fora); `money-flow.spec.ts` ("Sobrou")                                               |
| CA05 | ✅                | `dashboard.flow.spec.ts` (receita em subcategoria soma na principal)                                                                                                                                    |
| CA06 | ✅                | `dashboard.flow.spec.ts` (subcategorias e a lançada na principal); `money-flow.spec.ts`; `MoneyFlow.spec.tsx` (troca e volta)                                                                           |
| CA07 | ✅                | `money-flow.spec.ts` ("Do saldo", sem "Sobrou", só despesas); `MoneyFlow.spec.tsx`                                                                                                                      |
| CA08 | ✅                | `dashboard.flow.spec.ts` (contas escolhidas, arquivada sem filtro); `OverviewScreen.spec.tsx` (mês e contas na chamada)                                                                                 |
| CA09 | ✅                | `MoneyFlow.spec.tsx` ("Nenhuma receita ou despesa em novembro.", sem SVG e sem alternância)                                                                                                             |
| CA10 | ✅                | `OverviewScreen.spec.tsx` ("nos estados vazios, não mostra o Sankey")                                                                                                                                   |
| CA11 | ✅                | `MoneyFlow.spec.tsx` (carregando; erro com `refetch`)                                                                                                                                                   |
| CA12 | ⚠️ não verificado | `OverviewScreen.spec.tsx` ("lançar uma transação recarrega o Sankey"); a atualização na tela fica para o navegador                                                                                      |
| CA13 | ✅                | `OverviewScreen.spec.tsx` (celular sem o widget e sem chamar a rota)                                                                                                                                    |
| CA14 | ✅                | `MoneyFlow.spec.tsx` (grupo com o nome-resumo, links com nome, valor e parte das entradas, tabela `sr-only` com 8 linhas, `aria-pressed`)                                                               |
| CA16 | ⚠️ não verificado | `money-flow.spec.ts` (`flowTooltip`); `sankey-layout.spec.ts` (ponto do cartão); `MoneyFlow.spec.tsx` (hover destaca e mostra o cartão, Tab mostra o cartão, meio sem esmaecer); aparência no navegador |
| CA17 | ⚠️ não verificado | `statement-links.spec.ts` (`flowStatementHref`: categorias, receitas, receitas e despesas); `MoneyFlow.spec.tsx` (`href` de cada parte); a navegação e o voltar ficam para o navegador                  |
| CA15 | ✅                | Validações abaixo                                                                                                                                                                                       |

## Validações

| Data       | Comando             | Resultado                                                                                |
| ---------- | ------------------- | ---------------------------------------------------------------------------------------- |
| 2026-12-13 | `pnpm lint`         | ✅ sem erros                                                                             |
| 2026-12-13 | `pnpm format:check` | ✅                                                                                       |
| 2026-12-13 | `pnpm typecheck`    | ✅ web, api e database                                                                   |
| 2026-12-13 | `pnpm test`         | ✅ shared 398, database 39, web 865 (111 arquivos), api 521 (40 arquivos); nenhuma falha |
| 2026-12-13 | `pnpm build`        | ✅ web e api                                                                             |

## Divergências do design

- `Main.dc.html` — o artboard não tem hover nem clique no Sankey; os dois entraram a pedido do dev (cartão como o do calendário da T24, as faixas não destacadas mantêm a cor e só ficam mais claras: 15% em vez de 30% nas coloridas, `ink/5` em vez de `ink/10` nas da esquerda).

- `Main.dc.html` — rótulos do SVG com contorno de Papel de 3px atrás das letras (`svg-label-halo`), pelo contraste do Cinza de apoio sobre as faixas.
- `Main.dc.html` — sem a opção "Contas" (fora de escopo na issue; Dúvida 6).
- `Main.dc.html` — o grupo segue a ordem dos valores ("Saúde, outros e assinaturas"); o artboard escreve "Saúde, assinaturas e outros".
- `Main.dc.html` — o SVG é desenhado na largura real do widget, não num `viewBox` fixo de 900px: em telas menores que o artboard, as colunas se aproximam e o texto mantém o tamanho.
- `Main.dc.html` — o Sankey fica numa linha inteira, depois de "Gastos por categoria" e do calendário, em vez de 2/3 da primeira linha (pedido do dev). "Orçamento × realizado" ainda não existe.
- `MobileDashboard.dc.html` — sem o widget, como no artboard (Dúvida 1).

## Como testar

1. `pnpm db:up`, `pnpm db:seed` e `pnpm dev`; entre com o usuário do seed em `http://localhost:3000/entrar`.
2. **Desktop (1440px):** na Visão geral, abaixo da faixa, "Gastos por categoria" e "Gastos por dia" dividem a primeira linha, e "Para onde foi o dinheiro" ocupa a linha inteira logo abaixo. Fontes de receita à esquerda, "Entradas" com o total, destinos à direita com as cores das categorias, o grupo em cinza e "Sobrou" em verde. Compare com o `Main.dc.html`.
3. Confira que "Entradas" é igual à célula Receitas, que "Sobrou" é Receitas − Despesas (arredondado ao real) e que os destinos somam a célula Despesas.
4. Clique em "Subcategorias": as subcategorias do seed aparecem como destinos (com a cor do pai); "Categorias" volta.
5. Troque o período e escolha uma conta no filtro: o diagrama acompanha e mantém a opção escolhida.
6. Num mês em que as despesas passam das receitas (ou filtrando uma conta só de despesas), aparece "Do saldo" em cinza à esquerda e some "Sobrou".
7. Reduza a janela de 1440 até 768px: os rótulos continuam em 13–14px, sem sobrepor "Entradas"; o contorno das letras não deve parecer borrado.
8. Com a tela aberta, lance uma receita ou despesa (tecla `N`): o diagrama muda sem recarregar.
9. Passe o cursor sobre uma faixa, uma barra e um rótulo: a faixa fica em destaque, as outras ficam mais claras (com a mesma cor) e o cartão mostra "nome · R$ X,XX · N% das entradas"; sobre o meio, "Entradas · R$ X,XX". Com Tab, o cartão acompanha o foco (Categorias e Subcategorias vêm antes).
10. Clique numa categoria, no grupo cinza, em "Entradas" e em "Sobrou": o extrato abre no mês e nas contas da tela, filtrado como na spec (CA17), e o voltar traz a Visão geral.
11. **Celular (390px, DevTools):** o widget não aparece e nada mais muda.

## Para os guidelines

- `frontend.md` já atualizado: Sankey em SVG próprio, ECharts fora das candidatas, `useElementWidth` e `svg-label-halo`.
- Proposta para o `CLAUDE.md` (parágrafo de abertura), junto das rotas: "`GET /dashboard/flow?month=` (receitas e despesas do mês por categoria principal e despesas por subcategoria)" e, nas telas, "o Sankey Para onde foi o dinheiro na Visão geral, só no desktop (fontes de receita → entradas → categorias ou subcategorias e o que sobrou)".
