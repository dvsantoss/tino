# Spec — #5 Utilitários de dinheiro e datas

> O quê e por quê. Aqui o "usuário" é quem escreve telas e regras do tino (dev ou agente) e, no fim, quem lê os valores no app. Local do código, nomes de função e formato de retorno ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/5
- **Milestone:** M0 · Fundação
- **Status:** Aprovada
- **Design (fonte dos formatos):** `Main.dc.html`, `MobileDashboard.dc.html`, `Transacoes.dc.html`, `MobileTransacoes.dc.html`, `NovaTransacao.dc.html`, `Contas.dc.html`, `Orcamentos.dc.html` e `Categorias.dc.html`

## Objetivo

Converter, formatar e calcular dinheiro e datas sempre pelas mesmas funções testadas, no web e na API. Assim nenhuma tela ou regra perde centavos por arredondamento nem troca o dia por causa do fuso.

## Contexto

O banco já guarda dinheiro em centavos inteiros e a data da transação como dia, sem hora (T02). O seed tem helpers provisórios de data (`seed/dates.ts`), feitos para serem trocados por estes. A T03 (`Money`) espera esta feature para não formatar dinheiro à mão (Dúvida 1 da T03). O `backend.md` tem uma regra de períodos que a T02 achou contraditória e deixou para revisar aqui.

Os dois erros que esta feature evita:

```
parseFloat('0,29'.replace(',', '.')) * 100  →  28.999999999999996   (vira 28 centavos)
new Date('2026-11-22').getDate()            →  21 em São Paulo      (meia-noite UTC ainda é dia 21 no Brasil)
```

## Escopo

**Inclui:**

- Ler um valor digitado em reais e devolver centavos inteiros, sem conta com casas decimais.
- Formatar centavos em reais, nas variações que o design usa (ver "Formatos de dinheiro").
- Validar e tratar a data `YYYY-MM-DD` como texto de dia, sem fuso, e convertê-la de e para o formato que o banco devolve.
- Formatar datas para exibição, nas variações que o design usa (ver "Formatos de data").
- Helpers de período: início e fim do mês, mês anterior e últimos N meses.
- O dia de "hoje" (Dúvida 1).
- Trocar os helpers provisórios do seed por estes (Dúvida 8).
- Reescrever a regra de períodos do `backend.md` e citar os helpers nos guidelines.

**Não inclui:**

- Múltiplas moedas (fora de escopo da issue).
- Percentuais (`16,0%`) e números compactos de gráfico (`6k`), que entram com o dashboard.
- Textos relativos de instante, como "há 2 h", e os rótulos "Hoje" e "Ontem" das telas.
- Outros períodos (semana, ano, intervalo livre), que entram com a feature que precisar deles.
- O componente `Money` (T03), que usa estes helpers.
- Validação de formulário e da API (zod), que usa estes helpers nas features de cada módulo.

## Regras de negócio

| RN   | Resumo                                  | Como a feature atende                                                                                                         |
| ---- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dinheiro é centavo inteiro**          | A leitura de reais vira centavos sem passar por número com casas decimais; formatar algo que não é inteiro é recusado         |
| RN02 | **Nenhum centavo some calado**          | Valor com mais de duas casas ou texto que não é dinheiro é recusado, nunca arredondado ou zerado (Dúvida 4)                   |
| RN03 | **Data é dia, não instante**            | `YYYY-MM-DD` é tratado como texto de dia: calcular, comparar e formatar dão o mesmo resultado em qualquer fuso da máquina     |
| RN04 | **Uma fonte só, para web e API**        | Web e API usam as mesmas funções, sem cópia (Dúvida 9)                                                                        |
| RN05 | **Fiel ao design**                      | Os formatos de exibição são os dos artboards, inclusive o "−" tipográfico (U+2212) e o "1º" do primeiro dia do mês            |
| RN06 | **Período é intervalo fechado de dias** | Um período vai do primeiro ao último dia, inclusive os dois, em `YYYY-MM-DD`. O mês de novembro é `2026-11-01` a `2026-11-30` |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                     | Verificação                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dado o texto `1.234,56`, quando convertido, então vira `123456`; e `123456` formatado vira `R$ 1.234,56` (Dúvida 3)                                                                       | teste unitário                                      |
| CA02 | Dadas as entradas da tabela "Leitura de valores", quando convertidas, então cada uma dá o resultado da tabela; `0,29` vira `29`, nunca `28`                                               | teste unitário                                      |
| CA03 | Dado um valor com mais de duas casas, vazio ou que não é dinheiro, quando convertido, então é recusado                                                                                    | teste unitário                                      |
| CA04 | Dado um valor negativo, quando formatado, então sai `−R$ 1.284,90` com o "−" tipográfico; com sinal sempre, positivo sai `+R$ 6.850,00`; zero sai `R$ 0,00`, sem sinal, em todos os modos | teste unitário                                      |
| CA05 | Dados os formatos "sem centavos" e "sem símbolo", quando aplicados, então saem como na tabela "Formatos de dinheiro"                                                                      | teste unitário                                      |
| CA06 | Dado um número que não é inteiro, quando formatado como dinheiro, então é recusado                                                                                                        | teste unitário                                      |
| CA07 | Dado qualquer valor em centavos, quando formatado e lido de volta, então volta o mesmo valor                                                                                              | teste unitário com vários valores                   |
| CA08 | Dada uma data, quando se pedem início e fim do mês, então saem certos em meses de 28, 29, 30 e 31 dias; o mês anterior a janeiro é dezembro do ano anterior                               | teste unitário                                      |
| CA09 | Dada uma data de referência, quando se pedem os últimos 12 meses, então saem 12 meses em ordem, do mais antigo ao atual, atravessando a virada do ano (Dúvida 7)                          | teste unitário                                      |
| CA10 | Dadas as datas da tabela "Formatos de data", quando formatadas, então saem como na tabela, com o dia da semana correto do calendário                                                      | teste unitário                                      |
| CA11 | Dados `2026-02-30`, `2026-11-5` e `22/11/2026`, quando validados como data, então são recusados                                                                                           | teste unitário                                      |
| CA12 | Dados os testes de data e período, quando rodam com a máquina em `America/Sao_Paulo`, `UTC` e `Pacific/Kiritimati`, então os resultados são os mesmos                                     | teste rodando com fusos diferentes                  |
| CA13 | Dado o relógio às 22h de 30/11 em São Paulo (já 01/12 em UTC), quando se pede "hoje", então é `2026-11-30` (Dúvida 1)                                                                     | teste unitário com relógio fixo                     |
| CA14 | Dada uma data gravada pelo banco, quando lida de volta pelos helpers, então é o mesmo `YYYY-MM-DD`; o seed passa a usar os helpers e seus testes continuam passando                       | testes do `@repo/database`                          |
| CA15 | Dado o código, quando web e API importam os helpers, então importam do mesmo lugar, sem cópia                                                                                             | revisão · `typecheck`                               |
| CA16 | Dados os guidelines, quando lidos, então a regra de períodos do `backend.md` não se contradiz e os dois guidelines citam os helpers                                                       | revisão                                             |
| CA17 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                        | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

