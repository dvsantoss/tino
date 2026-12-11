# Spec — #19 Definir orçamento mensal por categoria

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/19
- **Milestone:** M5 · Orçamentos
- **Status:** Aprovada
- **Design:** `Orcamentos.dc.html` (topbar com navegação de mês, "Copiar do mês anterior" e "Editar orçamento"; tabela por categoria com a linha "sem orçamento definido" e o botão "Definir orçamento"), `OrcamentosCopiar.dc.html` (modal de cópia com uma grade de 12 meses) e `MobileOrcamentos.dc.html`. **Não há artboard do formulário de orçamento, da navegação de mês no celular nem do modal de cópia no celular** (Dúvidas 4 e 9). O modal do artboard copia do mês da tela para os seguintes; esta spec o ajusta para copiar **do mês anterior** (Dúvida 10).

## Objetivo

O usuário passa a dizer quanto pode gastar em cada categoria de despesa em cada mês, navega entre os meses e traz os valores do mês anterior para o mês da tela e, se quiser, para os meses seguintes, escolhendo-os num modal. É a base para a T20 comparar o orçado com o gasto.

## Contexto

O banco já tem a tabela de orçamentos (T02), pensada para um orçamento **com vigência**: pelo comentário do schema, um valor vale do mês de início até aparecer um mais novo da mesma categoria, e o seed grava os 6 orçamentos do design só no primeiro mês do histórico. Esta feature troca esse modelo por **meses independentes** (Dúvida 1): cada mês tem os próprios valores, e repetir um orçamento é feito pela cópia. Isso muda o significado da tabela e obriga o seed a gravar os 12 meses.

A T13 já exclui o orçamento junto com a categoria. Não há rota de orçamentos, e a página Orçamentos só mostra a topbar.

O artboard mistura esta feature com outras: o bloco "Livre para gastar", o gráfico de ritmo, as colunas Gasto, Restante, Progresso e 6 meses e a lista "Pede atenção" são da T20 (que também ganhou o "comprometido", as despesas futuras já lançadas); o bloco "Sugestão para dezembro" é da T33.

## Escopo

**Inclui:**

- Definir, alterar e remover o orçamento de cada categoria de despesa num mês.
- Navegação entre meses (anterior e próximo), começando no mês atual.
- "Copiar do mês anterior": leva o orçamento do mês anterior ao da tela para o mês da tela e, se escolhidos, para os meses seguintes, até 12 meses no total, no modal do artboard ajustado, com atalhos, opção de substituir e "Desfazer".
- Tabela por categoria com nome, bolinha de cor, subcategorias como subtítulo e o valor orçado; categorias sem orçamento no fim, com "sem orçamento definido" e a ação "Definir orçamento".
- Total orçado do mês.
- Seed com orçamentos nos 12 meses do histórico, já que os meses passam a ser independentes.
- Estados carregando, vazio e erro.
- As mesmas regras de validação no formulário e na API.

**Não inclui:**

