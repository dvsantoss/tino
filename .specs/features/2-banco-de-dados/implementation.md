# Implementação — #2 Banco de dados: PostgreSQL + Prisma

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída
- **Atualizado em:** 2026-11-24 · **Branch:** `chore/2-banco-de-dados`
- **Feito:** T01–T07. Todos os CAs verificados.
- **Falta:** revisão e commit pelo dev. Parte das mudanças já está em stage: o dev rodou `git add` durante a sessão. Os arquivos editados depois disso não estão em stage: `CLAUDE.md`, `backend.md`, `prisma.config.ts` e os documentos desta pasta.
- **Próximo passo:** revisar, `git add` do restante, commitar e abrir o PR para a `develop`.

## O que foi implementado

### Infra

- `docker-compose.yml` com `postgres:18-alpine`, lendo `POSTGRES_*` do `.env` da raiz (`.env.example` versionado):
  - volume em `/var/lib/postgresql`;
  - healthcheck com `pg_isready`;
  - sem valores padrão: falta de variável para o `db:up` com mensagem.
- Scripts na raiz: `db:up` (com `--wait`), `db:down`, `db:migrate`, `db:seed`, `db:reset` e `db:studio`.

### Banco (`@repo/database`)

- **Schema:** 5 models e 3 enums, tabelas em snake_case e ids UUID v7.
- **Migration:** `20261125011741_init`.
- **`createPrismaClient(url)`:** usa o adapter `pg` e tem uma extensão que recusa dinheiro não inteiro (`money-guard.ts`).
- **`prisma.config.ts`:** carrega o `.env` com `loadEnvFile`, e o `url` do banco é opcional.
- **Client gerado:** em `src/generated/prisma`, fora do git. O `postinstall` gera o client.
- **Seed** (`src/seed/`):
  - `fixtures.ts`: dados das telas;
  - `current-month.ts`: as 45 despesas do mês atual, escritas à mão;
  - `history.ts`: os 11 meses anteriores e as transferências;
  - `seed.ts`: grava tudo numa transação e calcula os saldos iniciais.
- **Testes:** no banco `tino_test`, via `globalSetup`, que roda `migrate deploy`.

### API

- `env.ts` passa a exigir `DATABASE_URL`.
- `src/shared/database/prisma.ts` cria o client a partir dessa variável.
- O `tsdown` empacota o `@repo/database` (`noExternal`).
- O Vitest aponta `DATABASE_URL` para o `tino_test`.

## Decisões

| Data       | Decisão                                                                                                                                                                       | Por quê                                                                                                                                                                                                                                                                   | Quem decidiu                                                   |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 2026-11-24 | **Guarda de dinheiro inteiro no client** (`NonIntegerMoneyError`)                                                                                                             | O teste do CA04 mostrou que o Prisma 7 **trunca `10.5` para `10` sem erro**. O Postgres arredondaria para 11 ou recusaria, então quem trunca é o Prisma. A guarda fica num lugar só e cobre `create`, `createMany`, `update`, `upsert` e operações atômicas (`increment`) | agente (desvio do plano: o plano dizia "recusado pelo Prisma") |
| 2026-11-24 | **O `docker-compose.yml` lê as credenciais do `.env` da raiz**, sem valor padrão (`${VAR:?mensagem}`), com um `.env.example` na raiz                                          | As credenciais saem do arquivo versionado. O Compose falha cedo, dizendo qual variável falta, em vez de subir com valores implícitos                                                                                                                                      | dev                                                            |
| 2026-11-24 | **Os `.env.example` não trazem credenciais**: valores vazios, com o formato da URL em comentário. A API exige `TEST_DATABASE_URL` em vez de ter um valor de reserva no código | Os exemplos mostravam os valores reais usados no dev. Vazio, o Compose e a API param dizendo o que falta                                                                                                                                                                  | dev                                                            |
| 2026-11-24 | **Manter `DATABASE_URL` completa em cada `.env`**, em vez de valores separados (`POSTGRES_*`) montados no código                                                              | É o formato padrão do Prisma e dos provedores de produção, com uma variável só por app. A alternativa, um `.env` único na raiz com a URL montada no código, foi avaliada e descartada                                                                                     | dev                                                            |
| 2026-11-24 | `datasource.url` opcional no `prisma.config.ts`                                                                                                                               | Num clone novo, o `postinstall` (`prisma generate`) roda antes de existir o `.env`, e o `env()` derrubava o `pnpm install`. Sem URL, os comandos de banco falham com a mensagem do próprio Prisma                                                                         | agente                                                         |
| 2026-11-24 | Seed dividido em `fixtures`, `current-month`, `history`, `plan` e `seed`                                                                                                      | Mais arquivos que no plano (`index`, `current-month`, `history`, `dates`), um por responsabilidade, como pede o `backend.md`                                                                                                                                              | agente                                                         |
| 2026-11-24 | Saldos iniciais calculados (saldo final da tela − soma das transações)                                                                                                        | Garante o saldo exato de cada conta sem ajuste manual. Resultado: corrente 817,80 · digital 1.000,00 · reserva 3.000,00 · carteira 340,25 · cartão 0                                                                                                                      | agente                                                         |
| 2026-11-24 | Conta digital e carteira recebem por mês o que gastaram; a fatura é paga no dia 8 do mês seguinte                                                                             | Mantém essas contas estáveis e deixa no cartão só a fatura aberta (R$ 1.284,90 em 23 compras)                                                                                                                                                                             | agente                                                         |

