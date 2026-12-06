# Plano — #2 Banco de dados: PostgreSQL + Prisma

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `chore/2-banco-de-dados`

## Abordagem

- **Banco:** PostgreSQL 18 em Docker, num `docker-compose.yml` na raiz.
- **Pacote `@repo/database`:** guarda o schema do Prisma, as migrations, o client gerado, o seed e os testes que dependem do banco.
- **Uso pela API:** a API importa uma fábrica do client e passa o `DATABASE_URL` que ela mesma validou. O pacote não lê variável de ambiente em runtime, então quem usa o client decide de onde vem a configuração.

### Versões (verificadas no npm e no Docker Hub em 2026-11-24)

| Pacote                      | Versão                    | Por quê                                                                                                                                                  |
| --------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PostgreSQL                  | 18 (`postgres:18-alpine`) | **Não a 19**: a 19.0 acabou de sair, e o 18.7 é maduro e suportado pelo Prisma 7                                                                         |
| `prisma` + `@prisma/client` | 7.10.1 (os dois iguais)   | **Não a 8**: a tag `latest` do CLI aponta para um release candidate (`8.0.0-rc.35`), enquanto o client estável é o 7.10.1, e CLI e client precisam bater |
| `@prisma/adapter-pg` + `pg` | 7.10.1 / 8.x              | No Prisma 7, o client conecta ao Postgres por um driver adapter (o driver `pg`), sem o antigo engine em Rust                                             |

### Como o Prisma 7 funciona (e muda em relação a tutoriais antigos)

- A configuração do CLI fica num `prisma.config.ts`: caminho do schema, `datasource.url` e comando do seed. O `url` saiu do `schema.prisma`.
- O Prisma 7 **não carrega o `.env` sozinho**. O `prisma.config.ts` usa o `process.loadEnvFile()` nativo do Node, sem `dotenv`, seguindo o mesmo princípio da T01.
- O gerador `prisma-client` escreve o client como TypeScript em `src/generated/prisma` (o caminho que o `CLAUDE.md` prevê), com imports `.js` compatíveis com o `nodenext` da API.
- O seed não roda mais sozinho depois do `migrate dev`. Ele tem comando próprio.

## Modelagem

| Decisão           | Escolha                                                                                                                                    | Por quê                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IDs               | UUID v7 (`@default(uuid(7)) @db.Uuid`)                                                                                                     | Não expõe contagem nem é sequencial na URL, como um `1, 2, 3` seria. O v7 é ordenado por tempo, o que mantém o índice compacto                                          |
| Nomes no banco    | Models em inglês no Prisma (`User`, `Transaction`); tabelas e colunas em snake_case plural via `@@map`/`@map` (`users`, `initial_balance`) | Os agregados do dashboard vão precisar de SQL manual, e `SELECT sum(amount) FROM transactions` é mais legível que `"Transaction"` entre aspas                           |
| Dinheiro          | `Int` em centavos (RN02)                                                                                                                   | Limite de ±R$ 21,4 milhões por valor. Somas no SQL retornam `bigint`, então totais grandes não estouram                                                                 |
| Sinal do valor    | **O valor tem sinal**: entrada na conta é positiva e saída é negativa                                                                      | Com isso, o saldo da RN06 vira uma soma só: `saldo inicial + SUM(amount)`. Receita é sempre `> 0` e despesa `< 0`; na transferência, a origem é `< 0` e o destino `> 0` |
| Data da transação | `@db.Date` (RN03)                                                                                                                          | O banco guarda só o dia. Na leitura, o JS recebe meia-noite UTC; o dia sai de `toISOString().slice(0, 10)`, nunca de getters locais. Os helpers definitivos são da T05  |
| Orçamento         | `startMonth` `@db.Date`, sempre no dia 1, com `@@unique([userId, categoryId, startMonth])` (RN07)                                          | Data, e não texto `YYYY-MM`, permite comparar "o mais recente até o mês X" direto no SQL                                                                                |
| Subcategoria      | Autorrelação `parentId` em `Category`                                                                                                      | Suporta vários níveis sem mudar o banco. O limite de um nível fica na regra da aplicação (M3)                                                                           |
| Exclusão          | `User` → filhos em `Cascade`; as demais relações em `NoAction`                                                                             | O seed apaga o usuário de exemplo e tudo vai junto. Apagar conta ou categoria com transações é decisão da M2/M3                                                         |

