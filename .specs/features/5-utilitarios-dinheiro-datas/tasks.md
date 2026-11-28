# Tarefas — #5 Utilitários de dinheiro e datas

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Infra] Pacote `@repo/shared`

- **Cobre:** RN04
- **Depende de:** —
- **Arquivos:** `packages/shared/{package.json,tsconfig.json,vitest.config.ts,src/index.ts,src/testing/time-zones.ts}`, `pnpm-lock.yaml`, `tsconfig.base.json` (`allowImportingTsExtensions`, ver Decisões)
- **Pronto quando:** `pnpm install` liga o pacote ao workspace e `typecheck`, `lint` e `test` do pacote rodam

## [x] T02 [Back] Dinheiro: `toCents` e `formatBRL`

- **Cobre:** RN01, RN02, RN05, CA01, CA02, CA03, CA04, CA05, CA06, CA07
- **Depende de:** T01
- **Arquivos:** `packages/shared/src/{money.ts,money.spec.ts}`
- **Pronto quando:** os testes cobrem a tabela "Leitura de valores", os formatos de dinheiro, zero sem sinal, o arredondamento e a ida e volta

## [x] T03 [Back] Datas: validação, banco, `today` e `addMonths`

- **Cobre:** RN03, CA11, CA12, CA13
- **Depende de:** T01
- **Arquivos:** `packages/shared/src/{dates.ts,dates.spec.ts}`
- **Pronto quando:** os testes passam nos três fusos, incluindo as 22h de 30/11 em São Paulo

## [x] T04 [Back] Formatos de data

- **Cobre:** RN05, CA10, CA12
- **Depende de:** T03
- **Arquivos:** `packages/shared/src/{date-format.ts,date-format.spec.ts}`
- **Pronto quando:** os 10 formatos saem como na spec, nos três fusos

## [x] T05 [Back] Períodos

- **Cobre:** RN06, CA08, CA09, CA12
- **Depende de:** T03
- **Arquivos:** `packages/shared/src/{periods.ts,periods.spec.ts}`
- **Pronto quando:** fim de mês, mês anterior e últimos N meses passam nos três fusos

## [x] T06 [Back] Seed usando os helpers

- **Cobre:** CA14
- **Depende de:** T03
- **Arquivos:** `packages/database/{package.json,src/seed/seed.ts,src/seed/history.ts,src/seed/seed.spec.ts,src/dates.spec.ts}`; remove `src/seed/dates.ts`
- **Pronto quando:** `pnpm --filter @repo/database test` passa e `pnpm db:seed` roda

## [x] T07 [Infra] Web e API consumindo o pacote

- **Cobre:** CA15
- **Depende de:** T02
- **Arquivos:** `apps/api/{package.json,tsdown.config.ts}`, `apps/web/{package.json,next.config.ts}`
- **Pronto quando:** com um import temporário (não versionado), `typecheck` e `build` dos dois apps passam e a saída formatada aparece

## [x] T08 [Docs] Guidelines, `CLAUDE.md`, `README.md` e validação final

- **Cobre:** CA16, CA17
- **Depende de:** T01–T07
- **Arquivos:** `.specs/guidelines/{backend.md,frontend.md}`, `CLAUDE.md`, `README.md`, `implementation.md`
- **Pronto quando:** a regra de períodos não se contradiz e `lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz
