# Plano — #25 Sankey "para onde foi o dinheiro"

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/25-sankey-para-onde-foi-o-dinheiro`

## Abordagem

- **Rota nova `GET /dashboard/flow?month=&accounts=`, com as somas no servidor.** Nenhuma resposta existente serve: a `trends` só tem as despesas por categoria **principal** e não tem receitas por categoria. A rota usa a mesma query (`overviewQuerySchema`) e o mesmo `resolveOverviewAccounts` da Visão geral, então o filtro de contas e as contas arquivadas se comportam como na faixa, na T23 e na T24 (RN06).
- **Uma resposta só, com as duas visões dos destinos.** A API devolve as receitas por categoria principal, as despesas por categoria principal e as despesas por subcategoria (a despesa lançada direto na principal entra como um item com o nome da principal). A alternância Categorias/Subcategorias troca a lista usada no web, sem nova requisição e sem parâmetro na API (Dúvida 5: a escolha não vai para a URL).
- **O web faz a conta de exibição** em funções puras de `domains/dashboard/utils`, como o percentual da T23 e os tons da T24: ordenar, agrupar as menores (Dúvida 2), criar "Sobrou" ou "Do saldo" (Dúvida 3), calcular as posições e montar os `path` das faixas. A API entrega só os totais; o que é desenho fica no cliente.
- **Sem biblioteca de gráficos: SVG próprio, desenhado como no artboard.** O artboard já desenha o Sankey com `<path>` de curvas cúbicas, e o layout de três colunas fixas (fontes → Entradas → destinos) é simples: cada coluna é uma pilha de barras, e cada faixa liga um trecho da pilha da esquerda a um trecho da da direita. O ECharts desenharia num `canvas` (sem texto no DOM para os testes), pediria as cores como string no JS (esbarra na regra "hex só no `globals.css`"), somaria centenas de KB e não sabe desenhar o nó do meio e os rótulos como no artboard sem muita configuração. O `d3-sankey` resolveria grafos arbitrários, o que não temos. Com isso, **o ECharts sai da lista de candidatas** do `frontend.md`: nenhum gráfico do dashboard precisou dele.
- **Largura medida, não escalada.** Com `viewBox` fixo de 900px, o SVG encolhido numa tela de 1024px deixaria os rótulos em ~9px. O widget mede a própria largura (`ResizeObserver`) e o layout é calculado nela: as colunas ficam nas mesmas proporções do artboard e o texto continua com 13 e 14px de verdade.
- **Mesmo padrão de cache e espera da T23/T24.** A query `['dashboard', 'flow', mês, contas]` fica sob `['dashboard']`, que lançar, editar e excluir transação e mexer em categorias e contas já invalida (CA12). O widget recebe o resultado da query por prop e tem carregando e erro próprios. A query só roda no desktop (`enabled`), porque no celular o widget não existe (Dúvida 1).
- **Descartado:** acrescentar receitas e subcategorias na `trends` (a resposta de 12 meses cresceria para um dado de um mês só); calcular no web a partir do extrato (a issue proíbe somar no cliente, e o extrato é paginado); agrupar as menores na API (é regra de desenho, que muda com a alternância e com o espaço).

## O que já existe e será reaproveitado

- **API:** `overviewQuerySchema`, `resolveOverviewAccounts` (sem filtro, `null`, para as arquivadas entrarem), `authenticate`, `validate`; `toDbDate`, `monthKeyToDate`, `monthEnd`, `today` de `@repo/shared`; o padrão de `groupBy` por `categoryId` + `findMany` das categorias da `trends` (`expensesByCategory`); `startTestServer` e `sessionCookie` nos testes de rota.
- **Web:** `useOverviewFilters`, `DASHBOARD_QUERY_KEY` e a invalidação de `['dashboard']`; `OverviewWidgets`; o padrão de seção, carregando, erro e "Tentar de novo" do `CategorySpending`; a tabela `sr-only` do `TrendTable` (modelo do resumo para leitor de tela); `formatBRL` (com `withCents: false`), `formatDate` (`month` = "novembro") e `CATEGORY_COLORS.other` (o cinza do grupo e de "Do saldo", que já é uma cor de categoria da paleta) de `@repo/shared`; `Money`, `Button`; `useMediaQuery` (já chamado na `OverviewScreen`).

## Mudanças por camada

### Banco

Nada. Sem migration: o índice `[userId, date]` de `Transaction` atende a consulta do mês. O seed já tem receitas em Salário e Freelas, despesas em todas as categorias padrão e 4 subcategorias, o que mostra as duas visões.

### API

Módulo `dashboard`, rota **autenticada** `GET /dashboard/flow`, query `overviewQuerySchema` (`month` obrigatório `YYYY-MM`, `accounts` opcional separado por vírgula; inválido → 400 com as mensagens já existentes).

`dashboard.flow.ts`:

```ts
export type FlowItem = { id: string; name: string; color: string; amount: number }; // amount em centavos, positivo

