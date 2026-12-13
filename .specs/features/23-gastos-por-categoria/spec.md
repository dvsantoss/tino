# Spec — #23 Gastos por categoria

> O quê e por quê. Rotas, consultas, componentes e formato dos dados ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/23
- **Milestone:** M6 · Dashboard
- **Status:** Implementada
- **Design:** `Main.dc.html` (widget "Gastos por categoria", na área de widgets abaixo da faixa de indicadores, ao lado de "Para onde foi o dinheiro": título com "Ver tudo →", total do mês em 28px com "em 7 categorias", barra empilhada de 14px com 2px entre as cores e lista com amostra, nome, percentual com uma casa e valor) e `MobileDashboard.dc.html` (seção "Gastos por categoria" depois de "Orçamentos": total em 18px ao lado do título, sem "Ver tudo", barra de 12px com todas as categorias e lista só com as **5 primeiras**, percentual inteiro). Nenhum artboard mostra estado vazio, carregando, erro nem o resultado do clique.

## Objetivo

A Visão geral passa a mostrar, para o período escolhido, quanto foi gasto em cada categoria: uma barra com as cores das categorias e uma lista do maior para o menor gasto, com percentual e valor. Clicar numa categoria leva ao extrato filtrado por ela, para ver o que compõe o valor.

## Contexto

A T21 montou a casca da Visão geral (período e contas na URL, saldo e faixa de indicadores) e a T22, o gráfico do hero, cujo "Por categoria" mostra a **evolução** das despesas em 12 meses (5 maiores + "Outras"). Falta a **divisão de um só período**, com todas as categorias e o caminho para o extrato. O extrato já aceita período, categoria (que leva junto as subcategorias) e contas na URL. A issue pede as somas no servidor, nunca no cliente.

## Escopo

**Inclui:**

- Widget "Gastos por categoria" no desktop e no celular: título, total de despesas do período, quantidade de categorias, barra empilhada e lista ordenada.
- Clicar numa categoria da lista abre o extrato filtrado por ela (Dúvida 4).
- "Ver tudo →" no desktop, como no artboard (Dúvida 5).
- O widget segue o período e o filtro de contas da Visão geral.
- Estados carregando, erro e vazio do widget.
- A área de widgets abaixo da faixa, onde este é o primeiro a entrar (Dúvida 9).

**Não inclui:**

- Comparação com o período anterior (fora de escopo na issue).
- Receitas por categoria e detalhamento por subcategoria no widget.
- Os demais widgets da área (Sankey, calendário, saldo por conta, últimas transações: T24 a T26) e "Orçamento × realizado".
- Clicar na barra empilhada (Dúvida 10).

## Regras de negócio

| RN   | Resumo                                           | Como a feature atende                                                                                                                                 |
| ---- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                         | Só despesas, contas e categorias do usuário atual; conta de outro usuário no filtro é ignorada, como na T21                                           |
| RN02 | **Transferência não é receita nem despesa**      | Fica fora do total, da barra e da lista                                                                                                               |
| RN03 | **Só despesas**                                  | Receitas não entram no widget                                                                                                                         |
| RN04 | **Agrupa pela categoria principal**              | Despesa em subcategoria soma na categoria dela, com o nome e a cor da principal, como no "Por categoria" da T22 (Dúvida 11)                           |
| RN05 | **O total bate com a célula Despesas**           | O total do widget e a soma da lista são o valor da célula Despesas da faixa no mesmo período e contas, inclusive o lançado com data futura (Dúvida 6) |
| RN06 | **Segue período e contas**                       | Com contas escolhidas, considera só elas; sem filtro, despesas de contas arquivadas entram, como na faixa e no extrato                                |
| RN07 | **Ordem do maior para o menor**                  | A lista e a barra seguem a mesma ordem, do maior valor para o menor; empate, por nome                                                                 |
| RN08 | **Categoria sem despesa no período não aparece** | Nem na barra, nem na lista, nem na contagem "em N categorias"                                                                                         |
| RN09 | **Percentual é a parte do total**                | Valor da categoria ÷ total do período; desktop com uma casa ("38,3%"), celular inteiro ("38%"), como nos artboards (Dúvida 3)                         |
| RN10 | **Dinheiro é centavo inteiro**                   | Somas em centavos; `R$ 1.234,56` só na exibição                                                                                                       |
| RN11 | **Cor da categoria é dado**                      | A barra e a amostra usam a cor gravada na categoria principal                                                                                         |

## Critérios de aceite

Exemplo (artboard, período novembro 2026, todas as contas): despesas de R$ 4.312,40 em 7 categorias: Moradia R$ 1.650,00, Alimentação R$ 1.020,40, Transporte R$ 486,00, Lazer R$ 412,00, Saúde R$ 298,00, Outros R$ 260,00 e Assinaturas R$ 186,00.

| CA   | Dado / Quando / Então                                                                                                                                                                                                                            | Verificação                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| CA01 | Dado o desktop, então vejo o widget "Gastos por categoria" com "Ver tudo →", o total "R$ 4.312,40", "em 7 categorias", a barra empilhada e a lista com amostra, nome, percentual e valor ("Moradia · 38,3% · R$ 1.650,00")                       | teste do componente · manual (artboard)                       |
| CA02 | Dado o celular (390px), então vejo a seção com o total ao lado do título, a barra com todas as categorias e a lista com percentual inteiro ("38%"), sem rolagem horizontal (Dúvida 1)                                                            | teste do componente · manual (mobile)                         |
| CA03 | Dada a barra empilhada, então cada categoria com despesa tem um trecho na cor dela, com largura proporcional ao valor, na mesma ordem da lista                                                                                                   | teste do util · teste do componente                           |
| CA04 | Dada a lista, então ela vem ordenada do maior valor para o menor, com empate decidido pelo nome                                                                                                                                                  | teste do util · teste de rota                                 |
| CA05 | Dada uma despesa numa subcategoria, então ela soma na categoria principal, que aparece com o nome e a cor dela (Dúvida 11)                                                                                                                       | teste de rota                                                 |
| CA06 | Dado o período, então o total do widget vale o mesmo que a célula Despesas da faixa, com transferências e receitas fora e despesas com data futura dentro (Dúvida 6)                                                                             | teste de rota · teste do componente                           |
| CA07 | Dado o seletor de período ou o filtro de contas, quando escolho outro mês ou outras contas, então o widget passa a mostrar só esse mês e essas contas                                                                                            | teste de rota · teste do componente                           |
| CA08 | Dada uma categoria da lista, quando clico (ou toco) nela, então abro o extrato do mesmo mês filtrado por essa categoria, com as subcategorias e as contas do filtro da Visão geral; o voltar do navegador traz a Visão geral de volta (Dúvida 4) | teste do util · teste do componente · manual                  |
| CA09 | Dado "Ver tudo →" no desktop, quando clico, então abro o extrato do mesmo mês e contas, só com despesas (Dúvida 5)                                                                                                                               | teste do util · teste do componente                           |
| CA10 | Dado um período com transações, mas sem despesas, então o widget mostra o total R$ 0,00 e "Nenhuma despesa em novembro.", sem barra e sem lista (Dúvida 7)                                                                                       | teste do componente                                           |
| CA11 | Dado o estado vazio da T21 (sem contas, ou nenhuma transação), então o widget não aparece (Dúvida 7)                                                                                                                                             | teste do componente                                           |
| CA12 | Dado que o widget carrega ou falha, então o espaço dele mostra carregando ou erro (com "Tentar de novo"), sem travar o resto da tela (Dúvida 8)                                                                                                  | teste do componente                                           |
| CA13 | Dada a tela aberta, quando lanço, edito ou excluo uma transação ou edito ou excluo uma categoria, então o widget se atualiza sem recarregar a página                                                                                             | teste do componente · manual                                  |
| CA14 | Dado um leitor de tela, então a barra é uma imagem com nome "Distribuição dos gastos por categoria" e cada item da lista é um link que diz a categoria, o percentual e o valor                                                                   | teste do componente                                           |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa                                                                                                                      | `pnpm lint` · `format:check` · `typecheck` · `test` · `build` |

## Comportamento

- **Fluxo:** abre a Visão geral → o widget mostra as despesas do mês do período, com as contas do filtro → troca o mês ou as contas → o widget acompanha → clica numa categoria → extrato filtrado → volta.
- **Dados de quem:** só despesas, contas e categorias do usuário atual.
- **O que aparece:**
  - **Desktop:** cabeçalho com "Gastos por categoria" (17px) e "Ver tudo →" (13px, Cinza de apoio); total em 28px e "em N categorias" (13px; "em 1 categoria" no singular); barra de 14px com 2px entre os trechos; lista com linhas de 8px de respiro e divisória clara: amostra 8×8, nome, percentual em mono 13px (Cinza de apoio) e valor em mono 13px com 92px alinhado à direita.
  - **Celular:** título e total (18px) na mesma linha; barra de 12px; lista como a do desktop, com percentual inteiro e valor em 88px (Dúvida 1).
  - **Área de widgets (desktop):** fundo de linhas de 1px entre os widgets, como no artboard; enquanto os outros não existem, o widget ocupa a largura (Dúvida 9).
