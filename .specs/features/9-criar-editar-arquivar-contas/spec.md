# Spec — #9 Criar, editar e arquivar contas

> O quê e por quê. Rotas, campo de arquivamento no banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/9
- **Milestone:** M1 · Contas
- **Status:** Aprovada
- **Design:** `Contas.dc.html` (lista de contas agrupada por tipo e botão "Nova conta"). **Não há artboard do formulário de conta** (Dúvida 2).

## Objetivo

O usuário passa a cadastrar onde está o dinheiro dele (conta corrente, poupança, carteira, cartão) e a manter essa lista em dia: renomear, trocar o tipo, arquivar o que não usa mais e excluir o que cadastrou por engano.

## Contexto

O banco já tem contas (nome, tipo e saldo inicial), e o seed cria cinco para o Davi. A API tem só `/health` e `/me`, e a página Contas só mostra a topbar. Esta é a primeira feature de dados de domínio: o módulo de contas da API vira o modelo dos próximos (o guideline diz isso).

Duas features vêm logo depois e dependem desta:

- **T10** calcula o saldo de cada conta (saldo inicial + transações) e o patrimônio.
- **T11** monta a tela completa do artboard: patrimônio no topo, gráfico de 12 meses, total por grupo, composição dos ativos e estado vazio.

Ainda não dá para lançar transações pela interface (T14). As do seed existem, então a regra "não excluir conta com transações" já é testável.

## Escopo

**Inclui:**

- Criar conta com nome, tipo e saldo inicial.
- Editar nome, tipo e saldo inicial (Dúvida 4).
- Arquivar e desarquivar conta (Dúvida 6).
- Excluir conta sem transações; recusar com mensagem clara quando há transações (Dúvida 7).
- Na página Contas: o botão "Nova conta" da topbar e a lista de contas agrupada por tipo, só com nome e tipo de cada conta (Dúvida 1).
- As mesmas regras de validação no formulário e na API.

**Não inclui:**

- Saldo atual, total dos grupos e patrimônio (T10); topo, gráfico, composição dos ativos e estado vazio do artboard (T11).
- Mini-gráfico e "atualizado há…" de cada conta (fora de escopo da T11 também).
- Botão "Reordenar" do artboard: não há ordem manual guardada (Dúvida 9).
- Instituição ou descrição da conta ("Banco principal · corrente" no artboard) (Dúvida 8).
- Fatura, limite e painel "Cartão principal" (T27).
- Integração bancária / Open Finance.

## Regras de negócio

