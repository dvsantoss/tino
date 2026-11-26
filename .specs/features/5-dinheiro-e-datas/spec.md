# Spec — #5 Utilitários de dinheiro e datas

> O quê e por quê. Aqui o "usuário" é quem escreve código do tino (dev ou agente), na API e no web, e, no fim, quem lê valores e datas nas telas. Onde os helpers ficam, nomes de arquivo e assinaturas exatas ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/5
- **Milestone:** M0 · Fundação
- **Status:** Rascunho
- **Design:** não tem tela. Os formatos vêm dos artboards já usados na T02 e na T03 (`Contas.dc.html`, `Transacoes.dc.html`, `NovaTransacao.dc.html`).

## Objetivo

Converter e formatar dinheiro e datas sempre do mesmo jeito, por funções testadas que a API e o web usam, para que nenhum valor perca centavos e nenhuma data mude de dia por causa do fuso.

## Contexto

A T02 gravou dinheiro como centavo inteiro e data de transação como dia, e o banco já recusa centavos quebrados. O seed tem um helper mínimo de datas (`seed/dates.ts`) que avisa que "os utilitários definitivos chegam com a T05". Os guidelines de back e front já proíbem formatar à mão e mandam usar os helpers desta issue. A T03 depende desta: o `Money` exibe valores por esses helpers.

## Escopo

**Inclui:**

- Conversão do valor digitado pelo usuário (`1.234,56`) para centavos.
- Formatação de centavos em reais (`R$ 1.234,56`), com e sem sinal.
- Datas `YYYY-MM-DD`: validar, converter de e para o valor que o banco devolve, e exibir como `31/10/2026`.
- Períodos: início e fim do mês, mês anterior e últimos N meses.
- Testes unitários com os casos de borda.
- Uso pela API, pelo web e pelo seed (Dúvida 7).

**Não inclui:**

- Múltiplas moedas.
- Valores compactos para gráficos (`R$ 12,3 mil`): entram com o primeiro gráfico que precisar (M6).
- Datas por extenso ou com dia da semana (`sáb, 22 nov`): entram com o extrato (T15) (Dúvida 5).
- Cálculo de saldo, orçamento ou qualquer agregação.

## Regras de negócio

| RN   | Resumo                                     | Como a feature atende                                                                                                                 |
| ---- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dinheiro é centavo inteiro**             | A conversão sai de texto direto para centavos, sem passar por número com casas decimais. A formatação recebe só inteiros              |
| RN02 | **Nenhum centavo some calado**             | Entrada com mais de duas casas, fora do limite ou malformada é recusada, nunca arredondada ou truncada                                |
| RN03 | **Data de transação é data, não instante** | Datas são texto `YYYY-MM-DD`. Nenhum helper lê o dia pelo fuso da máquina, e a mesma data dá o mesmo resultado em qualquer fuso       |
| RN04 | **Período é intervalo de datas**           | Os helpers de período recebem e devolvem `YYYY-MM-DD` (ou ano e mês), nunca instantes em UTC                                          |
| RN05 | **Um jeito só de formatar**                | API, web e seed usam as mesmas funções. Formatar dinheiro ou data à mão, ou com `new Date('YYYY-MM-DD')`, continua proibido no código |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                              | Verificação                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- |
| CA01 | Dado o texto `1.234,56`, quando é convertido, então vira `123456`; `1234,56`, `1234,5` e `1234` viram `123456`, `123450` e `123400`                                | teste unitário                  |
| CA02 | Dado um texto com mais de duas casas, letras, separadores trocados ou acima do limite, quando é convertido, então é recusado em vez de arredondado (Dúvidas 1 e 2) | teste unitário                  |
| CA03 | Dado `123456`, quando é formatado, então mostra `R$ 1.234,56`; `0` mostra `R$ 0,00` e `5` mostra `R$ 0,05`                                                         | teste unitário                  |
| CA04 | Dado um valor e o sinal pedido, quando é formatado, então mostra `+R$ 1.234,56` ou `−R$ 1.234,56`, com o "−" tipográfico; zero nunca leva sinal (Dúvida 3)         | teste unitário                  |
| CA05 | Dado um valor que não é inteiro, quando é formatado, então a função recusa em vez de arredondar                                                                    | teste unitário                  |
| CA06 | Dada a data `2026-10-31`, quando é exibida, então mostra `31/10/2026`; datas inválidas como `2026-02-30` são recusadas                                             | teste unitário                  |
| CA07 | Dado um mês, quando se pedem início e fim, então vêm o dia 1 e o último dia certo, inclusive fevereiro em ano bissexto                                             | teste unitário                  |
| CA08 | Dado janeiro, quando se pede o mês anterior, então vem dezembro do ano anterior; os últimos N meses atravessam a virada do ano (Dúvida 4)                          | teste unitário                  |
| CA09 | Dados os testes de data, quando rodam com a máquina em fusos diferentes (UTC−3 e UTC+14), então dão o mesmo resultado                                              | teste unitário com `TZ` trocado |
| CA10 | Dado o código da feature, quando a API e o web importam os helpers, então os dois usam as mesmas funções, sem cópia                                                | `typecheck` · revisão           |
| CA11 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                 | comandos na raiz                |

