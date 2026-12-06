# Spec — #14 Lançar receita ou despesa

> O quê e por quê. Rotas, campos de banco, componentes e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/14
- **Milestone:** M3 · Transações
- **Status:** Implementada
- **Design:** `NovaTransacao.dc.html` (modal sobre a tela, desktop) e `MobileNovaTransacao.dc.html` (tela cheia com teclado numérico). O botão "Nova transação" aparece na topbar de `Main.dc.html` e `Transacoes.dc.html`. **Não há artboard das escolhas de categoria, conta e data no celular nem dos estados de erro e de "salvo"** (Dúvidas 9 e 12).

## Objetivo

O usuário lança uma despesa ou receita em poucos segundos, de qualquer tela, e vê os saldos das contas e os totais das categorias já atualizados.

## Contexto

O banco já tem a tabela de transações (valor com sinal, data sem hora, conta, categoria opcional), e o seed cria 12 meses delas. Contas (T09) e categorias (T13) já têm CRUD, e as telas de Contas e Categorias calculam saldo, histórico e total do mês a partir das transações. Ainda não há nenhuma rota de transações na API nem jeito de criar uma pela interface.

O que já existe e esta feature aproveita:

- O `Dialog` e o `DialogHeader` (T09), que no celular ocupam a tela inteira com o cabeçalho "Cancelar · título · ação" do `MobileNovaTransacao`.
- O botão "+" da tab bar, que hoje leva para `/transacoes/nova`, uma página só com a topbar (Dúvida 3).
- A regra da T11 de que o saldo atual soma só as transações até hoje: lançar com data futura não muda o saldo de hoje.

O extrato (lista de transações) é a T15, que depende desta; transferência é a T18, parcelamento a T27, recorrência a T28 e regras de categorização a T29.

## Escopo

**Inclui:**

- Botão "Nova transação" nas topbars da Visão geral e de Transações (desktop), o "+" da tab bar (celular) e o atalho `N`, todos abrindo o mesmo formulário.
- Formulário com tipo (Despesa/Receita), valor, descrição, data (atalhos Hoje e Ontem, mais um seletor de outra data), conta e categoria.
- Desktop: modal do artboard, com "Criar outra depois de salvar", Cancelar e Salvar (`⌘↵`).
- Celular: tela cheia com o teclado numérico do artboard e as linhas Categoria, Conta e Data.
- Validação igual no formulário e na API; valor zerado ou vazio não salva.
- Depois de salvar, os saldos e totais das telas de Contas, Categorias e patrimônio refletem a transação sem recarregar a página.

**Não inclui:**

- Extrato e lista de transações (T15); ver Dúvida 1.
- Transferência, a terceira opção do seletor de tipo (T18); ver Dúvida 2.
- Compra parcelada (T27), "Repetir" (T28), tags e anexos (fora da issue) e a sugestão "Sugerida pela regra…" (T29), que aparecem no artboard.
- A linha "Parcelas" do artboard mobile (T27) e o complemento "· fatura dez" ao lado do nome do cartão (fatura não existe ainda).
- Editar e excluir transação (T17).
- Observação (`note`) da transação: o banco tem o campo, mas nem a issue nem o artboard o mostram.

## Regras de negócio

| RN   | Resumo                                     | Como a feature atende                                                                                                                         |
| ---- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Transação é do usuário**                 | A conta e a categoria escolhidas precisam ser do usuário atual; id de outra pessoa responde como inexistente                                  |
| RN02 | **Valor é positivo no formulário**         | O usuário digita sempre um valor maior que zero; o sinal vem do tipo (despesa grava negativo, receita positivo), como o banco já faz          |
| RN03 | **Valor tem limite**                       | O valor vai de R$ 0,01 a R$ 10.000.000,00, o mesmo teto do saldo inicial das contas (cabe no inteiro do banco)                                |
| RN04 | **Categoria acompanha o tipo**             | Despesa só aceita categoria ou subcategoria de despesa; receita, de receita. Trocar o tipo limpa a categoria escolhida                        |
| RN05 | **Categoria é obrigatória**                | Receita e despesa sempre têm categoria; só a transferência (T18) fica sem (Dúvida 6)                                                          |
| RN06 | **Conta ativa**                            | Só contas não arquivadas aparecem e são aceitas (combinado na T09)                                                                            |
| RN07 | **Data é dia, sem hora**                   | "Hoje" e "Ontem" são calculados em `America/Sao_Paulo`; datas passadas e futuras são aceitas (Dúvida 8)                                       |
| RN08 | **Saldo de hoje ignora o futuro**          | Transação com data futura entra no saldo só no dia dela (regra da T11), mas já conta no total do mês da categoria se for do mês atual         |
| RN09 | **Mesmas regras no web e na API**          | O formulário valida antes de enviar e a API valida de novo; a mensagem é a mesma nos dois                                                     |
| RN10 | **Salvar atualiza o que depende do saldo** | Saldo, histórico e última transação da conta, patrimônio e total do mês da categoria passam a incluir a transação                             |
| RN11 | **Lança em categoria ou subcategoria**     | A transação pode ir para uma categoria ou para uma subcategoria dela; na subcategoria, soma no total dela e no da categoria-pai (RN10 da T13) |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                                                    | Verificação                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dado o desktop, quando clico em "Nova transação" na Visão geral ou em Transações, então abre o modal do artboard, com o foco no valor                                                                                                                    | teste do componente · manual                        |
| CA02 | Dado o celular, quando toco no "+" da tab bar, então abre a tela cheia com o teclado numérico, e as teclas montam o valor em centavos (`7`,`6`,`0`,`0`,`0` → 760,00)                                                                                     | teste do componente · manual                        |
| CA03 | Dado o formulário, quando vejo os campos, então há tipo, valor, descrição, data (Hoje, Ontem e outra data), conta e categoria, com Despesa e Hoje marcados ao abrir                                                                                      | teste do componente                                 |
| CA04 | Dado um valor zerado ou vazio, quando tento salvar (botão, `⌘↵` ou Salvar do celular), então nada é gravado e o erro aparece no campo valor                                                                                                              | teste do componente · teste de rota                 |
| CA05 | Dado o tipo Receita, quando vejo as categorias, então só aparecem as de receita, e trocar o tipo limpa a categoria escolhida (RN04)                                                                                                                      | teste do componente                                 |
| CA06 | Dados os campos válidos, quando salvo, então a transação é gravada com o sinal do tipo, o formulário fecha e os saldos de Contas e os totais de Categorias já mostram o valor                                                                            | teste de rota · teste do componente · manual        |
| CA07 | Dado "Criar outra depois de salvar" marcado, quando salvo, então o modal continua aberto, limpo para o próximo lançamento (Dúvida 11), e avisa que a anterior foi salva                                                                                  | teste do componente · manual                        |
| CA08 | Dada uma tela do app sem campo em foco nem modal aberto, quando aperto `N`, então o modal abre; com foco num campo, `N` só digita a letra                                                                                                                | teste do componente · manual                        |
| CA09 | Dado o modal aberto, quando aperto `⌘↵` (ou `Ctrl+↵`), então salva como o botão Salvar                                                                                                                                                                   | teste do componente · manual                        |
| CA10 | Dados Hoje e Ontem, quando escolho um, então a data gravada é o dia em São Paulo; pelo seletor, escolho qualquer outra data (RN07)                                                                                                                       | teste do componente · teste de rota                 |
| CA11 | Dada a escolha de conta, quando abro, então só aparecem contas ativas, e a API recusa conta arquivada (RN06)                                                                                                                                             | teste do componente · teste de rota                 |
| CA12 | Dados dois usuários, quando um envia conta ou categoria do outro, então a API responde como inexistente e nada é gravado (RN01)                                                                                                                          | teste de rota                                       |
| CA13 | Dada uma categoria de outro tipo, valor fora do limite ou data inválida, quando a API recebe, então recusa com a mesma mensagem do formulário (RN03, RN04, RN09)                                                                                         | teste de rota · teste do schema                     |
| CA14 | Dada uma transação com data futura, quando salvo, então o saldo de hoje da conta não muda (RN08)                                                                                                                                                         | teste de rota                                       |
| CA15 | Dado o usuário sem conta ativa ou sem categoria do tipo, quando abre o formulário, então vê uma mensagem com o caminho para criar uma, em vez de um seletor vazio                                                                                        | teste do componente · manual                        |
| CA16 | Dada a falha ao salvar, quando acontece, então o formulário mostra o erro e mantém tudo o que foi digitado                                                                                                                                               | teste do componente                                 |
| CA17 | Dado o modal aberto, quando uso só o teclado, então preencho, salvo e fecho com Esc, e o foco volta a quem abriu                                                                                                                                         | manual                                              |
| CA18 | Dada a tela, quando comparada aos artboards, então espaçamento, tipografia, cores e textos batem, nos pontos que o artboard cobre                                                                                                                        | manual (dev)                                        |
| CA19 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                                                       | `pnpm lint` · `format:check` · `typecheck` · `test` |
| CA20 | Dada uma categoria com subcategorias, quando a escolho no desktop ou no celular, então posso escolher uma subcategoria dela (ou ficar na categoria), e ao salvar a transação é gravada nela e soma no total da subcategoria e no da categoria-pai (RN11) | teste do componente · teste de rota · manual        |

