# Spec — #16 Busca e filtros do extrato

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/16
- **Milestone:** M3 · Transações
- **Status:** Aprovada
- **Design:** `Transacoes.dc.html` (faixa de busca e chips: "Novembro 2026 ×", "+ Conta", "+ Categoria", "+ Tipo", "+ Valor") e `MobileTransacoes.dc.html` (busca, chips roláveis "Nov 2026 ×", "+ Conta", "+ Categoria", "+ Tipo" e o botão "Filtros" no cabeçalho). **Não há artboard do que abre ao clicar num chip, do chip com filtro aplicado, do vazio com filtros nem da tela de filtros do celular**: os filtros ficam num modal "Filtros", no estilo do Nova transação (Dúvida 9).

## Objetivo

O usuário acha o que procura no extrato: busca por texto ou valor e combina filtros de período, conta, categoria, tipo e faixa de valor. O resumo acompanha o que está filtrado, e a URL guarda os filtros.

## Contexto

A T15 entregou o extrato do mês atual: resumo (Entradas, Saídas, Resultado), lista agrupada por dia com o total de cada dia e "Carregar mais". O período é fixo no mês atual e aparece como uma etiqueta sem ação; a T15 deixou combinado que a T16 a torna clicável (Dúvida 1 da T15). A lista e o resumo já recebem o período, e esta feature acrescenta os outros filtros.

O que já existe e esta feature aproveita:

- O extrato, o resumo e o total do dia da T15, com as regras de transferência (uma linha só, fora de Entradas e Saídas e do total do dia).
- As contas (inclusive arquivadas) e as categorias com subcategorias do usuário, que viram as opções dos chips.

O painel de detalhe com o histórico da categoria é a T17, filtros salvos estão fora de escopo e importar extrato é a T30.

## Escopo

**Inclui:**

- Campo de busca por descrição, nota, categoria ou valor (Dúvida 1).
- Chip de período clicável, para trocar de mês ou escolher um intervalo (Dúvida 2).
- Chips "+ Conta", "+ Categoria", "+ Tipo" e "+ Valor", que abrem o modal "Filtros" na seção correspondente, viram filtros aplicados e podem ser removidos pelo "×" (Dúvidas 3 a 6 e 9).
- Lista, total do dia e resumo calculados só sobre as transações filtradas.
- Filtros e busca na URL: recarregar, voltar, avançar e compartilhar o link reproduzem a mesma tela (Dúvida 8).
- Estado vazio próprio para "nenhum resultado", com o caminho para limpar os filtros.
- Celular: busca, chips roláveis e o botão "Filtros" no cabeçalho, que abre o mesmo modal em tela cheia (Dúvida 9).

**Não inclui:**

- Filtros salvos (fora de escopo na issue).
- Painel de detalhe e histórico da categoria (T17).
- Botão "Importar extrato" (T30).
- Ordenar por outra coluna; a ordem continua a da T15.
- Busca por tag (tags não existem ainda).

## Regras de negócio

