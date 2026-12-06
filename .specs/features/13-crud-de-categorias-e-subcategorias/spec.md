# Spec — #13 CRUD de categorias e subcategorias

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/13
- **Milestone:** M2 · Categorias
- **Status:** Aprovada
- **Design:** `Categorias.dc.html` (lista com abas Despesas/Receitas, subcategorias abertas sob a categoria selecionada e painel de detalhe à direita). **Não há artboard do formulário de categoria, da confirmação de exclusão nem da versão mobile** (Dúvidas 1, 11 e 12).

## Objetivo

O usuário passa a organizar os próprios gastos e ganhos: cria, renomeia, recolore e exclui categorias e subcategorias, e vê em cada uma quantos lançamentos tem e quanto somou no mês.

## Contexto

O banco já tem a tabela de categorias (com categoria-pai, tipo e cor), e a T12 entrega o conjunto padrão de cada usuário (7 de despesa, 2 de receita) sem nenhuma marca especial. A API não tem rota de categorias, e a página Categorias só mostra a topbar.

Três pontos deixados para esta feature pelas anteriores:

- **Nomes repetidos** (T12): a regra de unicidade é daqui.
- **Remover uma categoria padrão** (T12): não há tratamento especial; vale a regra de qualquer categoria.
- **Aba, diálogo e formulário** (T03/T09): o `Dialog` já existe em `shared`; o componente de abas entra nesta feature.

As categorias são usadas pelas transações (T14) e pelos orçamentos (M5). Hoje só as transações do seed existem para testar a regra de exclusão.

## Escopo

**Inclui:**

- Criar categoria com nome, tipo (despesa ou receita) e cor da paleta.
- Criar subcategoria dentro de uma categoria, com um nível só.
- Renomear e trocar a cor de categoria e de subcategoria.
- Excluir categoria ou subcategoria; havendo transações, escolher para qual categoria movê-las (Dúvida 5).
- Na página Categorias: abas Despesas e Receitas com contagem, lista com colunas Categoria, Lanç. e total do mês, subcategorias sob a categoria selecionada, botões "Nova categoria" e "+ subcategoria".
- Quantidade de lançamentos e total do mês em cada categoria e subcategoria (Dúvidas 2 e 3).
- Estados vazio, carregando e erro da lista.
- As mesmas regras de validação no formulário e na API.

**Não inclui:**

- Regras automáticas de categorização: botão "Regras automáticas" e bloco "Regras de categorização" do artboard (T29).
- Resto do painel de detalhe do artboard: variação e participação nos gastos, gráfico dos últimos 12 meses, barras de subcategorias, "Onde mais gastou" e "Ver transações" (T46, issue #51, Dúvida 1).
- Trocar o tipo de uma categoria depois de criada (Dúvida 6).
- Mover subcategoria para outra categoria ou promovê-la a categoria (Dúvida 7).
- Ordem manual, arquivamento de categoria e comparação com o mês anterior.
- Orçamento por categoria (M5); a regra de exclusão com orçamento está na Dúvida 8.

## Regras de negócio

| RN   | Resumo                                      | Como a feature atende                                                                                                                     |
| ---- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Categoria é do usuário**                  | Listar, criar, editar e excluir só alcançam categorias do usuário atual; id de outra pessoa responde como inexistente                     |
| RN02 | **Dois níveis, no máximo**                  | Uma subcategoria só pode ter como pai uma categoria que não tem pai; subcategoria não recebe subcategoria                                 |
| RN03 | **Subcategoria tem o tipo do pai**          | O tipo da subcategoria é sempre o da categoria-pai; o formulário dela não pergunta o tipo                                                 |
| RN04 | **Cor vem da paleta**                       | Só aceita cores de `CATEGORY_COLORS`; a subcategoria usa a cor da categoria-pai (Dúvida 4)                                                |
| RN05 | **Nome não se repete**                      | Dentro do mesmo usuário, tipo e pai, não há dois nomes iguais, ignorando maiúsculas e espaços nas pontas (Dúvida 9)                       |
| RN06 | **Padrão é categoria comum**                | As categorias da T12 podem ser renomeadas, recoloridas e excluídas como qualquer outra                                                    |
| RN07 | **Excluir não perde transação**             | Categoria com transações só é excluída depois de escolher o destino; todas as transações vão para ele e nenhuma fica sem categoria        |
| RN08 | **Destino é do mesmo tipo**                 | O destino é outra categoria ou subcategoria do mesmo tipo, nunca a que está sendo excluída nem uma subcategoria dela                      |
| RN09 | **Excluir categoria leva as subcategorias** | Ao excluir uma categoria com subcategorias, as subcategorias também são excluídas, e as transações de todas vão para o destino (Dúvida 5) |
| RN10 | **Categoria soma as subcategorias**         | Lançamentos e total da categoria incluem os das subcategorias, como no design (Alimentação: 19 = 6 + 5 + 8)                               |
| RN11 | **"Mês" é o mês atual**                     | Total e quantidade valem do dia 1 até o último dia do mês corrente em `America/Sao_Paulo` (Dúvida 2)                                      |
| RN12 | **Mesmas regras no web e na API**           | O formulário valida antes de enviar e a API valida de novo; a mensagem é a mesma nos dois                                                 |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                       | Verificação                                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dada a página Categorias, quando clico em "Nova categoria", preencho nome, tipo e cor e salvo, então o formulário fecha e a categoria aparece na aba do tipo dela           | teste de rota · teste do componente · manual        |
| CA02 | Dada uma categoria, quando clico em "+ subcategoria" e salvo um nome, então ela aparece sob a categoria, com o tipo e a cor do pai                                          | teste de rota · teste do componente · manual        |
| CA03 | Dada uma subcategoria, quando tento criar outra dentro dela (por qualquer caminho), então a API recusa (RN02)                                                               | teste de rota                                       |
| CA04 | Dada uma categoria ou subcategoria, quando renomeio e salvo, então a lista mostra o novo nome                                                                               | teste de rota · teste do componente                 |
| CA05 | Dada uma categoria, quando troco a cor, então a lista mostra a nova cor e as subcategorias passam a ter a mesma                                                             | teste de rota · teste do componente · manual        |
| CA06 | Dado um nome já usado no mesmo tipo e nível, quando salvo, então o erro aparece no campo nome e nada é gravado (RN05)                                                       | teste de rota · teste do componente                 |
| CA07 | Dada uma categoria sem transações, quando excluo e confirmo, então ela some da lista junto com as subcategorias dela                                                        | teste de rota · teste do componente                 |
| CA08 | Dada uma categoria com transações, quando clico em excluir, então o diálogo pede o destino e só habilita a confirmação depois de escolher um                                | teste do componente · manual                        |
| CA09 | Dado o destino escolhido, quando confirmo, então todas as transações da categoria e das subcategorias passam para o destino, e a categoria e as subcategorias são excluídas | teste de rota                                       |
| CA10 | Dada a lista de destinos, quando abro o seletor, então só aparecem categorias do mesmo tipo e nunca a excluída nem as subcategorias dela (RN08)                             | teste do componente · teste de rota                 |
| CA11 | Dada uma categoria padrão da T12, quando a edito ou excluo, então valem as mesmas regras das demais (RN06)                                                                  | teste de rota                                       |
| CA12 | Dadas categorias com lançamentos, quando abro a página, então cada linha mostra a quantidade e o total do mês, e a categoria soma as subcategorias (RN10, RN11)             | teste de rota · teste do componente                 |
| CA13 | Dadas as abas, quando alterno entre Despesas e Receitas, então a lista muda e cada aba mostra a contagem de categorias do tipo                                              | teste do componente · manual                        |
| CA14 | Dada uma aba sem categorias, quando ela abre, então aparece o estado vazio com a ação de criar                                                                              | teste do componente · manual                        |
| CA15 | Dados dois usuários, quando um lista, edita ou exclui, então nunca vê nem altera as categorias do outro, nem usa categoria do outro como pai ou destino (RN01)              | teste de rota                                       |
| CA16 | Dada a falha ao carregar ou salvar, quando acontece, então a tela mostra erro com a mensagem e permite tentar de novo, sem perder o que foi digitado                        | teste do componente · manual                        |
| CA17 | Dado o formulário aberto, quando uso só o teclado, então abro, navego, salvo e fecho com Esc, e o foco volta ao botão que abriu                                             | manual                                              |
| CA18 | Dada a tela, quando comparada ao artboard, então espaçamento, tipografia, cores e textos batem, nos pontos que o artboard cobre                                             | manual (dev)                                        |
| CA19 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                          | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo (criar):** "Nova categoria" → diálogo com nome, tipo e cor → salva → fecha e a lista atualiza. Em "+ subcategoria" o diálogo pede só o nome.
- **Fluxo (editar):** o botão Editar da categoria selecionada abre o mesmo diálogo, com nome e cor (tipo fixo, Dúvida 6). A subcategoria só tem nome.
- **Fluxo (excluir):** sem transações, o diálogo só confirma. Com transações, mostra quantas são e pede o destino antes de habilitar "Excluir". A mensagem avisa que as subcategorias também serão excluídas.
- **Dados de quem:** tudo do usuário atual. Não existe categoria global.
- **O que aparece:**
  - Abas **Despesas · N** e **Receitas · N** (N = categorias de primeiro nível do tipo).
  - Linhas com bolinha de cor, nome, **Lanç.** e o total do mês corrente (o cabeçalho da coluna mostra o nome do mês, como "Novembro" no design).
  - Ordem: maior total do mês primeiro; empate, ordem alfabética (Dúvida 10).
  - A categoria selecionada abre as subcategorias e o botão "+ subcategoria"; a primeira da lista começa selecionada.
  - Painel à direita, versão enxuta: bolinha, nome e mês, total do mês, Editar e Excluir (Dúvida 1).
- **Estados da tela:** carregando · vazio por aba · erro · sucesso.
- **Mensagens:**
  - Nome repetido: "Já existe uma categoria com esse nome."
  - Nome vazio: "Informe o nome da categoria."
  - Subcategoria dentro de subcategoria: "Subcategorias não podem ter subcategorias."
  - Exclusão sem destino: "Escolha para onde mover as transações."
  - Aviso de exclusão: "As N transações serão movidas para <destino>. As subcategorias também serão excluídas."
  - Os textos finais ficam no `plan.md`.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                              | Bloqueia? | Resposta (quem, quando)                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------- |
| 1   | **O que fica do painel de detalhe.** A issue deixa os gráficos de fora, mas o painel do artboard traz também total, variação "vs outubro", "Ver transações" e as listas. Sugestão: só bolinha, nome, total do mês, **Editar** e **Excluir**; sem gráfico, variação, "Onde mais gastou", regras nem "Ver transações" (a tela de transações ainda não filtra por categoria). Sem a seleção, quem edita e exclui?                      | sim       | Painel enxuto agora; o restante documentado na issue #51 (dev, 2026-11-30) |
| 2   | **"Lanç." é do mês ou de sempre?** O artboard põe "Lanç." ao lado da coluna "Novembro". Sugestão: **do mês**, igual ao total; a contagem total só aparece no aviso de exclusão.                                                                                                                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-11-30)                                          |
| 3   | **O que entra no total.** Sugestão: transações do tipo da categoria, de qualquer conta, dentro do mês; transferências não têm categoria e ficam de fora. O valor sai positivo, "R$ 1.020,40", sem sinal, como no design.                                                                                                                                                                                                            | não       | Sugestão aceita (dev, 2026-11-30)                                          |
| 4   | **Cor da subcategoria.** O banco exige uma cor e o artboard não mostra bolinha nas subcategorias. Sugestão: ela **herda a do pai** (grava a cor do pai e acompanha quando o pai muda). Alternativa: cor própria escolhida no formulário.                                                                                                                                                                                            | sim       | Sugestão aceita (dev, 2026-11-30)                                          |
| 5   | **Excluir categoria com subcategorias.** Sugestão: exclui tudo junto; as transações do pai e das subcategorias vão para **um único destino** (RN09). Alternativas: recusar enquanto houver subcategorias, ou perguntar um destino por subcategoria.                                                                                                                                                                                 | sim       | Sugestão aceita (dev, 2026-11-30)                                          |
| 6   | **Trocar o tipo depois de criada.** A issue só fala em renomear e trocar a cor. Sugestão: **tipo fixo**; mudar o tipo de quem tem transações bagunçaria o histórico. Para trocar, cria-se outra e move-se pela exclusão.                                                                                                                                                                                                            | não       | Sugestão aceita (dev, 2026-11-30)                                          |
| 7   | **Reorganizar a hierarquia.** "Organizar" na história de usuário pode incluir mover subcategoria para outro pai. Sugestão: **fora**, com a exclusão com destino como o jeito de mover transações.                                                                                                                                                                                                                                   | não       | Sugestão aceita (dev, 2026-11-30)                                          |
| 8   | **Excluir categoria com orçamento.** A tabela de orçamentos aponta para a categoria, mas a tela é do M5. Sugestão: o orçamento da categoria excluída é **excluído junto**, sem pedir nada. Alternativa: recusar até o orçamento ser removido.                                                                                                                                                                                       | sim       | Sugestão aceita (dev, 2026-11-30)                                          |
| 9   | **Nome repetido.** A T12 deixou a regra para esta feature. Sugestão: mesmo usuário, tipo e pai, **sem diferenciar maiúsculas e espaços nas pontas**; uma categoria de despesa e uma de receita podem ter o mesmo nome, e subcategorias de pais diferentes também. Como o banco não tem índice único, a checagem fica na API (corrida entre duas chamadas simultâneas é aceita) ou ganha um índice na migration, a decidir no plano. | não       | Sugestão aceita (dev, 2026-11-30)                                          |
| 10  | **Ordem da lista.** O artboard ordena por total do mês, do maior para o menor. Sugestão: manter, desempatando por nome (categorias sem lançamentos ficam no fim, em ordem alfabética). Alternativa: ordem alfabética fixa, que não pula de lugar quando entra um lançamento.                                                                                                                                                        | não       | Maior valor no topo, menor embaixo (dev, 2026-11-30)                       |
| 11  | **Formulário e exclusão sem artboard.** Sugestão: usar o `Dialog` e os campos da T09, com seletor de cor mostrando as bolinhas da paleta `CATEGORY_COLORS` (uma opção marcada) e um `Select` para o destino da exclusão. Se preferir, você desenha no canvas antes do plano.                                                                                                                                                        | não       | Sugestão aceita (dev, 2026-11-30)                                          |
| 12  | **Mobile.** Não há artboard mobile de Categorias. Sugestão: a lista ocupa a largura toda e o painel de detalhe vira o próprio cabeçalho da categoria selecionada abaixo da lista (ou some, já que só tem Editar/Excluir); as ações continuam acessíveis. Se preferir, você desenha antes do plano.                                                                                                                                  | não       | Sugestão aceita (dev, 2026-11-30)                                          |
| 13  | **Primeira categoria selecionada e o que acontece depois da exclusão.** Sugestão: ao abrir, a primeira da aba fica selecionada; ao excluir a selecionada, a seleção vai para a primeira da lista; ao criar, a nova fica selecionada.                                                                                                                                                                                                | não       | Sugestão aceita (dev, 2026-11-30)                                          |
