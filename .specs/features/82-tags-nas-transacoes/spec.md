# Spec — #82 T52 · Tags nas transações

> O quê e por quê. Rotas, tabelas, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/82
- **Milestone:** Futuro
- **Status:** Implementada
- **Design:** `NovaTransacao.dc.html` (campo "Tags" com `#viagem-recife`, ao lado de "Repetir") e `Transacoes.dc.html` (painel de detalhe: linha "Tags" com a etiqueta `#viagem-recife` e o botão tracejado "+ tag", entre Conta e Nota). **Não há artboard** das tags na linha do extrato, do autocomplete, do filtro por tag, do campo no celular (`MobileNovaTransacao.dc.html` não tem tags) nem do lugar para renomear e excluir (Dúvidas 2, 4, 7 e 8).

## Objetivo

O usuário marca transações com etiquetas livres (`#viagem-recife`, `#namorada`) que atravessam as categorias, vê essas etiquetas no extrato e filtra por elas para juntar gastos de um mesmo contexto.

## Contexto

A categoria responde "**o que** é o gasto" (uma por transação, em árvore). A tag responde "**em que contexto** ele aconteceu" (zero ou várias por transação, sem hierarquia): `Farmácia` e `Restaurante` são categorias diferentes, mas as duas podem ter `#namorada`; `#viagem-recife` junta `Restaurante` e `Mercado`.

O que já existe e esta feature aproveita:

- O modal Nova transação (T14/T18), desktop e celular, que hoje omite "Tags" de propósito (comentário no `NewTransactionForm`).
- O painel de detalhe (T17), que omitiu a linha "Tags" e o "+ tag" do artboard porque tags não existiam.
- O extrato com busca, chips e modal "Filtros", com os filtros na URL (T15/T16); a T16 deixou "busca por tag" fora porque tags não existiam.
- As transferências gravadas como duas pontas ligadas (T18), editadas sempre juntas.

A T30 (importar `.csv`) vai usar as tags em "Tags em todas as linhas" (`ImportarConferir.dc.html`); isso é da T30, não desta feature.

## Escopo

**Inclui:**

- Campo de tags com autocomplete no modal Nova transação (desktop e celular) e no painel de detalhe (desktop e tela cheia do celular).
- Criar tag direto no campo: digitar um nome novo e confirmar.
- Tags na linha da transação do extrato (desktop e celular).
- Filtro por tags no modal "Filtros", com parâmetro na URL e chip aplicado com "×", como os outros filtros.
- Renomear e excluir tag (Dúvida 4).
- Tags em transferências, iguais nas duas pontas.

**Não inclui:**

- Tags em orçamentos e nos gráficos da Visão geral (fora de escopo na issue).
- Tag como identificação de importação e "Tags em todas as linhas" da importação (T30).
- Cor, ícone ou hierarquia de tag.
- Juntar duas tags numa só (Dúvida 5).
- "Repetir", parcelamento e regras de categorização, que dividem a linha com "Tags" no artboard (T27, T28, T29).

## Regras de negócio

