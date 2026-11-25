# Implementação — #1 Setup do monorepo: web (Next.js) + API (Express)

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída
- **Atualizado em:** 2026-11-24 · **Branch:** `chore/1-setup-monorepo`
- **Feito:** T01–T08. Todos os CAs verificados.
- **Falta:** revisão e commit pelo dev. Opcional: fazer um commit real de teste para confirmar o CA09 de ponta a ponta.
- **Próximo passo:** revisar o diff, commitar e abrir o PR para a `develop`.

## O que foi implementado

### Raiz

- **Workspace:** `pnpm-workspace.yaml` com `apps/*` e `packages/*`. Também concentra:
  - o catálogo de versões (`typescript`, `@types/node`, `vitest`);
  - o `allowBuilds` (esbuild);
  - o `peerDependencyRules` (ESLint 10).
- **`package.json`:** `dev`, `build`, `lint`, `format`, `format:check`, `typecheck` (com `--no-bail`), `test`, `test:cov`, `prepare`, e a config do lint-staged.
- **TypeScript:** `tsconfig.base.json` em modo strict, com `noUncheckedIndexedAccess`, `noImplicitOverride` e `noEmit`.
- **ESLint:** `eslint.config.mjs` em flat config:
  - `typescript-eslint` type-checked;
  - regras do Next só em `apps/web/**`;
  - `disableTypeChecked` para `.js`/`.mjs`;
  - `eslint-config-prettier` por último.
- **Prettier:** `.prettierrc` e `.prettierignore`.
- **Pré-commit:** `.husky/pre-commit` roda `pnpm exec lint-staged`.
- **Outros:** `.gitignore`, `.nvmrc` e `packages/.gitkeep`.

### API

- `src/index.ts` (boot) → `src/server.ts` (`createServer()`) → `src/modules/health/`, com `health.routes.ts`, `health.controller.ts` e `health.routes.spec.ts`.
- `src/shared/config/env.ts`: valida as variáveis de ambiente com zod (`PORT`, padrão 3333) e encerra o processo com mensagem se algo estiver inválido.
- O tsdown gera `dist/index.js`. Em dev, o `tsx watch` roda direto o TypeScript. O `.env` é lido com o flag nativo `--env-file-if-exists` do Node.

### Web

- Next 16.4 com App Router em `src/app`: `layout.tsx` (`lang="pt-BR"`) e `page.tsx` ("tino" + "Em desenvolvimento."). Ainda sem estilos.
- `agentRules: false` no `next.config.ts` (ver Decisões).

## Decisões

| Data       | Decisão                                                     | Por quê                                                                                                                                                                                                                                                                                                                                                | Quem decidiu                                 |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| 2026-11-24 | **ESLint 10**, e não o 9 do plano                           | O pnpm marcou o 9 como fora de suporte. O motivo do plano (o `eslint-plugin-react` só declara suporte até o 9) não se sustentou: o `eslint-config-next` adapta os plugins com `fixupPluginRules`, e as regras de tipos, React, hooks e Next foram testadas no 10. Os avisos de peer ficam declarados em `peerDependencyRules` no `pnpm-workspace.yaml` | agente (desvio do plano, a validar pelo dev) |
| 2026-11-24 | `agentRules: false` no Next, sem o `AGENTS.md` gerado       | O `next dev` 16.4 cria `apps/web/AGENTS.md` sozinho. As instruções para agentes ficam num lugar só, o `CLAUDE.md`. Para reverter, apague a opção e o Next recria o arquivo                                                                                                                                                                             | agente (a validar pelo dev)                  |
| 2026-11-24 | `typecheck` com `pnpm -r --no-bail`                         | Sem `--no-bail`, o pnpm para no primeiro app que falha, e um erro na API escondia o erro do web                                                                                                                                                                                                                                                        | agente                                       |
| 2026-11-24 | `fixedExtension: false` no tsdown                           | O padrão gera `index.mjs`. Como o pacote é `type: module`, `.js` basta e o script `start` fica previsível                                                                                                                                                                                                                                              | agente                                       |
| 2026-11-24 | Teste da `/health` importa `server.js` por caminho relativo | O `server.ts` fica fora de `modules/` e `shared/`, então não há alias que o cubra                                                                                                                                                                                                                                                                      | agente                                       |

## Tentado e descartado

- `allowDefaultProject: ['*.mjs']` para lintar o `eslint.config.mjs` com regras de tipos: dava falso positivo (`import.meta.dirname` sem tipo). Foi trocado por `disableTypeChecked` em arquivos JS.

## Pegadinhas

- **pnpm 10+ bloqueia scripts de instalação.** Pacote novo que precise de script (esbuild, prisma, sharp…) gera `ERR_PNPM_IGNORED_BUILDS`. Libere com `pnpm approve-builds <pacote>`, que grava em `allowBuilds` no `pnpm-workspace.yaml`. Vai acontecer com o Prisma na T02.
- **TypeScript 6** não carrega mais todos os `@types` por padrão: cada `tsconfig` declara `"types": ["node"]`.
- **TypeScript 7 e o lint:** o `typescript-eslint` 8.74 aceita só `<6.1`. Não suba o TS sem conferir isso.
- **`next typegen`** precisa rodar antes do `tsc` no web, para gerar os tipos das rotas. Já está no script `typecheck`.
- **Aliases da API** resolvem em quatro lugares, cada um com seu mecanismo:
  - `tsc`: `paths` do `tsconfig`;
  - `tsx`: lê o `tsconfig`;
  - `tsdown`: lê o `tsconfig`;
  - `vitest`: `resolve.tsconfigPaths: true`, nativo do Vite 8.

  Alias novo entra só no `tsconfig.json` da API.

- **O `prepare` do husky instala o hook no git do repositório.** Na cópia limpa do CA07, rodei `git init` antes do `pnpm install` para simular um clone. Não testei como o `prepare` se comporta sem `.git`.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada                 |      |            |                          |

## Critérios de aceite

| CA   | Situação | Evidência                                                                                                                                                                                                  |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅       | `pnpm ls -r --depth -1` lista `tino`, `api` e `web`                                                                                                                                                        |
| CA02 | ✅       | `pnpm dev` → `curl localhost:3000` respondeu 200 com `<h1>tino</h1><p>Em desenvolvimento.</p>` e `lang="pt-BR"`                                                                                            |
| CA03 | ✅       | `health.routes.spec.ts` passa; `curl localhost:3333/health` → `200 {"status":"ok"}`, em dev e no build (`pnpm start`)                                                                                      |
| CA04 | ✅       | Erro proposital (`const x: number = 'texto'`) na API e no web: `pnpm typecheck` saiu com 1 e apontou `TS2322` nos dois. Sem o erro, saiu com 0                                                             |
| CA05 | ✅       | `pnpm lint`, `pnpm format:check` e `pnpm typecheck` saíram com 0. Sondas confirmaram as regras ativas: `no-floating-promises`, `react/jsx-key`, `react-hooks/rules-of-hooks` e `@next/next/no-img-element` |
| CA06 | ✅       | `pnpm dev` na raiz subiu `apps/api` e `apps/web` no mesmo terminal, com saída prefixada                                                                                                                    |
| CA07 | ✅       | Cópia limpa (sem `node_modules`, `.env` e builds) no scratchpad, seguindo só o README: `pnpm install` → `cp .env.example` → `pnpm dev` (web 200, API ok) → `pnpm build` ok                                 |
| CA08 | ✅       | Revisão: a única leitura de `process.env` é o schema de `env.ts`, que só tem `PORT`, documentada no `.env.example`                                                                                         |
| CA09 | ✅       | Sem commit: arquivo em stage e o `.husky/pre-commit` rodado direto. Promise sem `await` → saiu com 1 e reverteu. Formatação errada → corrigida e saiu com 0. Commit real de teste fica com o dev           |
| CA10 | ✅       | `pnpm test` e `pnpm test:cov` na raiz: 1 teste passou                                                                                                                                                      |

## Validações

| Data       | Comando             | Resultado                                                                                                                 |
| ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-24 | `pnpm lint`         | ok                                                                                                                        |
| 2026-11-24 | `pnpm format:check` | ok                                                                                                                        |
| 2026-11-24 | `pnpm typecheck`    | ok                                                                                                                        |
| 2026-11-24 | `pnpm test:cov`     | ok, 1 teste. Cobertura de 57% das linhas: falta o ramo de erro do `env.ts`, que termina o processo e foi verificado à mão |
| 2026-11-24 | `pnpm build`        | ok (`dist/index.js`; web com `/` estático)                                                                                |

## Divergências do design

- Não se aplica: a página inicial é provisória e sem estilos (T03).

## Como testar

1. `pnpm install` e `pnpm dev`. Em http://localhost:3000 aparece "tino / Em desenvolvimento.", e `curl localhost:3333/health` devolve `{"status":"ok"}`.
2. `PORT=abc node apps/api/dist/index.js` (depois de `pnpm build`): o processo termina com "Variáveis de ambiente inválidas".
3. Coloque em stage um `.ts` com uma Promise sem `await` e tente commitar: o commit é barrado.

## Para os guidelines

- Já subiram para o `CLAUDE.md`:
  - a stack de build e de qualidade;
  - o TypeScript travado na 6.0;
  - o `catalog:` do pnpm.
- Sugestão para o `backend.md`: módulo sem regra de negócio nem entrada (como o `health`) pode ficar só com `routes` e `controller`.
- Sugestão para o `backend.md`: variável de ambiente nova entra no schema de `shared/config/env.ts` e no `.env.example`, nunca via `process.env` direto.
