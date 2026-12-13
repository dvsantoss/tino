# Spec — #51 Painel de detalhe da categoria

> O quê e por quê. Rotas, consultas, componentes e formato da resposta ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/51
- **Milestone:** Futuro (T46)
- **Status:** Aprovada
- **Design:** `Categorias.dc.html`, coluna direita (painel de detalhe). **Não há artboard mobile do painel** (Dúvida 12) nem do painel de uma subcategoria (Dúvida 9).

## Objetivo

Ao selecionar uma categoria, o usuário vê como ela se comporta ao longo do tempo e onde mais gasta nela: variação contra o mês anterior, peso nos gastos do mês, os últimos 12 meses com média e orçamento, as subcategorias e os maiores destinos.

## Contexto

A T13 entregou a página Categorias com um painel **enxuto**: bolinha, nome, mês, total do mês, Editar e Excluir. O resto do painel do artboard ficou para esta issue.

As dependências que a issue listava já existem:

- **Orçamento por categoria** (T19/T20): um valor por mês, só em categoria de despesa de primeiro nível.
- **Extrato com filtro por categoria** (T15/T16): a URL de Transações aceita a categoria, e filtrar pela categoria já inclui as subcategorias.
- **Histórico de categoria** (T17): o detalhe da transação já mostra 6 meses da categoria em barras, com média.

A exceção é a **T29 (regras de categorização)**, que não existe e fica para depois, por decisão do dev.

## Escopo

**Inclui:**

- Linha de variação e participação sob o total: "↑ 12,8% vs outubro · 23,7% dos seus gastos".
- Gráfico "Últimos 12 meses" (a categoria soma as subcategorias), com o mês atual destacado, a média e, quando houver, a linha tracejada do orçamento do mês.
- Bloco "Subcategorias": valor do mês de cada uma e barra proporcional ao total da categoria.
- Bloco "Onde mais gastou": maiores destinos do mês pela descrição, com quantidade e valor.
- Botão "Ver transações": abre o extrato do mês filtrado pela categoria.
- Detalhes ao passar o mouse (ou tocar, no celular) em cada mês do gráfico, na linha de variação, em cada subcategoria e em cada destino (RN13, Dúvida 13).
- Estados carregando, vazio e erro das partes novas do painel.

**Não inclui:**