## Comportamento

- **Fluxo (desktop):** "Nova transação" ou `N` → modal com Despesa e Hoje marcados e o foco no valor → digita valor, descrição, escolhe categoria (e conta, se não for a sugerida) → Salvar ou `⌘↵` → modal fecha e as telas abertas atualizam. Com "Criar outra" marcado, o modal limpa e continua aberto.
- **Fluxo (celular):** "+" → tela cheia com título "Nova despesa" (ou "Nova receita") → teclado numérico monta o valor → linhas Categoria, Conta e Data abrem a escolha de cada uma (Dúvida 9) → Salvar no cabeçalho.
- **Dados de quem:** tudo do usuário atual; contas e categorias oferecidas são só as dele.
- **O que aparece:**
  - Seletor de tipo: **Despesa · Receita** (Dúvida 2).
  - Valor grande, com "−R$" em despesa e "+R$" em receita, e o número em verde na receita, como no artboard.
  - Categorias em chips com a bolinha de cor, só do tipo escolhido; ao escolher uma categoria com subcategorias, uma segunda fileira de chips mostra as subcategorias dela (escolha opcional; RN11). No celular, a linha mostra "Categoria › Subcategoria".
  - Conta: nome das contas ativas, com a sugerida já escolhida (Dúvida 10).
  - Data: Hoje e Ontem como botões e um botão de calendário para outra data; no celular, a linha mostra "Ontem, 21 nov" (formato do artboard).
- **Estados da tela:** carregando (contas e categorias) · sem contas ou sem categorias (CA15) · erro ao carregar · erro ao salvar · salvo.
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - Valor vazio ou zero: "Informe um valor maior que zero."
  - Valor acima do teto: "O valor máximo é R$ 10.000.000,00."
  - Sem categoria: "Escolha uma categoria."
  - Categoria do tipo errado: "Escolha uma categoria de despesa." / "…de receita."
  - Sem conta: "Escolha uma conta."
  - Data inválida: "Informe uma data válida."
  - Salva com "Criar outra": "Transação salva. Pode lançar a próxima."
  - Sem contas: "Crie uma conta antes de lançar transações." com link para Contas.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Bloqueia? | Resposta (quem, quando)                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------- |
| 1   | **"A transação aparece no extrato".** O extrato é a T15, que depende desta. Sugestão: **nesta feature, a prova é a atualização de saldos (Contas) e totais (Categorias)**; "aparece no extrato" vira CA da T15 (a lista nascerá já invalidada pela criação). Alternativa: uma lista mínima das últimas transações na página Transações, que a T15 substituiria.                                                                                                                            | sim       | Sugestão aceita (dev, 2026-12-01)                                             |
| 2   | **Opção Transferência no seletor.** O artboard tem três opções; a transferência é a T18. Sugestão: **mostrar só Despesa e Receita** (o seletor em duas colunas) e a T18 acrescenta a terceira. Alternativa: mostrar Transferência desabilitada, o que parece um botão quebrado.                                                                                                                                                                                                            | sim       | Sugestão aceita (dev, 2026-12-01)                                             |
| 3   | **Onde o formulário mora.** Ele abre pelo botão (Visão geral e Transações), pelo `N` em qualquer tela e pelo "+" da tab bar, que hoje leva à página `/transacoes/nova`. Sugestão: **um único modal montado na moldura do app**, aberto pelos três caminhos sem trocar de página (salvar mantém o usuário onde estava); no celular, o mesmo `Dialog` em tela cheia. A rota `/transacoes/nova` deixa de existir (cai na 404). Alternativa: manter a rota, que abre o modal sobre Transações. | sim       | Sugestão aceita (dev, 2026-12-01)                                             |
| 4   | **Onde fica o botão "Nova transação" no desktop.** O artboard o mostra nas topbars da Visão geral e de Transações. Sugestão: **só nessas duas**, como no design; nas outras telas, o atalho `N`. Alternativa: também em Contas e Categorias.                                                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-12-01)                                             |
| 5   | **Descrição obrigatória?** Lançar rápido pede poucos campos, mas o extrato precisa de um texto. Sugestão: **opcional**; vazia, grava o nome da categoria (ou "Categoria › Subcategoria"). Limite de 80 caracteres. Alternativa: obrigatória.                                                                                                                                                                                                                                               | sim       | Sugestão aceita (dev, 2026-12-01)                                             |
| 6   | **Categoria obrigatória?** O banco aceita transação sem categoria (por causa da transferência). Sugestão: **obrigatória para receita e despesa**, para os totais e orçamentos fecharem. Alternativa: opcional, aparecendo como "Sem categoria".                                                                                                                                                                                                                                            | sim       | Sugestão aceita (dev, 2026-12-01)                                             |
| 7   | **Subcategoria no desktop.** Os chips do artboard mostram só as categorias, mas o mobile mostra "Lazer › Shows". Sugestão: **ao escolher uma categoria que tem subcategorias, aparece uma segunda fileira de chips com elas**; escolher uma é opcional (sem escolher, fica na categoria). Alternativa: só categorias de primeiro nível nesta feature.                                                                                                                                      | sim       | Sugestão aceita, e lançar em subcategoria é obrigatório ter (dev, 2026-12-01) |
| 8   | **Limite de data.** Sugestão: **qualquer data válida**, passada ou futura (conta a pagar na semana que vem), sem limite além de o dia existir. Alternativa: travar em, por exemplo, até um ano no futuro.                                                                                                                                                                                                                                                                                  | não       | Sugestão aceita (dev, 2026-12-01)                                             |
| 9   | **Escolhas no celular.** O artboard mostra as linhas Categoria, Conta e Data com seta, mas não o que abre. Sugestão: **cada linha abre um passo dentro do mesmo diálogo** (lista com voltar, como uma sub-tela): categorias com as subcategorias recuadas; contas; Hoje, Ontem e o seletor de data do sistema. A descrição fica num campo logo abaixo do valor, no lugar do texto do artboard. Se preferir, você desenha esses passos antes do plano.                                      | sim       | Sugestão aceita (dev, 2026-12-01)                                             |
| 10  | **Conta sugerida.** Sugestão: **a última conta usada neste navegador**; na primeira vez, a primeira conta ativa na ordem da tela de Contas. Alternativa: sempre a primeira, ou nenhuma (obrigando escolher).                                                                                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-12-01)                                             |
| 11  | **"Criar outra depois de salvar".** Sugestão: depois de salvar, **mantém tipo, conta e data, limpa valor, descrição e categoria** e volta o foco ao valor; a marcação fica lembrada enquanto a página estiver aberta. O artboard mobile não tem essa opção: no celular, salvar sempre fecha. Alternativa: manter também a categoria.                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-12-01)                                             |
| 12  | **Atalhos e teclado.** Sugestão: `N` (sem Ctrl, ⌘ ou Alt) abre o modal em qualquer tela do app, exceto com foco num campo de texto ou com outro modal aberto; `⌘↵` no Mac e `Ctrl+↵` nos outros sistemas salvam, e a dica no botão mostra a tecla do sistema. No celular, o teclado do artboard substitui o do sistema no valor.                                                                                                                                                           | não       | Sugestão aceita (dev, 2026-12-01)                                             |
| 13  | **Receita em cartão de crédito.** Uma receita no cartão (estorno, por exemplo) reduz a fatura. Sugestão: **aceitar** qualquer conta ativa nos dois tipos; o cartão não tem regra especial nesta feature. Alternativa: só despesa no cartão.                                                                                                                                                                                                                                                | não       | Sugestão aceita (dev, 2026-12-01)                                             |