| RN   | Resumo                                        | Como a feature atende                                                                                                                                                    |
| ---- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RN01 | **Dados são do usuário**                      | Tags, autocomplete, filtro e gestão só mostram e alteram tags do usuário atual; id de tag de outro usuário (no corpo ou na URL) é recusado ou ignorado                   |
| RN02 | **N:N**                                       | Uma transação tem zero ou mais tags; uma tag pode estar em várias transações; a mesma tag não se repete numa transação                                                   |
| RN03 | **Nome único sem maiúsculas nem acentos**     | Por usuário, `#Viagem`, `#viagem` e `#viágem` são a mesma tag: digitar um nome que já existe nessa comparação usa a tag existente, sem criar outra (Dúvida 1)            |
| RN04 | **Exibida com `#`**                           | A tag aparece sempre como `#nome`; o `#` não faz parte do nome, e digitá-lo no campo não muda nada (Dúvida 1)                                                            |
| RN05 | **Criar no campo**                            | Nome novo digitado e confirmado no campo da transação vira tag ao salvar a transação, sem tela separada (Dúvida 2)                                                       |
| RN06 | **Excluir tira das transações**               | Excluir uma tag a remove de todas as transações, sem apagar nem alterar mais nada nelas                                                                                  |
| RN07 | **Transferência tem as tags nas duas pontas** | As duas pontas têm sempre as mesmas tags; editar as tags de uma transferência altera as duas, como os outros campos (T18)                                                |
| RN08 | **Tag não mexe em valores**                   | Tags não entram em saldo, resumo do extrato, totais, orçamentos nem gráficos; o filtro por tag só restringe a lista e, como os outros filtros, o resumo e o total do dia |
| RN09 | **Filtro segue as regras da T16**             | Filtro por tag soma com os outros filtros (E) e, dentro dele, as tags escolhidas se somam (OU); tag inválida ou de outro usuário na URL é ignorada (Dúvida 8)            |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                              | Verificação                                         |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| CA01 | Dado o modal Nova transação, quando digito no campo de tags, então vejo as minhas tags que batem (sem diferenciar maiúscula nem acento) e escolho uma com teclado ou mouse; ela vira uma etiqueta `#nome` no campo | teste do componente                                 |
| CA02 | Dado um nome que não existe, quando confirmo no campo e salvo a transação, então a tag é criada e fica na transação; digitar `#Viagem` com `#viagem` existente usa a existente (RN03, RN04, RN05)                  | teste de rota · teste do componente                 |
| CA03 | Dada uma transação com tags, quando removo uma etiqueta pelo "×" (ou Backspace no campo vazio) e salvo, então ela sai só dessa transação, e a tag continua existindo (Dúvidas 2 e 6)                               | teste de rota · teste do componente                 |
| CA04 | Dado o painel de detalhe, quando abro uma transação, então vejo a linha "Tags" com as etiquetas e o "+ tag" do artboard; adicionar ou remover e salvar grava as tags                                               | teste do componente · teste de rota                 |
| CA05 | Dada uma transferência, quando adiciono ou removo tags pela criação ou pelo detalhe, então as duas pontas ficam com as mesmas tags (RN07)                                                                          | teste de rota                                       |
| CA06 | Dado o extrato, quando uma transação tem tags, então elas aparecem na linha como `#nome`, no desktop e no celular, e a transferência mostra as tags dela uma vez (Dúvida 7)                                        | teste do componente                                 |
| CA07 | Dado o modal "Filtros", quando escolho uma ou mais tags e aplico, então só aparecem as transações com alguma delas; resumo e total do dia acompanham; o chip aplicado mostra "Tag: #nome" com "×" (RN08, RN09)     | teste de rota · teste do componente                 |
| CA08 | Dado o filtro por tag aplicado, quando recarrego, abro o link em outra aba ou uso voltar/avançar, então vejo o mesmo filtro; tag inexistente ou de outro usuário na URL é ignorada sem erro (RN09, Dúvida 8)       | teste do componente · teste de rota                 |
| CA09 | Dada uma tag, quando a renomeio, então o novo nome aparece em todas as transações dela; renomear para um nome que já existe (RN03) mostra erro e não altera (Dúvidas 4 e 5)                                        | teste de rota · teste do componente                 |
| CA10 | Dada uma tag em transações, quando a excluo e confirmo, então ela some de todas as transações, que continuam com valor, conta, categoria e nota intactos (RN06)                                                    | teste de rota · teste do componente                 |
| CA11 | Dados dois usuários, quando um cria, lista, usa, filtra, renomeia ou exclui tags, então nunca vê nem altera tag do outro; mandar id de tag de outro usuário numa transação é recusado (RN01)                       | teste de rota                                       |
| CA12 | Dado o celular, quando abro Nova transação ou o detalhe em tela cheia, então tenho o mesmo campo de tags, e o modal "Filtros" tem a seção de tags (Dúvida 3)                                                       | teste do componente · manual                        |
| CA13 | Dado o teclado, quando uso o campo de tags, então consigo buscar, escolher, criar e remover etiquetas sem mouse, com foco visível, e o leitor de tela anuncia as sugestões e as etiquetas                          | manual (dev)                                        |
| CA14 | Dada a tela, quando comparada aos artboards, então o campo "Tags" do Nova transação e a linha "Tags" do detalhe batem em espaçamento, tipografia, cores e textos                                                   | manual (dev)                                        |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                 | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo (criar):** abre Nova transação → no campo "Tags", digita → aparecem as tags que batem e, se o nome não existe, a opção "Criar #nome" → Enter (ou vírgula) confirma a etiqueta → salva a transação.
- **Fluxo (detalhe):** abre a transação → linha "Tags" com as etiquetas e "+ tag" → "+ tag" abre o mesmo campo → salva com o formulário, como os outros campos da T17.
- **Fluxo (filtro):** "Filtros" → seção "Tags" com as tags do usuário em caixas de seleção → "Aplicar" → chip "Tag: #nome" (ou "Tag: 2 tags") com "×".
- **Fluxo (gestão):** ver Dúvida 4.
- **Dados de quem:** tags e vínculos são só do usuário atual; não há tags padrão.
- **O que aparece:**
  - Etiqueta: `#nome`, no estilo do `#viagem-recife` do detalhe (borda fina, texto 13px).
  - Autocomplete: as tags que batem com o que foi digitado, ordenadas pelas mais usadas (detalhe no plano), e "Criar #nome" quando não há igual.
  - Extrato: as tags da transação na linha (Dúvida 7).