- Bloco "Regras de categorização", botão "+ Nova regra" e botão "Regras automáticas" da topbar (T29, issue #29). Quando a T29 existir, ela acrescenta o bloco a este painel.
- Navegar para outros meses no painel: tudo é do mês atual (RN02).
- Criar, editar e excluir categorias (T13); os botões Editar e Excluir continuam como estão.
- Mudar a lista da esquerda.
- Agrupar descrições parecidas por semelhança ("Mercado X" e "Mercado Y" como um destino só) ou por regra (T29).

## Regras de negócio

| RN   | Resumo                                      | Como a feature atende                                                                                                                                                 |
| ---- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                    | Tudo no painel sai só das transações, categorias e orçamentos do usuário atual; id de categoria de outra pessoa responde como inexistente                             |
| RN02 | **"Mês" é o mês atual, inteiro**            | Como na T13: do dia 1 ao último dia do mês corrente em `America/Sao_Paulo`, incluindo lançamentos com data futura dentro do mês (Dúvida 1)                            |
| RN03 | **Categoria soma as subcategorias**         | Total, variação, participação, gráfico e "Onde mais gastou" da categoria incluem as subcategorias (mesma regra da T13)                                                |
| RN04 | **Só o tipo da categoria**                  | Entram as transações do tipo da categoria; transferências ficam de fora de tudo                                                                                       |
| RN05 | **Variação é contra o mês anterior**        | `(mês atual − mês anterior) ÷ mês anterior`, com uma casa decimal; sem lançamento no mês anterior, a variação não aparece (Dúvida 2)                                  |
| RN06 | **Participação é no total do tipo**         | Total da categoria ÷ total de todas as categorias do mesmo tipo no mês: despesa sobre "seus gastos", receita sobre "suas receitas" (Dúvida 3)                         |
| RN07 | **12 meses terminam no atual**              | O gráfico mostra os 11 meses anteriores e o atual; mês sem lançamento é uma barra vazia, não some                                                                     |
| RN08 | **Média dos 12 meses**                      | Média simples dos 12 meses do gráfico, incluindo o atual e os meses vazios, como no artboard (Dúvida 4)                                                               |
| RN09 | **Orçamento é o do mês atual**              | A linha e o texto "orçamento R$ X" usam o orçamento da categoria no mês atual; sem orçamento nesse mês, nenhum dos dois aparece (Dúvida 5)                            |
| RN10 | **Barra da subcategoria é parte do todo**   | Largura = valor da subcategoria ÷ total da categoria no mês, então as barras somam no máximo 100% (Dúvida 6)                                                          |
| RN11 | **Destino é a descrição**                   | "Onde mais gastou" agrupa as transações do mês pela descrição, sem diferenciar maiúsculas, acentos e espaços sobrando; ordena pelo valor (Dúvida 7)                   |
| RN12 | **"Ver transações" mostra o mesmo recorte** | O extrato abre no mês atual, filtrado pela categoria (com as subcategorias), para bater com o total do painel                                                         |
| RN13 | **Hover detalha, não esconde**              | O que aparece no hover é complemento: o leitor de tela recebe as mesmas informações em texto, e nada que só existe no hover é necessário para usar a tela (Dúvida 13) |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                                              | Verificação                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dada uma categoria com lançamentos neste mês e no anterior, quando a seleciono, então vejo a variação com seta, porcentagem e o nome do mês anterior ("↑ 12,8% vs outubro") (RN05)                                                                 | teste de rota · teste do componente                 |
| CA02 | Dada uma categoria sem lançamento no mês anterior, quando a seleciono, então a variação não aparece e só a participação fica na linha                                                                                                              | teste do componente                                 |
| CA03 | Dada uma categoria de despesa, quando a seleciono, então vejo quanto ela representa dos gastos do mês ("23,7% dos seus gastos"); numa de receita, "das suas receitas" (RN06)                                                                       | teste de rota · teste do componente                 |
| CA04 | Dada uma categoria, quando a seleciono, então o gráfico mostra 12 barras, do mês de 11 meses atrás ao atual, com o atual na cor da categoria e o rótulo do mês em destaque (RN07)                                                                  | teste de rota · teste do componente                 |
| CA05 | Dada uma categoria com subcategorias, quando vejo o gráfico, então cada mês soma a categoria e as subcategorias, e a média ao lado do título é a média dos 12 meses (RN03, RN08)                                                                   | teste de rota · teste unitário                      |
| CA06 | Dada uma categoria de despesa com orçamento no mês atual, quando vejo o gráfico, então aparecem a linha tracejada na altura do orçamento e "orçamento R$ X" ao lado da média; sem orçamento, nenhum dos dois (RN09)                                | teste de rota · teste do componente                 |
| CA07 | Dada uma categoria com subcategorias, quando a seleciono, então o bloco "Subcategorias" lista cada uma com o valor do mês e a barra proporcional ao total (RN10)                                                                                   | teste de rota · teste do componente                 |
| CA08 | Dadas transações do mês com a mesma descrição escrita de formas diferentes ("Mercado", "mercado ", "Mércado"), quando vejo "Onde mais gastou", então elas aparecem como um destino só, com a quantidade e a soma (RN11)                            | teste de rota · teste unitário                      |
| CA09 | Dados vários destinos no mês, quando vejo "Onde mais gastou", então aparecem os de maior valor primeiro, no máximo 5 (Dúvida 8)                                                                                                                    | teste de rota · teste do componente                 |
| CA10 | Dada uma categoria selecionada, quando clico em "Ver transações", então o extrato abre no mês atual filtrado por ela, e a soma do extrato bate com o total do painel (RN12)                                                                        | teste do componente · manual                        |
| CA11 | Dada uma categoria sem nenhum lançamento no mês, quando a seleciono, então o total é R$ 0,00, a linha de variação e participação some e "Onde mais gastou" mostra o estado vazio                                                                   | teste do componente                                 |
| CA12 | Dada a seleção de outra categoria, quando os dados do painel ainda carregam, então o cabeçalho (nome, total, botões) aparece na hora e as partes novas mostram o carregando; se falhar, mostram o erro com "Tentar de novo"                        | teste do componente · manual                        |
| CA13 | Dados dois usuários, quando um pede o detalhe de uma categoria do outro, então recebe "não encontrada", e o detalhe nunca soma transações nem orçamentos do outro (RN01)                                                                           | teste de rota                                       |
| CA14 | Dada uma transferência no mês, quando vejo o painel de qualquer categoria, então ela não entra em total, variação, participação, gráfico nem "Onde mais gastou" (RN04)                                                                             | teste de rota                                       |
| CA15 | Dada uma subcategoria selecionada, quando vejo o painel, então ele segue a Dúvida 9                                                                                                                                                                | teste do componente · teste de rota                 |
| CA16 | Dada a tela em largura de celular, quando seleciono uma categoria, então o painel completo fica legível e utilizável, sem rolagem lateral (Dúvida 12)                                                                                              | manual (dev)                                        |
| CA17 | Dado o painel, quando comparado ao artboard, então espaçamento, tipografia, cores e textos batem, nos pontos que o artboard cobre                                                                                                                  | manual (dev)                                        |
| CA18 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                                                 | `pnpm lint` · `format:check` · `typecheck` · `test` |
| CA19 | Dado o painel com dados, quando passo o mouse (ou toco) num mês do gráfico, na linha de variação, numa subcategoria ou num destino, então aparece o cartão com os detalhes da Dúvida 13 e o item em foco se destaca; ao sair, o cartão some (RN13) | teste do componente · teste unitário · manual       |

## Comportamento

- **Fluxo:** o usuário seleciona uma categoria ou subcategoria na lista → o cabeçalho do painel aparece com os dados que a lista já tem → o resto carrega e preenche os blocos. "Ver transações" leva a `/transacoes` filtrado; Editar e Excluir funcionam como na T13.
- **Dados de quem:** tudo do usuário atual.
- **O que aparece**, de cima para baixo, como no artboard:
  1. **Cabeçalho:** bolinha, "NOME · MÊS", total do mês; abaixo, "↑ 12,8% vs outubro · 23,7% dos seus gastos". À direita, os botões **Editar**, **Ver transações** e **Excluir** (Dúvida 10).
  2. **Últimos 12 meses:** à direita do título, "média R$ X · orçamento R$ Y". Barras dos meses anteriores hachuradas em cinza; a do mês atual cheia, na cor da categoria. Rótulo do mês abaixo de cada barra ("dez", "jan"…), o atual em tinta. Linha tracejada do orçamento por cima das barras. O valor de cada mês é lido pelo leitor de tela.
  3. **Subcategorias** e **Onde mais gastou**, lado a lado (empilhados quando não cabem):
     - Subcategorias: nome, valor do mês e barra na cor da categoria, do maior para o menor valor (Dúvida 6).
     - Onde mais gastou: descrição, "· N compras" e valor, do maior para o menor (Dúvidas 7 e 8).
  4. **Hover** (mouse, ou toque no celular), num cartão como o dos outros gráficos do app (Dúvida 13):
     - **Mês do gráfico:** "nov 2026", total, "6 lançamentos", "8,4% acima da média" (ou "abaixo", ou "na média"); no mês atual com orçamento, também "113,4% do orçamento". As outras barras ficam esmaecidas.
     - **Linha de variação:** total do mês anterior ("outubro: R$ 904,50") e o total do tipo no mês ("seus gastos em novembro: R$ 4.305,00").
     - **Subcategoria:** "60,0% de Alimentação · 6 lançamentos".
     - **Destino:** "R$ 124,65 por compra · última em 28 nov".
- **Estados da tela:**
  - **Carregando:** cabeçalho com nome e total na hora (vêm da lista); a linha de variação, o gráfico e os blocos com um aviso de carregando.
  - **Vazio:** mês sem lançamentos → sem linha de variação/participação e "Nenhum lançamento em <mês>." em "Onde mais gastou"; 12 meses vazios → barras zeradas e sem média; categoria sem subcategorias → bloco "Subcategorias" não aparece (Dúvida 11).
  - **Erro:** mensagem e "Tentar de novo" no lugar das partes novas; cabeçalho e botões continuam funcionando.
- **Mensagens:**
  - Variação: "↑ 12,8% vs outubro" / "↓ 4,1% vs outubro" (cor na Dúvida 2).
  - Participação: "23,7% dos seus gastos" / "40,0% das suas receitas".
  - Quantidade: "1 compra" / "4 compras" em despesa; "1 lançamento" / "3 lançamentos" em receita (Dúvida 7).
  - Vazio: "Nenhum lançamento em novembro."
  - Erro: "Não foi possível carregar os detalhes da categoria." + "Tentar de novo".
  - Os textos finais ficam no `plan.md`.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Bloqueia? | Resposta (quem, quando)                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------- |
| 1   | **Mês inteiro ou até hoje.** A T13 soma o mês inteiro, com lançamentos de data futura (Orçamentos chama isso de "comprometido"). Comparar o mês atual inteiro com o anterior inteiro é simples, mas no começo do mês a variação vem muito negativa. Sugestão: **mês inteiro**, igual ao total já exibido, para os números do painel baterem entre si e com a lista. Alternativa: comparar até o mesmo dia do mês anterior.                                                                                                                                        | sim       | Sugestão aceita (dev, 2026-12-13)                                                |
| 2   | **Variação: quando some e qual cor.** Sugestão: sem lançamento no mês anterior a variação some (não há base para porcentagem); variação de 0,0% mostra "= 0,0% vs outubro". Cor: o artboard pinta a linha toda de ferrugem (`#B4411A`) num aumento de despesa. Sugestão: **aumento de despesa e queda de receita em ferrugem; queda de despesa e aumento de receita em verde (`text-positive`)**; a participação acompanha a cor da linha, como no artboard. Alternativa: tudo em cinza, sem julgamento.                                                          | sim       | Sugestão aceita (dev, 2026-12-13)                                                |
| 3   | **Participação em categoria de receita.** O artboard só mostra despesa ("dos seus gastos"). Sugestão: receita mostra "das suas receitas", calculada sobre as receitas do mês. Alternativa: não mostrar participação em receita.                                                                                                                                                                                                                                                                                                                                   | não       | Sugestão aceita (dev, 2026-12-13)                                                |
| 4   | **Média com ou sem o mês atual.** O artboard faz a média dos 12 meses, incluindo o atual (R$ 922,95 = soma ÷ 12). O detalhe da transação (T17) usa só os meses anteriores. Sugestão: **seguir o artboard** (12 meses, com os vazios contando zero), sem desenhar linha de média no gráfico, só o texto, como no artboard. Alternativa: só os 11 anteriores, como na T17.                                                                                                                                                                                          | não       | Sugestão aceita (dev, 2026-12-13)                                                |
| 5   | **Orçamento no gráfico.** O orçamento existe por mês, e só em despesa de primeiro nível. Sugestão: uma **linha só, com o orçamento do mês atual**, como no artboard; sem orçamento no mês atual, nem linha nem texto, mesmo que meses passados tenham. A escala do gráfico vai até o maior entre as barras e o orçamento, para a linha nunca sair da área. Alternativa: marcar o orçamento de cada mês na própria barra.                                                                                                                                          | sim       | Sugestão aceita (dev, 2026-12-13)                                                |
| 6   | **Subcategorias: o que é lançado direto na categoria-pai.** Uma transação pode estar em "Alimentação" sem subcategoria, e aí as barras não somam 100%. Sugestão: mostrar uma linha **"Sem subcategoria"** no fim, só quando houver valor. Também sugiro listar as subcategorias com R$ 0,00 no mês (barra vazia), para o bloco mostrar todas. Alternativa: só as que tiveram lançamento.                                                                                                                                                                          | sim       | Sugestão aceita (dev, 2026-12-13)                                                |
| 7   | **Como agrupar "Onde mais gastou".** A issue pede para decidir como agrupar descrições parecidas. Sugestão: mesma descrição **ignorando maiúsculas, acentos e espaços sobrando** ("Mercado", "mercado ", "Mércado" juntos); o nome exibido é o da transação mais recente do grupo. Sem semelhança por pedaço de texto: "Mercado X" e "Mercado Y" ficam separados (a T29 resolve isso com regras). A contagem usa sempre "compra(s)" em despesa e "lançamento(s)" em receita, em vez de "visitas"/"pedidos" do artboard, que dependeriam de saber o tipo de lugar. | sim       | Sugestão aceita (dev, 2026-12-13)                                                |
| 8   | **Quantos destinos.** O artboard mostra 4, numa ordem que não é por valor. Sugestão: **até 5, do maior para o menor valor**; empate pela quantidade e depois pelo nome. Alternativa: 4, como no artboard.                                                                                                                                                                                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-12-13)                                                |
| 9   | **Painel de uma subcategoria.** Hoje a subcategoria também pode ser selecionada e abre o painel. Sugestão: o mesmo painel, só com os dados dela: total, variação, participação (sobre o total do tipo), 12 meses e "Onde mais gastou"; **sem** o bloco "Subcategorias" e **sem** orçamento (orçamento só existe na categoria-pai). "Ver transações" filtra só a subcategoria.                                                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-12-13)                                                |
| 10  | **Botões do cabeçalho.** O artboard tem Editar e Ver transações; a T13 acrescentou Excluir. Sugestão: **Editar · Ver transações · Excluir**, nessa ordem, com Excluir por último por ser destrutivo.                                                                                                                                                                                                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-12-13)                                                |
| 11  | **Categoria sem subcategorias.** Sugestão: o bloco "Subcategorias" some e "Onde mais gastou" ocupa a largura toda. Alternativa: mostrar o bloco com "Sem subcategorias" e um atalho "+ subcategoria".                                                                                                                                                                                                                                                                                                                                                             | não       | Sugestão aceita (dev, 2026-12-13)                                                |
| 12  | **Mobile.** Não há artboard mobile do painel; hoje ele fica abaixo da lista. Sugestão: manter abaixo da lista, com os blocos empilhados (cabeçalho, gráfico, Subcategorias, Onde mais gastou), o total no tamanho menor que a T13 já usa no celular e os rótulos dos meses só com a inicial quando faltar espaço. Se preferir, você desenha antes do plano.                                                                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-12-13)                                                |
| 13  | **O que mostrar no hover.** O dev pediu informações ao passar o mouse, além do artboard (que só tem o `title` com o valor do mês). Proposta: as do item 4 de "O que aparece", calculadas com os mesmos dados do painel, sem consulta a mais. No celular, um toque mostra o cartão e tocar fora esconde.                                                                                                                                                                                                                                                           | não       | Pedido do dev (2026-12-13); conteúdo proposto aqui, confirmado junto com o plano |