| RN   | Resumo                                         | Como a feature atende                                                                                                                                    |
| ---- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                       | Busca, filtros e opções dos chips só trazem dados do usuário atual; id de conta ou categoria de outro usuário na URL não traz nada (Dúvida 10)           |
| RN02 | **Filtros se somam**                           | Cada filtro aplicado restringe o resultado (E entre filtros); dentro de um mesmo filtro, as opções escolhidas se somam (OU)                              |
| RN03 | **Período padrão continua o mês atual**        | Sem período na URL, vale o mês de hoje em `America/Sao_Paulo`, como na T15                                                                               |
| RN04 | **Resumo e total do dia seguem os filtros**    | Entradas, Saídas, Resultado, as contagens e o total de cada dia somam só as transações que passam pelos filtros e pela busca                             |
| RN05 | **Transferência nos filtros**                  | Ver Dúvida 7: entra no filtro de conta por qualquer das duas contas, sai quando há filtro de categoria e continua fora de Entradas e Saídas              |
| RN06 | **Categoria inclui as subcategorias**          | Filtrar por uma categoria traz também as transações das subcategorias dela; filtrar por uma subcategoria traz só ela (Dúvida 4)                          |
| RN07 | **Valor é comparado sem sinal**                | Busca por valor e faixa de valor olham o valor absoluto: "100" acha a despesa de −R$ 100,00 e a receita de +R$ 100,00 (Dúvidas 1 e 6)                    |
| RN10 | **A busca por valor vale até a casa digitada** | O que não foi digitado aceita qualquer dígito: "66" acha de R$ 66,00 a R$ 66,99; "66,6" acha de R$ 66,60 a R$ 66,69; "66,60" acha só R$ 66,60 (Dúvida 1) |
| RN08 | **Conta arquivada continua filtrável**         | Contas arquivadas aparecem nas opções do chip de conta, separadas das ativas, porque o histórico delas segue no extrato (RN08 da T15)                    |
| RN09 | **Dinheiro e datas**                           | Valores em centavos até a exibição; datas do período são dias `YYYY-MM-DD`, sem hora nem fuso                                                            |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                   | Verificação                                           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| CA01 | Dado o extrato, quando digito parte de uma descrição (sem diferenciar maiúscula nem acento), então a lista mostra só as transações que batem, e o resumo e os totais do dia acompanham (Dúvida 1, RN04)                 | teste de rota · teste do componente                   |
| CA02 | Dado o extrato, quando digito um valor, então aparecem as transações cujo valor começa pelo que digitei, até a casa digitada e de qualquer sinal: "66" → R$ 66,00 a 66,99; "66,60" → só R$ 66,60 (Dúvida 1, RN07, RN10) | teste de rota · teste do util                         |
| CA03 | Dado o chip de período, quando escolho outro mês ou um intervalo, então lista e resumo passam a ser desse período, e o chip mostra o período escolhido (Dúvida 2)                                                       | teste de rota · teste do componente                   |
| CA04 | Dado "+ Conta", quando escolho uma ou mais contas, então o chip vira o filtro aplicado com "×" e só as transações dessas contas aparecem; transferência entra por qualquer das contas (Dúvidas 3 e 7, RN05)             | teste de rota · teste do componente                   |
| CA05 | Dado "+ Categoria", quando escolho uma categoria, então aparecem as transações dela e das subcategorias; quando escolho uma subcategoria, só as dela (Dúvida 4, RN06)                                                   | teste de rota · teste do componente                   |
| CA06 | Dado "+ Tipo", quando escolho Receita, Despesa ou Transferência (uma ou mais), então só esses tipos aparecem e o resumo acompanha (Dúvida 5)                                                                            | teste de rota · teste do componente                   |
| CA07 | Dado "+ Valor", quando informo mínimo, máximo ou os dois, então só as transações nessa faixa (valor sem sinal, limites inclusos) aparecem; mínimo maior que máximo mostra erro e não aplica (Dúvida 6, RN07)            | teste de rota · teste do componente · teste do schema |
| CA08 | Dados dois ou mais filtros e a busca, quando aplicados juntos, então o resultado é a interseção deles (RN02)                                                                                                            | teste de rota                                         |
| CA09 | Dado um filtro aplicado, quando clico no "×" do chip, então o filtro sai e lista e resumo voltam a considerar o resto; no período, o "×" volta ao mês atual (Dúvida 2)                                                  | teste do componente                                   |
| CA10 | Dados filtros e busca aplicados, quando recarrego a página, abro o link em outra aba ou uso voltar/avançar do navegador, então vejo os mesmos filtros e o mesmo resultado (Dúvida 8)                                    | teste do componente · manual                          |
| CA11 | Dada uma URL com parâmetro inválido ou de outro usuário (data malformada, id que não é meu), quando abro, então o parâmetro é ignorado e a tela abre sem erro, sem mostrar dado de outro usuário (Dúvida 10)            | teste de rota · teste do componente                   |
| CA12 | Dados filtros sem resultado, quando a lista fica vazia, então vejo "Nenhuma transação encontrada" com "Limpar filtros", que volta ao mês atual sem busca (Dúvida 11)                                                    | teste do componente                                   |
| CA13 | Dado o resultado filtrado com mais de 50 transações, quando clico em "Carregar mais", então as próximas respeitam os mesmos filtros; trocar um filtro volta à primeira página                                           | teste de rota · teste do componente                   |
| CA14 | Dado o celular, quando abro Transações, então vejo a busca, os chips roláveis e o botão "Filtros", que abre o modal em tela cheia com todos os filtros, inclusive o de valor (Dúvida 9)                                 | teste do componente · manual                          |
| CA15 | Dados dois usuários, quando um busca ou filtra, então nem a lista, nem o resumo, nem as opções dos chips mostram dado do outro (RN01)                                                                                   | teste de rota                                         |
| CA16 | Dado o teclado, quando navego pela busca e pelos chips, então consigo abrir, escolher, aplicar e remover cada filtro sem mouse, com foco visível                                                                        | manual (dev)                                          |
| CA17 | Dada a tela, quando comparada aos artboards, então espaçamento, tipografia, cores e textos batem, nos pontos que esta feature cobre                                                                                     | manual (dev)                                          |
| CA18 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                      | `pnpm lint` · `format:check` · `typecheck` · `test`   |