### Models

| Model         | Campos                                                                                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User`        | `id`, `name`, `email` (único), `passwordHash`, `createdAt`, `updatedAt`                                                                                                                 |
| `Account`     | `id`, `userId`, `name`, `type` (`CHECKING`, `SAVINGS`, `CASH`, `CREDIT_CARD`), `initialBalance` (Int, padrão 0), timestamps                                                             |
| `Category`    | `id`, `userId`, `parentId?`, `name`, `type` (`INCOME`, `EXPENSE`), `color` (hex), timestamps                                                                                            |
| `Transaction` | `id`, `userId`, `accountId`, `categoryId?`, `type` (`INCOME`, `EXPENSE`, `TRANSFER`), `amount` (Int com sinal), `date` (Date), `description`, `note?`, `transferId?` (Uuid), timestamps |
| `Budget`      | `id`, `userId`, `categoryId`, `startMonth` (Date), `amount` (Int), timestamps                                                                                                           |

- **Índices:** `transactions (user_id, date)`, `(account_id, date)`, `(category_id)` e `(transfer_id)`; `categories (user_id)` e `accounts (user_id)`.
- **`userId` em `Transaction`, mesmo já existindo na conta:** toda consulta filtra pelo dono direto, sem join, como pede o `backend.md`. A coerência (a transação ser do mesmo dono da conta) fica garantida no service.

## Mudanças por camada

### Infra (raiz)

- `docker-compose.yml`, serviço `db`:
  - `postgres:18-alpine`, porta `5432`;
  - volume nomeado montado em `/var/lib/postgresql` (o caminho mudou na imagem 18);
  - healthcheck com `pg_isready`;
  - credenciais com padrão de dev, que funcionam sem `.env` e podem ser trocadas por ele. (Mudou na implementação: as credenciais vêm só do `.env` da raiz; ver Decisões no `implementation.md`.)
- Scripts na raiz, repassando para `@repo/database`:

  | Script       | O que faz                                                                     |
  | ------------ | ----------------------------------------------------------------------------- |
  | `db:up`      | `docker compose up -d --wait`                                                 |
  | `db:down`    | `docker compose down`                                                         |
  | `db:migrate` | `prisma migrate dev` (aplica as migrations e cria uma nova se o schema mudou) |
  | `db:seed`    | `prisma db seed`                                                              |
  | `db:reset`   | `prisma migrate reset --force` + seed                                         |
  | `db:studio`  | interface visual do Prisma                                                    |

- `pnpm-workspace.yaml`: `allowBuilds` para `prisma` e `@prisma/engines`.

### `packages/database` (`@repo/database`)

```
packages/database/
├── package.json         name @repo/database · main src/index.ts · postinstall: prisma generate
├── prisma.config.ts     schema, datasource.url = env('DATABASE_URL'), seed
├── prisma/
│   ├── schema.prisma
│   └── migrations/      versionado
├── src/
│   ├── index.ts         export { createPrismaClient } + tipos e enums gerados
│   ├── client.ts        createPrismaClient(url) → new PrismaClient({ adapter: new PrismaPg(...) })
│   ├── generated/       gerado; fora do git
│   ├── seed/
│   │   ├── index.ts     apaga e recria o usuário de exemplo
│   │   ├── current-month.ts   o mês atual, escrito à mão (exato)
│   │   ├── history.ts         gera os 11 meses anteriores
│   │   └── dates.ts           helper mínimo de data (até a T05)
│   └── *.spec.ts        testes contra o banco de teste
├── vitest.config.ts     globalSetup: aplica as migrations no banco de teste
└── .env.example         DATABASE_URL, TEST_DATABASE_URL
```

- O `postinstall` roda o `prisma generate`. Assim um clone novo já tem os tipos depois do `pnpm install`, e o `typecheck` não quebra. O generate não precisa do banco no ar.
- Scripts: `typecheck`, `test`, `test:cov` e os `db:*`.

### API

- `env.ts` passa a exigir `DATABASE_URL` (`z.url()`). `apps/api/.env.example` ganha a variável.
- `src/shared/database/prisma.ts` exporta `prisma = createPrismaClient(env.DATABASE_URL)`. Nenhuma rota usa ainda; os módulos começam na M2.
- `apps/api/package.json` passa a depender de `@repo/database` via `workspace:*`.
- `tsdown.config.ts` com `noExternal: ['@repo/database']`, para empacotar o pacote no `dist`. O pacote exporta `.ts`, que o Node não roda de dentro de `node_modules`.

### Seed: o que é exato e o que é aproximado

Os números do design **não fecham todos entre si**, então é preciso escolher:

- A soma de receitas − despesas dos 12 meses é R$ 11.987,60, mas o gráfico de patrimônio sobe R$ 7.945,65 no mesmo período.
- Alimentação de junho a novembro aparece com valores diferentes em `Categorias.dc.html` e em `Orcamentos.dc.html`.

**Exato** (conferido pelo teste do CA06):

- **Mês atual:** saldos das 5 contas, patrimônio, ativos e passivos.
  - Receitas R$ 6.850,00 e despesas R$ 4.312,40.
  - Total e quantidade por categoria e por subcategoria de Alimentação.
  - Gasto diário dos dias 1 a 22.
  - As 11 transações listadas na tela de Transações, com descrição, conta e valor.
  - A transferência de R$ 1.500,00.
  - A fatura do cartão (R$ 1.284,90).
- **Os 11 meses anteriores:** receitas e despesas de cada mês (o gráfico de barras da visão geral) e Alimentação mês a mês (`Categorias.dc.html`).
- **Orçamentos:** os valores atuais por categoria.

**Derivado**, que sai do cálculo e pode divergir do desenho:

- a linha do patrimônio de 12 meses;
- os sparklines das contas;
- os 6 meses de Alimentação da tela de Orçamentos.

As divergências vão para "Divergências do design" no `implementation.md`.

**Como o mês atual fecha:** ele é escrito à mão em `current-month.ts`, com as cerca de 45 despesas que satisfazem ao mesmo tempo:

- a soma e a quantidade por categoria;
- o gasto de cada dia;
- as transações citadas nas telas.

O teste confere tudo.

**Como os meses anteriores são gerados:** cada mês recebe o salário, as receitas extras e as despesas por categoria. Os valores conhecidos (Alimentação e os 6 meses de cada categoria em Orçamentos) entram exatos, e a sobra até o total do mês vai para "Outros". Cada mês tem também:

- o pagamento da fatura do cartão, uma transferência da conta corrente para o cartão (por isso o cartão só tem a fatura aberta);
- um aporte na reserva.

**Saldos iniciais:** calculados no fim do seed para que o saldo final de cada conta bata com a tela. O teste exige que nenhum seja negativo.

**Datas relativas:** "mês atual" é o mês em que o seed roda, com os dias do design. Os meses anteriores usam no máximo o dia 28, para caber em fevereiro.

**Outros detalhes:**

- Usuário `Davi` (`davi@tino.local`), com um `passwordHash` placeholder que não corresponde a nenhuma senha (decisão da M1).
- "Parcela 1 de 2" vai como observação.
- Subcategorias: Alimentação › Mercado, Restaurantes, Delivery e Lazer › Shows e eventos (do formulário).
- Categorias de receita: Salário, Freelas, Reembolso e Outras receitas.

## Testes

Banco de teste separado, `tino_test`, no mesmo container. O `globalSetup` do Vitest roda `prisma migrate deploy` nele, e o Prisma cria o banco se ele não existir. Assim os testes nunca apagam os dados de dev.

| Teste                                                                                                                                                                                                                                                                        | Cobre            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `packages/database/src/money.spec.ts`: gravar `amount: 10.5` é recusado pelo Prisma                                                                                                                                                                                          | CA04             |
| `packages/database/src/dates.spec.ts`: grava 22/11 com o processo em `TZ=America/Sao_Paulo` e lê com `TZ=Pacific/Kiritimati` (UTC+14); o banco devolve `'2026-11-22'` (`date::text`) e o dia extraído também                                                                 | CA05             |
| `packages/database/src/seed/seed.spec.ts`: roda o seed no banco de teste e confere a tabela de números exatos, a transferência (pontas com o mesmo `transferId`, fora de receitas e despesas) e os saldos iniciais `>= 0`; roda de novo e confere que as contagens não mudam | CA06, CA07, CA08 |
| `apps/api/src/shared/database/prisma.spec.ts`: o client da API conecta e lê (`user.count()`)                                                                                                                                                                                 | CA03             |

- **Só manual:** CA01 (`pnpm db:up` + `pg_isready`), CA02 (`pnpm db:migrate` num volume zerado) e CA09 (seguir o README).
- **Os testes passam a exigir o banco no ar** (`pnpm db:up`). O `pnpm -r` roda `@repo/database` antes da API, porque a API depende dele, então as migrations já estão aplicadas quando os testes da API rodam.

## Arquivos

| Ação    | Arquivo                                                                                              | Motivo                                      |
| ------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| criar   | `docker-compose.yml`                                                                                 | Postgres local                              |
| criar   | `packages/database/**` (estrutura acima)                                                             | Pacote de banco                             |
| remover | `packages/.gitkeep`                                                                                  | A pasta deixa de estar vazia                |
| criar   | `apps/api/src/shared/database/{prisma.ts,prisma.spec.ts}`                                            | Client da API e teste                       |
| alterar | `apps/api/{package.json,tsdown.config.ts,vitest.config.ts,.env.example}`, `src/shared/config/env.ts` | Dependência, bundle, teste e `DATABASE_URL` |
| alterar | `package.json`, `pnpm-workspace.yaml`                                                                | Scripts `db:*` e `allowBuilds`              |
| alterar | `eslint.config.mjs`, `.prettierignore`                                                               | Ignorar `**/generated/`                     |
| alterar | `README.md`                                                                                          | Subir, migrar, semear e testar              |
| alterar | `CLAUDE.md`, `.specs/guidelines/backend.md`                                                          | Convenções de banco (ver abaixo)            |

## Riscos e rollback

| Risco                                                                                  | Mitigação                                                                                                  |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| O tsdown não empacota bem o client gerado ou o `@prisma/client/runtime`                | Testar `build` + `start` na task da API. Plano B: a API declarar `@prisma/client` como dependência própria |
| `NoAction` e `Cascade` em conflito ao apagar o usuário de exemplo                      | O seed roda duas vezes no teste (CA07). Se falhar, ajustar o `onDelete` específico                         |
| Datas do mês atual no futuro (o seed rodado antes do dia 22 cria transações "por vir") | Aceito para dados de dev, porque o design já mostra dias futuros no mapa de calor. Fica anotado            |
| `prisma migrate deploy` não criar o `tino_test` sozinho                                | Plano B: script de init do Postgres com `CREATE DATABASE tino_test`                                        |
| Docker Desktop desligado (estado atual da máquina)                                     | O dev precisa abri-lo antes do `db:up`. Fica no README como pré-requisito                                  |
| `Int` estourar                                                                         | ±R$ 21 milhões por lançamento; somas são `bigint` no Postgres. Aceito                                      |

Rollback: é a primeira migration, sem dados reais. Basta `pnpm db:down -v` (apaga o volume) e reverter a branch.

## Autorizações necessárias

- [x] **Migration / `schema.prisma`**: primeira migration (cria as 5 tabelas e 3 enums)
- [x] **Nova dependência**: `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, `@types/pg`; o `vitest` e o `tsx` já existem
- [ ] Mudança de contrato de API: não se aplica (nenhuma rota nova)
- [ ] Mudança em autenticação ou sessão: não se aplica

## Para os guidelines (ao fim da feature)

- `backend.md`:
  - valor com sinal (entrada `> 0`, saída `< 0`);
  - saldo e orçamento calculados conforme a RN06 e a RN07;
  - IDs em UUID v7;
  - tabelas e colunas em snake_case via `@map`;
  - banco de teste separado.
- `CLAUDE.md`:
  - `prisma.config.ts` e o `process.loadEnvFile()`;
  - os scripts `db:*`;
  - o Docker como pré-requisito.
