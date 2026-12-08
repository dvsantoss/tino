# Spec — #17 Painel de detalhe: editar e excluir

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/17
- **Milestone:** M3 · Transações
- **Status:** Implementada
- **Design:** `Transacoes.dc.html` (painel "Detalhes da transação" à direita da lista, com a linha aberta destacada). **Não há artboard do detalhe no celular, do painel em edição, da confirmação de exclusão nem do painel de uma transferência** (Dúvidas 1, 2, 6 e 7).

## Objetivo

O usuário abre uma transação do extrato para corrigir o que lançou errado (valor, data, descrição, conta, categoria, tipo), escrever uma nota ou excluí-la, e vê no mesmo lugar como a categoria dela andou nos últimos 6 meses.

## Contexto

A T15 entregou o extrato agrupado por dia e a T16, a busca e os filtros. A linha ainda não tem ação: a T15 deixou combinado que a T17 põe o clique (Dúvida 7 da T15). Hoje uma transação lançada errado não tem conserto pela tela.

O que já existe e esta feature aproveita:

- O formulário de Nova transação da T14, com as mesmas regras de campo: valor maior que zero, descrição opcional (vazia vira o nome da categoria), qualquer data válida, categoria obrigatória e do mesmo tipo, conta ativa.
- O campo de nota, que o banco já tem e a busca da T16 já procura, mas que nenhuma tela mostra ou grava.
- Os saldos de Contas, os totais de Categorias, o patrimônio e o resumo do extrato, que já são recalculados a partir das transações.

Criar, editar e excluir transferência é a T18; dividir transação, anexar comprovante e tags estão fora de escopo; parcelas e fatura de cartão são a T27.

## Escopo

**Inclui:**

- Clique (e teclado) na linha do extrato abre o detalhe: painel à direita no desktop, como no artboard; tela cheia no celular (Dúvida 1).
- Linha aberta destacada na lista, como no artboard.
- Editar tipo, valor, descrição, data, conta e categoria, e salvar (Dúvidas 2 e 3).
- Adicionar, mudar ou apagar a nota (Dúvida 4).
- Excluir com confirmação (Dúvida 6).
- Histórico da categoria nos 6 meses até o mês da transação, com a frase de comparação com a média (Dúvida 5).
- Depois de salvar ou excluir, extrato, resumo, saldos de Contas, totais de Categorias e patrimônio refletem a mudança sem recarregar.
- A transação aberta na URL: recarregar ou compartilhar o link reabre o mesmo detalhe (Dúvida 8).

**Não inclui:**

- Dividir transação e anexar comprovante (fora de escopo na issue): os botões "Dividir" e "Anexar comprovante" não aparecem.
- Tags: a linha "Tags" e o "+ tag" do artboard não aparecem (tags não existem).
- A linha "Parcela 1 de 2 · total… · próxima na fatura…" e o "· fatura dez" ao lado da conta (T27).
- Editar ou excluir transferência (T18); ver Dúvida 7.
- Editar ou excluir várias de uma vez (as caixas de seleção do artboard continuam fora, como na T15).
- Desfazer depois de excluir.

## Regras de negócio

