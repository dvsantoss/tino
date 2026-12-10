# Tarefas — #6 Cadastro com e-mail e senha

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Schemas e mensagens de credenciais

- **Cobre:** RN02, RN07, RN08, CA02, CA09
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{credentials.ts,credentials.spec.ts,index.ts}`, `packages/shared/package.json`
- **Pronto quando:**
  - `@repo/shared` depende de `zod` e exporta limites, `AUTH_MESSAGES`, `userNameSchema`, `emailSchema` e `passwordSchema`;
  - a senha não sofre `trim` e segue a regra de 8 a 64 caracteres com as quatro classes de caractere;
  - o e-mail é normalizado (sem espaços nas pontas, em minúsculas) antes de validar o formato, e aceita até 254 caracteres;
  - o nome sofre `trim` e aceita de 2 a 60 caracteres;
  - os testes passam

## [x] T02 [Back] Dependências, env de sessão e hash

- **Cobre:** RN03, RN06, CA04, CA07
- **Depende de:** —
- **Arquivos:** `apps/api/package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `apps/api/src/shared/config/{env.schema.ts,env.schema.spec.ts}`, `apps/api/{vitest.config.ts,.env.example}`, `apps/api/src/shared/utils/{hash.ts,hash.spec.ts}`
- **Pronto quando:**
  - `bcrypt`, `jsonwebtoken` e os tipos estão instalados, com `bcrypt` em `allowBuilds`;
  - `JWT_SECRET` (32+ caracteres) e `SESSION_TTL_SECONDS` (inteiro positivo, sem padrão) são obrigatórios no `envSchema`, com teste;
  - `hashPassword`, `comparePassword` e `hashPasswordSync` usam 12 rounds, com teste

## [x] T03 [Back] Token e cookie de sessão

- **Cobre:** RN05, CA06, CA08
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/auth/{auth.token.ts,auth.token.spec.ts,auth.cookie.ts,auth.cookie.spec.ts}`
- **Pronto quando:**
  - `signSessionToken` e `verifySessionToken` seguem o plano (HS256, `iss` fixo, payload só com `sub`, `jti`, `iat`, `exp` e `iss`);
  - a verificação recusa outro segredo, outro `iss`, `alg: none` e token expirado;
  - `sessionCookieOptions` e `readSessionCookie` seguem o plano, com teste

## [x] T04 [Back] `POST /auth/register`

- **Cobre:** RN01, RN03, RN04, RN05, CA01–CA06
- **Depende de:** T01, T02, T03
- **Arquivos:** `apps/api/src/modules/auth/{auth.schema.ts,auth.service.ts,auth.service.spec.ts,auth.controller.ts,auth.routes.ts,auth.routes.spec.ts}`, `apps/api/src/server.ts`
- **Pronto quando:**
  - o cadastro grava o usuário e as categorias padrão numa transação, e a falha nas categorias não deixa o usuário gravado;
  - e-mail repetido (inclusive por cadastros simultâneos) → 409 "Este e-mail já está em uso";
  - a resposta é `201 { user }`, sem token nem `passwordHash`, e o `Set-Cookie` tem os atributos do plano;
  - a rota funciona sem o usuário de desenvolvimento no banco;
  - os testes passam

## [x] T05 [Docs] CLAUDE.md e guideline do back

- **Cobre:** —
- **Depende de:** T04
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/backend.md`
- **Pronto quando:**
  - o `CLAUDE.md` registra o bcrypt como hash de senha e cita `POST /auth/register` no esqueleto;
  - o `backend.md` traz a exceção do schema zod compartilhado e a rota pública antes do `currentUser`

## [x] T06 [Front] Tela "Criar conta"

- **Cobre:** CA01, CA02, CA03, CA09, CA10, CA11, CA12
- **Depende de:** T04 e o adendo Web do plano aprovado
- **Arquivos:** ver "Adendo Web (T06)" no `plan.md`
- **Pronto quando:**
  - `Button size="xl"` (48 px), o campo alto (46 px), `PasswordInput` e o `BrandMark` grande existem, aparecem na vitrine `/design` e têm teste;
  - a simulação do odômetro é calculada em centavos inteiros, com teste, e respeita `prefers-reduced-motion`;
  - `/criar-conta` mostra a tela dividida do `LoginOdometro.dc.html` no desktop e só o formulário abaixo de `lg`;
  - o formulário valida no envio com os schemas de `@repo/shared`, mostra o 409 no e-mail, preserva os valores no erro genérico, bloqueia o envio duplo e, no sucesso, invalida o usuário atual e vai para `/`;
  - os testes passam

## [x] T07 Validação final

- **Cobre:** CA13
- **Depende de:** T01–T06
- **Pronto quando:** `pnpm lint`, `format:check`, `typecheck` e `test` passam na raiz