- **Estados:** autocomplete carregando · sem tags ainda (só "Criar #nome") · erro ao salvar (mensagem do formulário, como hoje).
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - Nome inválido: "Use letras, números e hífen, até 30 caracteres." (Dúvida 1)
  - Renomear para nome existente: "Já existe a tag #nome."
  - Confirmar exclusão: "Excluir #nome? Ela sai de N transações; as transações continuam."

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                | Bloqueia? | Resposta (quem, quando)           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Formato do nome.** Os exemplos são `#viagem-recife` e `#namorada`. Sugestão: **letras (com acento), números e hífen, até 30 caracteres**; espaço digitado vira hífen, o `#` do começo é ignorado, e o nome é **guardado como digitado** (a comparação de unicidade ignora maiúsculas e acentos, RN03). Alternativa: guardar sempre em minúsculas e sem acento (`#viagem-recife` sempre igual), mais simples, mas `#São-Paulo` viraria `#sao-paulo`. | sim       | Sugestão aceita (dev, 2026-12-14) |
| 2   | **Como o campo funciona.** O artboard do Nova transação mostra um campo de texto simples; o do detalhe mostra etiquetas e "+ tag". Sugestão: **o mesmo campo nos dois**: etiquetas com "×" e um campo para digitar ao lado, com autocomplete; **Enter ou vírgula confirma**, Backspace no campo vazio remove a última; no detalhe, o "+ tag" abre o campo. A tag nova só é criada ao **salvar a transação** (cancelar não deixa tag solta).           | sim       | Sugestão aceita (dev, 2026-12-14) |
| 3   | **Celular.** `MobileNovaTransacao.dc.html` não tem tags. Sugestão: campo "Tags" logo **abaixo da categoria** (ou de De/Para, na transferência), com o mesmo comportamento; no detalhe em tela cheia, a mesma linha "Tags" do desktop.                                                                                                                                                                                                                 | não       | Sugestão aceita (dev, 2026-12-14) |
| 4   | **Onde renomear e excluir.** A issue pede renomear e excluir "sem tela separada obrigatória", mas não diz onde. Sugestão: **uma aba "Tags" na página Categorias**, ao lado das abas existentes, com a lista das tags (nome e quantidade de transações), renomear e excluir com confirmação dentro do próprio modal. Alternativas: uma página própria `/tags` no "Mais"; ou só no autocomplete (menu da etiqueta), sem lista.                          | sim       | Sugestão aceita (dev, 2026-12-14) |
| 5   | **Renomear para um nome que já existe.** Sugestão: **recusar** com "Já existe a tag #nome" (juntar duas tags fica fora do escopo). Alternativa: juntar as duas, levando as transações para a que já existia.                                                                                                                                                                                                                                          | não       | Sugestão aceita (dev, 2026-12-14) |
| 6   | **Tag sem transações.** Quando a última transação perde a tag (remoção ou exclusão da transação), sugestão: **a tag continua existindo** (aparece no autocomplete e na gestão) até ser excluída. Alternativa: apagar sozinha quando fica sem uso.                                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-12-14) |
| 7   | **Tags na linha do extrato.** Não há artboard. Sugestão: **abaixo da descrição**, ao lado da nota, em texto de nota (`#viagem-recife #namorada`), no desktop e no celular, sem coluna nova; muitas tags cortam com "+N". Alternativa: etiquetas com borda, como no detalhe.                                                                                                                                                                           | não       | Sugestão aceita (dev, 2026-12-14) |
| 8   | **Filtro por tag.** Sugestão: **seção "Tags" no modal Filtros**, várias tags (OU), e o chip **"+ Tag"** na barra do desktop depois de "+ Valor" (no celular, só pelo "Filtros", como "Valor" na T16); na URL, `?tag=` com os ids, como `conta` e `categoria`. Alternativa: sem chip "+ Tag" na barra, só a seção no modal e o chip aplicado.                                                                                                          | não       | Sugestão aceita (dev, 2026-12-14) |
| 9   | **Busca por tag.** A T16 deixou "busca por tag" fora porque tags não existiam. Sugestão: **a busca do extrato também acha pelo nome da tag** (digitar `viagem` ou `#viagem`), somando-se a descrição, nota, categoria e valor. Alternativa: tag só pelo filtro.                                                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-12-14) |
| 10  | **"Criar outra depois de salvar".** Sugestão: **mantém as tags** para a próxima transação (lançar várias de uma viagem seguidas), como já acontece com a conta e a data. Alternativa: limpa as tags.                                                                                                                                                                                                                                                  | não       | Sugestão aceita (dev, 2026-12-14) |
| 11  | **Limite por transação.** Sugestão: **até 10 tags** por transação. Alternativa: sem limite.                                                                                                                                                                                                                                                                                                                                                           | não       | Sugestão aceita (dev, 2026-12-14) |
| 12  | **Seed.** Sugestão: o usuário de exemplo ganha algumas tags (`#viagem-recife`, `#namorada`, `#trabalho`) em transações de categorias diferentes, para a feature aparecer no desenvolvimento.                                                                                                                                                                                                                                                          | não       | Sugestão aceita (dev, 2026-12-14) |