- **Estados do widget:** carregando · erro · vazio do período (Dúvida 7) · sucesso. Ao trocar período ou contas, o conteúdo anterior pode ficar até chegarem os dados novos, como no resto da tela.
- **Mensagens:** "Gastos por categoria", "Ver tudo →", "em N categorias" / "em 1 categoria", "Nenhuma despesa em <mês>.", "Distribuição dos gastos por categoria"; as de carregando e erro ("Não foi possível carregar os gastos por categoria.", "Tentar de novo") ficam no plano.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                               | Bloqueia? | Resposta (quem, quando)           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------------------- |
| 1   | **Lista no celular.** O artboard mostra só as 5 primeiras categorias na lista, mas a barra tem as 7: as duas últimas ficam sem nome nem link. Sugestão: **5 primeiras e um botão "Mostrar mais N"** que abre o resto ali mesmo. Alternativas: seguir o artboard (só 5, sem acesso às outras) ou mostrar todas, como no desktop.                                                      | não       | Sugestão aceita (dev, 2026-12-13) |
| 2   | **Muitas categorias no desktop.** O artboard mostra todas (7, as padrão). Sugestão: **todas, sem agrupar em "Outras"**, porque cada linha é um link para o extrato e "Outras" não teria para onde ir. Alternativa: as N maiores e "Outras", como no gráfico da T22.                                                                                                                  | não       | Sugestão aceita (dev, 2026-12-13) |
| 3   | **Arredondamento do percentual.** Com arredondamento simples a soma pode dar 100,1% (o próprio exemplo do artboard dá). Sugestão: **arredondamento simples, aceitando a diferença**, e uma categoria abaixo de 0,05% mostra "< 0,1%" (no celular, abaixo de 0,5%, "< 1%"). Alternativa: ajustar os percentuais para fechar 100%.                                                     | não       | Sugestão aceita (dev, 2026-12-13) |
| 4   | **O que o clique leva ao extrato?** Sugestão: **o mês do período, a categoria (com as subcategorias, como o filtro do extrato já faz) e as contas do filtro da Visão geral**, para o extrato somar o mesmo valor da linha; é uma navegação comum (o voltar retorna). Alternativa: só categoria e mês, com todas as contas.                                                           | sim       | Sugestão aceita (dev, 2026-12-13) |
| 5   | **"Ver tudo →".** Para onde vai? Sugestão: **extrato do mesmo mês e contas, filtrado em despesas**, para bater com o total do widget. Alternativa: extrato do mês sem filtro de tipo. No celular o artboard não tem o link, e seguimos o artboard.                                                                                                                                   | não       | Sugestão aceita (dev, 2026-12-13) |
| 6   | **Despesa com data futura no mês.** Sugestão: **entra**, como na faixa (Dúvida 7 da T21) e no gráfico (Dúvida 3 da T22), para o total bater com a célula Despesas. Alternativa: só até hoje (o total ficaria diferente da faixa).                                                                                                                                                    | sim       | Sugestão aceita (dev, 2026-12-13) |
| 7   | **Estados vazios.** Sugestão: no estado vazio da T21 (sem contas, ou nenhuma transação) **o widget não aparece**; num mês com transações mas sem despesas, ele aparece com R$ 0,00 e "Nenhuma despesa em novembro.", sem barra nem lista.                                                                                                                                            | não       | Sugestão aceita (dev, 2026-12-13) |
| 8   | **Carregando e erro.** Sugestão: **próprios do widget**, dentro do espaço dele (com "Tentar de novo"), como o gráfico da T22, sem esconder saldo e faixa. Alternativa: entrar na espera da tela toda.                                                                                                                                                                                | não       | Sugestão aceita (dev, 2026-12-13) |
| 9   | **Lugar e largura no desktop.** No artboard o widget divide a linha com "Para onde foi o dinheiro" (T25), que ainda não existe. Sugestão: **criar a área de widgets do artboard e deixar o widget ocupar a largura** enquanto estiver sozinho; quando a T25 entrar, ele vai para o lado sem retrabalho. Alternativa: largura de uma coluna (cerca de 1/3), com espaço vazio ao lado. | não       | Sugestão aceita (dev, 2026-12-13) |
| 10  | **Barra clicável?** Sugestão: **não**: a barra é só desenho (imagem para leitor de tela) e o clique fica na lista, que tem alvo maior e nome. Alternativa: cada trecho da barra também leva ao extrato, com tooltip ao passar o ponteiro.                                                                                                                                            | não       | Sugestão aceita (dev, 2026-12-13) |
| 11  | **Subcategorias.** Sugestão: **somam na categoria principal** (nome e cor dela), como no "Por categoria" da T22, e o clique abre a principal com as subcategorias. Alternativa: subcategoria como linha própria.                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-12-13) |