| RN   | Resumo                                         | Como a feature atende                                                                                                                                 |
| ---- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                       | Só abre, edita e exclui transação do usuário atual; id de outro usuário (na URL ou na chamada) responde como inexistente, sem mostrar nada (Dúvida 8) |
| RN02 | **Mesmas regras do lançamento**                | Editar valida tipo, valor, descrição, data, conta e categoria com as regras da T14, no formulário e na API                                            |
| RN03 | **O sinal vem do tipo**                        | O valor é digitado positivo; trocar de despesa para receita (ou o contrário) troca o sinal gravado e pede uma categoria do novo tipo (Dúvida 3)       |
| RN04 | **Conta arquivada não recebe lançamento novo** | A transação que já está numa conta arquivada pode ficar nela; mover para outra só para conta ativa (Dúvida 9)                                         |
| RN05 | **Excluir é definitivo**                       | Só exclui depois da confirmação; some do extrato e de todos os saldos e totais                                                                        |
| RN06 | **Histórico pela categoria principal**         | O histórico soma a categoria principal com as subcategorias dela, mês a mês, no tipo da transação (Dúvida 5)                                          |
| RN07 | **Dinheiro e datas**                           | Valores em centavos até a exibição; data `YYYY-MM-DD`, sem hora nem fuso; "mês atual" pelo dia de hoje em `America/Sao_Paulo`                         |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                           | Verificação                                           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| CA01 | Dado o extrato no desktop, quando clico numa receita ou despesa, então abre o painel à direita com data, conta, descrição, valor, categoria, nota e histórico, e a linha fica destacada                         | teste do componente · manual                          |
| CA02 | Dado o extrato no celular, quando toco numa transação, então o detalhe abre em tela cheia, com o mesmo conteúdo e um jeito de voltar à lista (Dúvida 1)                                                         | teste do componente · manual                          |
| CA03 | Dado o detalhe aberto, quando mudo tipo, valor, descrição, data, conta ou categoria e salvo, então a transação é gravada e extrato, resumo, saldos e totais mostram o novo valor sem recarregar (Dúvidas 2 e 3) | teste de rota · teste do componente                   |
| CA04 | Dado um campo inválido (valor zerado, data inexistente, categoria de outro tipo, conta arquivada que não era a dela), quando salvo, então vejo a mensagem no campo e nada é gravado (RN02, RN04)                | teste de rota · teste do schema · teste do componente |
| CA05 | Dado o detalhe, quando escrevo, mudo ou apago a nota e salvo, então a nota aparece embaixo da descrição no extrato (ou some) e a busca passa a achá-la (Dúvida 4)                                               | teste de rota · teste do componente                   |
| CA06 | Dado o detalhe, quando clico em "Excluir", então ele pede confirmação; cancelando, nada muda; confirmando, a transação some do extrato e dos totais e o detalhe fecha (Dúvida 6)                                | teste de rota · teste do componente                   |
| CA07 | Dado o detalhe, quando olho o histórico, então vejo 6 barras, do mês da transação e dos 5 anteriores, com o valor de cada mês, o mês da transação na cor da categoria e a frase de comparação (Dúvida 5)        | teste de rota · teste do util · teste do componente   |
| CA08 | Dado o detalhe aberto, quando recarrego a página ou abro o link em outra aba, então o mesmo detalhe reabre por cima do mesmo extrato filtrado (Dúvida 8)                                                        | teste do componente · manual                          |
| CA09 | Dado um link com transação inexistente ou de outro usuário, quando abro, então o extrato abre sem detalhe e sem mostrar dado de outro usuário (Dúvida 8, RN01)                                                  | teste de rota · teste do componente                   |
| CA10 | Dados dois usuários, quando um tenta ler, editar ou excluir a transação do outro pela API, então recebe "não encontrada" e nada muda (RN01)                                                                     | teste de rota                                         |
| CA11 | Dada uma edição não salva, quando fecho o detalhe ou abro outra transação, então ele pergunta se descarto as alterações (Dúvida 2)                                                                              | teste do componente                                   |
| CA12 | Dada uma transferência no extrato, quando clico nela, então ela não abre o detalhe nesta feature (a T18 põe o clique; Dúvida 7)                                                                                 | teste do componente                                   |
| CA13 | Dado o teclado, quando navego pelo extrato, então abro uma transação com Enter, edito e salvo sem mouse, fecho com Esc e o foco volta à linha, com foco sempre visível                                          | teste do componente · manual (dev)                    |
| CA14 | Dada a tela, quando comparada ao artboard, então espaçamento, tipografia, cores e textos do painel batem, nos pontos que esta feature cobre                                                                     | manual (dev)                                          |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                              | `pnpm lint` · `format:check` · `typecheck` · `test`   |

## Comportamento

- **Fluxo:** extrato → clica na linha → detalhe abre (a URL ganha a transação) → muda campos → "Salvar" → o detalhe continua aberto com os dados gravados e a lista atualiza → "×" (ou Esc) fecha. Alternativos: "Excluir" → confirma → detalhe fecha e a linha some; editar a data para fora do período filtrado → a linha sai da lista, o detalhe continua aberto até ser fechado.
- **Dados de quem:** só a transação, as contas e as categorias do usuário atual.
- **O que aparece (painel, de cima para baixo, como no artboard):**
  - Cabeçalho: "21 nov 2026 · Cartão de crédito" (data e conta) e o botão fechar.
  - Descrição (18px) e valor grande com sinal ("−R$ 380,00"), no lugar do texto do artboard ficam editáveis (Dúvida 3).
  - Campos Categoria ("Lazer › Shows e eventos", com a amostra de cor) e Conta, no estilo dos botões de escolha do artboard; Nota, com o placeholder "Adicionar uma nota…".
  - Histórico: "Histórico em Lazer", 6 barras e a frase ("Novembro já está 21% acima da média de Lazer.").
  - Rodapé: "Excluir" em vermelho; "Salvar" quando houver alteração (Dúvida 2).
