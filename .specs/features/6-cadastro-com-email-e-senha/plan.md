# Plano — #6 Cadastro com e-mail e senha

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/6-cadastro-com-email-e-senha`
- **Recorte:** este plano detalha **API e `@repo/shared`**. A seção **Web** é só um esboço: ela vira um adendo deste plano, para nova aprovação, quando o artboard de login do dev estiver pronto (Dúvida 1 da spec).

## Abordagem

`POST /auth/register` valida o corpo com o schema de credenciais compartilhado. Em seguida, gera o hash bcrypt **fora** da transação do banco, que é curta e grava o usuário e as categorias padrão juntos. Por fim, assina um JWT mínimo (`sub`, `jti`, `iss`) e devolve `201 { user }`. O token vai **só** no `Set-Cookie` `HttpOnly`.

Decisões, e onde elas divergem da issue ou do guia `docs/auth.md`:

1. **Env num lugar só.** `JWT_SECRET` e `SESSION_TTL_SECONDS` entram no `envSchema` que já existe (`shared/config/env.schema.ts`), e não num `auth.config.ts` com o próprio `parse`. O `env.ts` já para a API com a lista de todos os problemas de uma vez. Um segundo `parse` daria dois formatos de erro no boot e dois lugares para olhar. O módulo `auth` lê `env.JWT_SECRET` e `env.SESSION_TTL_SECONDS`.
2. **Schema zod compartilhado de verdade.** O guideline hoje manda o `@repo/shared` guardar **constantes**, com cada app montando o próprio schema. A issue pede "o mesmo schema de credenciais". Para a senha isso importa: se um dos lados puser `.trim()` por engano, a senha que o navegador aceita deixa de ser a que a API grava. Por isso, `packages/shared/src/credentials.ts` exporta os schemas zod prontos (`userNameSchema`, `emailSchema`, `passwordSchema`) e as mensagens. O `@repo/shared` passa a depender de `zod` (a mesma versão que API e web já usam). A exceção sobe para o `backend.md`.
3. **Resposta sem envelope.** O guia usa `{ status, data }`, mas o projeto responde o objeto direto e erros como `{ message }`. Fica `201 { user }`, como a issue pede.
4. **E-mail repetido checado duas vezes.** `findUnique` antes de gerar o hash, para não gastar ~250 ms de bcrypt à toa. Mais a captura do erro de unicidade do Prisma (`P2002`), para o caso de dois cadastros simultâneos com o mesmo e-mail. Os dois viram `ConflictError` (409).
5. **Rota pública antes do `currentUser`.** O cadastro não pode depender do usuário de desenvolvimento existir.

## O que já existe e será reaproveitado

- `User` no Prisma, com `email @unique` e `passwordHash`: **sem migration**.
- `createDefaultCategories(db, userId)` (T12): recebe qualquer cliente com `category`, inclusive o `tx` da transação.
- `validate({ body })`, `ConflictError` e `errorHandler` (`{ message }`, loga os 5xx).
- `startTestServer` e o banco de teste (`tino_test`) para os testes de rota e de service.
- O padrão de mensagens compartilhadas de `@repo/shared/src/accounts.ts` (`ACCOUNT_MESSAGES`).

## Mudanças por camada

### Banco

Nenhuma. O `passwordHash` (texto) já comporta os 60 caracteres do bcrypt.

### `@repo/shared`

`src/credentials.ts`:

- `USER_NAME_MIN_LENGTH = 2`, `USER_NAME_MAX_LENGTH = 60`, `EMAIL_MAX_LENGTH = 254`, `PASSWORD_MIN_LENGTH = 8`, `PASSWORD_MAX_LENGTH = 64`.
- `AUTH_MESSAGES`:
  - `nameRequired: 'Informe seu nome.'`
  - `nameTooShort: 'Use pelo menos 2 caracteres.'`
  - `nameTooLong: 'Use até 60 caracteres.'`
  - `emailInvalid: 'Informe um e-mail válido.'`
  - `emailTooLong: 'Use até 254 caracteres.'`
  - `passwordTooShort: 'A senha deve conter no mínimo 8 caracteres'`
  - `passwordTooLong: 'A senha deve conter no máximo 64 caracteres'`
  - `passwordWeak: 'A senha deve conter letras maiúsculas, minúsculas, números e ao menos um caractere especial'`
  - `emailTaken: 'Este e-mail já está em uso'`
- `userNameSchema`: `string`, `trim`, 2 a 60.
- `emailSchema`: `trim` e minúsculas **antes** de validar o formato, até 254.
- `passwordSchema`: **sem `trim`**, 8 a 64, regex `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/`. Ela trata espaço como caractere especial, o que é aceitável: o espaço conta como digitado.

### API — módulo `modules/auth/`

| Rota                  | Acesso  | Entrada                     | Saída                                                                                         |
| --------------------- | ------- | --------------------------- | --------------------------------------------------------------------------------------------- |
| `POST /auth/register` | pública | `{ name, email, password }` | `201 { user: { id, name, email } }` + `Set-Cookie: session=…`                                 |
|                       |         |                             | `400 { message }` (primeiro campo inválido) · `409 { message: 'Este e-mail já está em uso' }` |

- `auth.schema.ts`: `registerSchema = z.object({ name: userNameSchema, email: emailSchema, password: passwordSchema })` e `authUserSchema = z.object({ id, name, email })`. O `authUserSchema.parse` na saída funciona como lista branca: só passam os campos que ele declara, então o `passwordHash` nunca sai na resposta.
- `auth.token.ts`:
  - `signSessionToken(userId)`: `jwt.sign({}, env.JWT_SECRET, { algorithm: 'HS256', issuer: 'tino-api', subject: userId, jwtid: randomUUID(), expiresIn: env.SESSION_TTL_SECONDS })`. Nada de e-mail, nome ou um `expiresIn` próprio dentro do payload.
  - `verifySessionToken(token)`: `algorithms: ['HS256']` e `issuer: 'tino-api'`. Devolve `{ sub, jti, exp }` e lança erro quando a assinatura, o emissor, o algoritmo ou a validade não batem. Ainda não tem uso na T06; serve à T07 e à T08 e é coberto pelo teste agora, como pede a issue.
- `auth.cookie.ts`:
  - `SESSION_COOKIE = 'session'`.
  - `sessionCookieOptions()`: `{ httpOnly: true, sameSite: 'lax', path: '/', secure: env.NODE_ENV === 'production', maxAge: env.SESSION_TTL_SECONDS * 1000 }`. O `maxAge` do Express é em **milissegundos**; o header `Max-Age` sai em segundos.
  - `readSessionCookie(req)`: lê o header `Cookie` sem `cookie-parser`. Também é para a T08.
- `auth.service.ts`: `register(input)`:
  1. `findUnique({ where: { email } })` → se existe, `ConflictError(AUTH_MESSAGES.emailTaken)`;
  2. `hashPassword(password)`;
  3. `prisma.$transaction(async (tx) => { user = tx.user.create(...); await createDefaultCategories(tx, user.id) })`;
  4. `P2002` vindo do passo 3 → `ConflictError`;
  5. devolve `{ token: signSessionToken(user.id), user: authUserSchema.parse(user) }`.
- `auth.controller.ts`: `postRegister` grava o cookie com `res.cookie(SESSION_COOKIE, token, sessionCookieOptions())` e responde `201 { user }`.
- `auth.routes.ts`: `authRouter.post('/auth/register', validate({ body: registerSchema }), postRegister)`.

### API — infraestrutura compartilhada

- `shared/utils/hash.ts`: `SALT_ROUNDS = 12`, `hashPassword` e `comparePassword` (assíncronas), e `hashPasswordSync`, que é só para o hash "dummy" do boot na T07 (ela trava o processo por ~250 ms, por isso nunca é usada dentro de uma requisição).
- `env.schema.ts`:
  - `JWT_SECRET: z.string('JWT_SECRET é obrigatório.').min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres. Gere com: openssl rand -base64 48')`;
  - `SESSION_TTL_SECONDS: z.coerce.number().int().positive('SESSION_TTL_SECONDS deve ser um inteiro positivo, em segundos.')`, **sem valor padrão**, como pede a issue.
