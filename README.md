# tino

Gestão financeira pessoal, minimalista e com foco em dashboards.

> Em desenvolvimento.

## Stack

Monorepo com pnpm workspaces, todo em TypeScript:

- `apps/web` — Next.js + TanStack Query
- `apps/api` — Express + Zod
- `packages/database` — PostgreSQL + Prisma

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