## Comportamento

- **Fluxo:** abre Transações → mês atual, sem filtros (como na T15) → digita na busca ou clica num chip → escolhe as opções → lista, totais do dia e resumo atualizam e a URL muda → "×" remove um filtro; "Limpar filtros" (no vazio) remove todos.
- **Dados de quem:** só as transações, contas e categorias do usuário atual.
- **O que aparece:**
  - Busca: placeholder "Buscar descrição, valor ou categoria" no desktop e "Buscar" no celular, como nos artboards.
  - Chip de período: "Novembro 2026 ×" no desktop e "Nov 2026 ×" no celular, como nos artboards; intervalo personalizado como "01/11 – 15/11/2026" (texto final no plano).
  - Chip a adicionar: borda tracejada, "+ Conta". Chip aplicado: o nome do filtro e o valor escolhido ("Conta: Nubank", "Conta: 2 contas", "Tipo: Despesa", "Valor: R$ 50 – R$ 200") com "×", no estilo do chip de período.
  - Modal "Filtros": seções Período, Conta, Categoria, Tipo e Valor; o chip clicado abre o modal já na seção dele. As escolhas só valem ao clicar em "Aplicar" (Dúvida 9).
  - Resumo, total do dia e "N transações · M transferências" com os números do resultado filtrado.
- **Estados da tela:** carregando · vazio do mês sem filtros (o da T15) · vazio com filtros · erro · com dados · carregando mais. Ao trocar um filtro, a lista anterior pode continuar visível até chegar a nova (detalhe no plano).
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - Vazio com filtros: "Nenhuma transação encontrada." com "Limpar filtros".
  - Faixa de valor inválida: "O valor mínimo deve ser menor que o máximo."
  - Intervalo inválido: "A data inicial deve ser anterior à final."

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Bloqueia? | Resposta (quem, quando)                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | **O que a busca procura.** A issue diz "descrição ou valor"; o placeholder do artboard diz "descrição, valor ou categoria". Sugestão: **descrição, nota e nome da categoria/subcategoria**, por trecho, sem diferenciar maiúscula nem acento; se o texto também for um valor (`68,60`, `68.6`), acha ainda as transações com esse valor exato, sem sinal. Alternativa: só descrição e valor, como na issue, e ajustar o placeholder.                                                                                                                                                  | sim       | Descrição, nota, categoria/subcategoria e valor; o valor vale até a casa digitada (RN10) (dev, 2026-12-07) |
| 2   | **Chip de período.** Sugestão: ao clicar, abre uma lista com **setas ‹ › para trocar de mês** e a opção **"Personalizado"** (data inicial e final). O "×" **volta ao mês atual** e não aparece quando o período já é o mês atual. Alternativa: o "×" remove o período e mostra o histórico inteiro.                                                                                                                                                                                                                                                                                   | sim       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 3   | **Conta: uma ou várias.** Sugestão: **várias**, com caixas de seleção; contas arquivadas num grupo "Arquivadas" ao fim (RN08). Alternativa: uma conta por vez.                                                                                                                                                                                                                                                                                                                                                                                                                        | sim       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 4   | **Categoria: uma ou várias, e subcategoria.** Sugestão: **várias**, mostrando as categorias com as subcategorias embaixo; marcar a categoria inclui as subcategorias (RN06). Receitas e despesas juntas, separadas por grupo. Alternativa: uma categoria por vez, sem descer à subcategoria.                                                                                                                                                                                                                                                                                          | sim       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 5   | **Tipo.** Sugestão: **Receita, Despesa e Transferência**, uma ou mais. Alternativa: só Receita ou Despesa, deixando transferência sempre visível.                                                                                                                                                                                                                                                                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 6   | **Faixa de valor.** Sugestão: campos **"De" e "Até" em reais**, ambos opcionais, comparando o valor sem sinal e com os limites inclusos (RN07). Alternativa: faixas prontas ("até R$ 50", "R$ 50–200"…).                                                                                                                                                                                                                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 7   | **Transferência com filtros.** Sugestão: **filtro de conta** traz a transferência se a origem ou o destino estiver entre as contas; **filtro de categoria** tira as transferências (elas não têm categoria); **busca e valor** valem para a transferência como para as outras. Ela continua fora de Entradas e Saídas, contada em "M transferências". Alternativa: no filtro de conta, mostrar só a ponta daquela conta, como entrada ou saída.                                                                                                                                       | sim       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 8   | **Nomes na URL.** A rota é em pt-BR porque aparece para o usuário (`/transacoes`). Sugestão: **parâmetros em pt-BR também** (`?busca=…&de=…&ate=…&conta=…&categoria=…&tipo=…&min=…&max=…`), com o mês atual sem parâmetro (URL limpa). Alternativa: em inglês, como o código e a API (`?q=…&from=…`).                                                                                                                                                                                                                                                                                 | não       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 9   | **Estados sem artboard.** Não estão desenhados: o que abre ao clicar num chip, o chip aplicado e a tela de filtros do celular. Sugestão: **no desktop, uma lista suspensa sob o chip**, no estilo dos campos de Nova transação; **no celular, o botão "Filtros" abre uma tela cheia** com todos os filtros (inclusive Valor, que não está nos chips do artboard) e o cabeçalho "Cancelar · Filtros · Aplicar" do `MobileNovaTransacao.dc.html`; os chips do celular abrem essa mesma tela. O chip aplicado usa o estilo do chip de período. Se preferir, você desenha antes do plano. | não       | Modal "Filtros" no estilo dos modais existentes, no desktop e no celular (dev, 2026-12-07)                 |
| 10  | **Parâmetro inválido na URL.** Sugestão: **ignorar só o parâmetro inválido** (data malformada, valor que não é dinheiro, id que não é seu) e abrir a tela com o resto, sem erro. Alternativa: mostrar um aviso "Alguns filtros do link não puderam ser aplicados".                                                                                                                                                                                                                                                                                                                    | não       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 11  | **"Limpar filtros".** Sugestão: aparece **no vazio com filtros** e também **ao lado dos chips quando há algum filtro aplicado**, voltando ao mês atual sem busca. Alternativa: só no vazio, já que cada chip tem o "×".                                                                                                                                                                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-12-07)                                                                          |
| 12  | **Quando a busca dispara.** Sugestão: **enquanto digita**, com uma pequena espera depois da última tecla, sem botão nem Enter. Alternativa: só ao apertar Enter.                                                                                                                                                                                                                                                                                                                                                                                                                      | não       | Sugestão aceita (dev, 2026-12-07)                                                                          |