## Tentado e descartado

- **Distribuir as despesas do mês por algoritmo (canto noroeste):** fechava as somas, mas gerava lançamentos absurdos (pedágio de R$ 45,80, Mercado com 8 itens onde cabem 6). O mês atual foi escrito à mão, com um script conferindo as restrições.
- **`Map.groupBy` no teste:** é ES2024, e a base mira ES2023. Foi trocado por um `Map` manual, em vez de mexer na config compartilhada.

## Pegadinhas

- **O Prisma 7 trunca decimais em campo `Int`** sem erro. Por isso a escrita deve sempre passar pelo `createPrismaClient`.
- **Senha na `DATABASE_URL` com `#`, `/`, `?` ou `%` quebra a URL** (`ERR_INVALID_URL`); `@` e `:` passam. Codifique esses caracteres (`#` → `%23`, `/` → `%2F`, `?` → `%3F`, `%` → `%25`) ou escolha uma senha sem eles.
- **Os `.env` lidos pelo Node não expandem `${VAR}`** (o do Compose expande). Não dá para montar a `DATABASE_URL` a partir de outras variáveis dentro do `.env`.
- **O Prisma 7 não lê `.env` sozinho**: quem carrega é o `prisma.config.ts`.
- **Num clone novo**, o `prisma generate` roda no `pnpm install` antes de haver `.env`. Por isso o `url` é opcional.
- **A tag `latest` do CLI `prisma` no npm é um release candidate** (`8.0.0-rc`). Fixe `7.10.1` no CLI e no client, que precisam bater.
- **O pnpm 11 bloqueia os scripts do `prisma` e do `@prisma/engines`**: liberados em `allowBuilds`. Quando a instalação falha no `postinstall`, o pnpm desfaz a gravação no `package.json`. Na primeira tentativa, as dependências de produção "sumiram" por isso.
- **A imagem `postgres:18` espera o volume em `/var/lib/postgresql`**, e não mais em `.../data`.
- **`prisma migrate deploy` cria o banco se ele não existir**. Não foi preciso script de init para o `tino_test`.
- **`-0` no Vitest:** `toEqual` diferencia `0` de `-0`, e `-sum([])` dá `-0`. Use `0 - x`.
- **O `grep` desta máquina é o ugrep**, que recusa padrões longos com `{0,100}`. Use Python para buscas em arquivos grandes.
- **O Docker Desktop precisa estar aberto.** O contexto `desktop-linux` aponta para um socket que só existe com ele rodando.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                            | Onde                           | Severidade | O que estava sendo feito |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------- | ------------------------ |
| 2026-11-24 | `backend.md` diz que períodos "nunca [são montados] com `Date` em UTC", mas um `@db.Date` só existe no JS como meia-noite UTC. A regra precisa ser refeita junto com os helpers | `.specs/guidelines/backend.md` | baixa      | Testes de data (CA05)    |

## Critérios de aceite

