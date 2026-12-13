# Spec — #21 Visão geral: saldo, KPIs e período

> O quê e por quê. Rotas, consultas, componentes e formato dos dados ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/21
- **Milestone:** M6 · Dashboard
- **Status:** Aprovada
- **Design:** `Main.dc.html` (topbar com período, "Todas as contas" e "Nova transação"; bloco do saldo total com a variação; faixa Receitas · Despesas · Taxa de poupança · Livre para gastar) e `MobileDashboard.dc.html` (cabeçalho com o mês, saldo, grade 2×2 dos indicadores). O gráfico ao lado do saldo, com o seletor "Receitas × despesas · Saldo · Por categoria", é da T22; os widgets abaixo da faixa são das T23 a T26. **Nenhum artboard tem o estado vazio, nem o filtro de contas no celular** (Dúvidas 3 e 9).

## Objetivo

A Visão geral deixa de ser uma página vazia e responde, num relance, "como está o meu mês?": o saldo total e quanto ele mudou desde o início do mês, as receitas e despesas comparadas com o mês anterior, a taxa de poupança e quanto ainda dá para gastar. Um seletor de período e um filtro de contas no topo valem para tudo o que a tela mostra.

## Contexto

A página existe só com a `Topbar` ("Visão geral" e "Nova transação"). Os dados de que ela precisa já existem em outras telas, mas espalhados:

- **Saldo das contas** e patrimônio (ativos − passivos), calculados a partir das transações (T11, T10).
- **Entradas e saídas de um período**, com filtro de contas (resumo do extrato, T15/T16).
- **Livre para gastar** do mês, com gasto e comprometido (T20).

O que ainda não existe: o saldo numa data qualquer com filtro de contas (para a variação), a comparação com o mês anterior, a taxa de poupança e a média dela. A issue pede que as agregações fiquem no servidor, nunca no cliente.

Esta feature monta a "casca" da Visão geral (topbar com período e contas, saldo, faixa de indicadores e estado vazio), em que as T22 a T26 encaixam os gráficos e widgets.

## Escopo

**Inclui:**

- Seletor de período e filtro de contas na topbar (desktop) e no cabeçalho (celular), guardados na URL.
- Bloco do saldo total: rótulo com o número de contas, valor em destaque e a variação no período.
- Faixa com Receitas, Despesas, Taxa de poupança e Livre para gastar, cada um com a linha de comparação.
- Estados carregando, erro e vazio da tela.
- Layout do celular (cabeçalho com o mês, saldo e grade 2×2).

**Não inclui:**

- Gráfico de receitas × despesas e o seletor de tipo de gráfico (T22).
- Gastos por categoria, calendário, Sankey, saldo por conta e últimas transações (T23 a T26).
- "Orçamento × realizado" e "Próximas contas" como widgets.
- Botão "Buscar ou perguntar… ⌘K" e o Assistente.
- Widgets arrastáveis e personalizáveis (fora de escopo na issue).

## Regras de negócio

| RN   | Resumo                                                  | Como a feature atende                                                                                                                                          |
| ---- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                                | Saldo, indicadores e lista de contas do filtro vêm só das contas e transações do usuário atual; conta de outro usuário na URL é ignorada                       |
| RN02 | **Período padrão é o mês atual**                        | Sem período na URL, vale o mês de hoje em `America/Sao_Paulo` (como em Transações e Orçamentos)                                                                |
| RN03 | **Período e contas valem para a tela toda**             | Saldo, variação, Receitas, Despesas e Taxa de poupança seguem o período e as contas escolhidos; Livre para gastar segue o período (Dúvida 4)                   |
| RN04 | **Saldo total = soma dos saldos das contas filtradas**  | Mesma conta do patrimônio da tela Contas: soma, com sinal, do saldo das contas ativas; transação futura fica de fora (Dúvida 5)                                |
| RN05 | **Variação do saldo = saldo no fim − saldo no início**  | Saldo no último dia do período (ou hoje, se o período ainda não acabou) menos o saldo do dia anterior ao 1º dia; percentual sobre o saldo do início (Dúvida 1) |
| RN06 | **Transferência não é receita nem despesa**             | Fica fora de Receitas, Despesas e Taxa de poupança; move o saldo das contas e, com o filtro, pode mudar o saldo das contas filtradas                           |
| RN07 | **Comparação é com o mês anterior inteiro**             | Receitas e Despesas do período comparadas com as do mês anterior completo, em percentual (Dúvidas 6 e 7)                                                       |
| RN08 | **Taxa de poupança = (receitas − despesas) ÷ receitas** | Do período; pode ser negativa; sem receitas, não há taxa (Dúvida 8)                                                                                            |
| RN09 | **Livre para gastar é o da tela Orçamentos**            | Mesmo valor e mesmas regras da T20 (orçado − gasto − comprometido das categorias orçadas, valor por dia, mês passado e futuro, livre negativo)                 |
| RN10 | **Despesa com data futura**                             | Fora do saldo e, como na T20, contada como comprometido no Livre para gastar; em Receitas e Despesas, segue a Dúvida 7                                         |
| RN11 | **Dinheiro é centavo inteiro**                          | Somas, variações e percentuais partem dos centavos; `R$ 1.234,56` só na exibição                                                                               |
| RN12 | **Só contas ativas**                                    | Conta arquivada não aparece no filtro nem entra no saldo (como em Contas)                                                                                      |