- Gasto, restante, progresso, mini-histórico de 6 meses, "Livre para gastar", gráfico de ritmo, alertas de 90%/100% e "Pede atenção" (T20).
- Comprometido (despesas já lançadas com data futura no mês), os avisos de valores futuros e a dica "já comprometido" no formulário desta feature (T20, issue #20).
- Sugestão de orçamento por IA e o bloco "Sugestão para dezembro" (T33).
- Rollover: sobra ou estouro de um mês não muda o orçamento de outro.
- Escolher outro mês de origem além do anterior; copiar para meses antes do da tela ou para mais de 12 meses.
- Orçamento para categoria de receita ou para subcategoria.
- Orçamento total do mês sem categoria.

## Regras de negócio

| RN   | Resumo                                 | Como a feature atende                                                                                                                               |
| ---- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Orçamento é do usuário**             | Ler, gravar e copiar só alcançam orçamentos e categorias do usuário atual; categoria de outra pessoa responde como inexistente                      |
| RN02 | **Só categoria de despesa, 1º nível**  | Receita e subcategoria não recebem orçamento; a API recusa                                                                                          |
| RN03 | **Um valor por categoria e mês**       | Cada categoria tem no máximo um orçamento em cada mês                                                                                               |
| RN04 | **Valor positivo, em centavos**        | Maior que zero e até o mesmo limite do valor de uma transação; "sem orçamento" é a ausência de valor, não zero                                      |
| RN05 | **Cada mês é independente**            | O valor de um mês não passa para outro; um mês sem valores começa vazio, e alterar ou remover num mês não mexe nos demais                           |
| RN06 | **Copiar leva o mês anterior inteiro** | A origem é sempre o mês anterior ao da tela; cada mês de destino passa a ter exatamente os valores dela, inclusive as categorias sem orçamento nela |
| RN07 | **Mês com orçamento é mantido**        | Na cópia, mês de destino que já tem algum orçamento fica como está, a menos que "Substituir os meses que já têm orçamento" esteja marcado           |
| RN08 | **Desfazer volta ao que era**          | "Desfazer", logo após copiar, devolve cada mês de destino aos valores de antes da cópia                                                             |
| RN09 | **Sem rollover**                       | O que sobrou ou passou num mês não altera o valor de outro                                                                                          |
| RN10 | **Mesmas regras no web e na API**      | O formulário valida antes de enviar e a API valida de novo; a mensagem é a mesma nos dois                                                           |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                                                 | Verificação                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dada a página Orçamentos, quando ela abre, então mostra o mês atual, as categorias de despesa com o valor orçado e o total orçado do mês                                                                                                              | teste de rota · teste do componente · manual        |
| CA02 | Dada uma categoria sem orçamento no mês, quando a lista aparece, então ela fica no fim com "sem orçamento definido", "—" no valor e o botão "Definir orçamento"                                                                                       | teste do componente · manual                        |
| CA03 | Dada uma categoria, quando defino ou altero o valor e salvo, então a tabela e o total mostram o novo valor                                                                                                                                            | teste de rota · teste do componente · manual        |
| CA04 | Dado um valor salvo num mês, quando navego para o mês seguinte ou o anterior, então ele não aparece lá (RN05)                                                                                                                                         | teste de rota                                       |
| CA05 | Dado um orçamento, quando o removo, então a categoria volta para "sem orçamento definido" só naquele mês (RN05)                                                                                                                                       | teste de rota · teste do componente                 |
| CA06 | Dado um valor zero, negativo, vazio ou acima do limite, quando salvo, então o erro aparece no campo e nada é gravado (RN04)                                                                                                                           | teste de rota · teste do componente                 |
| CA07 | Dada uma categoria de receita, uma subcategoria ou uma categoria de outro usuário, quando a API recebe um orçamento para ela, então recusa (RN01, RN02)                                                                                               | teste de rota                                       |
| CA08 | Dados os botões de mês, quando clico em anterior ou próximo, então a tela mostra o mês escolhido e os orçamentos dele                                                                                                                                 | teste do componente · manual                        |
| CA09 | Dado um mês anterior com orçamento, quando clico em "Copiar do mês anterior", então o modal mostra o total e as categorias do mês anterior e uma grade de 12 meses a partir do mês da tela, cada um com o estado ("sem orçamento" ou "já tem · R$ X") | teste do componente · manual                        |
| CA10 | Dados os meses no modal, quando clico em um mês ou nos atalhos "Só este mês", "Próximos 3", "Próximos 6", "Todos" e "Limpar", então a seleção muda e o resumo e o botão "Copiar para N meses" acompanham                                              | teste do componente                                 |
| CA11 | Dados meses selecionados sem orçamento, quando copio, então cada um fica com os mesmos valores do mês anterior ao da tela (RN06)                                                                                                                      | teste de rota · teste do componente · manual        |
| CA12 | Dado um mês selecionado que já tem orçamento, quando copio sem marcar "Substituir", então ele fica como estava; marcando, ele passa a ter os valores do mês anterior (RN07)                                                                           | teste de rota · teste do componente                 |
| CA13 | Dada a seleção em que nenhum mês receberia valores (vazia, ou só meses com orçamento sem "Substituir"), quando olho o botão, então ele fica desabilitado                                                                                              | teste do componente                                 |
| CA14 | Dada a cópia concluída, quando clico em "Desfazer", então os meses de destino voltam aos valores de antes da cópia (RN08)                                                                                                                             | teste de rota · teste do componente                 |
| CA15 | Dado um mês cujo anterior não tem nenhum orçamento, quando o abro, então "Copiar do mês anterior" fica desabilitado                                                                                                                                   | teste do componente                                 |
| CA16 | Dados dois usuários, quando um lê, grava ou copia orçamentos, então nunca vê nem altera os do outro (RN01)                                                                                                                                            | teste de rota                                       |
| CA17 | Dado o seed, quando rodo `pnpm db:seed`, então o usuário de exemplo tem os orçamentos do design em cada um dos 12 meses do histórico                                                                                                                  | teste do seed                                       |
| CA18 | Dada a falha ao carregar, salvar ou copiar, quando acontece, então a tela mostra erro com a mensagem e permite tentar de novo, sem perder o que foi digitado ou selecionado                                                                           | teste do componente · manual                        |
| CA19 | Dados o formulário e o modal de cópia, quando uso só o teclado, então navego, marco os meses, salvo e fecho com Esc, e o foco volta ao botão que abriu                                                                                                | manual                                              |
| CA20 | Dada a tela no celular, quando a abro, então consigo trocar de mês, editar e copiar (Dúvida 9)                                                                                                                                                        | manual                                              |
| CA21 | Dada a tela, quando comparada aos artboards, então espaçamento, tipografia, cores e textos batem, nos pontos que esta feature cobre                                                                                                                   | manual (dev)                                        |
| CA22 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                                                    | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo (definir uma):** "Definir orçamento" na linha → formulário com o foco no valor daquela categoria → salva → a linha sobe para as orçadas e o total atualiza.
- **Fluxo (editar todas):** "Editar orçamento" → formulário com um campo de valor por categoria de despesa, preenchido com os valores do mês → salva tudo de uma vez (Dúvida 4).
- **Fluxo (remover):** no formulário, apagar o valor e salvar tira o orçamento da categoria naquele mês.
- **Fluxo (copiar):** "Copiar do mês anterior" na topbar → modal "Copiar o orçamento de <mês anterior>" (em dezembro, "Copiar o orçamento de novembro"):
  - Faixa com o total e as categorias orçadas do mês ("R$ 4.300,00 · 6 categorias" e as bolinhas com os nomes).
  - "Para quais meses": grade de 6 colunas com 12 caixas, do mês da tela aos 11 seguintes (ano, mês abreviado e estado), e os atalhos "Só este mês", "Próximos 3", "Próximos 6", "Todos" e "Limpar" (contando a partir do mês da tela). O mês da tela começa marcado (Dúvida 11).
  - Estados da caixa: "sem orçamento", "já tem · R$ 4.300" (borda tracejada), "vai receber", "mantém o atual" e "vai substituir".
  - Caixa "Substituir os meses que já têm orçamento", desmarcada de início.
  - Rodapé com o resumo ("3 meses selecionados · 1 já tem e será mantido"), "Cancelar" e "Copiar para N meses", que conta só os meses que de fato vão receber valores.
  - Copiado, o modal mostra "Orçamento copiado para N meses", a lista ("DEZ/26 · JAN/27"), "Você pode ajustar cada mês depois, na tela de Orçamentos.", "Desfazer" e "Concluir".
- **Fluxo (mês):** setas anterior e próximo; o mês aparece como "NOV 2026"; o mês fica na URL (`?mes=2026-11`), para recarregar e compartilhar. Navega para qualquer mês, passado ou futuro, e edita qualquer um. Para começar um mês do zero a partir do anterior, basta abri-lo e copiar.
- **Dados de quem:** tudo do usuário atual.
- **O que aparece:**
  - Topbar: título, seletor de mês, botão de cópia e "Editar orçamento".
  - Tabela: bolinha de cor, nome, subcategorias como subtítulo (como "Mercado, restaurantes, delivery") e valor orçado. Linha final com o total orçado.
  - Ordem: orçadas pelo maior valor, desempate por nome; depois as sem orçamento, em ordem alfabética.
- **Estados da tela:** carregando · nenhuma categoria de despesa (leva a Categorias) · nenhum orçamento no mês (todas as linhas com "Definir orçamento") · erro · sucesso.
- **Mensagens:**
  - Valor vazio ou zero: "Informe um valor maior que zero."
  - Acima do limite: a mesma da transação.
  - Cópia concluída: "Orçamento copiado para N meses".
  - Os textos finais ficam no `plan.md`.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                         | Bloqueia? | Resposta (quem, quando)                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **O orçamento vale só no mês ou daí em diante?** (A) daí em diante, como o schema da T02; (B) cada mês é independente, e a cópia é o jeito de repetir. O B exige migration (o mês de início vira o mês do orçamento) e o seed passa a gravar 12 meses.                                                                         | sim       | **(B) cada mês independente**, com a cópia para vários meses do artboard `OrcamentosCopiar` (dev, 2026-12-10)                                                                                                                         |
| 2   | **Quais categorias recebem orçamento.** Sugestão: **só categoria de despesa de 1º nível**; o gasto dela (T20) soma as subcategorias.                                                                                                                                                                                           | sim       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 3   | **O que a tabela mostra antes da T20.** Sugestão: só Categoria e **Orçado**, mais a linha de total; o resto entra na T20.                                                                                                                                                                                                      | sim       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 4   | **Formulário sem artboard.** Sugestão: "Editar orçamento" abre um `Dialog` com as categorias de despesa (bolinha, nome e campo de valor, vazio = sem orçamento) e salva tudo de uma vez; "Definir orçamento" abre o mesmo diálogo com o foco naquela categoria.                                                                | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 5   | **Remover e o valor zero.** Sugestão: zero não é aceito; apagar o campo remove o orçamento daquele mês.                                                                                                                                                                                                                        | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 6   | **Detalhes da cópia.** Substituída pelo modal do artboard `OrcamentosCopiar`, ajustado para copiar do mês anterior (RN06, RN07, RN08).                                                                                                                                                                                         | não       | Resolvida pelo artboard e pela Dúvida 10 (dev, 2026-12-10)                                                                                                                                                                            |
| 7   | **Limites da navegação e edição.** Sugestão: qualquer mês, passado ou futuro; abre no mês atual ou no da URL.                                                                                                                                                                                                                  | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 8   | **Ordem da lista.** Sugestão: orçadas pelo maior valor, desempate por nome; sem orçamento no fim, em ordem alfabética.                                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 9   | **Mobile.** Sugestão: seletor de mês numa faixa abaixo da topbar; "Editar" abre o formulário em tela cheia (como a Nova transação no celular); o modal de cópia vira tela cheia, com a grade em 3 colunas e a ação de cópia no topo do formulário de edição; categorias sem orçamento no fim da lista com "Definir orçamento". | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 10  | **Sentido da cópia.** O artboard `Orcamentos` diz "Copiar do mês anterior", e o `OrcamentosCopiar` copia do mês da tela para os seguintes.                                                                                                                                                                                     | não       | **Copiar do mês anterior**, no modal novo: a origem é o mês anterior e os destinos são o mês da tela e os 11 seguintes. O dev ajusta o artboard `OrcamentosCopiar` ou a diferença vai para "Divergências do design" (dev, 2026-12-10) |
| 11  | **Seleção inicial do modal.** O protótipo abre com 3 meses marcados. Sugestão: **só o mês da tela marcado**, já que quem clicou em "Copiar do mês anterior" quer pelo menos ele; os atalhos estendem a seleção (o "Só este mês" volta a ela). Alternativa: nenhum marcado.                                                     | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
| 12  | **Até quando dá para desfazer.** Sugestão: "Desfazer" só existe na tela de sucesso do modal; depois de "Concluir" ou de fechar, ajusta-se mês a mês. Alternativa: um aviso com "Desfazer" por alguns segundos depois de fechar.                                                                                                | não       | Sugestão aceita (dev, 2026-12-10)                                                                                                                                                                                                     |
