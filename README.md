# tino

Gestão financeira minimalista, com dashboards que mostram de forma clara para onde vai o dinheiro. Reúne contas, categorias, transações e orçamentos em um só lugar, com saldos calculados a partir dos lançamentos e cada valor tratado com precisão de centavos.

<img src="apps/web/assets/brand/coin-detailed.svg" alt="Logo do tino: moeda com a letra t" width="96">

**[Ver as telas do produto →](https://claude.ai/artifact/AgXNEWuc3Qh6yU537aRQBL#page-dcb81aee8d83)** Design de referência de todos os módulos (visão geral, transações, contas, categorias e orçamentos), no desktop e no celular.

> Entregas incrementais por milestone: cada funcionalidade é especificada, planejada e coberta por testes automatizados antes do merge. Acompanhe no [roadmap](#roadmap).

## Stack

Monorepo com pnpm workspaces, todo em TypeScript:

- `apps/web` — Next.js + Tailwind CSS + TanStack Query
- `apps/api` — Express + Zod
- `packages/database` — `@repo/database`: PostgreSQL + Prisma (schema, migrations, seed)
- `packages/shared` — `@repo/shared`: helpers de dinheiro, datas e períodos e a paleta de categorias, usados por web, API e seed

## Como rodar

**Pré-requisitos:** Node 22.12+ (versão em `.nvmrc`), pnpm 11 e Docker (com o daemon rodando, ex.: Docker Desktop aberto). Com o Corepack, que já vem no Node 22, o pnpm certo é usado sozinho a partir do campo `packageManager`:

```bash
corepack enable
```

**Primeira vez:** os `.env.example` trazem só o formato, sem credenciais. Escolha usuário, senha e nome do banco no `.env` da raiz e repita esses valores nas URLs dos outros dois (`postgresql://USUARIO:SENHA@localhost:PORTA/BANCO`; o de testes usa outro nome de banco, como `BANCO_test`).

```bash
pnpm install                                               # instala tudo, gera o client do Prisma e ativa o pré-commit
cp .env.example .env                                       # preencha: usuário, senha e banco do Postgres
cp apps/api/.env.example apps/api/.env                     # preencha as URLs com os mesmos valores e o JWT_SECRET
cp packages/database/.env.example packages/database/.env   # idem, e o usuário de exemplo (SEED_USER_*)
pnpm db:up                                                 # sobe o PostgreSQL no Docker
pnpm db:migrate                                            # cria as tabelas
pnpm db:seed                                               # usuário de exemplo do .env, com 12 meses de dados
pnpm dev                                                   # sobe web e API juntos
```

| App | Endereço                                                            |
| --- | ------------------------------------------------------------------- |
| Web | http://localhost:3000                                               |
| API | http://localhost:3333 (saúde: `GET /health` → `{ "status": "ok" }`) |

### Usuário de exemplo

O seed cria uma conta com 12 meses de dados de exemplo, com o nome, o e-mail e a senha que **você** define em `packages/database/.env` (`SEED_USER_NAME`, `SEED_USER_EMAIL` e `SEED_USER_PASSWORD`). Nenhum deles fica no repositório.

- A senha segue a regra do cadastro (8+ caracteres, com maiúscula, minúscula, número e símbolo). O seed guarda só o hash dela no banco; no login, a API compara a senha digitada com esse hash.
- Sem alguma das variáveis, ou com um valor inválido, o seed para antes de tocar no banco e diz o que corrigir. Com `NODE_ENV=production`, ele se recusa a rodar.
- Rodar de novo apaga e recria só o usuário desse e-mail. Se você trocar o e-mail, o antigo continua no banco até um `pnpm db:reset`.

Depois do seed, entre em `http://localhost:3000/entrar` com esse e-mail e essa senha.

### Sessão

Toda tela e toda rota de dados exigem login. A sessão é um cookie `HttpOnly` que só a API grava e lê: sem ele, o web manda para `/entrar` e, depois de entrar, volta para a página que você tentou abrir. Só `GET /health`, `POST /auth/register` e `POST /auth/login` são públicas.

A API recusa criar, editar ou excluir vindo de outro site (proteção contra CSRF): ela só aceita escrita com a origem do web, em `WEB_URL` (`apps/api/.env`, padrão do exemplo `http://localhost:3000`).

O web chama a API por `/api/*`, que o Next repassa para `API_URL` (padrão `http://localhost:3333`). Para apontar para outra API, defina `API_URL` ao subir o web; trocar o valor exige reiniciar o `pnpm dev`.

### Scripts da raiz

| Script              | O que faz                                              |
| ------------------- | ------------------------------------------------------ |
| `pnpm dev`          | Sobe web e API em modo desenvolvimento                 |
| `pnpm build`        | Gera o build de produção dos apps                      |
| `pnpm lint`         | Roda o ESLint no repositório                           |
| `pnpm format`       | Formata os arquivos com o Prettier                     |
| `pnpm format:check` | Só confere a formatação, sem alterar                   |
| `pnpm typecheck`    | Checa os tipos de todos os apps                        |
| `pnpm test`         | Roda os testes (exige o banco no ar: `pnpm db:up`)     |
| `pnpm test:cov`     | Roda os testes com relatório de cobertura              |
| `pnpm db:up`        | Sobe o PostgreSQL no Docker e espera ficar saudável    |
| `pnpm db:down`      | Derruba o container (os dados ficam no volume)         |
| `pnpm db:migrate`   | Aplica as migrations; se o schema mudou, cria uma nova |
| `pnpm db:seed`      | Apaga e recria o usuário de exemplo                    |
| `pnpm db:reset`     | Zera o banco, reaplica as migrations e roda o seed     |
| `pnpm db:studio`    | Abre o Prisma Studio para ver os dados                 |

### Banco de dados

- PostgreSQL 18 local via `docker-compose.yml`, que lê usuário, senha, banco e porta do `.env` da raiz (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`). Sem esse arquivo, o `pnpm db:up` para com uma mensagem dizendo qual variável falta. Se trocar algum valor, ajuste também o `DATABASE_URL` de `apps/api/.env` e de `packages/database/.env`.
- Os testes usam um banco separado (`tino_test`, em `TEST_DATABASE_URL`), criado e migrado sozinho na primeira execução. Eles nunca apagam os dados de desenvolvimento.
- Para zerar tudo, incluindo o volume: `docker compose down -v`.

Para rodar só um app: `pnpm --filter api dev` ou `pnpm --filter web dev`.

Antes de cada commit, o hook de pré-commit roda ESLint e Prettier nos arquivos em stage: corrige o que der e barra o commit se sobrar erro.

## Roadmap

O planejamento está nas [issues](https://github.com/dvsantoss/tino/issues), organizado por [milestones](https://github.com/dvsantoss/tino/milestones):

- **M0** · Fundação
- **M1** · Contas
- **M2** · Categorias
- **M3** · Transações
- **M4** · Autenticação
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
| `docs`  | Apenas documentação                          |
| `chore` | Configuração, dependências, ajustes internos |

O tipo é o mesmo usado no início da mensagem de commit (`feat: adiciona cadastro de contas`).

## Licença

Distribuído sob a licença [MIT](LICENSE).
