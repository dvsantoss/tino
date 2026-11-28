# Plano — #5 Utilitários de dinheiro e datas

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `chore/5-utilitarios-dinheiro-datas`

## Abordagem

- **Novo pacote `@repo/shared`** em `packages/shared`, consumido direto do TypeScript, como o `@repo/database` (Dúvida 9). O nome repete a ideia do `src/shared` do web e do `@shared/*` da API: é o que mais de um lugar usa. Por dentro, cada assunto fica num arquivo (`money`, `dates`, `date-format`, `periods`), e não numa pasta `utils` genérica.
- **Funções puras, sem dependência.** Nada de `Intl` para dinheiro e nomes de data. O `Intl` formata moeda com hífen (`-R$ 1.234,56`), e não com o "−" do design, e escreve o dia da semana como `sexta-feira` e `sex.`, quando o design usa `Sexta` e `Sex`. Com tabelas próprias, a saída é a mesma no Node e em qualquer navegador. O `Intl` só entra em `today()`, para saber a data em `America/Sao_Paulo` (Dúvida 1).
- **Data é texto do começo ao fim.** Toda conta de data trabalha com ano, mês e dia tirados do texto `YYYY-MM-DD`. Quando precisa de um `Date`, como no dia da semana, usa `Date.UTC` e getters `getUTC*`, que não dependem do fuso da máquina.
- **Dinheiro é inteiro do começo ao fim.** `toCents` separa reais e centavos no texto e soma inteiros (`reais * 100 + centavos`). `formatBRL` faz o caminho inverso com `Math.floor` e `%`, sem divisão que gere casas decimais.

**Descartado:**

- **Copiar os helpers em cada app**, o que fere a RN04.
- **`date-fns` ou `dayjs`**, que seriam uma dependência nova para meia dúzia de funções. O ponto fraco dessas bibliotecas aqui é justamente o `Date` local, que esta feature evita.

## O que já existe e será reaproveitado

- O formato do `@repo/database`: `main: src/index.ts`, `nodenext`, `vitest`, `catalog:` e o `noExternal` do tsdown.
- A lógica de `seed/dates.ts` (`dateOnly`, `toIsoDate`, `shiftMonth`, `isoDay`), que migra para o pacote com nomes definitivos. O arquivo é apagado.
- O teste de fuso de `packages/database/src/dates.spec.ts`, que passa a importar do pacote.

## Mudanças por camada

### `packages/shared` (`@repo/shared`)

```
packages/shared/
├── package.json        name @repo/shared · main/exports src/index.ts · test, test:cov, typecheck
├── tsconfig.json       igual ao do @repo/database (nodenext)
├── vitest.config.ts    sem banco
└── src/
    ├── index.ts            reexporta tudo
    ├── money.ts            toCents, formatBRL
    ├── dates.ts            IsoDate, isIsoDate, parseIsoDate, makeIsoDate, toDbDate, fromDbDate, today, addMonths
    ├── date-format.ts      formatDate e as tabelas de mês e dia da semana
    ├── periods.ts          Period, monthStart, monthEnd, monthPeriod, previousMonth, lastMonths
    ├── testing/time-zones.ts   lista de fusos usada pelos testes (CA12)
    └── *.spec.ts           ao lado de cada arquivo
```

#### `money.ts`

| Função                        | Contrato                                                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toCents(text): number\|null` | `null` quando o texto não é dinheiro. Devolver `null`, em vez de lançar erro, obriga quem chama a tratar o caso; o schema zod da tela transforma isso na mensagem                                                               |
| `formatBRL(cents, options?)`  | `options = { sign?: 'auto' \| 'always' \| 'none'; withCents?: boolean; withSymbol?: boolean }`, com padrão `auto`, `true` e `true`. Lança `RangeError` se `cents` não for inteiro seguro: é erro de programação, não de usuário |

Regras de `toCents`, na ordem:

1. Tira os espaços das pontas, um sinal (`-` ou `−`) e o `R$` opcional (o sinal pode vir antes ou depois do `R$`).
2. Aceita a parte inteira como `\d+` ou agrupada em milhares (`\d{1,3}(\.\d{3})+`), seguida opcionalmente de `,` e 1 ou 2 dígitos.
3. Sem vírgula, `\d+\.\d{1,2}` é decimal (`12.30` → `1230`). Ponto seguido de 3 dígitos continua sendo milhar (`1.234` → `123400`) (Dúvida 2).
4. Qualquer outra forma devolve `null`: mais de duas casas, separador repetido, letras ou vazio (Dúvida 4).
5. Resultado fora de `Number.isSafeInteger` devolve `null`. O teto do banco (`Int`, ±R$ 21,4 milhões) é validado pelo schema de cada módulo, não aqui.

Regras de `formatBRL`:

- O milhar é agrupado por regex (`\B(?=(\d{3})+(?!\d))`) sobre o inteiro de reais.
- O espaço depois do `R$` é U+00A0 (Dúvida 3). O sinal fica colado, antes do `R$`: `−R$ 12,30`. É sempre U+2212 no negativo e `+` só em `always`.
- Sem centavos: arredonda o valor absoluto ao real (`Math.floor((abs + 50) / 100)`), o que leva ,50 para longe do zero (Dúvida 5).
- **Zero não tem sinal** em nenhum modo, inclusive quando o arredondamento dá zero (`-30` sem centavos sai `R$ 0`).
- Sem símbolo: `17.145,65` e `−17.145,65`.

#### `dates.ts`

| Função                                 | Contrato                                                                                                                                                             |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type IsoDate = string`                | Apelido para documentar a intenção. Não é um tipo "marcado", que obrigaria conversões em toda a base                                                                 |
| `isIsoDate(text)`                      | `YYYY-MM-DD` com dia que existe no calendário (`2026-02-30` é recusado, `2028-02-29` é aceito)                                                                       |
| `parseIsoDate(date)`                   | `{ year, month, day }`, com mês de 1 a 12. Lança `RangeError` para data inválida                                                                                     |
| `makeIsoDate(year, month, day)`        | O inverso, com zeros à esquerda. Substitui o `isoDay` do seed                                                                                                        |
| `toDbDate(date)` / `fromDbDate(value)` | `IsoDate` ↔ `Date` à meia-noite UTC, como o Prisma grava e lê um `@db.Date`. Substituem `dateOnly` e `toIsoDate` do seed                                             |
| `today(now = new Date())`              | O dia de `now` em `APP_TIME_ZONE = 'America/Sao_Paulo'`, via `Intl.DateTimeFormat('en-CA', { timeZone })`. O `now` injetável deixa o teste do CA13 sem relógio falso |
| `addMonths(date, offset)`              | Desloca o mês e limita o dia ao fim do mês de destino (`2026-01-31` + 1 → `2026-02-28`). Substitui o `shiftMonth` do seed                                            |

#### `date-format.ts`

`formatDate(date, format)`, com `format` de uma lista fechada. O TypeScript recusa formato que não existe:

| `format`            | Saída (`2026-11-21`)                       |
| ------------------- | ------------------------------------------ |
| `numericDayMonth`   | `21/11`                                    |
| `numeric`           | `21/11/2026`                               |
| `shortDayMonth`     | `21 nov`                                   |
| `shortDayMonthYear` | `21 nov 2026`                              |
| `weekday`           | `Sábado, 21 nov`                           |
| `shortWeekday`      | `Sáb · 21 nov`                             |
| `longDay`           | `21 de novembro` (dia 1: `1º de novembro`) |
| `month`             | `novembro`                                 |
| `shortMonth`        | `nov`                                      |
| `shortMonthYear`    | `nov 2026`                                 |

O dia sai sem zero à esquerda nos formatos por extenso (`1 nov`) e com zero nos numéricos (`01/11`), como no design (`01/11` no eixo de Orçamentos).

#### `periods.ts`

`type Period = { start: IsoDate; end: IsoDate }`, com os dois dias inclusos (RN06). Na consulta, vira `date >= start AND date <= end`.