- `server.ts`: `healthRouter` → **`authRouter`** → `currentUser` → rotas de dados → `errorHandler`.
- `vitest.config.ts`: `JWT_SECRET` de teste (32+ caracteres, só para teste) e `SESSION_TTL_SECONDS: '28800'` no `env`.
- `.env.example`: as duas variáveis, com o comando `openssl rand -base64 48` e a sugestão `28800` (8 h).

**Logs:** nada no módulo loga a entrada. A senha nunca chega ao Prisma (só o hash chega), e o `errorHandler` loga só erros inesperados. Um teste força falha na transação e confere que o log não contém a senha (CA04).

### Web (esboço; detalhado no adendo, depois do artboard)

- `src/app/(auth)/layout.tsx`, sem a moldura do app, e `src/app/(auth)/criar-conta/page.tsx`, que só monta a página.
- `src/domains/auth/`:
  - `schemas/register.schema.ts`: monta o schema com os de `@repo/shared`;
  - `services/register.ts`;
  - `hooks/useRegisterForm.ts`: mutation do TanStack Query; no sucesso, invalida `CURRENT_USER_QUERY_KEY` e faz `router.replace('/')`; o 409 vira erro no campo de e-mail;
  - `components/RegisterForm.tsx`: Nome, E-mail e Senha com o botão de mostrar/ocultar e o estado "Criando conta…".
- O cookie chega ao navegador pelo rewrite `/api` do Next sem mudança no `api.ts`: o navegador acha que web e API são o mesmo site.

## Arquivos

| Ação    | Arquivo                                              | Motivo                                                                                           |
| ------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| criar   | `packages/shared/src/credentials.ts` (+ `.spec.ts`)  | Limites, mensagens e schemas zod de nome, e-mail e senha                                         |
| alterar | `packages/shared/src/index.ts`                       | Exportar `credentials.ts`                                                                        |
| alterar | `packages/shared/package.json`                       | Dependência `zod`                                                                                |
| criar   | `apps/api/src/modules/auth/auth.schema.ts`           | `registerSchema` e `authUserSchema`                                                              |
| criar   | `apps/api/src/modules/auth/auth.token.ts` (+ spec)   | Assinar e verificar o JWT de sessão                                                              |
| criar   | `apps/api/src/modules/auth/auth.cookie.ts` (+ spec)  | Nome, opções e leitura do cookie de sessão                                                       |
| criar   | `apps/api/src/modules/auth/auth.service.ts` (+ spec) | Cadastro em transação, 409, hash                                                                 |
| criar   | `apps/api/src/modules/auth/auth.controller.ts`       | Grava o cookie e responde 201                                                                    |
| criar   | `apps/api/src/modules/auth/auth.routes.ts` (+ spec)  | `POST /auth/register`                                                                            |
| criar   | `apps/api/src/shared/utils/hash.ts` (+ spec)         | bcrypt de 12 rounds                                                                              |
| alterar | `apps/api/src/shared/config/env.schema.ts` (+ spec)  | `JWT_SECRET` e `SESSION_TTL_SECONDS`                                                             |
| alterar | `apps/api/src/server.ts`                             | Montar `authRouter` antes do `currentUser`                                                       |
| alterar | `apps/api/vitest.config.ts`                          | Env de sessão nos testes                                                                         |
| alterar | `apps/api/.env.example`                              | Documentar as variáveis novas                                                                    |
| alterar | `apps/api/package.json` · `pnpm-lock.yaml`           | `bcrypt`, `jsonwebtoken`, `@types/bcrypt`, `@types/jsonwebtoken`                                 |
| alterar | `pnpm-workspace.yaml`                                | `bcrypt: true` em `allowBuilds` (módulo nativo)                                                  |
| alterar | `CLAUDE.md`                                          | Hash de senha decidido (bcrypt), `POST /auth/register` no esqueleto                              |
| alterar | `.specs/guidelines/backend.md`                       | Schema zod compartilhado em `@repo/shared` para credenciais; rota pública antes do `currentUser` |

## Testes

| Arquivo                | Cenários                                                                                                                                                                                                                                                                                                                                                 | CAs              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `credentials.spec.ts`  | Senha: limites de 8 e 64, faltando cada classe de caractere, espaços preservados. E-mail: normalizado para minúsculas e sem espaços, inválido, acima de 254. Nome: `trim`, 2 e 60                                                                                                                                                                        | CA02, CA09       |
| `env.schema.spec.ts`   | `JWT_SECRET` ausente ou com 31 caracteres; `SESSION_TTL_SECONDS` ausente, `0`, negativo, `1.5` e texto → erro no campo; válido passa                                                                                                                                                                                                                     | CA07             |
| `hash.spec.ts`         | Hash começa com `$2b$12$` e não é a senha; `comparePassword` aceita a certa e recusa outra; `hashPasswordSync` compatível                                                                                                                                                                                                                                | CA04             |
| `auth.token.spec.ts`   | Assina e verifica (`sub`, `jti`, `iss`, `exp` = agora + TTL, sem outros campos); recusa outro segredo, outro `iss`, `alg: none` e token expirado (relógio falso do Vitest)                                                                                                                                                                               | CA08             |
| `auth.cookie.spec.ts`  | Opções (`httpOnly`, `lax`, `path`, `maxAge` em ms, `secure` só em produção); `readSessionCookie` com nenhum, um ou vários cookies                                                                                                                                                                                                                        | CA06             |
| `auth.service.spec.ts` | Cria o usuário com as categorias padrão; e-mail repetido com outras maiúsculas → `ConflictError`; hash bcrypt de 12 rounds ≠ senha; falha nas categorias (mock de `createDefaultCategories`) → usuário não gravado e log sem a senha; dois cadastros simultâneos → um cria, o outro 409                                                                  | CA03, CA04, CA05 |
| `auth.routes.spec.ts`  | 201 com `{ user }` sem `passwordHash` nem token no corpo; `Set-Cookie` com `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=28800` e sem `Secure` fora de produção; o token do cookie verifica e o `sub` é o novo usuário; 400 com a mensagem da senha; senha com espaços gravada como digitada; 409; rota responde mesmo sem o usuário de desenvolvimento | CA01–CA06        |

**Só manuais ou no adendo Web:** CA01 (navegação até a Visão geral), CA10, CA11 e CA12, além do lado web de CA02, CA03 e CA09.

## Riscos e rollback

| Risco                                                                                  | Mitigação                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bcrypt` é nativo, e o pnpm 11 bloqueia scripts de instalação fora do `allowBuilds`    | `bcrypt: true` em `allowBuilds` e um teste do hash que roda de verdade. Se o binário falhar na sua máquina, a alternativa é `bcryptjs` (JS puro, mesma API), que pediria nova autorização |
| O `.env` local de cada dev fica sem `JWT_SECRET`, e a API para de subir depois do pull | É o comportamento pedido (CA07). A mensagem traz o comando para gerar o segredo, e o "Como testar" do `implementation.md` lista o passo                                                   |
| Duas cópias do `zod` (shared e apps) quebrariam a composição dos schemas               | Mesma faixa de versão (`^4.6.7`), que o pnpm deduplica; os testes do web no adendo pegariam                                                                                               |
| Erro do Prisma logado com os argumentos da chamada (traria o hash)                     | Só o hash vai ao Prisma, nunca a senha, e o teste de falha confere o log. Logar o hash é aceitável? Ver a nota abaixo                                                                     |
| `maxAge` em segundos por engano, gerando um cookie de 8 s                              | O teste de rota confere `Max-Age=28800` no header                                                                                                                                         |
| Depois do cadastro, a Visão geral mostra o usuário do seed                             | Aceito na spec (Dúvida 3); vai para "Fora do escopo encontrado" e para a T08                                                                                                              |

**Nota sobre o hash nos logs:** a spec (CA04) diz "nem os logs trazem a senha ou o hash". O módulo não loga nada. O único caminho seria um erro inesperado do Prisma no `create`, que imprime os argumentos da chamada. A mitigação é o `create` só receber dados já validados, o que torna esse erro improvável. Se quiser garantia total, o `errorHandler` pode trocar `console.error(error)` por só `error.name` e `error.message` nos erros do Prisma, mas isso muda o log de todos os módulos. Proponho não fazer agora.

**Rollback:** sem migration. A mudança de contrato é só uma adição (rota nova). Reverter os arquivos da tabela e tirar as variáveis do `.env` desfaz tudo.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`: **não se aplica**
- [x] Nova dependência: `bcrypt`, `jsonwebtoken`, `@types/bcrypt` e `@types/jsonwebtoken` na API; `zod` no `@repo/shared`; `bcrypt` no `allowBuilds`
- [x] Mudança de contrato de API: nova rota `POST /auth/register`
- [x] Mudança em autenticação ou sessão: JWT de sessão, cookie `session` e as variáveis `JWT_SECRET` e `SESSION_TTL_SECONDS` obrigatórias no boot

---

## Adendo Web (T06)

- **Status:** Aprovado
- **Design:** `LoginOdometro.dc.html`, adaptado para o cadastro conforme as Dúvidas 7 a 9 da spec (as respostas podem mudar este adendo).

### Abordagem

Uma tela dividida reaproveitável (`AuthSplitScreen`): à esquerda o painel "Juros compostos em ação" (`CompoundInterestShowcase`), à direita o conteúdo da página. O cadastro agora e o login da T07 usam a mesma tela, trocando só o formulário. A simulação vira funções puras em centavos, testáveis, e o desenho só lê o resultado.

O formulário segue o padrão do `AccountFormDialog`: estado local, `safeParse` no envio, erro embaixo de cada campo, 409 no campo de e-mail e erro genérico no rodapé do formulário. Não entra biblioteca de formulário nova.

### Simulação do odômetro

- `domains/auth/utils/compound-interest.ts`: as constantes do design (R$ 1.000 iniciais, R$ 200 por mês, 0,8% ao mês, 120 meses), que são conteúdo ilustrativo da tela e não dado do usuário, e as funções:
  - `balanceAt(month)`: total em **centavos inteiros**;
  - `savedAt(month)`: o valor guardado;
  - `chartPaths(month)`: as linhas `d` da curva, do investido e da área do SVG.
- Os dígitos saem de `formatBRL(cents, { withSymbol: false })`, e não do `toLocaleString` do artboard (regra do `frontend.md`). Cada dígito é uma "fita" de 0 a 9 deslocada com `translateY(-Nem)`; os zeros à esquerda ficam em `text-mist`, como no artboard (`#C8C4BA`).
- `useCompoundInterestTicker`: avança 1 mês a cada 1,4 s; não avança com a aba escondida; segura 4 passos no mês 120 e recomeça. Com `prefers-reduced-motion`, mostra o mês 120 parado, sem timer.
- Acessibilidade: o número é um `role="img"` com `aria-label` ("Simulação: R$ 200 por mês a 0,8% ao mês. Mês N, total R$ …"); as fitas de dígitos ficam `aria-hidden`.

### Componentes

| Componente                                     | Onde                       | O que faz                                                                                                     |
| ---------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `AuthSplitScreen`                              | `domains/auth/components`  | Grade dividida do artboard. Abaixo de `lg`, só o conteúdo (Dúvida 7)                                          |
| `CompoundInterestShowcase`                     | `domains/auth/components`  | Painel da esquerda: rótulos, odômetro, gráfico, legenda (ano, mês, guardado, juros), as 3 premissas e o aviso |
| `RegisterForm`                                 | `domains/auth/components`  | Marca, título, subtítulo, Nome, E-mail, Senha e o botão; estados "Criando conta…" e erro                      |
| `PasswordInput`                                | `shared/components`        | Campo de senha com o botão de olho ("Mostrar senha" / "Ocultar senha"); a T07 reaproveita                     |
| `BrandMark` (alterar)                          | `shared/components/layout` | Ganha o tamanho grande do artboard (34 px)                                                                    |
| `Button` e `Input`/`Field` (alterar, Dúvida 9) | `shared/components`        | `Button size="xl"` (48 px) e altura alta de campo (46 px)                                                     |

### Lógica e dados

- `domains/auth/schemas/register-form.schema.ts`: `z.object` com `userNameSchema`, `emailSchema` e `passwordSchema` de `@repo/shared`, mais `toRegisterFormErrors`, que devolve a primeira mensagem de cada campo, como no `account-form.schema.ts`.
- `domains/auth/services/auth.ts`: `register(payload)` faz `POST /auth/register` e devolve `user`.
- `domains/auth/hooks/useRegister.ts`: `useMutation`; no sucesso, `invalidateQueries(CURRENT_USER_QUERY_KEY)` e `router.replace('/')`.
- Erros: 409 vira `AUTH_MESSAGES.emailTaken` no campo de e-mail; qualquer outro, "Não foi possível criar a conta. Tente de novo." no formulário, sem apagar o que foi digitado. Enquanto envia, o botão fica desabilitado com "Criando conta…", o que impede o envio duplo.
- `autocomplete`: `name`, `email` e `new-password`, para o gerenciador de senhas oferecer uma senha forte.

### Rotas

- `app/(auth)/layout.tsx`: devolve só os filhos, sem a moldura do `(app)`.
- `app/(auth)/criar-conta/page.tsx`: só monta `<RegisterScreen />`, com `metadata.title = 'Criar conta'` (aba "tino · Criar conta").

### Arquivos

| Ação    | Arquivo                                                                                                                                                                     |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| criar   | `apps/web/src/app/(auth)/layout.tsx`, `apps/web/src/app/(auth)/criar-conta/page.tsx`                                                                                        |
| criar   | `apps/web/src/domains/auth/components/{AuthSplitScreen,CompoundInterestShowcase,RegisterForm,RegisterScreen}.tsx` (+ specs)                                                 |
| criar   | `apps/web/src/domains/auth/{hooks/useRegister.ts,hooks/useCompoundInterestTicker.ts,services/auth.ts,schemas/register-form.schema.ts,utils/compound-interest.ts}` (+ specs) |
| criar   | `apps/web/src/shared/components/PasswordInput.tsx` (+ spec)                                                                                                                 |
| alterar | `apps/web/src/shared/components/{Button,Field,Input}.tsx`, `layout/BrandMark.tsx` (Dúvida 9)                                                                                |
| alterar | `apps/web/src/app/(dev)/design` (vitrine com as variantes novas)                                                                                                            |

### Testes

- `compound-interest.spec.ts`: mês 0 = R$ 1.000,00; mês 120 bate com a fórmula; valores sempre inteiros; guardado = 1.000 + 200 × mês; caminhos do SVG com `month + 1` pontos.
- `CompoundInterestShowcase.spec.tsx`: com `reduced-motion`, mostra o mês 120 parado; com timers falsos, avança um mês a cada 1,4 s; o `aria-label` traz o total.
- `PasswordInput.spec.tsx`: alterna `type` e o nome do botão.
- `register-form.schema.spec.ts`: a saída é o corpo da API e cada campo traz a primeira mensagem.
- `RegisterForm.spec.tsx`: campos inválidos mostram as mensagens e não chamam a API (CA02, CA09); sucesso chama a API com o e-mail normalizado, invalida o usuário atual e vai para `/` (CA01); 409 mostra a mensagem no e-mail (CA03); erro genérico preserva os valores; o botão fica desabilitado enquanto envia (CA10); tudo pelo teclado, com `aria-invalid` e `aria-describedby` (CA11).
- Manual (dev): CA12, comparando com o artboard no desktop e o celular conforme a Dúvida 7.

### Riscos

| Risco                                                     | Mitigação                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Animação de 1,4 s re-renderizando a tela inteira          | O ticker vive dentro do `CompoundInterestShowcase`: só o painel re-renderiza, nunca o formulário |
| Timer rodando no teste ou na aba escondida                | Limpeza no desmonte, pausa com `document.hidden`, timers falsos do Vitest                        |
| Arredondamento da simulação em ponto flutuante            | `Math.round` para centavos inteiros num lugar só (`balanceAt`), com teste                        |
| A Visão geral mostra o usuário do seed depois do cadastro | Aceito (Dúvida 3 da spec), até a T08                                                             |
