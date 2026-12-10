# Backend — `apps/api` e `packages/*`

Complementa a seção Arquitetura do [`CLAUDE.md`](../../CLAUDE.md). Em caso de conflito, vale o `CLAUDE.md`.

## Antes de escrever

- Procure um módulo análogo em `apps/api/src/modules/` e siga o formato dele. O modelo de módulo de dados é o `modules/accounts` (CRUD com `validate`, filtro por usuário e erros 404/409).
- **Tudo em inglês**: as tabelas são em inglês (`User`, `Account`, `Category`, `Transaction`, `Budget`), então módulos, funções e arquivos também (`modules/transactions`, `listTransactions`, `createAccount`). Em pt-BR, só comentários e mensagens ao usuário.

## Módulo

- `<dominio>.routes.ts` → `.controller.ts` → `.service.ts`, com `.schema.ts` (zod) e `.spec.ts` ao lado do arquivo testado.
- O controller só lê a requisição e devolve a resposta; a regra de negócio fica no service.
- Imports pelos aliases `@modules/*` e `@shared/*`, sempre com extensão `.js`.
- Arquivo grande demais vira arquivos por responsabilidade no mesmo módulo (`transactions.recurrence.ts`, `transactions.import.ts`), não uma pasta `utils` genérica.

## Dados do usuário

- Toda rota de dados é autenticada e o service recebe o id do usuário logado — nunca do corpo ou da query.
- O id vem de `req.userId`, gravado pelo middleware `currentUser` (até a T08, o usuário de `DEV_USER_EMAIL`). Rota de dados entra no `server.ts` depois dele; só o `/health` e as rotas públicas de `/auth` (como o cadastro) ficam antes. Nenhum controller ou service busca o usuário por conta própria.
- Toda consulta filtra por esse usuário, inclusive buscas por id (`findFirst({ where: { id, userId } })`): registro de outro usuário responde `NotFoundError`, como se não existisse.
- **Id no corpo** (a conta e a categoria de uma transação) também é buscado com `userId`: de outro usuário ou inexistente responde `NotFoundError`. Malformado no corpo é `ValidationError` (400) com a mensagem do campo ("Escolha uma conta."), porque o `validate` só converte em 404 os `params`.
- **Id malformado também é 404**: o schema de `params` usa `z.uuid(<mensagem de não encontrado>)`, e o `validate` responde `NotFoundError` quando os parâmetros falham. Sem isso, o Prisma rejeitaria o uuid com um 500.

## Sessão

- **`authGuard`** (`shared/middlewares/auth-guard.ts`) lê o cookie `session`, verifica o JWT e consulta `revoked_sessions`, gravando `req.session` (`{ sub, jti, exp }`). Responde 401 com "Sessão não encontrada", "Sessão inválida ou expirada" ou "Sessão encerrada". Até a T08, só o logout o usa.
- **Encerrar sessão** é `revokeSession` (`modules/auth/auth.revocation.ts`): grava o `jti` até o `exp` e apaga as linhas vencidas na mesma chamada. Não há Redis: a lista mora no Postgres.
- **Cookie `HttpOnly` só a API apaga**: rota que encerra sessão começa com `clearSessionCookie`, antes de qualquer verificação, para o `Set-Cookie` sair até na resposta de erro.
- **Log de acesso** é `logAccess` (`shared/logging/access-log.ts`): uma linha JSON por `console.info`, com campos tipados (`ip`, `target`, `result`, `reason`), para senha e token não terem por onde entrar.

## Dinheiro e datas

Os helpers ficam em `@repo/shared` (`packages/shared`), os mesmos do web. Nunca reimplemente nem copie.

- **Dinheiro é centavo inteiro** em todo lugar: no banco (`Int`), nos cálculos e no JSON da API (`123456` = R$ 1.234,56). Texto em reais vira centavos com `toCents`, que devolve `null` para o que não é dinheiro; nunca com `parseFloat(...) * 100`.
- **Data de transação é data, não instante**: `YYYY-MM-DD`, guardada como `@db.Date`, sem conversão de fuso. Uma despesa de 31/10 é de 31/10 em qualquer lugar. No código, a data circula como texto (`IsoDate`); o `Date` só existe na fronteira com o Prisma, via `toDbDate`/`fromDbDate`.
- **"Hoje" é o dia em `America/Sao_Paulo`**, pelo `today()`, nunca pelo relógio local ou UTC do servidor: às 22h de 30/11 em São Paulo já é 01/12 em UTC.
- **Períodos** ("o mês", "últimos 6 meses") são intervalos fechados de `YYYY-MM-DD` (`monthPeriod`, `previousMonth`, `lastMonths`): na consulta, `date >= start AND date <= end`.

## Banco

- **Valor com sinal**: entrada na conta é positiva e saída é negativa (despesa `< 0`, receita `> 0`; na transferência, origem `< 0` e destino `> 0`).
- **Saldo é calculado, nunca guardado**: `saldo inicial + SUM(amount)` até a data desejada.
- **Orçamento tem vigência**: vale a partir de `startMonth` (dia 1) até um mais novo da mesma categoria. Mudar o valor cria um registro novo.
- **Transferência** são duas transações `TRANSFER` com o mesmo `transferId` e sem categoria, uma saída (`< 0`) e uma entrada (`> 0`). Não entram em receitas nem despesas. A lógica fica em `modules/transactions/transactions.transfers.ts`; a ponta de saída é a "cara" da transferência (o id da linha do extrato e do detalhe).
- **Escrita que muda mais de uma linha** precisa ser tudo ou nada. Uma instrução SQL sozinha já é atômica: grave várias linhas num só `createManyAndReturn`/`createMany` e apague num só `deleteMany`. Instruções diferentes (dois `update` com dados diferentes, ou mover lançamentos e apagar) vão em `prisma.$transaction(async (tx) => …)`.
- **Schema**: models em inglês, tabelas e colunas em snake_case via `@@map`/`@map`; ids `uuid(7)`; toda tabela de dados tem `userId`. Exceção: `revoked_sessions` é controle de sessão, não dado do usuário, e fica sem `user_id` para o logout gravar mesmo com o usuário apagado.
- **Acesso**: use o client de `@shared/database/prisma.js`, nunca `new PrismaClient`. Ele recusa dinheiro não inteiro (`NonIntegerMoneyError`), porque o Prisma truncaria `10.5` para `10` calado.
- **Datas lidas do banco** chegam como meia-noite UTC: extraia o dia com `fromDbDate`, nunca com `getDate()`.
- **Migration**: mude o `schema.prisma` e rode `pnpm db:migrate --name <descricao>`. A migration gerada é versionada.
- **Testes com banco** rodam no `tino_test` (`TEST_DATABASE_URL`) e exigem `pnpm db:up`. Cada teste cria o próprio usuário com e-mail único e apaga no fim.

## Entrada, saída e erros

- Valide a entrada com o middleware `validate({ body, params, query })` (`shared/middlewares/validate.ts`) e um schema zod em `<dominio>.schema.ts`. Corpo inválido vira `ValidationError` (400) com a mensagem do primeiro campo; o valor validado substitui `req.body`/`req.params`/`req.query` (texto com `trim`, campos extras descartados, então um `userId` no corpo nunca chega ao service).
- **Regra que o web também valida** (limites, tipos, mensagens) fica em constantes de `@repo/shared` (ex.: `accounts.ts`); cada app monta o próprio schema com elas.
- **Exceção: credenciais.** Nome, e-mail e senha usam os schemas zod prontos de `@repo/shared` (`credentials.ts`), porque uma diferença entre os lados (um `.trim()` na senha) faria o navegador aceitar uma senha e a API gravar outra.
- **Schema zod mora num arquivo `.schema.ts` só dele**, também fora dos módulos (`shared/config/env.schema.ts`). Quem valida importa o schema; o teste do schema é o `.schema.spec.ts` ao lado.
- **Query** inválida também é `ValidationError` (400). No Express 5, `req.query` é só getter: o `validate` grava o valor convertido com `Object.defineProperty`, e o controller lê `req.query` já tipado pelo schema.
- **Busca de texto sem acento**: o `mode: 'insensitive'` do Prisma ignora maiúscula, mas não acento. A busca é um `prisma.$queryRaw` com template (parâmetros, nunca concatenação) que compara `translate(lower(coluna), …)` com o termo normalizado pelo mesmo mapa, escapando os curingas do `LIKE`; os ids encontrados entram no `where` do Prisma (`id in [...]`). Modelo: `modules/transactions/transactions.filters.ts`.
- **Lista separada por vírgula na query** (`?accounts=a,b`), não chave repetida: o axios mandaria `accounts[]=`. O schema separa, tira repetidos e trata lista vazia como ausente.
- **Paginação** é por `offset`, com o helper único de `shared/pagination/pagination.ts`: `offsetSchema` na query, `pageQuery(offset, size)` no `findMany` (busca uma linha a mais) e `toPage` para devolver `{ items, nextOffset }` (`null` no fim). A ordenação tem sempre um desempate único (`id`) para não variar entre páginas. Não reimplemente.
- Erros: lance as classes de `shared/errors/http-error.ts` — `ValidationError` (400), `UnauthorizedError` (401, sem sessão ou credenciais erradas), `NotFoundError` (404) e `ConflictError` (409, ex.: nome repetido, exclusão bloqueada), sobre a base `HttpError(status, message)`; status novo ganha classe nova no mesmo arquivo. O `errorHandler`, último no `server.ts`, responde `{ message }`, loga os 5xx e troca erro desconhecido por "Erro interno no servidor.". Mensagens ao usuário em pt-BR, sem stack trace nem detalhe interno.
- Teste de rota sobe o servidor real com `startTestServer({ devUserEmail })` (`shared/testing/test-server.ts`) e chama com `fetch`; o usuário é criado pelo teste.
- Mudar rota, payload ou código de erro é mudança de contrato: precisa estar no plano e ter autorização.
