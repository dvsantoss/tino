# tino

Gestão financeira pessoal, minimalista e com foco em dashboards.

> Em desenvolvimento.

## Stack

Monorepo com pnpm workspaces, todo em TypeScript:

- `apps/web` — Next.js + TanStack Query
- `apps/api` — Express + Zod
- `packages/` — código compartilhado (`packages/database`, com PostgreSQL + Prisma, chega na T02)

## Como rodar

**Pré-requisitos:** Node 22.12+ (versão em `.nvmrc`) e pnpm 11. Com o Corepack, que já vem no Node 22, o pnpm certo é usado sozinho a partir do campo `packageManager`:

```bash
corepack enable
```

**Primeira vez:**

```bash
pnpm install                                # instala tudo e ativa o hook de pré-commit
cp apps/api/.env.example apps/api/.env      # variáveis da API (opcional: há valores padrão)
pnpm dev                                    # sobe web e API juntos
```

| App | Endereço                                                            |
| --- | ------------------------------------------------------------------- |
| Web | http://localhost:3000                                               |
| API | http://localhost:3333 (saúde: `GET /health` → `{ "status": "ok" }`) |

### Scripts da raiz

| Script              | O que faz                                 |
| ------------------- | ----------------------------------------- |
| `pnpm dev`          | Sobe web e API em modo desenvolvimento    |
| `pnpm build`        | Gera o build de produção dos apps         |
| `pnpm lint`         | Roda o ESLint no repositório              |
| `pnpm format`       | Formata os arquivos com o Prettier        |
| `pnpm format:check` | Só confere a formatação, sem alterar      |
| `pnpm typecheck`    | Checa os tipos de todos os apps           |
| `pnpm test`         | Roda os testes                            |
| `pnpm test:cov`     | Roda os testes com relatório de cobertura |

Para rodar só um app: `pnpm --filter api dev` ou `pnpm --filter web dev`.

Antes de cada commit, o hook de pré-commit roda ESLint e Prettier nos arquivos em stage: corrige o que der e barra o commit se sobrar erro.

## Roadmap

O planejamento está nas [issues](https://github.com/dvsantoss/tino/issues), organizado por [milestones](https://github.com/dvsantoss/tino/milestones):

- **M0** · Fundação
- **M1** · Autenticação
- **M2** · Contas
- **M3** · Categorias
- **M4** · Transações
- **M5** · Orçamentos
- **M6** · Dashboard

## Branches

Toda branch nasce de uma issue e segue o formato `<tipo>/<issue>-<resumo>`:

```
feat/12-cadastro-de-contas
 │    │  │
 │    │  └─ resumo: poucas palavras, minúsculas, separadas por hífen
 │    └──── número da issue
 └───────── tipo da mudança
```

| Tipo    | Quando usar                                  |
| ------- | -------------------------------------------- |
| `feat`  | Funcionalidade nova                          |
| `fix`   | Correção de bug                              |
| `docs`  | Só documentação                              |
| `chore` | Configuração, dependências, ajustes internos |

O tipo é o mesmo usado no início da mensagem de commit (`feat: adiciona cadastro de contas`).