## Critérios de aceite

Exemplo (artboard, hoje = 22/11/2026): saldo de R$ 18.430,55 em 4 contas, R$ 15.892,95 no fim de outubro; receitas de R$ 6.850,00 (outubro: R$ 5.800,00) e despesas de R$ 4.312,40 (outubro: R$ 4.548,90).

| CA   | Dado / Quando / Então                                                                                                                                                                                   | Verificação                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| CA01 | Dado que abro a Visão geral sem nada na URL, então o período é o mês atual, o filtro mostra "Todas as contas" e todos os blocos usam esse período e todas as contas ativas                              | teste do componente · teste de rota                           |
| CA02 | Dado o saldo, então vejo "Saldo total · 4 contas" e "R$ 18.430,55" (Archivo 800 com o número em Plex Mono 64px no desktop, 48px no celular), igual ao patrimônio da tela Contas com as mesmas contas    | teste de rota · teste do componente · manual (artboard)       |
| CA03 | Dado um saldo que subiu no período, então a linha abaixo mostra "↑ R$ 2.537,60 (16,0%) desde 1º de novembro" em Positivo; caiu → "↓" em Alerta, valor sem sinal; sem variação → texto neutro (Dúvida 1) | teste do util · teste do componente                           |
| CA04 | Dado um saldo de início zero ou negativo, então a variação aparece sem o percentual (Dúvida 1)                                                                                                          | teste do util                                                 |
| CA05 | Dadas receitas e despesas no período, então a faixa mostra os totais (R$ 6.850,00 e R$ 4.312,40), sem transferências, e "↑ 18,1% vs outubro" / "↓ 5,2% vs outubro" (Dúvida 6)                           | teste de rota · teste do componente                           |
| CA06 | Dado que as receitas subiram ou as despesas caíram, então a comparação fica em Positivo; receitas que caíram ou despesas que subiram ficam em Alerta (Dúvida 6)                                         | teste do componente                                           |
| CA07 | Dado um mês anterior sem receitas (ou sem despesas), então a comparação daquele indicador não mostra percentual (Dúvida 6)                                                                              | teste do util · teste do componente                           |
| CA08 | Dadas receitas e despesas, então a Taxa de poupança mostra "37,0%" e a linha de comparação da Dúvida 8; despesas maiores que receitas → taxa negativa; sem receitas → "—"                               | teste do util · teste do componente                           |
| CA09 | Dado o mês com orçamento, então "Livre para gastar" mostra o mesmo valor da tela Orçamentos para o mês e "Até 30/11 · cerca de R$ 31 por dia" (Dúvida 4)                                                | teste de rota · teste do componente                           |
| CA10 | Dado o mês sem orçamento, então o cartão Livre para gastar mostra o estado da Dúvida 4, com caminho para criar o orçamento                                                                              | teste do componente                                           |
| CA11 | Dado o seletor de período, quando escolho outro mês, então todos os blocos passam a ser desse mês, a etiqueta e a URL mudam, e a comparação passa a ser com o mês anterior a ele (Dúvida 2)             | teste do componente · manual                                  |
| CA12 | Dado o filtro de contas, quando escolho uma ou mais contas, então saldo, número de contas, variação, Receitas, Despesas e Taxa de poupança consideram só elas, e a URL guarda a escolha (Dúvida 3)      | teste de rota · teste do componente                           |
| CA13 | Dada uma transferência entre uma conta filtrada e outra fora do filtro, então ela muda o saldo e a variação, mas não entra em Receitas, Despesas nem Taxa de poupança                                   | teste de rota                                                 |
| CA14 | Dada uma URL com conta de outro usuário, arquivada ou inexistente, ou período inválido, então ela é ignorada e a tela abre como sem o parâmetro                                                         | teste de rota · teste do componente                           |
| CA15 | Dado um usuário sem transações, então vejo o estado vazio da Dúvida 9, com o botão "Nova transação"; sem contas, o caminho para criar a primeira conta                                                  | teste do componente · manual                                  |
| CA16 | Dado que os dados carregam ou falham, então a tela mostra carregando ou erro (com "Tentar de novo"), sem números parciais                                                                               | teste do componente                                           |
| CA17 | Dada a tela aberta, quando lanço, edito ou excluo uma transação ou mudo uma conta ou orçamento, então saldo e indicadores se atualizam sem recarregar a página                                          | teste do componente · manual                                  |
| CA18 | Dada a página em 390px, então vejo o cabeçalho com o mês, o saldo e a grade 2×2 do `MobileDashboard`, sem rolagem horizontal                                                                            | manual (mobile)                                               |
| CA19 | Dado um leitor de tela, então as setas da variação e das comparações são lidas como "subiu"/"caiu", e período e filtro são botões com nome acessível                                                    | teste do componente                                           |
| CA20 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa                                                                             | `pnpm lint` · `format:check` · `typecheck` · `test` · `build` |

