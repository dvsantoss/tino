# Spec — #15 Extrato agrupado por dia

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/15
- **Milestone:** M3 · Transações
- **Status:** Aprovada
- **Design:** `Transacoes.dc.html` (desktop: resumo e tabela; a busca, os filtros e o painel de detalhe são de outras tasks) e `MobileTransacoes.dc.html` (lista). **Não há artboard dos estados vazio, carregando e erro nem do "Carregar mais"** (Dúvida 4).

## Objetivo

O usuário abre Transações e vê as transações do mês atual organizadas por dia, com o total de cada dia e um resumo de entradas, saídas e resultado no topo.

## Contexto

A T14 criou o lançamento de receita e despesa (modal na moldura e `POST /transactions`), mas a página Transações ainda mostra só a topbar com o botão "Nova transação". O seed cria 12 meses de transações, com notas e transferências (duas pontas ligadas pelo mesmo id de transferência), então já há dados para o extrato mostrar.

O que já existe e esta feature aproveita:

- O `Topbar` com o botão "Nova transação" (T14).
- A criação de transação já invalida os dados que dependem dela; a Dúvida 1 da T14 deixou "aparece no extrato" como CA desta feature.
- A regra da T11: o saldo de hoje ignora transações futuras. O extrato, porém, lista o mês inteiro (Dúvida 6).

Busca e filtros são a T16, o painel de detalhe (editar e excluir) a T17, criar transferência a T18 e importar extrato a T30.

## Escopo

**Inclui:**

- Página Transações com o resumo (Entradas, Saídas, Resultado e as contagens) e a lista do período agrupada por dia, com o total de cada dia.
- Período padrão: o mês atual em `America/Sao_Paulo`, mostrado como etiqueta (Dúvida 1).
- Valores em IBM Plex Mono: receita em verde com "+", despesa em tinta com "−", transferência em cinza com "⇄".
- "Carregar mais" ao fim da lista (Dúvida 3).
- Desktop em tabela (Descrição com a nota embaixo, Categoria com a bolinha de cor, Conta, Valor); celular em lista (bolinha, descrição, "Categoria · Conta" e valor).
- Transação nova aparece no extrato sem recarregar a página.

**Não inclui:**

- Busca e os chips "+ Conta", "+ Categoria", "+ Tipo" e "+ Valor" (T16), nem o botão de filtros do celular.
- Coluna de seleção (checkbox) e ações em lote (fora de escopo na issue).
- Painel de detalhe e clique na linha (T17); ver Dúvida 7.
- Botão "Importar extrato" (T30).
- Criar transferência (T18); o extrato só mostra as que já existem.
- Indicador de parcela ("1/2") vindo de parcelamento (T27); se estiver na nota, aparece como nota.

## Regras de negócio

| RN   | Resumo                                    | Como a feature atende                                                                                          |
| ---- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                  | O extrato e o resumo só trazem transações do usuário atual                                                     |
| RN02 | **Período padrão é o mês atual**          | Do dia 1 ao último dia do mês de hoje em `America/Sao_Paulo`, incluindo datas futuras do mês (Dúvida 6)        |
| RN03 | **Ordem**                                 | Dias do mais recente para o mais antigo; dentro do dia, a transação criada por último primeiro (Dúvida 5)      |
| RN04 | **Total do dia ignora transferência**     | O total do dia soma receitas e despesas; transferência não entra. Dia sem receita nem despesa mostra "—"       |
| RN05 | **Resumo é do período inteiro**           | Entradas, Saídas e Resultado somam todas as transações do período, não só as já carregadas na lista (Dúvida 3) |
| RN06 | **Transferência não é entrada nem saída** | Fica fora de Entradas e Saídas e aparece contada à parte em "N transações · M transferências" (Dúvida 2)       |
| RN07 | **Transferência é uma linha só**          | As duas pontas de uma transferência aparecem como uma linha, com o valor transferido e "⇄" (Dúvida 2)          |
| RN08 | **Conta arquivada continua no extrato**   | Transações de contas arquivadas aparecem normalmente; arquivar não apaga histórico (combinado na T09)          |
| RN09 | **Dinheiro e datas**                      | Valores em centavos até a exibição (`R$ 1.234,56`); data é o dia, sem hora nem fuso                            |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                           | Verificação                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dado o usuário com transações no mês atual, quando abre Transações, então vê as transações do mês agrupadas por dia, do dia mais recente ao mais antigo (RN02, RN03)                            | teste de rota · teste do componente · manual        |
| CA02 | Dado um dia com receitas, despesas e transferência, quando vejo o cabeçalho do dia, então ele mostra o dia ("Sexta, 21 nov") e o total de receitas menos despesas, com "—" se não houver (RN04) | teste do componente · teste do util                 |
| CA03 | Dado o período, quando vejo o resumo, então Entradas, Saídas e Resultado (Archivo 800, 34px no desktop) somam o período inteiro, com a contagem de lançamentos de cada um (RN05, RN06)          | teste de rota · teste do componente                 |
| CA04 | Dada uma transação, quando vejo o valor, então está em Plex Mono: receita verde com "+", despesa em tinta com "−", transferência cinza com "⇄"                                                  | teste do componente · manual                        |
| CA05 | Dada uma transferência, quando vejo o extrato, então ela aparece uma vez, sem entrar no total do dia nem em Entradas e Saídas (RN06, RN07)                                                      | teste de rota · teste do componente                 |
| CA06 | Dado um período com mais transações do que a primeira página, quando clico em "Carregar mais", então as próximas aparecem no fim, nos dias certos, e o botão some quando não há mais (Dúvida 3) | teste de rota · teste do componente                 |
| CA07 | Dado o celular, quando abro Transações, então vejo o resumo em três colunas e a lista com bolinha, descrição, "Categoria · Conta" e valor, como no artboard                                     | teste do componente · manual                        |
| CA08 | Dada uma transação em subcategoria, quando vejo a categoria, então aparece "Categoria › Subcategoria" com a cor da categoria                                                                    | teste do componente                                 |
| CA09 | Dada uma transação com nota, quando vejo a linha no desktop, então a nota aparece embaixo da descrição                                                                                          | teste do componente                                 |
| CA10 | Dado o extrato aberto, quando lanço uma transação pelo modal, então ela aparece no dia certo e o resumo atualiza, sem recarregar a página                                                       | teste do componente · manual                        |
| CA11 | Dados dois usuários, quando um abre o extrato, então não vê nenhuma transação do outro (RN01)                                                                                                   | teste de rota                                       |
| CA12 | Dado o mês sem transações, quando abro Transações, então vejo o estado vazio com o caminho para lançar a primeira (Dúvida 4)                                                                    | teste do componente · manual                        |
| CA13 | Dada a falha ao carregar, quando acontece, então vejo uma mensagem de erro com "Tentar de novo"                                                                                                 | teste do componente                                 |
| CA14 | Dada a tela, quando comparada aos artboards, então espaçamento, tipografia, cores e textos batem, nos pontos que esta feature cobre                                                             | manual (dev)                                        |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                              | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo:** abre Transações → resumo e primeira página do mês atual → rola e clica em "Carregar mais" até acabar. Lançar pelo modal atualiza lista e resumo.
- **Dados de quem:** só as transações do usuário atual.
- **O que aparece:**
  - Etiqueta do período ("Dezembro 2026" no desktop, "Dez 2026" no celular), sem o "×" enquanto não houver filtros (Dúvida 1).
  - Resumo: **Entradas** (verde, "+R$"), **Saídas** ("−R$") e **Resultado** (entradas − saídas), com "N lançamentos" sob Entradas e Saídas e "N transações · M transferências" sob Resultado. No celular, valores em reais inteiros, sem "R$", como no artboard (Dúvida 8).
  - Cabeçalho do dia: "Sábado, 22 nov" no desktop; "Sáb · 22 nov" em caixa alta no celular; total à direita.
  - Linha (desktop): descrição e nota, categoria com bolinha, conta, valor. Transferência mostra "Transferência" na categoria (cor neutra) e "Origem → Destino" na conta (Dúvida 2).
  - Linha (celular): bolinha, descrição, "Categoria · Conta" e valor.
- **Estados da tela:** carregando · vazio · erro · com dados · carregando mais.
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - Vazio: "Nenhuma transação em dezembro." com o botão "Nova transação".
  - Erro: "Não foi possível carregar as transações." com "Tentar de novo".
  - Fim da lista: o botão "Carregar mais" some.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                 | Bloqueia? | Resposta (quem, quando)                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------- |
| 1   | **Trocar de mês.** A issue pede "período padrão: mês atual" e os filtros são a T16. Sugestão: **nesta feature, só o mês atual**, com a etiqueta do período sem ação; a T16 a torna clicável. Alternativa: setas ‹ › para navegar entre meses já aqui.                                  | sim       | Sugestão aceita (dev, 2026-12-06)                                                         |
| 2   | **Como mostrar a transferência.** O banco guarda duas pontas (saída e entrada). Sugestão: **uma linha só**, com a descrição, "Transferência" na categoria, "Origem → Destino" na conta e "⇄ R$ valor" em cinza, como no artboard. Alternativa: as duas pontas, cada uma na sua conta.  | sim       | Sugestão aceita: transferência é sempre entre contas do próprio usuário (dev, 2026-12-06) |
| 3   | **Paginação.** Sugestão: **"Carregar mais"** com 50 transações por vez, sem quebrar o total do dia (o total vem do período, não só do carregado). Alternativa: rolagem infinita ou páginas numeradas.                                                                                  | sim       | Sugestão aceita (dev, 2026-12-06)                                                         |
| 4   | **Estados sem artboard.** Vazio, carregando, erro e o botão "Carregar mais" não estão desenhados. Sugestão: seguir o padrão de Contas e Categorias (esqueleto nas linhas, mensagem centralizada no vazio, botão secundário no fim da lista). Se preferir, você desenha antes do plano. | não       | Sugestão aceita (dev, 2026-12-06)                                                         |
| 5   | **Ordem dentro do dia.** Sugestão: **a criada por último primeiro**, para o que acabou de ser lançado ficar no topo do dia. Alternativa: por valor ou por descrição.                                                                                                                   | não       | Sugestão aceita (dev, 2026-12-06)                                                         |
| 6   | **Datas futuras do mês.** Uma conta lançada para o dia 28 já está no mês. Sugestão: **aparecem no extrato e no resumo**, como no total do mês da categoria (RN08 da T14), mesmo sem entrar no saldo de hoje. Alternativa: esconder até o dia chegar.                                   | não       | Sugestão aceita (dev, 2026-12-06)                                                         |
| 7   | **Clique na linha.** O artboard tem linha destacada e painel de detalhe (T17). Sugestão: **a linha ainda não é clicável** nesta feature; a T17 adiciona o clique e o painel. Alternativa: já deixar a linha focável, sem ação.                                                         | não       | Sugestão aceita (dev, 2026-12-06)                                                         |
| 8   | **Resumo arredondado no celular.** O artboard mostra "+6.850", "−4.312" e "2.538" (reais inteiros, sem "R$"). Sugestão: **seguir o artboard**, arredondando para o real mais próximo. Alternativa: valor completo com centavos, que pode não caber nas três colunas.                   | não       | Sugestão aceita (dev, 2026-12-06)                                                         |