| CA   | Situação | Evidência                                                                                                                                                                                                                                                                                            |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅       | `pnpm db:up` → `Container tino-db-1 Healthy`; `pg_isready` → `accepting connections`; `PostgreSQL 18.7`. `pnpm db:down` removeu o container                                                                                                                                                          |
| CA02 | ✅       | Com o volume zerado (`docker compose down -v`), `pnpm db:migrate` aplicou o `20261125011741_init` e criou `users`, `accounts`, `categories`, `transactions` e `budgets`                                                                                                                              |
| CA03 | ✅       | `apps/api/src/shared/database/prisma.spec.ts` passa. Um bundle do tsdown rodado com `node` puro leu "1 usuário(s), 398 transações" do banco de dev                                                                                                                                                   |
| CA04 | ✅       | `money.spec.ts`: `123456` gravado como inteiro; `10.5` em `create`, `createMany` e `increment` recusado com `NonIntegerMoneyError`, sem gravar nada                                                                                                                                                  |
| CA05 | ✅       | `dates.spec.ts`: gravado em `America/Sao_Paulo` e lido em `Pacific/Kiritimati` (UTC+14), `date::text` = `2026-11-22` e o dia extraído também. Um segundo teste documenta a armadilha (`getDate()` dá 21)                                                                                             |
| CA06 | ✅       | `seed.spec.ts` (13 testes): saldos, patrimônio e ativos; receitas e despesas do mês; categorias e subcategorias (total e quantidade); os 22 dias do mapa de calor; os 11 lançamentos listados; fatura de 23 compras; orçamentos vigentes; receitas e despesas dos 12 meses; Alimentação dos 12 meses |
| CA07 | ✅       | `seed.spec.ts` roda o seed duas vezes, e as contagens não mudam nem o outro usuário é afetado. `pnpm db:seed` duas vezes no dev → `1 usuário, 398 transações, 15 categorias, 6 orçamentos` nas duas                                                                                                  |
| CA08 | ✅       | `seed.spec.ts`: toda transferência tem duas pontas com o mesmo `transferId`, sem categoria e somando 0; nenhuma transação com `transferId` é receita ou despesa                                                                                                                                      |
| CA09 | ✅       | Cópia limpa seguindo o README (só mudando projeto e porta do Compose para não tocar no banco de dev): install → `.env` → `db:up` → `db:migrate` → `db:seed` → `test` (18 + 2) → `build`. O primeiro install falhou (pegadinha do `url`), corrigido e repetido sem `.env`: install e typecheck ok     |

## Validações

| Data       | Comando             | Resultado                                                        |
| ---------- | ------------------- | ---------------------------------------------------------------- |
| 2026-11-24 | `pnpm lint`         | ok                                                               |
| 2026-11-24 | `pnpm format:check` | ok                                                               |
| 2026-11-24 | `pnpm typecheck`    | ok                                                               |
| 2026-11-24 | `pnpm test:cov`     | ok: `@repo/database` 18 testes (100% das linhas); `api` 2 testes |
| 2026-11-24 | `pnpm build`        | ok                                                               |

## Divergências do design

Os números das telas não fecham entre si. O seed prioriza o mês atual e as barras mensais.

- **`Main.dc.html` e `Contas.dc.html`, linha do patrimônio:** o desenho sobe de 9.200,00 para 17.145,65 (+7.945,65), mas receitas − despesas dos 12 meses somam 11.987,60. O seed mantém as barras exatas, e o patrimônio sai derivado:

  | Mês | Seed      | Desenho   |
  | --- | --------- | --------- |
  | dez | 5.808,05  | 9.200,00  |
  | mar | 6.628,05  | 10.120,00 |
  | jun | 9.458,05  | 12.800,00 |
  | set | 13.358,05 | 15.600,00 |
  | nov | 17.145,65 | 17.145,65 |

- **`Orcamentos.dc.html` × `Categorias.dc.html`, Alimentação de jun a out:** a tela de Orçamentos mostra 880 · 950 · 900 · 940 · 870, e a de Categorias, 900 · 940 · 870 · 980 · 905. O seed segue Categorias, que bate o "↑ 12,8% vs outubro".
- **`Transacoes.dc.html`, Consulta de R$ 298,00:** a Saúde do mês é R$ 298,00 em 3 lançamentos e inclui a farmácia de R$ 46,30, então a consulta não pode ser 298. No seed, ela é **R$ 200,00**.
- **`Categorias.dc.html`, "Onde mais gastou":** Supermercado do bairro (4 compras, 498,60) + Atacado (113,70) = 612,30 em 5 compras, mas Mercado tem 6 lançamentos. O seed tem 6 lançamentos de Mercado, com valores diferentes dessa lista.
- **Sparklines das contas e histórico de 6 meses dos orçamentos:** são derivados e não reproduzem o desenho.
- **"Receitas · 2" na aba de Categorias:** o seed tem as 4 categorias do formulário (Dúvida 9).

## Como testar

1. Com o Docker no ar, rode `pnpm db:up && pnpm db:migrate && pnpm db:seed` e depois `pnpm db:studio`. O usuário "Davi" aparece com 5 contas, 15 categorias, 398 transações e 6 orçamentos.
2. Some `initial_balance + sum(amount)` de cada conta: o resultado bate com a tela de Contas (corrente 6.240,30 … cartão −1.284,90).
3. `pnpm test` (com o banco no ar) roda as 20 verificações.

## Para os guidelines

- Já subiram:
  - para o `backend.md`, a seção "Banco": valor com sinal, saldo calculado, vigência do orçamento, transferência, schema, client único com a guarda, datas, migration e testes com banco;
  - para o `CLAUDE.md`, o Prisma 7, o `prisma.config.ts`, o `createPrismaClient` e os comandos `db:*`.
- **Pendente:** revisar a regra de períodos do `backend.md` junto com a T05 (ver "Fora do escopo encontrado").
