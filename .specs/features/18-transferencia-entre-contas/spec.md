# Spec — #18 Transferência entre contas

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/18
- **Milestone:** M3 · Transações
- **Status:** Aprovada
- **Design:** `NovaTransacao.dc.html` (terceira opção "Transferência" no seletor de tipo, valor sem sinal, sem categoria e o campo "De → para"); `MobileNovaTransacao.dc.html` (título "Transferência", valor sem sinal). **Não há artboard dos campos da transferência no celular nem do detalhe de uma transferência** (Dúvidas 2 e 5).

## Objetivo

O usuário registra o dinheiro que move entre as próprias contas (da conta corrente para a reserva, do banco para a carteira) sem que isso apareça como gasto ou receita, e corrige ou exclui a transferência inteira de uma vez.

## Contexto

Hoje o usuário só lança receita e despesa (T14). Para registrar uma transferência, teria de lançar uma despesa numa conta e uma receita na outra, o que infla Entradas e Saídas e distorce os totais de categoria.

O que já existe e esta feature aproveita:

- O banco já guarda a transferência como duas transações ligadas: a saída na conta de origem e a entrada na de destino, com o mesmo id de transferência. O seed já cria algumas.
- O extrato (T15) já mostra a transferência numa linha só, "Origem → Destino" com "⇄" em cinza, fora de Entradas, Saídas e do total do dia; os filtros (T16) a acham pela conta de origem e pela de destino.
- Saldos e patrimônio são recalculados a partir das transações: a transferência tira da origem e põe no destino, sem mudar o patrimônio.
- O modal de Nova transação (T14) e o detalhe com edição, nota e exclusão confirmada (T17), que hoje ignoram a transferência (a linha dela não tem clique: Dúvida 7 da T17).

Pagamento de fatura de cartão é a T27.

## Escopo

**Inclui:**

- Terceira opção "Transferência" no seletor de tipo do modal, no desktop e no celular.
- Na transferência, o modal pede conta de origem e de destino no lugar de conta e categoria (Dúvidas 1 e 2).
- Salvar grava as duas pontas: saída na origem e entrada no destino, com o mesmo valor, data, descrição e nota.
- Clique (e teclado) na linha da transferência no extrato abre o detalhe dela (Dúvida 5).
- Editar valor, data, descrição, nota, origem e destino; a mudança vale para as duas pontas.
- Excluir com confirmação apaga as duas pontas.
- Depois de criar, salvar ou excluir, extrato, resumo, saldos de Contas e patrimônio refletem a mudança sem recarregar.

**Não inclui:**

- Pagamento de fatura de cartão (T27); ver Dúvida 4.
- Transferência para conta de outra pessoa ou entre usuários (não é transferência: é despesa).
- Transformar uma transferência em receita ou despesa, ou o contrário, pela edição (Dúvida 6).
- Taxa de transferência e valores diferentes na origem e no destino (ex.: câmbio).
- "Compra parcelada", "Repetir", "Tags" e "Criar outra depois de salvar" do artboard (outras tasks, como na T14).

## Regras de negócio