| RN   | Resumo                                   | Como a feature atende                                                                                                |
| ---- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Conta é do usuário**                   | Listar, editar, arquivar e excluir só alcançam contas do usuário atual; id de outra pessoa responde como inexistente |
| RN02 | **Saldo nunca é digitado, só o inicial** | O usuário informa o saldo inicial; o saldo atual é sempre calculado (T10) e não existe no formulário                 |
| RN03 | **Histórico não se perde**               | Arquivar só esconde a conta; as transações dela continuam existindo e contando no histórico                          |
| RN04 | **Conta com transações não é excluída**  | A exclusão é recusada com mensagem que sugere arquivar                                                               |
| RN05 | **Cartão de crédito é dívida**           | O saldo inicial do cartão é informado como valor devido (positivo) e guardado como negativo (Dúvida 5)               |
| RN06 | **Mesmas regras no web e na API**        | O formulário valida antes de enviar e a API valida de novo; a mensagem é a mesma nos dois                            |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                        | Verificação                                                   |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| CA01 | Dada a página Contas, quando clico em "Nova conta", preencho nome, tipo e saldo inicial e salvo, então o formulário fecha e a conta aparece no grupo do tipo dela                                                            | teste de rota · teste do componente · manual                  |
| CA02 | Dado o formulário, quando deixo o saldo inicial vazio, então a conta é criada com saldo inicial zero                                                                                                                         | teste de rota · teste do schema                               |
| CA03 | Dado o tipo "Cartão de crédito", quando informo 1.284,90 no saldo inicial, então a conta guarda −R$ 1.284,90 (dívida), e ao editar o campo mostra 1.284,90 de novo (Dúvida 5)                                                | teste de rota · teste do componente                           |
| CA04 | Dada uma conta, quando edito nome, tipo ou saldo inicial e salvo, então a lista mostra os dados novos (e a conta muda de grupo se o tipo mudou)                                                                              | teste de rota · teste do componente · manual                  |
| CA05 | Dado um nome vazio, só com espaços, maior que o limite, ou repetido entre minhas contas, ou um saldo inicial que não é dinheiro ou passa do limite, quando salvo, então vejo a mensagem do campo e nada é gravado (Dúvida 3) | teste do schema (web e API) · teste de rota                   |
| CA06 | Dada uma conta ativa, quando arquivo, então ela some da lista de contas ativas e as transações dela continuam no banco                                                                                                       | teste de rota · teste do componente · manual                  |
| CA07 | Dada uma conta arquivada, quando desarquivo, então ela volta para a lista no grupo do tipo dela (Dúvida 6)                                                                                                                   | teste de rota · manual                                        |
| CA08 | Dada uma conta sem transações, quando excluo e confirmo, então ela some de vez                                                                                                                                               | teste de rota · manual                                        |
| CA09 | Dada uma conta com transações, quando tento excluir, então nada é apagado e vejo a mensagem da Dúvida 7                                                                                                                      | teste de rota · teste do componente                           |
| CA10 | Dada uma conta de outro usuário, quando chamo editar, arquivar, desarquivar ou excluir com o id dela, então a resposta é "não encontrada" e nada muda; a listagem nunca traz contas de outro usuário                         | teste de rota                                                 |
| CA11 | Dada a lista, então as contas aparecem nos grupos do artboard, na ordem "Contas bancárias", "Reservas", "Dinheiro", "Cartões de crédito", cada uma com inicial, nome e o rótulo do tipo; grupo sem conta não aparece         | teste do componente · manual                                  |
| CA12 | Dado o formulário aberto, quando uso só o teclado, então o foco começa no nome, fica preso no formulário, Esc fecha sem salvar e o foco volta ao botão que o abriu                                                           | teste do componente · manual (teclado)                        |
| CA13 | Dada a página em 390px de largura, quando abro a lista e o formulário, então nada transborda na horizontal                                                                                                                   | manual (mobile)                                               |
| CA14 | Dada a página Contas, quando a lista está carregando ou a API falha, então vejo o estado de carregando ou de erro, com opção de tentar de novo                                                                               | teste do componente                                           |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa                                                                                                  | `pnpm lint` · `format:check` · `typecheck` · `test` · `build` |

## Comportamento

- **Fluxo:**
  - Criar: "Nova conta" → formulário vazio (tipo "Conta corrente" pré-selecionado) → Salvar → lista atualizada. Cancelar, "×" ou Esc fecham sem gravar.
  - Editar: ação da conta na lista → formulário preenchido → Salvar.
  - Arquivar / desarquivar: ação da conta, sem confirmação (é reversível).
  - Excluir: ação da conta → confirmação ("Excluir a conta Carteira? Essa ação não pode ser desfeita.") → excluída, ou mensagem da Dúvida 7. A confirmação é um diálogo do próprio app, não o `confirm()` do navegador.
