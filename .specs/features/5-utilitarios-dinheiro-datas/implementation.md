# Implementação — #5 Utilitários de dinheiro e datas

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída
- **Atualizado em:** 2026-11-27 · **Branch:** `chore/5-utilitarios-dinheiro-datas`
- **Feito:** T01–T08, todos os CAs verificados.
- **Falta:** nada da feature. O ambiente local não tem o `.env` da raiz nem o `apps/api/.env` (ver Pegadinhas).
- **Próximo passo:** commit e PR pelo dev; depois, voltar à T03 (`feat/3-design-tokens`) e registrar a resposta da Dúvida 1 da spec dela.

## O que foi implementado

### Banco

- O seed usa `@repo/shared`: `toDbDate`, `makeIsoDate`, `addMonths`, `parseIsoDate` e `today`. O `seed/dates.ts` provisório foi apagado.
- O mês atual do seed vem de `today()`, em `America/Sao_Paulo`, e não mais de `getFullYear()`/`getMonth()` locais.
- No `seed.spec.ts`, o `TODAY` passou de `new Date(2026, 10, 24)` para `new Date('2026-11-24T12:00:00.000Z')`. Meia-noite local é ambígua quando o fuso muda; meio-dia UTC é 24/11 em qualquer fuso do Brasil.

### API

- Dependência `@repo/shared` e `noExternal` no tsdown. O build empacota o código do pacote dentro do `dist` (conferido: nenhum `import '@repo/shared'` sobra no bundle).

### Web

- Dependência `@repo/shared` e `transpilePackages: ['@repo/shared']` no `next.config.ts`.

### Pacote `@repo/shared`

- `money.ts`: `toCents` e `formatBRL`.
- `dates.ts`: `IsoDate`, `DateParts`, `APP_TIME_ZONE`, `isLeapYear`, `daysInMonth`, `isIsoDate`, `parseIsoDate`, `makeIsoDate`, `toDbDate`, `fromDbDate`, `today`, `addMonths` e `dayOfWeek`.
- `date-format.ts`: `formatDate` com os 10 formatos do design.
- `periods.ts`: `Period`, `monthStart`, `monthEnd`, `monthPeriod`, `previousMonth` e `lastMonths`.
- `testing/time-zones.ts`: `TIME_ZONES` e `useTimeZone`, que troca o `process.env.TZ` por `describe`.

## Decisões

| Data       | Decisão                                                                                                                 | Por quê                                                                                                                                                                                                                                                                                                                                                          | Quem decidiu                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 2026-11-27 | **Imports internos do pacote com extensão `.ts`** (`./money.ts`) e `allowImportingTsExtensions` no `tsconfig.base.json` | O Turbopack não resolve `./money.js` para `money.ts` (o build quebrou com "Can't resolve './dates.js'"), e o `experimental.extensionAlias` do Next está na lista de opções que o Turbopack não suporta. A extensão real funciona em todas as ferramentas do repo: Turbopack, Vite/Vitest, tsx, tsdown e o próprio Node. A flag exige `noEmit`, que o base já tem | agente (desvio do plano: o plano previa ajustar só o `next.config.ts`) |
| 2026-11-27 | **A flag fica no `tsconfig.base.json`**, e não só no pacote                                                             | O `tsc` da API, do banco e do web checa os arquivos do pacote com as opções de cada app e daria erro TS5097 em cada import `.ts`                                                                                                                                                                                                                                 | agente                                                                 |
| 2026-11-27 | **`toCents` aceita o sinal `+`** (`+12,30` → `1230`)                                                                    | O teste de ida e volta mostrou que `formatBRL(c, { sign: 'always' })` gerava um texto que o `toCents` recusava                                                                                                                                                                                                                                                   | agente                                                                 |
| 2026-11-27 | Exports além do plano: `isLeapYear`, `daysInMonth`, `dayOfWeek` e `DateParts`                                           | São usados por `periods` e `date-format`, e são úteis para as telas (o calendário de gastos da T24)                                                                                                                                                                                                                                                              | agente                                                                 |
| 2026-11-27 | `'−'` e `' '` escritos como escape no código, e não como o caractere                                                    | O espaço não separável é invisível no editor; o escape deixa claro qual caractere está ali                                                                                                                                                                                                                                                                       | agente                                                                 |

## Tentado e descartado

- **`experimental.extensionAlias` no `next.config.ts`**: só vale para o webpack. O Turbopack a ignora (`next/dist/lib/turbopack-warning.js`).

## Pegadinhas

- **`process.env.TZ = undefined` grava o texto `"undefined"`** como fuso. Para restaurar um fuso que não existia, use `delete process.env.TZ` (ver `useTimeZone`).
- **O teste de fuso só vale se o fuso mudar de fato.** O `dates.spec.ts` confere `Intl.DateTimeFormat().resolvedOptions().timeZone` em cada fuso, para o CA12 não passar sem testar nada.
- **`\s` do JavaScript casa com o espaço não separável.** Por isso o `toCents` lê de volta o que o `formatBRL` escreve sem tratamento especial.
- **Os testes da API exigem `apps/api/.env`** com `TEST_DATABASE_URL`; sem ele, o `pnpm test` da raiz para no app `api`. Para rodar sem criar o arquivo: `set -a; . packages/database/.env; set +a; pnpm --filter api test`.
- **`formatBRL(-0)` sai `R$ 0,00`, sem sinal.** O `Math.abs` e a regra "zero não tem sinal" cuidam disso, e o `toCents` nunca devolve `-0`.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | —                    | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação | Evidência                                                                                                                                                                                       |
| ---- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅       | `money.spec.ts`: `toCents('1.234,56')` → `123456`; `formatBRL(123456)` → `R$ 1.234,56` (com U+00A0)                                                                                             |
| CA02 | ✅       | `money.spec.ts`: tabela "Leitura de valores" com `it.each`; `0,29` → `29`, e o teste mostra que `parseFloat('0.29') * 100` não dá 29                                                            |
| CA03 | ✅       | `money.spec.ts`: 18 textos recusados (`12,345`, `1.23.4`, `abc`, vazio…)                                                                                                                        |
| CA04 | ✅       | `money.spec.ts`: `−R$ 1.284,90` com U+2212, `+R$ 6.850,00` e zero sem sinal nos 3 modos                                                                                                         |
| CA05 | ✅       | `money.spec.ts`: `R$ 6.850`, `R$ 31` (de 30,50), `17.145,65`, `760,00`                                                                                                                          |
| CA06 | ✅       | `money.spec.ts`: `10.5`, `NaN`, `Infinity` e `MAX_SAFE_INTEGER + 1` lançam `RangeError`                                                                                                         |
| CA07 | ✅       | `money.spec.ts`: ida e volta para 11 valores, com sinal sempre e sem símbolo                                                                                                                    |
| CA08 | ✅       | `periods.spec.ts`: meses de 28, 29, 30 e 31 dias; janeiro → dezembro do ano anterior                                                                                                            |
| CA09 | ✅       | `periods.spec.ts`: `lastMonths(12, '2026-11-22')` vai de dez/2025 a nov/2026                                                                                                                    |
| CA10 | ✅       | `date-format.spec.ts`: 10 formatos para 21/11 e 01/11; uma semana inteira; 12 meses                                                                                                             |
| CA11 | ✅       | `dates.spec.ts`: `2026-02-30`, `2026-11-5`, `22/11/2026` e outros recusados                                                                                                                     |
| CA12 | ✅       | `dates`, `date-format` e `periods` rodam dentro de `describe.each(TIME_ZONES)`, com conferência do fuso ativo                                                                                   |
| CA13 | ✅       | `dates.spec.ts`: `today(01/12 01:00Z)` → `2026-11-30`; virada do ano                                                                                                                            |
| CA14 | ✅       | `pnpm --filter @repo/database test`: 18 testes, incluindo `dates.spec.ts` (fusos) e `seed.spec.ts` (números das telas); `pnpm db:seed` recriou o usuário com 398 transações                     |
| CA15 | ✅       | Import temporário (já desfeito): o `next build` pré-renderizou `+R$ 1.234,56 \| Sábado, 21 nov`; o build da API empacotou `formatBRL` sem import externo; `pnpm typecheck` passa nos 4 projetos |
| CA16 | ✅       | `backend.md` e `frontend.md` reescritos; a regra "nunca com `Date` em UTC" saiu                                                                                                                 |
| CA17 | ✅       | `lint`, `format:check`, `typecheck` e `build` passam; `pnpm test`: shared 250, database 18 e api 2 testes (a API com `TEST_DATABASE_URL` passado na linha de comando; ver Pegadinhas)           |

## Validações

| Data       | Comando                               | Resultado                                                                                                                           |
| ---------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-27 | `pnpm lint`                           | ok                                                                                                                                  |
| 2026-11-27 | `pnpm format:check`                   | ok                                                                                                                                  |
| 2026-11-27 | `pnpm typecheck`                      | ok (shared, database, web, api)                                                                                                     |
| 2026-11-27 | `pnpm --filter @repo/shared test:cov` | 250 testes; 100% das linhas e funções, 95,8% dos ramos (os ramos restantes são os `?? ''` exigidos pelo `noUncheckedIndexedAccess`) |
| 2026-11-27 | `pnpm build`                          | ok (web e api)                                                                                                                      |
| 2026-11-27 | `pnpm test` (raiz)                    | shared 250 ✓ · database 18 ✓ · api 2 ✓ (com `TEST_DATABASE_URL` na linha de comando)                                                |
| 2026-11-27 | `pnpm db:seed`                        | ok: 398 transações                                                                                                                  |

## Divergências do design

- **`Transacoes.dc.html` e `MobileTransacoes.dc.html`, dias da semana:** o design mostra 21/11 como "Sexta" e 22/11 como "Sábado", mas em 2026 esses dias caem em sábado e domingo. O `formatDate` usa o calendário real; como o seed usa datas relativas ao mês atual, os rótulos mudam de qualquer jeito.

## Como testar

1. `pnpm --filter @repo/shared test`: roda os 250 testes sem banco.
2. Com o banco no ar (`pnpm db:up`): `pnpm test` na raiz e `pnpm db:seed`, que deve terminar com "Seed concluído".
3. Num componente do web: `import { formatBRL } from '@repo/shared'` e `formatBRL(-128490)` mostra `−R$ 1.284,90`.

## Para os guidelines

- Já aplicado: `backend.md` (dinheiro, datas, "hoje" e períodos), `frontend.md` (formatação), `CLAUDE.md` (`@repo/shared`, imports `.ts` nos pacotes, fuso do app) e `README.md` (stack).