export type DashboardFlow = {
  month: MonthKey;
  income: FlowItem[]; // receitas por categoria principal
  expenses: FlowItem[]; // despesas por categoria principal
  subcategoryExpenses: FlowItem[]; // despesas por subcategoria; lançada direto na principal = item da principal
};

export async function getDashboardFlow(userId, { month, accounts }): Promise<DashboardFlow>;
```

- **Somas:** um `prisma.transaction.groupBy({ by: ['categoryId'], where: { userId, type: { in: ['INCOME', 'EXPENSE'] }, accountId?, date: mês inteiro }, _sum: { amount } })` e um `prisma.category.findMany({ where: { userId } })`. Transferência fica fora pelo `type` (RN02). Cada grupo vai para a categoria principal (`parentId ?? id`) em `income` ou `expenses`, conforme o tipo da categoria, e, nas despesas, também para `subcategoryExpenses` pela categoria lançada. Valores com sinal invertido nas despesas (positivos), itens zerados fora (RN08).
- **Mês inteiro, com futuros:** o filtro de data é do dia 1 ao último dia do mês, sem cortar em hoje (Dúvida 4), como o `monthlyFlows`; por isso as somas batem com as células Receitas e Despesas (RN03). Não precisa de `today` na resposta.
- **Ordem:** a API devolve na ordem do maior para o menor, empate por nome (`localeCompare` `pt-BR`), para o contrato já ser estável; o web reordena de qualquer forma ao agrupar.
- **Dados do usuário:** todo `where` leva `userId`; conta de outro usuário no filtro cai fora no `resolveOverviewAccounts` (RN01).
- `dashboard.controller.ts`: `getFlow`, igual ao `getDaily`. `dashboard.routes.ts`: a rota com `authenticate` e `validate({ query: overviewQuerySchema })` (o `route-coverage.spec.ts` confere o `authenticate`).

### Web

**Service e hook:**

- `services/dashboard.ts`: tipos `FlowItem` e `DashboardFlow` (os mesmos da API) e `getDashboardFlow({ month, accountIds })`, como o `getDashboardDaily`.
- `hooks/useMoneyFlow.ts`: `useQuery({ queryKey: [...DASHBOARD_QUERY_KEY, 'flow', month, accountIds], placeholderData: keepPreviousData, enabled })`, com `enabled = isDesktop`.

**Montagem dos nós** (`utils/money-flow.ts`):

```ts
type FlowDetail = 'categories' | 'subcategories';
type FlowNodeKind = 'category' | 'group' | 'leftover' | 'from-balance';
type FlowNode = {
  id: string;
  kind: FlowNodeKind;
  label: string;
  amount: number;
  color: string | null;
}; // color null = token (ink ou positive)

type MoneyFlow = {
  sources: FlowNode[]; // receitas (e "Do saldo")
  destinations: FlowNode[]; // despesas, grupo e "Sobrou"
  total: number; // a coluna do meio: max(receitas, despesas)
  income: number;
  expense: number;
};

function buildMoneyFlow(flow: DashboardFlow, detail: FlowDetail): MoneyFlow | null; // null = sem receita e sem despesa
function groupSmallest(items, { max, keep }): FlowNode[]; // Dúvida 2
function groupLabel(names: string[]): string; // "Saúde, outros e assinaturas" / "Outras 5 categorias"
```

- **Destinos (Dúvida 2):** os itens de `expenses` ou `subcategoryExpenses` (pela alternância), do maior para o menor (empate por nome); até 5, todos; com 6 ou mais, os 4 maiores e um grupo cinza com o resto. Depois, "Sobrou" (`receitas − despesas`) quando positivo, em `positive`.
- **Fontes (Dúvida 2):** os itens de `income`; até 3, todos; com 4 ou mais, os 2 maiores e "Outras receitas". Fontes são desenhadas em tinta, como no artboard. Quando despesas > receitas, "Do saldo" (`despesas − receitas`), em cinza, no fim (Dúvida 3).
- **Nome do grupo:** até 3 nomes, a primeira com maiúscula e as outras em minúscula, juntadas com vírgula e "e" ("Saúde, outros e assinaturas", na ordem do maior para o menor; o artboard escreve "Saúde, assinaturas e outros" com a ordem dos dados de exemplo dele); acima de 3, "Outras N categorias" ("Outras N subcategorias" na outra visão).
- **Só receitas:** destinos = só "Sobrou". **Só despesas:** fontes = só "Do saldo" (Dúvida 7).

**Desenho** (`utils/sankey-layout.ts`), sobre a largura medida:

```ts
type SankeyBar = { x: number; y: number; height: number };
type SankeyBand = { path: string; nodeId: string };
type SankeyLabel = { x: number; y: number; lines: string[]; anchor: 'start' | 'end' };

type SankeyLayout = {
  width: number;
  height: number;
  sourceBars: (SankeyBar & { node: FlowNode })[];
  middleBar: SankeyBar;
  destinationBars: (SankeyBar & { node: FlowNode })[];
  leftBands: SankeyBand[]; // fonte → meio
  rightBands: SankeyBand[]; // meio → destino
  labels: SankeyLabel[];
};

function layoutSankey(flow: MoneyFlow, width: number): SankeyLayout;
function bandPath(x0, top0, bottom0, x1, top1, bottom1): string; // a curva do artboard
```

- **Medidas do artboard** (900×300): coluna do meio com 250px de altura; barras de 8px; espaço de 20px entre fontes e de 10px entre destinos; a altura do SVG é a maior das três colunas, e cada coluna é centralizada nela (no exemplo, 300px, com o meio em y=25 e as fontes em y=15, como no artboard). Na horizontal, as fontes ficam em x=0, o meio em `width × 330/900` e os destinos em `width − 8`.
- **Escala (RN09):** `250 ÷ total` para as três colunas; cada barra tem pelo menos 1px, para um valor pequeno não sumir.
- **Faixas:** a da esquerda sai do trecho da fonte e chega ao trecho correspondente da pilha do meio, empilhadas na ordem das fontes; a da direita sai da pilha do meio, na ordem dos destinos, e chega ao destino. A curva é a do artboard: duas cúbicas com controles no meio do caminho (`C xm y0, xm y1, x1 y1`).
- **Rótulos:** fonte em duas linhas (nome em tinta 14px, valor em cinza 13px) quando a barra tem 40px ou mais, senão "nome · valor" numa linha; "Entradas" e o total em duas linhas ao lado da barra do meio; destino "nome · valor" 13px, alinhado à direita, 24px antes da barra. Valores em reais inteiros (`formatBRL(…, { withCents: false })`, Dúvida 8). **Sem sobreposição:** se dois rótulos de destino (ou de fonte) ficarem a menos de 16px um do outro, o de baixo desce, e a pilha volta para cima se passar do fim; o rótulo pode se afastar alguns pixels do centro da barra fina.

**Componentes:**

- `components/MoneyFlow.tsx` — o widget. Props: `query: UseQueryResult<DashboardFlow>`, `month`. Estado local `detail` (`'categories'`), sem URL (Dúvida 5).
  - **Moldura:** a `section` do artboard, `basis-full min-w-0 bg-paper px-8 py-6 gap-4.5` (linha inteira, pedido do dev depois da aprovação), com `<h2>` "Para onde foi o dinheiro" (`type-section-title`) e, à direita, a alternância.
  - **Alternância:** `role="group"` com `aria-label="Detalhe dos destinos"` e dois `<button aria-pressed>`: o selecionado em 13px tinta, com `border-b border-ink`; o outro em `type-label` (mono 11px maiúsculo, `text-muted`), como no artboard; `focus-ring` nos dois; sem "Contas" (Dúvida 6).
  - **Estados:** carregando → "Carregando para onde foi o dinheiro…" (`role="status"`); erro → "Não foi possível carregar para onde foi o dinheiro." e "Tentar de novo" (`role="alert"`, chama o `refetch`); vazio → "Nenhuma receita ou despesa em novembro." (13px, `text-muted`); o título fica em todos, e a alternância só aparece com diagrama.
- `components/SankeyDiagram.tsx` — o desenho. Mede a largura do contêiner com `useElementWidth` (900 até medir) e chama `layoutSankey`. `<svg role="img" aria-label="Fluxo de novembro: R$ 6.850 de entradas divididos entre 6 destinos" width="100%" height={layout.height} viewBox="0 0 {width} {height}">`, na ordem do artboard:
  - faixas da esquerda: `fill-ink/10`; faixas da direita: a cor do destino por `style={{ fill }}` com `fill-opacity="0.3"` (categoria e grupo) ou `fill-positive/30` ("Sobrou");
  - barras: fontes e meio em `fill-ink`; destinos na cor deles (`style`) ou `fill-positive`; "Do saldo" em cinza (`CATEGORY_COLORS.other` por `style`);
  - rótulos: `<text>` com `font-sans`, `fill-ink` 14/13px e `fill-muted` nos valores.
  - Logo depois, `<table className="sr-only">` com caption "Para onde foi o dinheiro em novembro" e as linhas Origem → Destino → Valor (fontes → Entradas, Entradas → destinos), com `Money` em centavos (Dúvida 10).
- `shared/hooks/useElementWidth.ts` — `ResizeObserver` sobre um `ref`, devolvendo a largura arredondada; sem `ResizeObserver` (jsdom), fica no valor inicial.

**Contraste:** os rótulos ficam por cima das faixas, que são cores a 10% (esquerda) e 30% (direita) sobre Papel. Tinta passa em todas (10,4:1 ou mais), mas o Cinza de apoio não: 4,34:1 sobre `ink/10` (o valor da fonte e o total de Entradas) e de 3,5 a 4,0:1 sobre as faixas coloridas. Solução: **todo `<text>` do diagrama leva um contorno de Papel atrás das letras** (`paint-order: stroke`, `stroke-paper`, 3px, numa utilidade `svg-label-halo` do `globals.css`), então cada letra fica sobre Papel e vale o par Cinza de apoio sobre Papel, que já está no `theme.spec.ts`. O cinza do artboard é mantido; o contorno é a divergência, registrada no `implementation.md`.

**Integração** (`OverviewScreen.tsx`): `const flow = useMoneyFlow(filters, isDesktop)` ao lado do `useDailySpending`, e `{isDesktop && <MoneyFlow query={flow} month={overview.month} />}` como **último** filho do `OverviewWidgets`, depois do `SpendingCalendar`, numa linha inteira (CA01, CA13; pedido do dev depois da aprovação). Some com os outros no estado vazio da T21 (CA10). No celular, nada muda.

**Documentação:** `frontend.md` (a frase do ECharts passa a dizer que o Sankey também é SVG próprio e que o ECharts deixou de ser candidato; o `useElementWidth` entra como o jeito de desenhar SVG com texto em tamanho real) e o parágrafo de abertura do `CLAUDE.md` (rota `GET /dashboard/flow` e o widget), propostos ao dev no fechamento.

> **Mudança depois da aprovação (dev, 2026-12-13):** hover com destaque + cartão e clique para o extrato em todas as partes. `FlowNode` ganha `categoryIds`, `SankeyBand` ganha `anchor` (ponto do cartão), `SankeyLabel` ganha `side` e `node`, `flowTooltip` monta o texto do cartão e `flowStatementHref` (`statement-links.ts`) monta o link; o SVG vira `role="group"` com um link por parte (o rótulo entra no Tab; faixa e barra são alvos extras do ponteiro).

## Arquivos

| Ação    | Arquivo                                                                        | Motivo                                                            |
| ------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| criar   | `apps/api/src/modules/dashboard/dashboard.flow.ts` (+ `.spec.ts`)              | Receitas e despesas do mês por categoria e por subcategoria       |
| alterar | `apps/api/src/modules/dashboard/dashboard.controller.ts`                       | `getFlow`                                                         |
| alterar | `apps/api/src/modules/dashboard/dashboard.routes.ts` (+ `.spec.ts`)            | Rota autenticada `GET /dashboard/flow`                            |
| alterar | `apps/web/src/domains/dashboard/services/dashboard.ts`                         | Tipos e chamada da rota                                           |
| criar   | `apps/web/src/domains/dashboard/hooks/useMoneyFlow.ts`                         | Query com cache sob `['dashboard']`, só no desktop                |
| criar   | `apps/web/src/domains/dashboard/utils/money-flow.ts` (+ `.spec.ts`)            | Nós: ordem, grupo, "Sobrou", "Do saldo", alternância              |
| criar   | `apps/web/src/domains/dashboard/utils/sankey-layout.ts` (+ `.spec.ts`)         | Posições, faixas e rótulos sem sobreposição                       |
| criar   | `apps/web/src/shared/hooks/useElementWidth.ts` (+ `.spec.ts`)                  | Largura do contêiner para o SVG                                   |
| criar   | `apps/web/src/domains/dashboard/components/SankeyDiagram.tsx`                  | O desenho e a tabela para leitor de tela                          |
| criar   | `apps/web/src/domains/dashboard/components/MoneyFlow.tsx` (+ `.spec.tsx`)      | O widget, com alternância e estados                               |
| alterar | `apps/web/src/domains/dashboard/components/OverviewScreen.tsx` (+ `.spec.tsx`) | Monta o widget na última linha da área, só no desktop             |
| alterar | `apps/web/src/shared/styles/globals.css`                                       | Utilidade `svg-label-halo` (contorno de Papel nos rótulos do SVG) |
| alterar | `.specs/guidelines/frontend.md`                                                | Sankey em SVG próprio; ECharts fora das candidatas                |

## Testes

- **`dashboard.flow.spec.ts`** (banco de teste): receitas por categoria principal, receita em subcategoria somando na principal (CA05); despesas por principal e por subcategoria, com a lançada direto na principal como item dela (CA06); a soma de `income` e de `expenses` é igual a `income` e `expense` da `getDashboardOverview` no mesmo mês e contas, com transferência fora e lançamento futuro dentro (CA04); com filtro, só as contas escolhidas; sem filtro, conta arquivada entra (CA08); dados de outro usuário não entram; categoria sem valor não aparece; ordem do maior para o menor, empate por nome.
- **`dashboard.routes.spec.ts`:** `GET /dashboard/flow` sem sessão → 401; `month` inválido → 400; com sessão → 200 com `month`, `income`, `expenses` e `subcategoryExpenses`.
- **`money-flow.spec.ts`:** o exemplo do artboard (2 fontes; Moradia, Alimentação, Transporte, Lazer, "Saúde, outros e assinaturas" R$ 744,00 e "Sobrou" R$ 2.537,60) (CA02); 5 categorias sem grupo; 9 categorias com "Outras 5 categorias"; 4 fontes com "Outras receitas"; despesas > receitas com "Do saldo" e sem "Sobrou" (CA07); só receitas; só despesas; nada → `null`; a alternância usa as subcategorias com nome próprio e "Outras N subcategorias"; empate por nome; `groupLabel` com 2, 3 e 4 nomes.
- **`sankey-layout.spec.ts`:** o exemplo nas medidas do artboard (900px: altura 300, meio em y=25 com 250px, fontes em y=15, destinos de 0 a 300) (CA03); a soma das alturas de cada coluna é 250 (sem contar o mínimo de 1px); a largura muda a posição x do meio e dos destinos, não as alturas; barra mínima de 1px; `bandPath` com os pontos esperados; rótulo de fonte em duas linhas ou numa só pela altura; rótulos de destino a 16px ou mais um do outro e dentro do SVG; valores em reais inteiros.
- **`useElementWidth.spec.ts`:** devolve o valor inicial sem `ResizeObserver` e a largura arredondada quando o observador avisa (com um `ResizeObserver` falso).
- **`MoneyFlow.spec.tsx`** (jsdom, query falsa): título, alternância com "Categorias" `aria-pressed`, sem "Contas"; rótulos do exemplo no SVG ("Salário", "R$ 5.800", "Entradas", "Moradia · R$ 1.650", "Sobrou · R$ 2.538") (CA01); trocar para "Subcategorias" mostra os destinos por subcategoria e volta (CA06); faixas com a cor de cada destino (CA03); nome da imagem e tabela `sr-only` (CA14); vazio com a mensagem e sem SVG (CA09); carregando; erro com "Tentar de novo" chamando o `refetch` (CA11).
- **`OverviewScreen.spec.tsx`:** o widget aparece no desktop depois do calendário, some no celular (sem chamar a rota) e nos estados vazios da T21 (CA10, CA13).
- **Só manual:** a aparência fiel ao artboard em 1440px, os rótulos legíveis e sem sobrepor em larguras de 768 a 1440px, os dois widgets dividindo a linha, e a atualização depois de lançar uma transação (CA12, além da invalidação que já existe).

## Riscos e rollback

| Risco                                                              | Mitigação                                                                                                                    |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Totais do Sankey divergirem das células Receitas e Despesas        | Teste que compara as somas da `flow` com a `overview` no mesmo mês e contas                                                  |
| Rótulos sobrepostos com barras finas                               | Agrupamento (Dúvida 2), afastamento mínimo de 16px no layout e teste disso                                                   |
| Rótulo longo de destino encostar em "Entradas" em telas de ~768px  | Medir a largura e conferir manualmente de 768 a 1440px; se encostar, o rótulo do meio sobe para o topo da barra (registrado) |
| SVG piscar com a largura inicial (900) antes da medida             | O `useElementWidth` mede no `useLayoutEffect`, antes da pintura                                                              |
| Subcategorias com a mesma cor do pai (seed) parecerem uma faixa só | As faixas têm 10px de espaço entre os destinos e cada uma tem rótulo; aceito na Dúvida 5                                     |
| Contorno de Papel engrossar o texto ou parecer borrado             | 3px e só atrás das letras (`paint-order`); conferir manual em 1440px; se incomodar, o valor vai para tinta, sem contorno     |

Rollback: rota nova e aditiva, sem migration e sem mudança nas rotas existentes. Reverter os commits basta.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa (SVG próprio, sem ECharts)
- [ ] Mudança de contrato de API — não precisa (rota nova, autenticada; nenhuma existente muda)
- [ ] Mudança em autenticação ou sessão — não precisa