- **Estados da tela:** carregando o detalhe · erro ao carregar · com dados · salvando · erro ao salvar · confirmando exclusão · excluindo · histórico sem lançamentos nos meses anteriores.
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - Campos: as mesmas da T14 (`TRANSACTION_MESSAGES`).
  - Confirmação: "Excluir esta transação? Não dá para desfazer." com "Cancelar" e "Excluir".
  - Descartar: "Descartar as alterações?" com "Continuar editando" e "Descartar".
  - Erro ao carregar: "Não foi possível abrir a transação." com "Tentar de novo".

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Bloqueia? | Resposta (quem, quando)           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Detalhe no celular.** Não há artboard. Sugestão: **o `Dialog` em tela cheia**, como Nova transação e Filtros, com o cabeçalho "Voltar · Transação · Salvar" do `MobileNovaTransacao.dc.html` e o conteúdo do painel empilhado; "Excluir" no fim. Alternativa: uma página própria (`/transacoes/<id>`), que troca a tela inteira. Se preferir, você desenha antes do plano.                                                                                                                                                                                                                                                                                                                         | sim       | Sugestão aceita (dev, 2026-12-08) |
| 2   | **Como salvar.** O artboard não tem botão "Salvar". Sugestão: **os campos ficam sempre editáveis e "Cancelar · Salvar" aparecem no rodapé só quando algo mudou**; fechar ou abrir outra linha com alteração pendente pergunta "Descartar as alterações?" (CA11). Alternativa: salvar sozinho a cada campo, ao sair dele (sem botão, mas um valor digitado pela metade já grava).                                                                                                                                                                                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-12-08) |
| 3   | **Quais campos e como aparecem.** A issue diz "todos os campos"; o artboard mostra descrição e valor como texto e não mostra tipo nem data como campo. Sugestão: **descrição e valor viram campos com a mesma aparência do artboard** (sem borda até receber foco); **a data do cabeçalho vira um campo de data**; **o tipo entra como o seletor Despesa/Receita da T14**, acima do valor; trocar o tipo limpa a categoria e pede uma do novo tipo (RN03). Alternativa: um botão "Editar" que abre o modal de Nova transação já preenchido, e o painel só mostra.                                                                                                                                    | sim       | Sugestão aceita (dev, 2026-12-08) |
| 4   | **Nota.** Sugestão: **opcional, até 500 caracteres**, vazia vira "sem nota"; aparece no extrato embaixo da descrição, como no artboard (a T15 já tem esse espaço). Também entra em Nova transação? Sugestão: **não nesta feature**, para não mexer no modal da T14.                                                                                                                                                                                                                                                                                                                                                                                                                                  | não       | Sugestão aceita (dev, 2026-12-08) |
| 5   | **Histórico da categoria.** Sugestão: **os 6 meses que terminam no mês da transação** (não no mês de hoje), somando a categoria principal e as subcategorias (o artboard mostra "Histórico em Lazer" para "Lazer › Shows e eventos"), só no tipo da transação. O mês da transação na cor da categoria, os outros em cinza, cada barra com o valor ao passar o mouse e no leitor de tela. A frase compara o mês com a **média dos 5 anteriores**: "acima" ou "abaixo" com a porcentagem arredondada, "na média" quando a diferença é menor que 5%, e "já está" só quando é o mês atual (senão "ficou"). Sem lançamentos nos 5 meses anteriores, sem frase. Alternativa: os 6 meses que terminam hoje. | sim       | Sugestão aceita (dev, 2026-12-08) |
| 6   | **Confirmação de exclusão.** O guideline proíbe o `confirm()` do navegador. Sugestão: **"Excluir" troca o rodapé do painel por "Excluir esta transação? Não dá para desfazer." com "Cancelar" e "Excluir"** (vermelho), sem abrir outra janela; no celular, o mesmo no fim da tela. Alternativa: um modal pequeno de confirmação por cima.                                                                                                                                                                                                                                                                                                                                                           | não       | Sugestão aceita (dev, 2026-12-08) |
| 7   | **Transferência.** Editar e excluir as duas pontas juntas é CA da T18. Sugestão: **nesta feature a linha da transferência continua sem clique**, e a T18 põe o detalhe dela. Alternativa: abre o painel só para leitura (origem → destino, valor, data), sem salvar nem excluir.                                                                                                                                                                                                                                                                                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-12-08) |
| 8   | **Detalhe na URL.** Sugestão: **`?transacao=<id>`** junto dos filtros da T16 (parâmetros em pt-BR, Dúvida 8 da T16); fechar tira o parâmetro; voltar do navegador fecha o detalhe. Id inexistente ou de outro usuário: **o parâmetro é ignorado e o extrato abre sem detalhe** (como os filtros inválidos da T16), em vez da tela 404 da T43, porque o detalhe é um painel sobre o extrato, não uma tela. Alternativa: a tela 404.                                                                                                                                                                                                                                                                   | não       | Sugestão aceita (dev, 2026-12-08) |
| 9   | **Conta arquivada.** Sugestão: na lista de contas do detalhe aparecem **as ativas e, se for o caso, a conta arquivada atual** (marcada "arquivada"); dá para mudar outros campos sem tirar a transação dela, mas não dá para mover outra transação para uma arquivada. Alternativa: obrigar a trocar para uma conta ativa ao salvar.                                                                                                                                                                                                                                                                                                                                                                 | não       | Sugestão aceita (dev, 2026-12-08) |
| 10  | **Painel e lista no desktop.** Sugestão: como no artboard, **o painel ocupa uma coluna à direita e a lista estreita** (a tabela já rola na horizontal abaixo de 720px); fechado, a lista volta à largura toda. Alternativa: o painel desliza por cima da lista, sem estreitá-la.                                                                                                                                                                                                                                                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-12-08) |