### Leitura de valores (reais → centavos)

| Entrada                            | Resultado | Observação                            |
| ---------------------------------- | --------- | ------------------------------------- |
| `1.234,56`                         | `123456`  |                                       |
| `1234,56`                          | `123456`  | ponto de milhar é opcional            |
| `R$ 1.234,56`                      | `123456`  | aceita o símbolo                      |
| `760`                              | `76000`   | sem vírgula, são reais inteiros       |
| `760,5`                            | `76050`   | uma casa vale como dezena de centavos |
| `0,29`                             | `29`      | a armadilha do `parseFloat`           |
| `0` · `0,00`                       | `0`       |                                       |
| `-12,30` · `−12,30`                | `-1230`   | aceita os dois sinais de menos        |
| `12,30`                            | `1230`    | ignora espaços nas pontas             |
| `12,345`                           | recusado  | mais de duas casas (Dúvida 4)         |
| `1.23.4` · `1,2,3` · `abc` · vazio | recusado  |                                       |
| `12.30` · `1.234`                  | Dúvida 2  | ponto como separador decimal          |

A função só diz que o valor é inválido. A mensagem ao usuário é da tela ou do schema que a usa.

### Formatos de dinheiro (centavos → texto)

| Formato      | Exemplo                      | Onde aparece no design                                                                                   |
| ------------ | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| Padrão       | `R$ 1.234,56`                | Quase todo valor                                                                                         |
| Negativo     | `−R$ 1.284,90`               | Saldo do cartão e total do grupo (Contas)                                                                |
| Sinal sempre | `+R$ 6.850,00` · `−R$ 68,60` | Extrato (Transações), sinal do campo de valor (Nova transação)                                           |
| Sem sinal    | `R$ 1.284,90` para `-128490` | Quando a tela mostra o sentido de outro jeito (cor, coluna)                                              |
| Sem centavos | `R$ 6.850` · `R$ 31`         | Resumo do mobile, orçamentos (`R$ 4.300`, `R$ 950`), "Média R$ 196", "cerca de R$ 31 por dia" (Dúvida 5) |
| Sem símbolo  | `17.145,65` · `760,00`       | Número em destaque com o "R$" num elemento à parte (Contas) e valor dentro do campo (Nova transação)     |

Sinal (nenhum · automático · sempre), centavos e símbolo combinam entre si. O padrão é sinal automático: "−" só no negativo. Esses modos atendem ao sinal do `Money` (Dúvida 7 da T03).

### Formatos de data (`YYYY-MM-DD` → texto)

Exemplos para `2026-11-21` (um sábado) e `2026-11-01`:

| Formato              | Exemplo          | Onde aparece no design                                                             |
| -------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| Dia e mês            | `21/11`          | "Até 30/11", eixo do gráfico de orçamento                                          |
| Data completa        | `21/11/2026`     | Exemplo do `frontend.md`; campos de data                                           |
| Dia e mês curto      | `21 nov`         | "Fecha 21 nov" (Contas)                                                            |
| Dia, mês curto e ano | `21 nov 2026`    | Painel de detalhe (Transações)                                                     |
| Dia da semana        | `Sábado, 21 nov` | Cabeçalho do dia no extrato (Transações)                                           |
| Dia da semana curto  | `Sáb · 21 nov`   | Cabeçalho do dia no extrato (mobile)                                               |
| Dia por extenso      | `1º de novembro` | "desde 1º de novembro" (Visão geral); outros dias: `21 de novembro`                |
| Mês                  | `novembro`       | "Alimentação · novembro", "Aplicar R$ 950 em dezembro"                             |
| Mês curto            | `nov`            | Eixo dos gráficos de 12 meses                                                      |
| Mês curto e ano      | `nov 2026`       | Seletor de mês (Orçamentos mostra `NOV 2026`, em maiúsculas pelo estilo do rótulo) |

Os dias da semana do design são de exemplo: lá 21/11 é "Sexta", mas em 2026 é sábado. O helper usa o calendário real.

### Períodos

| Helper          | Exemplo (referência `2026-11-22`)                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| Início do mês   | `2026-11-01`                                                                                           |
| Fim do mês      | `2026-11-30` (fevereiro: `2026-02-28`, `2028-02-29`)                                                   |
| Mês anterior    | `2026-10-01` a `2026-10-31`; de `2026-01-15`, `2025-12-01` a `2025-12-31`                              |
| Últimos N meses | N = 12: dez/2025 a nov/2026, cada mês com início e fim, e o intervalo todo `2025-12-01` a `2026-11-30` |
| Hoje            | O dia atual no fuso do app (Dúvida 1)                                                                  |

### Ponte com o banco

O banco devolve a data do dia como meia-noite UTC. Os helpers convertem nos dois sentidos (`YYYY-MM-DD` ↔ valor do banco) sem passar pelo fuso da máquina, e substituem o `dateOnly`/`toIsoDate` do seed.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                               | Bloqueia? | Resposta (quem, quando)                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | -------------------------------------------------------------------- |
| 1   | **Em que fuso é "hoje"?** Às 22h de 30/11 em São Paulo já é 01/12 em UTC; um servidor em UTC mudaria de mês 3 horas antes. Opções: (a) fuso fixo `America/Sao_Paulo` para o app todo, web e API; (b) fuso do navegador, e a API recebe a data de referência do front; (c) UTC. Sugestão: **(a)**. O app é de uma moeda só e web e API concordam sem combinar nada; se um dia o fuso virar preferência do usuário, muda num lugar só. | sim       | (a): fuso fixo `America/Sao_Paulo` para o app todo (dev, 2026-11-27) |
| 2   | **Ponto como separador decimal.** Teclado numérico em layout americano digita `12.30`. Opções: (a) aceitar só o formato brasileiro e recusar `12.30`; (b) ponto seguido de 1 ou 2 dígitos é decimal (`12.30` → `1230`) e seguido de 3 é milhar (`1.234` → `123400`). Sugestão: **(b)**. A regra não é ambígua na prática e evita recusar o que o usuário quis dizer.                                                                 | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 3   | **Espaço depois do "R$".** A issue escreve `'R$ 1.234,56'` com espaço comum. Sugestão: **espaço não separável** (U+00A0), o mesmo que o navegador usa ao formatar moeda: na tela é igual, mas não deixa o "R$" no fim de uma linha e o número na outra. Os testes comparam com esse caractere.                                                                                                                                       | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 4   | **Mais de duas casas: recusar ou arredondar?** Sugestão: **recusar**. Arredondar `12,345` é decidir pelo usuário quanto ele gastou; o formulário mostra o erro e ele corrige.                                                                                                                                                                                                                                                        | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 5   | **Arredondamento do formato sem centavos.** Sugestão: **ao real mais próximo, com ,50 para longe do zero** (`R$ 30,50` → `R$ 31`; `−R$ 30,50` → `−R$ 31`). Só afeta a exibição; o valor guardado continua em centavos.                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 6   | **Os dez formatos de data entram agora?** Sugestão: **sim**. São funções pequenas, todas aparecem no design, e deixá-las para depois faria cada tela inventar o seu formato. Os textos relativos ("há 2 h", "Hoje", "Ontem") ficam fora.                                                                                                                                                                                             | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 7   | **"Últimos N meses" inclui o mês atual?** Sugestão: **sim**. Os gráficos de 12 meses do design vão de dezembro a novembro, terminando no mês corrente.                                                                                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 8   | **O seed passa a usar estes helpers?** O `seed/dates.ts` diz que é provisório até a T05. Sugestão: **sim**, troca o `dateOnly`/`toIsoDate` do seed (e o deslocamento de mês, que é o "mês anterior" generalizado) e apaga o provisório. Sem isso, ficariam duas formas de tratar datas.                                                                                                                                              | não       | Sugestão aceita (dev, 2026-11-27)                                    |
| 9   | **Onde ficam os helpers** (pacote em `packages/` ou cópia em cada app), "decidido no plano" pela issue. Sugestão: **decidir no `plan.md`**, com estes critérios: uma fonte só para web e API (RN04), sem depender de banco nem de React, e o seed também consegue usar.                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-11-27)                                    |
