# Tarefas — #1 Setup do monorepo: web (Next.js) + API (Express)

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Infra] Raiz do monorepo

- **Cobre:** RN01, RN03, CA01
- **Depende de:** —
- **Arquivos:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `.nvmrc`, `packages/.gitkeep`
- **Pronto quando:** `pnpm install` roda sem erro; depois de T02 e T03, `pnpm ls -r --depth -1` lista a raiz, `api` e `web`

## [x] T02 [Back] API: Express 5, env e `GET /health`

- **Cobre:** RN01, RN03, CA03 (manual), CA08 (parte da API)
- **Depende de:** T01
- **Arquivos:** `apps/api/{package.json,tsconfig.json,tsdown.config.ts,.env.example}`, `src/{index,server}.ts`, `src/shared/config/env.ts`, `src/modules/health/health.{routes,controller}.ts`
- **Pronto quando:**
  - `pnpm --filter api dev` sobe e `curl localhost:3333/health` → `200 {"status":"ok"}`;
  - `build` + `start` também respondem (aliases resolvidos no tsdown);
  - `PORT=abc` faz o boot falhar com mensagem clara

## [x] T03 [Back] Vitest e teste da rota de saúde

- **Cobre:** CA03, CA10
- **Depende de:** T02
- **Arquivos:** `apps/api/vitest.config.ts`, `src/modules/health/health.routes.spec.ts`
- **Pronto quando:** `pnpm test` e `pnpm test:cov` passam na raiz

## [x] T04 [Front] Web: Next 16 com página inicial estática

- **Cobre:** RN01, CA02
- **Depende de:** T01
- **Arquivos:** `apps/web/{package.json,tsconfig.json,next.config.ts}`, `src/app/{layout,page}.tsx`
- **Pronto quando:** `pnpm --filter web dev` serve a página em `localhost:3000`; `pnpm --filter web build` passa

## [x] T05 [Infra] `typecheck` e `dev` na raiz

- **Cobre:** CA04, CA06
- **Depende de:** T02, T04
- **Arquivos:** `package.json` (raiz)
- **Pronto quando:**
  - `pnpm dev` sobe web e API juntos;
  - `pnpm typecheck` passa, e falha com um erro de tipo proposital em cada app (erro desfeito em seguida)

## [x] T06 [Infra] ESLint e Prettier na raiz

- **Cobre:** RN02, CA05
- **Depende de:** T05
- **Arquivos:** `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `package.json` (raiz)
- **Pronto quando:**
  - `pnpm lint`, `pnpm format:check` e `pnpm typecheck` passam;
  - o primeiro `pnpm format` sobre os `.md` existentes fica num passo à parte, para revisão

## [x] T07 [Infra] Pré-commit com husky e lint-staged

- **Cobre:** CA09
- **Depende de:** T06
- **Arquivos:** `.husky/pre-commit`, `package.json` (raiz)
- **Pronto quando:** com um arquivo em stage, rodar o `.husky/pre-commit` direto barra um erro de lint e corrige a formatação sozinho. Nenhum commit é feito; o commit de teste real fica com o dev

## [x] T08 [Docs] README, `.env.example` e `CLAUDE.md`

- **Cobre:** CA07, CA08
- **Depende de:** T01–T07
- **Arquivos:** `README.md`, `CLAUDE.md`, `apps/api/.env.example`
- **Pronto quando:**
  - seguir só o README numa cópia limpa do repositório (sem `node_modules`, `.env` nem builds, numa pasta temporária) sobe o projeto. Não uso `git clone` porque ele só traria o que já foi commitado;
  - toda variável lida pelo código está no `.env.example`, com explicação
