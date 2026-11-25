# Tarefas — #2 Banco de dados: PostgreSQL + Prisma

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Infra] Postgres no Docker

- **Cobre:** RN05, CA01
- **Depende de:** — (o dev precisa abrir o Docker Desktop)
- **Arquivos:** `docker-compose.yml`, `package.json` (scripts `db:up` e `db:down`)
- **Pronto quando:** `pnpm db:up` deixa o container saudável e `pg_isready` responde; `pnpm db:down` derruba

## [x] T02 [Back] Pacote `@repo/database`, schema e primeira migration

- **Cobre:** RN01, RN02, RN03, RN04, RN06, RN07, CA02
- **Depende de:** T01
- **Arquivos:** `packages/database/{package.json,prisma.config.ts,prisma/schema.prisma,prisma/migrations/,src/client.ts,src/index.ts,.env.example}`, `pnpm-workspace.yaml`, `package.json`, `eslint.config.mjs`, `.prettierignore`
- **Pronto quando:**
  - num volume zerado, `pnpm db:migrate` cria as 5 tabelas;
  - `pnpm install` num clone gera o client;
  - `lint` e `typecheck` passam

## [x] T03 [Back] Banco de teste e testes de dinheiro e data

- **Cobre:** CA04, CA05
- **Depende de:** T02
- **Arquivos:** `packages/database/{vitest.config.ts,src/money.spec.ts,src/dates.spec.ts}`
- **Pronto quando:** `pnpm --filter @repo/database test` passa, rodando contra o `tino_test`

## [x] T04 [Back] Seed: mês atual exato

- **Cobre:** CA06 (mês atual), CA07, CA08
- **Depende de:** T03
- **Arquivos:** `packages/database/src/seed/{index.ts,current-month.ts,dates.ts,seed.spec.ts}`
- **Pronto quando:**
  - `pnpm db:seed` popula o banco de dev;
  - o teste confere os números exatos do mês atual, a transferência e o seed rodando duas vezes sem duplicar

## [x] T05 [Back] Seed: histórico de 11 meses

- **Cobre:** CA06 (históricos)
- **Depende de:** T04
- **Arquivos:** `packages/database/src/seed/history.ts`, `seed.spec.ts`
- **Pronto quando:** o teste confere receitas e despesas de cada mês, Alimentação mês a mês, saldos finais exatos e saldos iniciais `>= 0`

## [x] T06 [Back] API consumindo `@repo/database`

- **Cobre:** CA03
- **Depende de:** T02, T03
- **Arquivos:** `apps/api/{package.json,tsdown.config.ts,vitest.config.ts,.env.example}`, `src/shared/config/env.ts`, `src/shared/database/{prisma.ts,prisma.spec.ts}`
- **Pronto quando:**
  - o teste da API lê do banco;
  - `pnpm build` + `pnpm start` da API sobem sem erro com o client empacotado;
  - `/health` continua 200

## [x] T07 [Docs] README, `.env.example`, guidelines e `CLAUDE.md`

- **Cobre:** CA09
- **Depende de:** T01–T06
- **Arquivos:** `README.md`, `CLAUDE.md`, `.specs/guidelines/backend.md`
- **Pronto quando:**
  - seguir só o README numa cópia limpa (volume zerado) sobe, migra, semeia e passa nos testes;
  - `lint`, `format:check`, `typecheck`, `test:cov` e `build` passam