- **Dados de quem:** só as contas do usuário atual. Nada é comum a todos.
- **O que aparece:** grupos por tipo com o nome do grupo e a quantidade ("2 contas", "1 conta"); em cada conta, a inicial no quadrado, o nome e o rótulo do tipo. Rótulos dos tipos: "Conta corrente", "Poupança", "Dinheiro", "Cartão de crédito". Saldo e total do grupo entram na T10.
- **Estados da tela:** carregando · vazio (texto simples com o botão "Nova conta"; o estado vazio do design é da T11) · erro (com "Tentar de novo") · sucesso. No formulário: salvando (botão desabilitado) e erro de envio.
- **Mensagens:** as das Dúvidas 3 e 7.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Bloqueia? | Resposta (quem, quando)           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------------------- |
| 1   | **Quanto da tela entra aqui.** A issue é de "criar, editar e arquivar", e a tela completa é da T11. Mas sem uma lista não há onde clicar para editar ou arquivar. Opções: (a) **a lista do artboard, só com nome e tipo** (grupos, inicial, nome, rótulo), que a T10 completa com o saldo e a T11 com o resto, sem jogar nada fora; (b) só a API nesta feature, e toda a interface na T11. Sugestão: **(a)**, porque cada feature entrega algo usável e a lista cresce em camadas.                                                                                                   | sim       | Sugestão aceita (dev, 2026-11-28) |
| 2   | **Formulário sem artboard.** O canvas não tem tela de nova conta. Sugestão: **seguir o modal do `NovaTransacao.dc.html`** (cabeçalho com título e "×", rodapé com "Cancelar" e "Salvar"), com título "Nova conta" / "Editar conta" e três campos: **Nome** (texto), **Tipo** (seletor com os quatro tipos) e **Saldo inicial** (texto em reais, como o "Valor" da transação, mas no tamanho dos outros campos). No celular, o padrão do `MobileNovaTransacao.dc.html`. A diferença do design fica registrada em "Divergências do design". Se preferir, você desenha no canvas antes. | sim       | Sugestão aceita (dev, 2026-11-28) |
| 3   | **Validações e mensagens.** Sugestão: **Nome** obrigatório, sem espaços nas pontas, até 40 caracteres, sem repetir o de outra conta sua (ativa ou arquivada), ignorando maiúsculas: "Informe o nome da conta.", "Use até 40 caracteres.", "Você já tem uma conta com esse nome.". **Tipo** um dos quatro: "Escolha o tipo da conta.". **Saldo inicial** opcional (vazio = zero), em reais, até R$ 10.000.000,00 para mais ou para menos (o banco guarda até uns R$ 21 milhões por valor): "Informe um valor em reais, como 1.234,56." e "O valor máximo é R$ 10.000.000,00.".        | não       | Sugestão aceita (dev, 2026-11-28) |
| 4   | **Editar o saldo inicial.** A issue só cita editar nome e tipo. Mas errar o saldo inicial na digitação é comum, e como o saldo atual é calculado, corrigir o inicial só desloca o saldo, sem corromper nada. Sugestão: **permitir editar o saldo inicial**. Alternativa: seguir a issue à risca, e o erro só se corrige excluindo e recriando (o que fica impossível depois da primeira transação).                                                                                                                                                                                  | não       | Sugestão aceita (dev, 2026-11-28) |
| 5   | **Sinal do saldo inicial.** No banco, entrada é positiva e saída negativa, e o cartão aparece como passivo. Sugestão: no **cartão**, o campo se chama "Saldo devedor inicial", o usuário digita o valor devido em positivo e ele é guardado negativo (o formulário mostra de novo em positivo); um valor negativo digitado ali vira crédito no cartão. Nos **outros tipos**, o valor é guardado como digitado e aceita negativo (cheque especial, ex.: "−200,00"). Ao trocar o tipo na edição, o número digitado continua o mesmo e o sinal segue o tipo novo.                       | sim       | Sugestão aceita (dev, 2026-11-28) |
| 6   | **Onde ficam as arquivadas.** "Some das listas" sem um jeito de voltar torna o arquivamento definitivo. Sugestão: **uma seção recolhida "Arquivadas (n)" no fim da página Contas**, com "Desarquivar" em cada uma; arquivadas não aparecem nos grupos nem (a partir da T14) na escolha de conta de uma transação nova. Se arquivada entra ou não no patrimônio fica para a T10 decidir.                                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-11-28) |
| 7   | **Excluir conta com transações.** Sugestão: a ação "Excluir" fica sempre disponível e, se houver transações, a API recusa e o app mostra **"Essa conta tem transações e não pode ser excluída. Arquive-a para escondê-la das listas."**, com o botão "Arquivar" ao lado. Alternativa: esconder "Excluir" quando houver transações, o que exige a lista saber disso de antemão.                                                                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-11-28) |
| 8   | **Descrição da conta.** O artboard mostra uma segunda linha como "Banco principal · corrente" e "Poupança · rende 100% do CDI", mas a conta não tem esse dado. Sugestão: **mostrar só o rótulo do tipo** nesta feature; descrição ou instituição vira uma issue futura, se fizer falta.                                                                                                                                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-11-28) |
| 9   | **Ordem e "Reordenar".** Sem ordem manual guardada, sugestão: grupos na ordem do artboard e, dentro do grupo, **por ordem de criação** (a mais antiga primeiro, como o seed cria). O botão "Reordenar" fica de fora até haver uma issue para isso.                                                                                                                                                                                                                                                                                                                                   | não       | Sugestão aceita (dev, 2026-11-28) |
| 10  | **Onde ficam as ações da conta.** O artboard não mostra editar/arquivar/excluir na linha. Sugestão: **clicar na conta abre o formulário de edição**, que traz no rodapé, à esquerda, "Arquivar" e "Excluir" (como o "Criar outra depois de salvar" fica à esquerda no Nova transação). Assim a linha continua igual ao design.                                                                                                                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-11-28) |