## Comportamento

### Dinheiro

| Situação                | Entrada     | Resultado                 |
| ----------------------- | ----------- | ------------------------- |
| Valor com milhar        | `1.234,56`  | `123456`                  |
| Sem milhar              | `1234,56`   | `123456`                  |
| Uma casa                | `1234,5`    | `123450`                  |
| Inteiro                 | `1234`      | `123400`                  |
| Com espaços nas pontas  | `12,30`     | `1230`                    |
| Mais de duas casas      | `12,345`    | recusado                  |
| Separador americano     | `1,234.56`  | recusado                  |
| Vazio ou letras         | `''`, `abc` | recusado                  |
| Formatar                | `123456`    | `R$ 1.234,56`             |
| Formatar negativo       | `-128490`   | `−R$ 1.284,90` (Dúvida 3) |
| Formatar com sinal "+"  | `685000`    | `+R$ 6.850,00`            |
| Formatar zero com sinal | `0`         | `R$ 0,00`                 |

### Datas e períodos

| Situação            | Entrada                  | Resultado                                   |
| ------------------- | ------------------------ | ------------------------------------------- |
| Exibir              | `2026-10-31`             | `31/10/2026`                                |
| Data impossível     | `2026-02-30`             | recusada                                    |
| Início e fim do mês | fevereiro de 2028        | `2028-02-01` a `2028-02-29`                 |
| Mês anterior        | janeiro de 2027          | dezembro de 2026                            |
| Últimos 3 meses     | a partir de janeiro/2027 | novembro/2026, dezembro/2026 e janeiro/2027 |
| Data lida do banco  | meia-noite UTC de 22/11  | `2026-11-22` em qualquer fuso               |

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Bloqueia? | Resposta (quem, quando) |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------- |
| 1   | **O que a conversão aceita.** Além dos casos da tabela, o usuário pode colar `R$ 1.234,56` ou digitar `-10,00`. Sugestão: **aceitar o `R$` e o sinal de menos**, e recusar o resto. O tipo (receita ou despesa) continua decidindo o sinal gravado, mas um extrato colado traz o "−".                                                                                                                                                                                  | não       |                         |
| 2   | **Limite de valor.** O banco guarda centavos num inteiro de 32 bits: o máximo é **R$ 21.474.836,47** por transação ou saldo inicial. Acima disso a gravação falha com erro genérico. Opções: (a) a conversão recusa acima desse limite, com mensagem clara; (b) migrar os campos para inteiro de 64 bits agora. Sugestão: **(a)**, já que nenhum uso pessoal chega perto; (b) fica registrada como risco para o futuro. Somas (saldo, patrimônio) não têm esse limite. | sim       |                         |
| 3   | **Sinal e espaço do `R$`.** O formatador nativo do navegador usa hífen comum e um espaço que não quebra linha entre `R$` e o número. Sugestão: **trocar o hífen pelo "−" tipográfico** (decisão da T03) e **manter o espaço que não quebra**, para o `R$` nunca ficar sozinho no fim da linha. Nos testes, o resultado é comparado com esse espaço, não com o espaço comum. Negativo mostra o "−" mesmo sem pedir sinal, como em `−R$ 1.284,90` na tela de Contas.     | não       |                         |
| 4   | **"Últimos N meses" inclui o mês atual?** Os gráficos de 12 meses do design terminam no mês corrente. Sugestão: **sim**: últimos 12 = o mês de referência mais os 11 anteriores, em ordem do mais antigo para o mais novo.                                                                                                                                                                                                                                             | não       |                         |
| 5   | **Formatos de data para exibição.** O guideline cita `31/10/2026`; o extrato e o dashboard usam outros (dia da semana, mês abreviado). Sugestão: **só `dd/mm/aaaa` agora**; os outros entram com a primeira tela que os usar, aqui nos mesmos helpers.                                                                                                                                                                                                                 | não       |                         |
| 6   | **Qual é o "hoje".** O mês atual depende do fuso: às 22h de 31/10 em Natal já é 1º/11 em UTC. Opções: (a) os helpers nunca leem o relógio e recebem a data de referência; o web calcula "hoje" no fuso de quem usa e manda para a API; (b) a API decide "hoje" num fuso fixo (`America/Sao_Paulo`). Sugestão: **(a)**, com um único helper que dá o "hoje" local em `YYYY-MM-DD`, para usar no web e no seed. Afeta o dashboard (M6) e o seed relativo ao mês atual.   | sim       |                         |
| 7   | **O seed passa a usar os helpers?** O `seed/dates.ts` tem versões mínimas de algumas dessas funções. Sugestão: **sim**: o seed troca o helper próprio pelos da T05, e o `seed/dates.ts` é apagado; os números do seed precisam continuar batendo (teste da T02).                                                                                                                                                                                                       | não       |                         |