## Comportamento

- **Fluxo:** abre a Visão geral → mês atual, todas as contas → troca o mês ou escolhe contas → todos os blocos atualizam e a URL muda. "Nova transação" continua na topbar.
- **Dados de quem:** só as contas, transações e orçamentos do usuário atual.
- **O que aparece:**
  - **Topbar (desktop):** título "Visão geral", botão do período ("1 – 30 nov 2026", com ícone de calendário), botão "Todas as contas" (com seta) e "Nova transação", na ordem do artboard.
  - **Cabeçalho (celular):** marca, botão do mês ("Novembro 2026", com seta, 44px de altura) e avatar.
  - **Saldo:** rótulo mono 11px em caixa alta "Saldo total · N contas" (singular com 1 conta), "R$" em Cinza de apoio e o valor em Plex Mono 64px (48px no celular), e a linha de variação (13px no celular).
  - **Faixa (desktop):** 4 células lado a lado, separadas por linhas, com rótulo mono, valor em Archivo 800 28px e a linha de comparação 13px; Livre para gastar com o fundo destacado do artboard.
  - **Grade (celular):** 2×2 com "Receitas", "Despesas", "Poupança" e "Livre para gastar", valor 22px **sem centavos** e comparação curta em mono 12px ("↑ 18,1%", "média 22,8%", "~R$ 31/dia até 30/11").
- **Estados da tela:** carregando · vazio (Dúvida 9) · erro · sucesso. Ao trocar período ou contas, os números anteriores podem ficar até chegarem os novos (detalhe no plano).
- **Mensagens:** "desde 1º de novembro", "vs outubro", "Média dos últimos 6 meses", "Até 30/11 · cerca de R$ 31 por dia", "Todas as contas"; as do vazio e do erro ("Não foi possível carregar a visão geral.", "Tentar de novo") ficam no plano.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Bloqueia? | Resposta (quem, quando)           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Saldo e variação com outro período.** O artboard mostra o saldo de hoje e "desde 1º de novembro". Sugestão: **mês atual** → saldo de hoje e "desde 1º de <mês>"; **mês passado** → saldo no último dia do mês e "em <mês>" (fim − saldo do dia anterior ao 1º); **mês futuro** → saldo de hoje, sem linha de variação. Percentual sobre o saldo do início, **omitido quando ele é zero ou negativo** (o percentual perde sentido). Alternativa: o saldo é sempre o de hoje e só a variação segue o período. | sim       | Sugestão aceita (dev, 2026-12-13) |
| 2   | **Seletor de período.** O desktop mostra um intervalo ("1 – 30 nov 2026") e o celular, um mês ("Novembro 2026"). A T16 tem setas de mês e "Personalizado". Sugestão: **só mês** nesta feature (setas ‹ › e lista dos meses), na URL como `?mes=2026-11`, igual a Orçamentos; o rótulo do desktop segue o artboard. Intervalo personalizado complica a comparação "vs mês anterior" e a taxa de poupança. Alternativa: o mesmo seletor da T16, comparando com o intervalo anterior de mesmo tamanho.           | sim       | Sugestão aceita (dev, 2026-12-13) |
| 3   | **Filtro de contas.** Sugestão: **seleção múltipla** das contas ativas (com "Todas as contas"), como o filtro de conta do extrato (T16), na URL como `?conta=…`; o botão mostra "Todas as contas", o nome da conta ou "2 contas". **No celular**, o artboard não tem o filtro: sugestão, uma linha abaixo do cabeçalho com o mesmo botão. Alternativa: no celular, só o período, sem filtro de contas.                                                                                                        | sim       | Sugestão aceita (dev, 2026-12-13) |
| 4   | **Livre para gastar e o filtro de contas.** Orçamento não é por conta, então o valor não tem como seguir o filtro. Sugestão: **Livre para gastar ignora o filtro de contas** e segue só o mês (com as regras da T20 para passado, futuro, negativo e zero). **Mês sem orçamento:** a célula mostra "Sem orçamento" e o link "Criar orçamento →" para `/orcamentos?mes=…`. Alternativa: esconder a célula quando houver filtro de contas.                                                                      | sim       | Sugestão aceita (dev, 2026-12-13) |
| 5   | **"Saldo total" é o patrimônio?** Sugestão: **sim**, soma com sinal de todas as contas ativas (o cartão de crédito com fatura entra negativo), igual ao número em destaque da tela Contas. Alternativa: somar só os ativos.                                                                                                                                                                                                                                                                                   | não       | Sugestão aceita (dev, 2026-12-13) |
| 6   | **Comparação com o mês anterior.** Sugestão: percentual com 1 casa ("↑ 18,1% vs outubro"); **cor pelo efeito no bolso**: receita subindo e despesa caindo em Positivo, o contrário em Alerta (o artboard pinta a despesa que caiu de verde); variação zero em Cinza de apoio sem seta; mês anterior zerado → "Sem receitas em outubro" / "Sem despesas em outubro", sem percentual.                                                                                                                           | não       | Sugestão aceita (dev, 2026-12-13) |
| 7   | **Mês incompleto e despesa futura.** No dia 10, comparar o mês até agora com outubro inteiro faz as despesas sempre parecerem menores. O artboard compara com o mês anterior inteiro. Sugestão: **seguir o artboard** (mês anterior inteiro) e, como no resumo do extrato (T15), **Receitas e Despesas somam o mês inteiro, inclusive o lançado com data futura**. Alternativa: só até hoje no mês atual, e a comparação também até o mesmo dia do mês anterior.                                              | sim       | Sugestão aceita (dev, 2026-12-13) |
| 8   | **Linha da Taxa de poupança.** A issue pede comparar com o mês anterior; o artboard mostra "Média dos últimos 6 meses: 22,8%". Sugestão: **seguir o artboard**, com a média das taxas dos 6 meses anteriores ao período (mês sem receita fica fora da média). Taxa com 1 casa, negativa com "−". Alternativa: "↑ 4,2 p.p. vs outubro".                                                                                                                                                                        | não       | Sugestão aceita (dev, 2026-12-13) |
| 9   | **Estado vazio (sem artboard).** Sugestão: **sem contas** → no lugar do saldo e da faixa, "Comece criando uma conta" com o botão para `/contas`. **Com contas e nenhuma transação** (em qualquer mês) → o saldo aparece (os saldos iniciais valem), e no lugar da faixa, "Nenhuma transação ainda" com o botão "Nova transação". Um mês sem transações, para quem já tem outras, **não é vazio**: a faixa mostra R$ 0,00.                                                                                     | não       | Sugestão aceita (dev, 2026-12-13) |
