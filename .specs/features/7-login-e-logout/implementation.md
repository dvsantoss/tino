# Implementação — #7 Login e logout

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-09 · **Branch:** `feat/7-login-e-logout`
- **Feito:** T01–T08: tabela `revoked_sessions`, senha do seed, `POST /auth/login`, `POST /auth/logout`, `authGuard`, log de acesso, tela "Entrar", links entre login e cadastro, "Sair" na moldura e docs.
- **Falta:** só as verificações manuais do dev: CA14 (comparar com o artboard no desktop e no celular), o foco visível do CA12 e o teclado dentro do menu da conta (o jsdom não tem popover). Nenhum bloqueio.
- **Próximo passo:** o dev roda `pnpm db:migrate` e `pnpm db:seed`, confere a tela seguindo "Como testar" e faz o commit.

## O que foi implementado

### Banco

- Model `RevokedSession` (`revoked_sessions`: `jti` uuid como chave, `expires_at` com índice), sem `user_id`. Migration aditiva `20261210021629_revoked_sessions`.
- `seed/fixtures.ts`: `SEED_PASSWORD = 'Tino@2026'` e o hash bcrypt de 12 rounds dela, já calculado em `SEED_USER.passwordHash`. Os dois são exportados pelo `@repo/database`.

### `@repo/shared`

- `AUTH_MESSAGES.invalidCredentials` ("E-mail ou senha incorretos") e `loginPasswordSchema` (preenchida, até 64 caracteres, sem `trim` e sem regra de força).

### API

- `modules/auth/`:
  - `auth.revocation.ts`: `revokeSession` (não grava token vencido, apaga os vencidos, `createMany` com `skipDuplicates`) e `isSessionRevoked`;
  - `auth.service.ts`: `login` (compara com `DUMMY_PASSWORD_HASH` quando não há usuário; 401 igual para os dois casos) e `logout`;
  - `auth.cookie.ts`: `clearSessionCookie`, o middleware que apaga o cookie antes da guarda;
  - `auth.controller.ts`: `postLogin` (`200 { user }` + cookie) e `postLogout` (`204`);
  - `auth.routes.ts`: `POST /auth/login` e `POST /auth/logout` (`clearSessionCookie` → `authGuard` → `postLogout`).
- `shared/middlewares/auth-guard.ts` (`SESSION_MESSAGES`), `shared/logging/access-log.ts` (`logAccess`), `UnauthorizedError` e `req.session` no `express.d.ts`.

### Web

- `app/(auth)/entrar/page.tsx` (aba "tino · Entrar").
- `domains/auth/`:
  - `LoginScreen` e `LoginForm`;
  - `useLogin`, `useLogout` (com trava contra duplo clique) e `SignedInShell`;
  - `login-form.schema.ts`, e `login` e `logout` no `services/auth.ts`;
  - `AuthTextLink`, o link de texto das telas de entrada.
- `RegisterForm`: rodapé com "Já tem conta? Entrar".
- `shared/components/layout/`:
  - `UserMenu`: o avatar vira botão de um popover com nome, e-mail e "Sair";
  - `AppShell`, `NavRail`, `TabBar` e `MoreMenu` recebem `onSignOut` e `isSigningOut`, e o `MoreMenu` ganhou o "Sair";
  - o `Avatar` foi removido, porque virou parte do `UserMenu`.
- `SignOutIcon` em `icons.tsx`; o `app/(app)/layout.tsx` monta o `SignedInShell`.

## Decisões

| Data       | Decisão                                                                                                     | Por quê                                                                                                                 | Quem decidiu |
| ---------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-09 | Sem Redis: sessões encerradas na tabela `revoked_sessions`, com faxina dos vencidos a cada logout           | O dev não quer Redis agora; a busca pela chave primária é barata                                                        | dev · plano  |
| 2026-12-09 | Hash do seed guardado pronto, sem `bcrypt` no `@repo/database`                                              | O `bcrypt` é nativo; um teste da API garante que o hash bate com a senha                                                | plano (dev)  |
| 2026-12-09 | `AuthTextLink` para os links "Criar conta" e "Entrar"                                                       | Mesmo estilo do artboard nas duas telas, sem repetir as classes                                                         | agente       |
| 2026-12-09 | `useLogout` devolve `{ signOut, isSigningOut }` com uma trava por `ref`                                     | O `isPending` só muda no render seguinte: dois cliques no mesmo instante chamariam a API duas vezes                     | agente       |
| 2026-12-09 | No 401 do login, a mensagem vai no `role="alert"` do formulário, e os dois campos mantêm o que foi digitado | A mensagem não aponta um campo (não revela qual errou); manter a senha facilita corrigir um erro de digitação no e-mail | agente       |

## Tentado e descartado

- **Teste de teclado no `UserMenu`** (Tab até o avatar, Enter, Tab até o "Sair"). O jsdom não implementa a API de popover, então o Enter não abre o painel, e o painel fechado fica com `display: none`, fora do Tab. Ficou para a verificação manual.

## Pegadinhas

- **Depois do pull, rode `pnpm db:migrate` e `pnpm db:seed`.** Sem a migration, o logout responde 500. Sem o seed novo, o usuário `davi@tino.local` continua com o hash antigo (`!seed-sem-senha`), e o login dele dá 401.
- **O `Set-Cookie` do `clearCookie` sobrevive ao erro:** o `clearSessionCookie` roda antes do `authGuard`, e o `errorHandler` responde 401 ou 500 sem apagar os cabeçalhos já gravados. O teste de rota confere o cookie apagado no 401.
- **O Express 5 ignora `maxAge` no `clearCookie`**, por isso dá para passar o mesmo `sessionCookieOptions()` da gravação. Ele grava `Expires=Thu, 01 Jan 1970`.
- **jsdom e popover:** não existe `showPopover`, e `[popover]` fica com `display: none`. Nos testes, use `getByRole(..., { hidden: true })`. Registrado no `frontend.md`.
- **`DUMMY_PASSWORD_HASH` é calculado ao importar o `auth.service.ts`** (~250 ms), uma vez por processo e uma vez por arquivo de teste que o importa.
- **`pkill -f "next start -p 3105"`** derruba também o shell que o executa, porque a linha de comando contém o padrão. Para parar o servidor de checagem, use o PID.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                                    | Onde          | Severidade | O que estava sendo feito |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ---------- | ------------------------ |
| 2026-12-09 | Até a T08, as rotas de dados ignoram a sessão: depois de entrar, a Visão geral mostra o usuário do seed, e depois de sair dá para voltar às telas pela URL (aceito no Contexto da spec) | `currentUser` | média      | T05/T06                  |
| 2026-12-09 | O `req.ip` do log é o do servidor do Next (o rewrite de `/api`), porque falta o `trust proxy`                                                                                           | `server.ts`   | baixa      | T04                      |
| 2026-12-09 | A issue #7 ainda descreve Redis, `@repo/cache` e `ioredis` nas notas técnicas, e a T49 (#65) depende do Redis para contar tentativas                                                    | GitHub        | baixa      | Plano                    |
| 2026-12-09 | Sem o `/me` (carregando ou erro), o rail não mostra o avatar, então o "Sair" do desktop some; o do celular continua                                                                     | `AppShell`    | baixa      | T06                      |

## Critérios de aceite

| CA   | Situação                                             | Evidência                                                                                                                                                          |
| ---- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CA01 | ✅                                                   | `auth.routes.spec.ts` (200 com e-mail em maiúsculas e espaços, cookie `HttpOnly`/`Lax`/`Max-Age=28800`, token fora do corpo) · `LoginForm.spec.tsx` (vai para `/`) |
| CA02 | ✅                                                   | `auth.service.spec.ts` (mesmo erro) · `LoginForm.spec.tsx` (mensagem no 401, valores preservados)                                                                  |
| CA03 | ✅                                                   | `auth.routes.spec.ts` (status e corpo idênticos, sem cookie) · `auth.service.spec.ts` (`comparePassword` com o hash "dummy")                                       |
| CA04 | ✅                                                   | `credentials.spec.ts` · `login-form.schema.spec.ts` · `auth.routes.spec.ts` (400) · `LoginForm.spec.tsx` (sem chamar a API)                                        |
| CA05 | ✅                                                   | `auth.revocation.spec.ts` · `auth.routes.spec.ts` (204, cookie apagado, o mesmo cookie → 401 "Sessão encerrada")                                                   |
| CA06 | ✅                                                   | `auth.revocation.spec.ts` (token vencido não grava)                                                                                                                |
| CA07 | ✅                                                   | `auth-guard.spec.ts` (sem cookie, inválido, outro segredo, expirado, encerrado; válido grava `req.session`)                                                        |
| CA08 | ✅                                                   | `useLogout.spec.tsx` (204, 401, 500 e rede: limpa e vai para `/entrar`; duplo clique = uma chamada) · `UserMenu.spec.tsx` · `MoreMenu.spec.tsx`                    |
| CA09 | ✅                                                   | `auth.service.spec.ts` (sucesso, `invalid-password`, `user-not-found` sem `target`, logout; sem senha, hash nem token) · `access-log.spec.ts`                      |
| CA10 | ✅                                                   | `auth.revocation.spec.ts` (vencidos apagados no próximo encerramento)                                                                                              |
| CA11 | ✅                                                   | `LoginForm.spec.tsx` ("Entrando…", desabilitado, um só envio com clique + Enter; erro genérico)                                                                    |
| CA12 | ⚠️ testes ✅; foco visível e popover dependem do dev | `LoginForm.spec.tsx` (fluxo só com teclado, `aria-invalid`, foco no primeiro erro) · teclado dentro do menu da conta: manual                                       |
| CA13 | ✅                                                   | `LoginForm.spec.tsx` (link `/criar-conta`) · `RegisterForm.spec.tsx` (link `/entrar`) · `curl` no build                                                            |
| CA14 | ⚠️ não verificado                                    | Manual (dev): comparar com `LoginOdometro.dc.html` no desktop e conferir o celular                                                                                 |
| CA15 | ✅ teste; ⚠️ login no navegador fica com o dev       | `hash.spec.ts` (o hash do seed bate com `Tino@2026`) · README com e-mail e senha                                                                                   |
| CA16 | ✅                                                   | Ver Validações                                                                                                                                                     |

## Validações

| Data       | Comando                       | Resultado                                                                                                                                                     |
| ---------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | `pnpm lint`                   | ok                                                                                                                                                            |
| 2026-12-09 | `pnpm format:check`           | ok (depois do `prettier --write` em 4 arquivos, só quebra de linha)                                                                                           |
| 2026-12-09 | `pnpm typecheck`              | ok                                                                                                                                                            |
| 2026-12-09 | `pnpm test`                   | ok: shared 355, web 494, database 28, api 338                                                                                                                 |
| 2026-12-09 | `pnpm build`                  | ok; `/entrar` estática (○)                                                                                                                                    |
| 2026-12-09 | `next start` + `curl /entrar` | `<title>tino · Entrar</title>`, subtítulo, `current-password`, "Mostrar senha", link `/criar-conta`, painel; sem "Esqueci"; `/criar-conta` com link `/entrar` |

## Divergências do design

- `LoginOdometro.dc.html`: sem o link "Esqueci a senha" (Dúvida 2 da spec); a recuperação virou a T50 (#67).
- `LoginOdometro.dc.html`: sem artboard mobile; abaixo de 1024px, só o formulário (igual ao cadastro).
- `Main.dc.html`/`MobileDashboard.dc.html`: nenhum artboard tem "Sair". O avatar virou botão de um menu, e o "Mais" ganhou "Sair" (Dúvida 1).

## Como testar

1. Rode `pnpm db:migrate` (cria `revoked_sessions`) e `pnpm db:seed` (grava a senha do usuário de desenvolvimento). Depois, `pnpm dev`.
2. Abra `http://localhost:3000/entrar` no desktop: a tela dividida do artboard, com "Entrar", o subtítulo, E-mail, Senha com o olho, o botão e "Ainda não tem conta? Criar conta". Não há "Esqueci a senha".
3. Clique em "Entrar" vazio: as mensagens nos dois campos e o foco no e-mail.
4. Entre com `davi@tino.local` e uma senha errada: "E-mail ou senha incorretos", com o que foi digitado mantido. Repita com um e-mail que não existe: a mesma mensagem.
5. Entre com ` DAVI@tino.local` e `Tino@2026`: "Entrando…" e a Visão geral. No DevTools → Application → Cookies, `session` está como `HttpOnly` e `Lax`.
6. No rail, clique no avatar "D": o menu com "Davi", o e-mail e "Sair". Pelo teclado: Tab até o avatar, Enter, Tab até "Sair" (confira o foco visível), Enter. Deve aparecer "Saindo…", depois a tela de login, e o cookie `session` some.
7. Celular (DevTools, 390px): "Mais" → "Sair" no fim do painel, separado das seções.
8. Revogação pela API (com `pnpm dev`):
   - `curl -i -c /tmp/c.txt -H 'content-type: application/json' -d '{"email":"davi@tino.local","password":"Tino@2026"}' http://localhost:3333/auth/login` → `200` e `Set-Cookie: session=…`.
   - `curl -i -b /tmp/c.txt -X POST http://localhost:3333/auth/logout` → `204` e `Set-Cookie: session=; … Expires=Thu, 01 Jan 1970`.
   - Repetir o logout com o mesmo arquivo → `401 {"message":"Sessão encerrada"}`.
9. No terminal da API, as linhas `{"event":"access:login",…}` e `{"event":"access:logout",…}`, sem senha nem token.
10. Em `/criar-conta`, o rodapé tem "Já tem conta? Entrar", que leva a `/entrar`.

## Para os guidelines

- Feito:
  - `backend.md`: `UnauthorizedError`, seção "Sessão" (`authGuard`, `revokeSession`, `clearSessionCookie`, `logAccess`) e a exceção `revoked_sessions` sem `userId`;
  - `frontend.md`: `AuthTextLink`, "Sair" pela prop do `AppShell` via `SignedInShell`, popover no jsdom;
  - `CLAUDE.md`: login, logout e `/entrar` no esqueleto;
  - `README.md`: como entrar com o usuário de desenvolvimento.
