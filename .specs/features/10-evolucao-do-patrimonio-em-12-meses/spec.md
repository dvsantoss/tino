# Spec — #10 Evolução do patrimônio em 12 meses

> O quê e por quê. Rotas, consultas, componentes e formato dos dados ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/10
- **Milestone:** M3 · Transações
- **Status:** Implementada (revisada em 2026-12-01: tooltip)
- **Design:** `Contas.dc.html` (seção "Patrimônio": linha de variação, gráfico e rótulos dos meses). **Não há artboard do celular, nem de patrimônio negativo ou sem variação** (Dúvidas 3, 4 e 6).

## Objetivo

A seção "Patrimônio" da tela Contas passa a mostrar para onde o patrimônio está indo: um gráfico de linha dos últimos 12 meses e, sob o número em destaque, quanto ele subiu ou caiu nesse período.

## Contexto

A T11 entregou o patrimônio de hoje (ativos − passivos), os saldos calculados e o mini-gráfico por conta. Ela já calcula o saldo de uma conta numa data (saldo inicial + transações até o dia), que a T10 reaproveita para cada fim de mês. A seção ficou sem a altura do gráfico (Dúvida 6 da T11); agora ela ganha a linha de variação e o gráfico, na disposição do artboard.

## Escopo

**Inclui:**

- Linha de variação sob o número em destaque: "↑ R$ 7.945,65 nos últimos 12 meses".
- Gráfico de linha com 12 pontos, área suave sob a linha, 3 linhas de grade tracejadas e os rótulos dos meses.
- O gráfico em largura de celular (Dúvida 6).
- Tooltip no gráfico: ao passar o mouse (ou tocar), o mês e o patrimônio do ponto mais próximo (Dúvida 5, revisada).

**Não inclui:**

- Saldo calculado, patrimônio e mini-gráfico por conta (já entregues na T11).
- Seleção de período e detalhes por conta no tooltip (ativos, passivos, variação sobre o mês anterior).
- Rendimento automático da poupança.
- Evolução por conta ou por tipo de conta.

## Regras de negócio

| RN   | Resumo                                         | Como a feature atende                                                                                                                    |
| ---- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**                       | A série usa só as contas e transações do usuário atual                                                                                   |
| RN02 | **Os 12 pontos**                               | Os 11 fins de mês anteriores ao atual e o dia de hoje; o último ponto é o patrimônio de hoje (Dúvida 1)                                  |
| RN03 | **Patrimônio de um ponto = soma dos saldos**   | Soma, com sinal, do saldo (saldo inicial + transações até a data) de cada conta ativa; é o mesmo ativos − passivos do número em destaque |
| RN04 | **Só as contas ativas de hoje**                | Arquivada fica fora de todos os pontos (RN06 da T11); arquivar ou desarquivar uma conta muda o passado do gráfico (Dúvida 2)             |
| RN05 | **Transferência não altera o patrimônio**      | As duas pontas se anulam em qualquer ponto da série                                                                                      |
| RN06 | **Transação futura fica de fora**              | Só entra no ponto do dia em que chega (mesma regra da T11)                                                                               |
| RN07 | **Variação = patrimônio de hoje − 1º ponto**   | Em centavos; o sinal diz se subiu ou caiu (Dúvida 3)                                                                                     |
| RN08 | **Dinheiro é centavo inteiro**                 | Somas e variação partem dos centavos; `R$ 1.234,56` só na exibição                                                                       |
| RN09 | **O tooltip só repete o que o gráfico já tem** | Mês e patrimônio do ponto vêm dos mesmos 12 pontos da série; não há consulta nova                                                        |

## Critérios de aceite

Exemplo (artboard): patrimônio de R$ 9.200,00 no primeiro ponto (fim de dez) e R$ 17.145,65 hoje, variação de R$ 7.945,65.

| CA   | Dado / Quando / Então                                                                                                                                                                                                  | Verificação                                                   |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| CA01 | Dado o dia de hoje, então a série tem 12 pontos: o fim de cada um dos 11 meses anteriores e hoje, em ordem do mais antigo para o mais recente                                                                          | teste de rota                                                 |
| CA02 | Dadas contas com saldo inicial e transações, então cada ponto é a soma dos saldos das contas ativas até a data do ponto, e o último ponto é igual ao patrimônio em destaque                                            | teste de rota · teste do util                                 |
| CA03 | Dada uma transferência entre duas contas minhas, então nenhum ponto da série muda                                                                                                                                      | teste de rota                                                 |
| CA04 | Dada uma transação com data depois de hoje, então ela não entra em nenhum ponto, nem no último                                                                                                                         | teste de rota                                                 |
| CA05 | Dada uma conta arquivada com saldo, então ela não entra em nenhum ponto da série                                                                                                                                       | teste de rota                                                 |
| CA06 | Dadas transações de outro usuário, então elas nunca entram na série                                                                                                                                                    | teste de rota                                                 |
| CA07 | Dada uma série que sobe, então a linha de variação mostra "↑ R$ 7.945,65 nos últimos 12 meses" em Positivo, mono 13px                                                                                                  | teste do componente · manual (seed)                           |
| CA08 | Dada uma série que cai, então a linha mostra "↓ R$ … nos últimos 12 meses" em Alerta, com o valor sem sinal (Dúvida 3)                                                                                                 | teste do util · teste do componente                           |
| CA09 | Dada uma variação zero, então a linha mostra "Sem variação nos últimos 12 meses" em Cinza de apoio (Dúvida 3)                                                                                                          | teste do componente                                           |
| CA10 | Dada a série, então o gráfico liga os 12 pontos igualmente espaçados, na escala do menor ao maior valor da série, com área sob a linha e 3 linhas de grade tracejadas                                                  | teste do util · manual (artboard)                             |
| CA11 | Dada uma série constante (ex.: conta sem transações), então a linha é reta no meio do gráfico                                                                                                                          | teste do util                                                 |
| CA12 | Dados os 12 pontos, então os rótulos embaixo mostram o mês de cada um em minúsculas e abreviado ("dez" … "nov"), o último sendo o mês atual                                                                            | teste do util · teste do componente                           |
| CA13 | Dada a tela carregada, quando crio, edito, arquivo, desarquivo ou excluo uma conta, então o gráfico e a variação se atualizam sem recarregar a página                                                                  | teste do componente · manual                                  |
| CA14 | Dado que a série carrega ou falha, então a tela toda mostra carregando ou erro (com "Tentar de novo"), sem número ou gráfico parcial                                                                                   | teste do componente                                           |
| CA15 | Dado um leitor de tela, então o gráfico é decorativo (como no artboard) e a variação é lida como texto, com "subiu"/"caiu" além da seta (Dúvida 5)                                                                     | teste do componente · manual                                  |
| CA16 | Dada a página em 390px, então nada transborda na horizontal, o gráfico fica menor e os rótulos dos meses são alternados para caber (Dúvida 6)                                                                          | manual (mobile)                                               |
| CA18 | Dado o gráfico, quando passo o mouse sobre ele, então aparece um cartão com o mês ("out 2026"; o último ponto, "hoje") e o patrimônio do ponto mais próximo do mouse, com uma linha vertical e um marcador nesse ponto | teste do util · teste do componente · manual                  |
| CA19 | Dado o tooltip aberto, quando o mouse sai do gráfico, então o cartão, a linha e o marcador somem                                                                                                                       | teste do componente                                           |
| CA20 | Dado o celular, quando toco ou arrasto o dedo no gráfico, então o mesmo cartão acompanha o dedo e a página ainda rola na vertical                                                                                      | manual (mobile)                                               |
| CA21 | Dado o tooltip, então ele não desloca o layout, não recebe foco e fica `aria-hidden`, como o gráfico; patrimônio negativo aparece com "−"                                                                              | teste do componente                                           |
| CA17 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa, inclusive os testes da T09 e da T11                                                       | `pnpm lint` · `format:check` · `typecheck` · `test` · `build` |

## Comportamento

- **Fluxo:** nada a fazer: a seção "Patrimônio" abre com número, quadro Ativos/Passivos, variação e gráfico. Toda mudança numa conta atualiza tudo.
- **Dados de quem:** só as contas e transações do usuário atual.
- **O que aparece:**
  - **Variação:** abaixo do número em destaque, em IBM Plex Mono 13px, com a seta, o valor com centavos e "nos últimos 12 meses".
  - **Gráfico:** abaixo do bloco número + quadro, com 200px de altura, linhas tracejadas a 25%, 50% e 75%, linha Tinta de 2px e área com 5% de opacidade, de ponta a ponta da seção. Rótulos dos meses em Plex Mono 12px, Cinza de apoio, distribuídos de ponta a ponta. Espaçamento da seção como no artboard (32px em cima, 24px embaixo, 24px entre os blocos).
  - **Tooltip:** cartão pequeno (fundo Papel, borda `line`, mono 12px) acima do ponto, com o mês em Cinza de apoio e o patrimônio em Plex Mono; nas pontas, o cartão se alinha à borda para não cortar. Linha vertical tracejada e marcador de 8px em Tinta no ponto.
  - **Escala:** do menor ao maior valor da série (o artboard usa uma escala fixa só por ser estático); o menor fica embaixo e o maior em cima.
- **Estados da tela:** carregando · vazio · erro · sucesso, os mesmos da T11, valendo para a tela toda. Sem contas ativas, o estado vazio da T11 continua e não mostra gráfico.
- **Mensagens:** "nos últimos 12 meses", "Sem variação nos últimos 12 meses" e as de carregando e erro da T09 ("Carregando contas…", "Não foi possível carregar as contas.").

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Bloqueia? | Resposta (quem, quando)                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | **Quais são os 12 pontos.** O artboard tem 12 rótulos (dez … nov) e a variação é o último ponto menos o primeiro. Sugestão: **os 11 fins de mês anteriores e hoje**, rótulo = mês do ponto (o último é o mês atual). A variação compara hoje com o fim do mês de 11 meses atrás, e o texto "últimos 12 meses" fica um pouco aproximado. Alternativa: 13 pontos (12 fins de mês + hoje), que cobre 12 meses cheios, mas foge dos 12 rótulos do artboard. | sim       | Sugestão aceita (dev, 2026-12-01)                                                                               |
| 2   | **Contas arquivadas e novas no passado.** Sugestão: **só as contas ativas de hoje, com o saldo inicial valendo desde o primeiro ponto**, igual ao mini-gráfico da T11 e à RN06. Efeito: arquivar uma conta com saldo reescreve o passado do gráfico, e uma conta criada hoje aparece desde o início. Alternativa: respeitar a data de criação e de arquivamento de cada conta, mais fiel e bem mais complexo.                                           | sim       | Sugestão aceita (dev, 2026-12-01)                                                                               |
| 3   | **Variação negativa e zero.** O artboard só mostra a alta. Sugestão: **"↓ R$ 1.200,00 nos últimos 12 meses" em Alerta** (valor sem sinal, a seta diz a direção) e, com variação zero, **"Sem variação nos últimos 12 meses" em Cinza de apoio**, sem seta.                                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-12-01)                                                                               |
| 4   | **Patrimônio negativo ou série que cruza o zero.** Sugestão: **a escala segue o menor e o maior valor da série, sem linha do zero**; a linha de variação continua valendo (um patrimônio que vai de −R$ 500,00 a −R$ 100,00 mostra "↑ R$ 400,00"). Cor do gráfico sempre Tinta.                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-12-01)                                                                               |
| 5   | **Tooltip e acessibilidade.** O artboard é decorativo e não tem tooltip. Decisão inicial: sem tooltip. **Revisada em 2026-12-01:** o dev pediu dados no hover. Mostra **mês e patrimônio** do ponto mais próximo; toque mostra o mesmo cartão; **sem foco por teclado**, gráfico segue decorativo para leitor de tela e a informação acessível continua na linha de variação.                                                                           | não       | Sem tooltip (dev, 2026-12-01), revisada: tooltip com mês e patrimônio, toque sim, teclado não (dev, 2026-12-01) |
| 6   | **Celular sem artboard.** Sugestão: abaixo de `md`, **altura de 140px**, mesmos 12 pontos e **rótulos alternados** (um sim, um não, sempre incluindo o último) para caber em 390px; a variação segue abaixo do número, em largura total.                                                                                                                                                                                                                | não       | Sugestão aceita: rótulos alternados e altura de 140px (dev, 2026-12-01)                                         |
| 7   | **Poucos dados.** Quem tem uma conta nova ou nenhuma transação nos últimos meses recebe sempre 12 pontos (o saldo se repete nos meses sem transação). Sugestão: **sempre 12 pontos**, sem esconder o gráfico; série constante vira reta no meio (CA11).                                                                                                                                                                                                 | não       | Sugestão aceita (dev, 2026-12-01)                                                                               |