| Função                    | Retorno                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `monthStart(date)`        | `YYYY-MM-01`                                                                                                |
| `monthEnd(date)`          | Último dia do mês, com fevereiro bissexto                                                                   |
| `monthPeriod(date)`       | `{ start: monthStart, end: monthEnd }`                                                                      |
| `previousMonth(date)`     | `monthPeriod(addMonths(monthStart(date), -1))`                                                              |
| `lastMonths(count, date)` | `{ months: Period[]; period: Period }`: `count` meses do mais antigo ao mês de `date`, inclusive (Dúvida 7) |

### `packages/database`

- Depende de `@repo/shared` (`workspace:*`).
- `seed.ts`, `history.ts` e `seed.spec.ts` passam a importar do pacote. `seed/dates.ts` é apagado (Dúvida 8).
- O mês atual do seed passa a vir de `today()`, e não de `getFullYear()`/`getMonth()` locais. O `SeedOptions.today` continua sendo um `Date` injetável.
- `dates.spec.ts` continua no pacote, porque precisa do banco, mas importa `toDbDate`/`fromDbDate` do `@repo/shared`.

### API

- Depende de `@repo/shared`. `tsdown.config.ts` acrescenta `@repo/shared` ao `noExternal`, pelo mesmo motivo do banco: o pacote exporta `.ts` cru.
- Nenhum módulo usa ainda. Os primeiros são os schemas da M2.

### Web

- Depende de `@repo/shared`. `next.config.ts` ganha `transpilePackages: ['@repo/shared']`, para o Next compilar o TypeScript do pacote.
- Nenhuma tela usa ainda. O primeiro uso é o `Money` da T03.

### Documentação

- `backend.md`, seção "Dinheiro e datas": a regra "nunca com `Date` em UTC" é trocada por "períodos são intervalos fechados de `YYYY-MM-DD` montados por `@repo/shared`; o `Date` do banco só passa por `toDbDate`/`fromDbDate`". Também cita `today()` e o fuso do app.
- `frontend.md`, seção "Formatação": cita `formatBRL`, `formatDate` e `toCents`.
- `CLAUDE.md`: o parágrafo de `packages/` passa a listar o `@repo/shared`, e "Regras do domínio" ganha "'Hoje' é o dia em `America/Sao_Paulo`, em web e API".
- `README.md`: o `@repo/shared` entra na lista da stack.

## Arquivos

| Ação    | Arquivo                                                                       | Motivo                                  |
| ------- | ----------------------------------------------------------------------------- | --------------------------------------- |
| criar   | `packages/shared/package.json`                                                | Novo pacote                             |
| criar   | `packages/shared/tsconfig.json`                                               | `nodenext`, como o `@repo/database`     |
| criar   | `packages/shared/vitest.config.ts`                                            | Testes sem banco                        |
| criar   | `packages/shared/src/index.ts`                                                | Ponto de entrada                        |
| criar   | `packages/shared/src/money.ts` + `.spec.ts`                                   | `toCents`, `formatBRL`                  |
| criar   | `packages/shared/src/dates.ts` + `.spec.ts`                                   | Validação, banco, `today`, `addMonths`  |
| criar   | `packages/shared/src/date-format.ts` + `.spec.ts`                             | `formatDate`                            |
| criar   | `packages/shared/src/periods.ts` + `.spec.ts`                                 | Períodos                                |
| criar   | `packages/shared/src/testing/time-zones.ts`                                   | Fusos dos testes (CA12)                 |
| alterar | `packages/database/package.json`                                              | Dependência `@repo/shared`              |
| alterar | `packages/database/src/seed/seed.ts`                                          | Usa os helpers; mês atual por `today()` |
| alterar | `packages/database/src/seed/history.ts`                                       | Usa `addMonths`                         |
| alterar | `packages/database/src/seed/seed.spec.ts`                                     | Usa os helpers                          |
| alterar | `packages/database/src/dates.spec.ts`                                         | Importa do pacote                       |
| remover | `packages/database/src/seed/dates.ts`                                         | Provisório da T02                       |
| alterar | `apps/api/package.json` · `tsdown.config.ts`                                  | Dependência e `noExternal`              |
| alterar | `apps/web/package.json` · `next.config.ts`                                    | Dependência e `transpilePackages`       |
| alterar | `pnpm-lock.yaml`                                                              | Novo pacote do workspace                |
| alterar | `.specs/guidelines/backend.md` · `frontend.md`                                | Regra de períodos e helpers             |
| alterar | `CLAUDE.md` · `README.md`                                                     | Novo pacote e fuso do app               |
| criar   | `.specs/features/5-utilitarios-dinheiro-datas/tasks.md` · `implementation.md` | Processo SDD                            |

