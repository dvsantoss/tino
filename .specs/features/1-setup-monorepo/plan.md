# Plano — #1 Setup do monorepo: web (Next.js) + API (Express)

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `chore/1-setup-monorepo`

## Abordagem

Montar o esqueleto da arquitetura do `CLAUDE.md` à mão, sem geradores (`create-next-app`, `express-generator`). Assim cada arquivo existe por um motivo e nenhum boilerplate sobra. A configuração mora na raiz e os apps só herdam: uma `tsconfig.base.json`, um `eslint.config.mjs` e um `.prettierrc`.

Princípio: **o mínimo de dependências**. Quando o Node ou o pnpm já resolvem, não entra pacote:

- pnpm `--parallel` em vez de `concurrently`;
- `--env-file` do Node em vez de `dotenv`;
- `fetch` nativo no teste em vez de `supertest`.

### Versões (verificadas no npm em 2026-11-24)

| Pacote              | Versão       | Por quê                                                                                                                                                                               |
| ------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node                | ≥ 22.12      | Versão instalada (22.23); LTS com `--env-file-if-exists` e ESM estável                                                                                                                |
| pnpm                | 11.9.0       | Versão instalada; fixada em `packageManager`                                                                                                                                          |
| TypeScript          | 6.0.3        | **Não a 7.0**: o `typescript-eslint` só aceita `<6.1`. Subir quando ele suportar                                                                                                      |
| ESLint              | ~~9.x~~ 10.x | Planejado 9 pelo limite declarado do `eslint-plugin-react`; mudou para 10 na implementação (o 9 está fora de suporte e o Next adapta os plugins). Ver Decisões no `implementation.md` |
| Next / React        | 16.4 / 19.3  |                                                                                                                                                                                       |
| Express             | 5.3          |                                                                                                                                                                                       |
| zod                 | 4.x          | Já é stack base; valida as variáveis de ambiente                                                                                                                                      |
| Vitest              | 5.x          | Runner de testes (Dúvida 2 da spec)                                                                                                                                                   |
| tsdown              | 0.23.x       | Build da API. **Não o tsup**: o próprio README dele diz que não é mais mantido e indica o tsdown                                                                                      |
| tsx                 | 4.x          | Roda a API em dev com watch, sem build                                                                                                                                                |
| husky / lint-staged | 9 / 17       | Pré-commit (Dúvida 1 da spec)                                                                                                                                                         |

**Por que a API precisa de bundler e não só `tsc`:** o `tsc` não reescreve os aliases `@modules/*` e `@shared/*`. Com ele, o `dist/` sairia com `import '@modules/...'` e o Node não acharia o arquivo. O tsdown resolve os aliases e gera um `dist/index.js` que roda direto.

**Versões únicas via catálogo do pnpm:** `typescript`, `@types/node` e `vitest` são declarados uma vez em `catalog:` no `pnpm-workspace.yaml`. Cada app referencia com `"typescript": "catalog:"`, e os dois apps nunca ficam em versões diferentes.

## O que já existe e será reaproveitado

- Arquitetura alvo e convenções do `CLAUDE.md` e do `backend.md` (módulos, aliases com `.js`).
- `README.md`: ganha a seção "Como rodar".

## Mudanças por camada

### Raiz

- `pnpm-workspace.yaml`: workspaces `apps/*` e `packages/*`, o catálogo de versões e a liberação dos scripts de instalação necessários (o pnpm 10+ bloqueia por padrão os scripts do `esbuild` e afins).
- `package.json` (privado, `type: module`, `packageManager`, `engines`) com os scripts:

  | Script         | O que faz                                      |
  | -------------- | ---------------------------------------------- |
  | `dev`          | sobe web e API em paralelo (`pnpm --parallel`) |
  | `build`        | build de todos os apps                         |
  | `lint`         | ESLint no repositório                          |
  | `format`       | Prettier reescreve os arquivos                 |
  | `format:check` | Prettier só confere (para CI e validação)      |
  | `typecheck`    | `typecheck` de cada app                        |
  | `test`         | testes de cada app que tiver                   |
  | `test:cov`     | testes com cobertura                           |
  | `prepare`      | instala o hook do husky após o `pnpm install`  |

- `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess` (acessar `arr[0]` devolve `T | undefined`, o que é útil em listas de transações), `noImplicitOverride`, `isolatedModules`, `skipLibCheck`, `target ES2023`. Cada app define só o próprio `module`, `jsx` e `paths`.
- `eslint.config.mjs` (flat config):
  - `@eslint/js` e `typescript-eslint` com regras **type-checked** (pegam, por exemplo, `Promise` não aguardada num handler do Express) via `projectService`;
  - regras do Next (`eslint-config-next`) só em `apps/web/**`;
  - `eslint-config-prettier` por último, para o ESLint não brigar com a formatação.
- `.prettierrc`: `singleQuote`, `semi`, `trailingComma: all`, `printWidth: 100`. Mais o `.prettierignore`.
- `.husky/pre-commit` → `pnpm exec lint-staged`. O lint-staged roda `eslint --fix` e `prettier --write` só nos arquivos em stage. Typecheck fica fora do pré-commit por ser lento e olhar o projeto inteiro.
- `.gitignore` (`node_modules`, `dist`, `.next`, `coverage`, `.env`, `next-env.d.ts`, `*.tsbuildinfo`), `.nvmrc` (`22`) e `packages/.gitkeep` (a pasta fica vazia até a T02).

### API (`apps/api`)

- `src/index.ts`: boot. Lê o `env` e chama `createServer().listen(env.PORT)`.
- `src/server.ts`: `createServer()` monta o app Express (`express.json()`, `x-powered-by` desligado) e os routers. Exportar uma função em vez de um app já escutando permite testar sem subir porta fixa.
- `src/shared/config/env.ts`: schema zod das variáveis (`PORT`, com padrão `3333`). Se o `.env` vier inválido, a API falha no boot com mensagem clara, em vez de quebrar depois.
- `src/modules/health/health.routes.ts` → `health.controller.ts`: `GET /health` responde `200 { "status": "ok" }`. Rota pública.
  - **Sem `service` nem `schema`**: não há regra de negócio nem entrada para validar. Criar arquivos vazios só para "seguir o padrão" ensinaria o padrão errado aos próximos módulos.
- Aliases `@modules/*` e `@shared/*` com `.js` (`module: nodenext`), resolvidos nos três lugares onde o código roda: `tsc`, `tsx` (dev) e `tsdown` (build), mais o `vitest` (teste).
- `.env` carregado pelo flag nativo `--env-file-if-exists=.env` do Node, sem `dotenv`. `apps/api/.env.example` documenta `PORT`.
- Scripts:
  - `dev`: `tsx watch`
  - `build`: `tsdown`
  - `start`: `node dist/index.js`
  - `typecheck`: `tsc --noEmit`
  - `test`: `vitest run`
  - `test:cov`: `vitest run --coverage`

### Web (`apps/web`)

- `src/app/layout.tsx` (`<html lang="pt-BR">`, metadata "tino") e `src/app/page.tsx`: o nome "tino" e "Em desenvolvimento.", sem estilos. Fontes e tokens entram na T03.
- `tsconfig.json` herda a base com `moduleResolution: bundler`, o plugin do Next e o alias `@/*` → `src/*` (padrão do Next, que as próximas tasks vão usar).
- Porta 3000 (padrão do Next). Ainda não lê nenhuma variável, por isso **não tem `.env.example` próprio**: ele nasce na task que fizer a primeira chamada à API.
- Scripts:
  - `dev`: `next dev`
  - `build`: `next build`
  - `start`: `next start`
  - `typecheck`: `next typegen && tsc --noEmit`, porque o `typegen` gera os tipos das rotas que o `tsc` precisa

## Arquivos

| Ação    | Arquivo                                                                                | Motivo                                                                         |
| ------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| criar   | `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`                                | Monorepo e scripts da raiz                                                     |
| criar   | `tsconfig.base.json`                                                                   | TS strict compartilhado                                                        |
| criar   | `eslint.config.mjs`, `.prettierrc`, `.prettierignore`                                  | Qualidade na raiz                                                              |
| criar   | `.husky/pre-commit`, `.gitignore`, `.nvmrc`, `packages/.gitkeep`                       | Pré-commit, ignore, versão do Node                                             |
| criar   | `apps/api/{package.json,tsconfig.json,tsdown.config.ts,vitest.config.ts,.env.example}` | Config da API                                                                  |
| criar   | `apps/api/src/{index.ts,server.ts}`                                                    | Boot e montagem                                                                |
| criar   | `apps/api/src/shared/config/env.ts`                                                    | Variáveis validadas                                                            |
| criar   | `apps/api/src/modules/health/health.{routes,controller}.ts`, `health.routes.spec.ts`   | Rota de saúde e teste                                                          |
| criar   | `apps/web/{package.json,tsconfig.json,next.config.ts}`                                 | Config do web                                                                  |
| criar   | `apps/web/src/app/{layout.tsx,page.tsx}`                                               | Página inicial                                                                 |
| alterar | `README.md`                                                                            | "Como rodar" e scripts                                                         |
| alterar | `CLAUDE.md`                                                                            | Tirar "ainda não há código"; Vitest e tsdown passam de "a definir" para a base |
| alterar | `.specs/**/*.md`                                                                       | Só espaços e alinhamento de tabelas, pelo primeiro `pnpm format` (ver Riscos)  |

## Testes

- `health.routes.spec.ts`: sobe o `createServer()` numa porta livre (`listen(0)`), chama `GET /health` com `fetch` e confere o status `200` e o corpo `{ status: 'ok' }`. Cobre CA03 e CA10.
- Verificação manual, com o comando registrado em `implementation.md`:
  - CA01: `pnpm ls -r`
  - CA02: navegador
  - CA04: erro de tipo proposital
  - CA06: `pnpm dev`
  - CA07: seguir o README do zero, numa cópia limpa do repositório
  - CA08: revisão do `.env.example`
  - CA09: sem commit. Coloco em stage (`git add`) um arquivo com erro e rodo o `.husky/pre-commit` direto, que é o mesmo script que o git executa. O commit real de teste fica com o dev

## Riscos e rollback

| Risco                                                                  | Mitigação                                                                                           |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Aliases com `.js` não resolvem em um dos runners (tsx, tsdown, vitest) | Verificar cada um na task correspondente. Plano B: `resolve.alias` explícito no runner que falhar   |
| tsdown ainda é 0.x (pode mudar a API)                                  | Config mínima e versão fixada no lock; trocar de bundler é mexer num arquivo só                     |
| pnpm bloqueia scripts de instalação (esbuild etc.)                     | Liberar só os necessários no `pnpm-workspace.yaml`                                                  |
| Lint type-checked lento                                                | Irrelevante no tamanho atual; reavaliar se passar de alguns segundos                                |
| O primeiro `pnpm format` reformata os `.md` já existentes              | Só espaços e alinhamento, sem mudar texto. Fica num passo separado para o diff ser fácil de revisar |
| TS 7 / ESLint 10 ficarem de fora                                       | Anotado aqui e no `implementation.md`; subir quando o ecossistema acompanhar                        |

Rollback: não há migration nem contrato existente afetado. Basta descartar a branch.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`: não se aplica
- [x] **Nova dependência**: todas as das tabelas acima (primeiras dependências do projeto)
- [x] **Mudança de contrato de API**: nova rota pública `GET /health` → `200 { "status": "ok" }`
- [ ] Mudança em autenticação ou sessão: não se aplica