| RN   | Resumo                                         | Como a feature atende                                                                                                                                                                 |
| ---- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                       | Origem e destino têm de ser contas do usuário atual; ver, editar ou excluir a transferência de outro usuário responde como inexistente                                                |
| RN02 | **Duas pontas, um só fato**                    | Toda transferência tem exatamente uma saída e uma entrada, com o mesmo valor, data, descrição e nota. Criar, editar e excluir mexem sempre nas duas juntas: ou as duas mudam, ou nada |
| RN03 | **Origem diferente do destino**                | Não dá para transferir de uma conta para ela mesma                                                                                                                                    |
| RN04 | **Conta arquivada não recebe lançamento novo** | Criar exige origem e destino ativos. Na edição, a conta arquivada que já era a da ponta pode ficar; trocar só para conta ativa (mesma regra da Dúvida 9 da T17)                       |
| RN05 | **Não é receita nem despesa**                  | Fica fora de Entradas, Saídas, Resultado, total do dia, totais de categoria, histórico de categoria e de qualquer gráfico de receitas e despesas (Dúvida 3)                           |
| RN06 | **Move saldo, não patrimônio**                 | O saldo da origem cai e o do destino sobe no valor transferido; o patrimônio total não muda (Dúvida 3)                                                                                |
| RN07 | **Sem categoria**                              | A transferência não tem categoria                                                                                                                                                     |
| RN08 | **Mesmas regras de campo do lançamento**       | Valor maior que zero, digitado positivo; qualquer data válida; descrição opcional (Dúvida 7); nota opcional até 500 caracteres, como na T17                                           |
| RN09 | **Dinheiro e datas**                           | Valores em centavos até a exibição; data `YYYY-MM-DD`, sem hora nem fuso                                                                                                              |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                           | Verificação                                           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| CA01 | Dado o modal de Nova transação, quando escolho "Transferência", então a categoria some, a conta vira origem e destino, e o valor aparece sem sinal e em tinta, como no artboard (Dúvidas 1 e 2)                 | teste do componente · manual                          |
| CA02 | Dada uma transferência preenchida, quando salvo, então são gravadas duas transações ligadas: saída na origem e entrada no destino, com o mesmo valor, data e descrição (RN02)                                   | teste de rota · teste do componente                   |
| CA03 | Dada a transferência salva, quando abro o extrato, então ela aparece numa linha só, "Origem → Destino", e Entradas, Saídas, Resultado, o total do dia e os totais de Categorias não mudam (RN05)                | teste de rota · teste do componente                   |
| CA04 | Dada a transferência salva, quando abro Contas, então o saldo da origem caiu e o do destino subiu no valor transferido, e o patrimônio continua o mesmo (RN06)                                                  | teste de rota                                         |
| CA05 | Dado o modal, quando escolho a mesma conta na origem e no destino, uma conta arquivada ou deixo uma delas vazia, então vejo a mensagem no campo e nada é gravado (RN03, RN04)                                   | teste do schema · teste de rota · teste do componente |
| CA06 | Dada uma transferência no extrato, quando clico nela (ou Enter), então abre o detalhe com data, origem, destino, descrição, valor e nota, sem categoria nem histórico (Dúvida 5)                                | teste do componente · manual                          |
| CA07 | Dado o detalhe da transferência, quando mudo valor, data, descrição, nota, origem ou destino e salvo, então as duas pontas mudam juntas e extrato, saldos e patrimônio refletem a mudança sem recarregar (RN02) | teste de rota · teste do componente                   |
| CA08 | Dado o detalhe da transferência, quando excluo e confirmo, então as duas pontas somem e os saldos das duas contas voltam ao que eram (RN02)                                                                     | teste de rota · teste do componente                   |
| CA09 | Dado o link do detalhe da transferência (`?transacao=`), quando recarrego, então ele reabre, pelo id de qualquer uma das pontas                                                                                 | teste de rota · teste do componente                   |
| CA10 | Dados dois usuários, quando um tenta criar uma transferência com conta do outro, ou ler, editar ou excluir a transferência do outro, então recebe "não encontrada" e nada muda (RN01)                           | teste de rota                                         |
| CA11 | Dada uma receita ou despesa, quando uso o modal e o detalhe, então tudo continua como na T14 e na T17                                                                                                           | testes existentes                                     |
| CA12 | Dado o celular, quando escolho "Transferência" no modal, então o título vira "Transferência" e consigo escolher origem e destino e salvar só com toque e o teclado numérico (Dúvida 2)                          | teste do componente · manual                          |
| CA13 | Dado o teclado, quando crio, abro, edito e excluo uma transferência, então faço tudo sem mouse, com foco sempre visível                                                                                         | teste do componente · manual (dev)                    |
| CA14 | Dada a tela, quando comparada ao artboard, então espaçamento, tipografia, cores e textos da transferência no modal batem, nos pontos que esta feature cobre                                                     | manual (dev)                                          |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                              | `pnpm lint` · `format:check` · `typecheck` · `test`   |

## Comportamento

- **Fluxo:** "Nova transação" → "Transferência" → valor → origem e destino → data → (descrição) → "Salvar" → o modal fecha e a linha aparece no extrato. Detalhe: clica na linha → muda campos → "Salvar"; ou "Excluir" → confirma → o detalhe fecha e a linha some.
- **Dados de quem:** só as contas e as transações do usuário atual.
- **O que aparece:**
  - Modal (desktop): seletor Despesa · Receita · Transferência; valor sem sinal, em tinta; descrição; Data e, no lugar de Conta, origem e destino (Dúvida 1); sem a seção Categoria.
  - Modal (celular): título "Transferência"; valor sem sinal no teclado numérico; linhas de origem e destino no lugar de Categoria e Conta (Dúvida 2).
  - Origem começa na conta padrão da T14; destino começa vazio (Dúvida 1).
  - Detalhe: cabeçalho com a data e "Transferência"; descrição; valor "⇄ R$ …" em cinza, como no extrato; campos De e Para; nota; "Excluir" no rodapé; sem categoria nem histórico (Dúvida 5).
- **Estados da tela:** os mesmos do modal da T14 e do detalhe da T17 (salvando, erro ao salvar, carregando, erro ao carregar, confirmando exclusão, excluindo), mais o de "nenhuma outra conta ativa" (Dúvida 8).
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - "Escolha a conta de origem." · "Escolha a conta de destino." · "Escolha contas diferentes."
  - Conta arquivada e conta inexistente: as mesmas da T14 (`TRANSACTION_MESSAGES`).
  - Confirmação: "Excluir esta transferência? As duas contas voltam ao saldo anterior. Não dá para desfazer." com "Cancelar" e "Excluir".
  - Sem conta para transferir: "Você precisa de pelo menos duas contas ativas para transferir." com o link "Criar conta" (Dúvida 8).

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Bloqueia? | Resposta (quem, quando)           |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Campo "De → para" no desktop.** O artboard tem **um único select com pares prontos** ("Conta corrente → Reserva de emergência"). Com N contas são N×(N−1) pares: com 5 contas, 20 opções. Sugestão: **dois selects, "De" e "Para", na linha inteira abaixo de Valor e Descrição**, onde ficaria a Categoria, e a Data sozinha na metade esquerda da linha dela; o destino lista as contas ativas menos a origem. Alternativa: o select de pares do artboard, igual ao design.                                | sim       | Sugestão aceita (dev, 2026-12-09) |
| 2   | **Transferência no celular.** O artboard só troca o título e tira o sinal. Sugestão: **as linhas "Categoria" e "Conta" viram "De" e "Para"**, no mesmo estilo de linha com "›", abrindo a mesma escolha de conta que a linha "Conta" já usa; a linha "Parcelas" não aparece (como já não aparece hoje). Alternativa: você desenha antes do plano.                                                                                                                                                              | sim       | Sugestão aceita (dev, 2026-12-09) |
| 3   | **"Não entra nos gráficos".** Sugestão de leitura: a transferência **fica fora de tudo que soma receita e despesa** (resumo do extrato, totais e histórico de categoria e, quando existirem, os gráficos da Visão geral e de Orçamentos), mas **move o saldo das contas** (o saldo, o mini-gráfico de 6 meses e a composição dos ativos de cada conta mudam) e **não muda o patrimônio**. Hoje o código já faz isso; a feature só testa. A regra sobe para o `CLAUDE.md`, para as tasks dos gráficos seguirem. | sim       | Sugestão aceita (dev, 2026-12-09) |
| 4   | **Cartão de crédito.** Transferir da conta corrente para o cartão é, na prática, pagar a fatura (T27). Sugestão: **nesta feature, o cartão aparece em origem e destino como qualquer conta ativa**; a T27 cria o fluxo próprio de pagamento de fatura. Alternativa: tirar o cartão das listas da transferência até a T27.                                                                                                                                                                                      | sim       | Sugestão aceita (dev, 2026-12-09) |
| 5   | **Detalhe da transferência.** Não há artboard. Sugestão: **o mesmo painel da T17 (e a tela cheia no celular)**, com: cabeçalho "21 nov 2026 · Transferência"; descrição; valor "⇄ R$ 500,00" em cinza; campos "De" e "Para" no lugar de Categoria e Conta; Nota; **sem o seletor de tipo** (Dúvida 6) **e sem histórico** (não há categoria). Salvar e descartar seguem a T17. Alternativa: você desenha antes do plano.                                                                                       | sim       | Sugestão aceita (dev, 2026-12-09) |
| 6   | **Trocar o tipo na edição.** Sugestão: **não dá**. No detalhe da transferência o seletor de tipo não aparece, e no de receita ou despesa ele continua só com Despesa e Receita. Para mudar, o usuário exclui e lança de novo. Motivo: virar transferência pede uma segunda conta e apaga a categoria; voltar exige escolher qual ponta fica. Alternativa: permitir, com essas escolhas no próprio painel.                                                                                                      | não       | Sugestão aceita (dev, 2026-12-09) |
| 7   | **Descrição vazia.** Na receita e na despesa, a vazia vira o nome da categoria; a transferência não tem categoria. Sugestão: **vira "Transferência para <destino>"** ("Transferência para Conta digital"), como no seed, e é gravada assim (editar o destino depois não reescreve a descrição). Alternativa: só "Transferência".                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-12-09) |
| 8   | **Menos de duas contas ativas.** Sugestão: **o botão "Transferência" continua no seletor**; escolhido, os campos de conta dão lugar ao aviso "Você precisa de pelo menos duas contas ativas para transferir." com o link "Criar conta" (para Contas), e Salvar fica desabilitado. Alternativa: o botão fica desabilitado, com o motivo no `title`.                                                                                                                                                             | não       | Sugestão aceita (dev, 2026-12-09) |