## Testes

Todos unitários, em `packages/shared`, sem banco. `pnpm test` na raiz já roda o pacote novo (`pnpm -r test`).

| Arquivo               | Cenários                                                                                                                                                                                                                                                                                      | CAs              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `money.spec.ts`       | Tabela "Leitura de valores" da spec (`it.each`); recusas; `0,29` → `29`; formatos e combinações de sinal, centavos e símbolo; zero sem sinal; arredondamento ,50; não inteiro lança; ida e volta `toCents(formatBRL(c)) === c` para uma lista de valores (0, ±1, ±99, ±100, ±123456, grandes) | CA01–CA07        |
| `dates.spec.ts`       | `isIsoDate` (bissexto, dia 31 em mês de 30, formatos errados); `parseIsoDate`/`makeIsoDate`; ida e volta `toDbDate`/`fromDbDate`; `today` às 22h de 30/11 em SP (01:00Z de 01/12) e à 00:30 de 01/12 em SP; `addMonths` com virada de ano e limite de dia                                     | CA11, CA12, CA13 |
| `date-format.spec.ts` | Os 10 formatos para `2026-11-21` e `2026-11-01`; os 7 dias da semana de uma semana real; os 12 meses                                                                                                                                                                                          | CA10, CA12       |
| `periods.spec.ts`     | Fim de mês de 28, 29, 30 e 31 dias; mês anterior a janeiro; `lastMonths(12)` atravessando o ano; `lastMonths(1)` é o próprio mês                                                                                                                                                              | CA08, CA09, CA12 |
| `@repo/database`      | `dates.spec.ts` e `seed.spec.ts` já existentes, agora com os helpers (exigem `pnpm db:up`)                                                                                                                                                                                                    | CA14             |

**Fusos (CA12):** os testes de `dates`, `date-format` e `periods` rodam dentro de `describe.each(TIME_ZONES)`, trocando `process.env.TZ` (`America/Sao_Paulo`, `UTC`, `Pacific/Kiritimati`) e restaurando no fim. É o mesmo truque do `dates.spec.ts` da T02: o Node relê o fuso quando `TZ` muda.

**Só revisão ou comando:** CA15 (web e API importam do pacote, conferido com um import temporário e `typecheck` + `build` dos dois, não versionado), CA16 (guidelines) e CA17 (`lint`, `format:check`, `typecheck`, `test`).

## Riscos e rollback

| Risco                                                                                                                       | Mitigação                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| O Next (Turbopack) não resolver imports `./money.js` que apontam para `money.ts` dentro do pacote                           | Verificar com `next build` logo na primeira tarefa de integração. Se falhar, configurar a resolução de extensão no `next.config.ts` e registrar |
| `Intl` sem dados de fuso (Node compilado com `small-icu`)                                                                   | O Node oficial vem com ICU completo (conferido: v22, ICU 78.2). O teste do CA13 falha cedo se isso mudar                                        |
| O Brasil voltar a ter horário de verão                                                                                      | O `Intl` segue a base de fusos do sistema e do navegador; nenhuma diferença de horas fica fixa no código                                        |
| Trocar o mês atual do seed de "fuso da máquina" para `America/Sao_Paulo` mudar o seed para quem roda perto da virada do mês | É o comportamento que a Dúvida 1 pede; os testes do seed injetam a data e não dependem disso                                                    |

**Rollback:** não há migration nem mudança de contrato. Reverter a branch basta; o seed volta a usar o `seed/dates.ts`.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência: nenhuma externa. O `@repo/shared` é pacote do próprio workspace e usa só `typescript` e `vitest` do `catalog:`
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão
