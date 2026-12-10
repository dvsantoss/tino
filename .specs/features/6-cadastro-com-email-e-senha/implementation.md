# Implementação — #6 Cadastro com e-mail e senha

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-09 · **Branch:** `feat/6-cadastro-com-email-e-senha`
- **Feito:** T01–T07: back, tela "Criar conta" (`/criar-conta`) e validação completa.
- **Falta:** só verificações manuais do dev: CA12 (comparar com o artboard no desktop e no celular) e a parte visual e de teclado do CA11. Nenhum bloqueio.
- **Próximo passo:** o dev confere a tela seguindo "Como testar" e faz o commit.

## O que foi implementado

### Banco

Nada: o `User` já tinha `email @unique` e `passwordHash`.

### API

- `modules/auth/`:
  - `auth.schema.ts`: `registerSchema` monta os schemas de `@repo/shared`, e `authUserSchema` é a lista branca da saída;
  - `auth.token.ts`: JWT HS256 com payload `{ sub, jti }`, mais `iss` (`tino-api`), `iat` e `exp`; validade de `SESSION_TTL_SECONDS`;
  - `auth.cookie.ts`: cookie `session` `HttpOnly; SameSite=Lax; Path=/`, `Secure` só em produção; `readSessionCookie` para a T08;
  - `auth.service.ts`: e-mail em uso → 409. O hash é feito fora da transação; usuário e `createDefaultCategories(tx, id)` são gravados juntos numa transação; o `P2002` vira 409;
  - `auth.controller.ts`: grava o cookie e responde `201 { user }`;
  - `auth.routes.ts`: `POST /auth/register`, montado no `server.ts` **antes** do `currentUser`.
- `shared/utils/hash.ts`: `hashPassword`, `comparePassword` e `hashPasswordSync` (12 rounds).
- `env.schema.ts`: `JWT_SECRET` (`min(32)`) e `SESSION_TTL_SECONDS` (inteiro positivo, sem padrão).
- `@repo/shared/credentials.ts`: limites, `AUTH_MESSAGES` e os schemas zod `userNameSchema`, `emailSchema` e `passwordSchema`, que o web vai reaproveitar.

### Web

- `app/(auth)/layout.tsx` (sem moldura) e `app/(auth)/criar-conta/page.tsx` (aba "tino · Criar conta").
- `domains/auth/`:
  - `AuthSplitScreen`: a tela dividida do `LoginOdometro.dc.html`; abaixo de 1024px, o painel não monta;
  - `CompoundInterestShowcase` e `useCompoundInterestTicker`: o odômetro, o gráfico, a legenda e as premissas, avançando um mês a cada 1,4 s, com pausa na aba escondida e mês final parado com `prefers-reduced-motion`;
  - `utils/compound-interest.ts`: a simulação em centavos inteiros e os caracteres do odômetro, formatados com `formatBRL`;
  - `RegisterForm`, `RegisterScreen`, `useRegister`, `services/auth.ts` e `schemas/register-form.schema.ts`.
- `shared/components`: `Button size="xl"`, `Input` com `fieldSize="lg"` e `hint` (o `Field` e o `Select` ganharam o `hintId`), `PasswordInput`, `BrandMark size="lg"`; todos na vitrine `/design`.

## Decisões

| Data       | Decisão                                                                                              | Por quê                                                                                                                            | Quem decidiu |
| ---------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-09 | Env de sessão no `envSchema` existente, sem `auth.config.ts`                                         | Um só ponto de validação e de mensagem de erro no boot                                                                             | plano (dev)  |
| 2026-12-09 | Schemas zod de credenciais em `@repo/shared` (com `zod` como dependência)                            | Senha validada igual nos dois lados; exceção registrada no `backend.md`                                                            | plano (dev)  |
| 2026-12-09 | Mensagem `passwordRequired` ("Informe a senha.") a mais no `AUTH_MESSAGES`                           | Sem ela, a senha ausente ou vazia diria "no mínimo 8 caracteres", o que confunde quando o campo nem foi preenchido                 | agente       |
| 2026-12-09 | O formulário leva o foco ao primeiro campo com erro (inclusive o 409 no e-mail)                      | Com o foco no campo, o leitor de tela anuncia a mensagem ligada por `aria-describedby` (CA11), sem precisar de região "ao vivo"    | agente       |
| 2026-12-09 | O `Field` ganhou `hint`: dica ligada ao campo, trocada pela mensagem de erro quando há erro          | A regra da senha embaixo do campo (Dúvida 1) precisava ser lida pelo leitor de tela; serve a qualquer `Input`                      | agente       |
| 2026-12-09 | O painel só monta no desktop (`useMediaQuery`, que vale `true` no servidor) e fica `hidden lg:block` | O CSS acerta a primeira pintura sem piscar, e no celular o painel desmonta depois da hidratação, então o timer não roda (Dúvida 7) | agente       |
| 2026-12-09 | `verifySessionToken` também recusa token sem `sub`, `jti` ou `exp`                                   | O `jwt.verify` aceita um token assinado sem esses campos; para a T08, um token sem usuário não pode virar sessão                   | agente       |

## Tentado e descartado

- Nada.

## Pegadinhas

- **O `.env` local precisa das variáveis novas**, senão a API não sobe (é o pedido do CA07). Adicione ao `apps/api/.env`: `JWT_SECRET=$(openssl rand -base64 48)` e `SESSION_TTL_SECONDS=28800`. Os testes usam os valores fixos do `vitest.config.ts`.
- **`bcrypt` é nativo**: só instala o binário porque está em `allowBuilds` no `pnpm-workspace.yaml`. Sem isso, o pnpm 11 pula o script de instalação e o `import` quebra em tempo de execução.
- **`maxAge` do `res.cookie` é em milissegundos** (`SESSION_TTL_SECONDS * 1000`); o header `Max-Age` sai em segundos. O teste de rota confere `Max-Age=28800`.
- **`Path=/` é obrigatório**: no navegador a API é `/api/...` (rewrite do Next), mas na API a rota é `/auth/...`. Um `Path=/auth` não bateria com `/api/auth`.
- **No teste, "cadastros simultâneos" não garante o caminho do `P2002`**: um dos dois pode ser barrado pelo `findUnique`. O teste "banco recusa o e-mail repetido" força esse caminho com um `spyOn` no `findUnique` e confere que o spy foi chamado.
- **`<input type="email">` tira os espaços das pontas** do valor sozinho (especificação do HTML; no jsdom também). O `emailSchema` normaliza de qualquer jeito, mas o teste precisa esperar o valor já sem espaços.
- **`getByText` troca o NBSP por espaço comum** antes de comparar: o texto vindo do `formatBRL` (`R$\u00a01.200,00`) é buscado com espaço normal. Já o `aria-label` não passa por essa troca e mantém o NBSP.
- **`act(() => vi.advanceTimersByTime(…))` sem chaves** devolve um valor, a tipagem do React escolhe a versão assíncrona do `act` e o lint acusa a Promise solta. Use `act(() => { vi.advanceTimersByTime(…); })`.
- **O valor final da simulação é R$ 42.645,23**, conferido com a mesma fórmula do script do artboard rodada no Node.
- **`vi.mock('@repo/database')` parcial** (mantendo a função real em `vi.fn`) permite forçar a falha do `createDefaultCategories` só num teste.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                                                                                                   | Onde                                     | Severidade | O que estava sendo feito |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ---------- | ------------------------ |
| 2026-12-09 | O teto de 64 **caracteres** não garante os 72 **bytes** do bcrypt: com acentos ou emoji (2 a 4 bytes cada), uma senha de 64 caracteres passa de 72 bytes, e o que vem depois do byte 72 é ignorado. Possível ajuste: limitar por bytes (`TextEncoder`) | `packages/shared/src/credentials.ts`     | baixa      | T01                      |
| 2026-12-09 | O usuário do seed tem `passwordHash: '!seed-sem-senha'`, que não é um hash bcrypt: ele não vai conseguir fazer login na T07 sem um hash de verdade no seed                                                                                             | `packages/database/src/seed/fixtures.ts` | média      | T04                      |
| 2026-12-09 | Depois do cadastro, a Visão geral mostra o usuário do seed, porque as rotas ignoram o cookie até a T08 (aceito na Dúvida 3 da spec)                                                                                                                    | `currentUser`                            | média      | T04                      |

## Critérios de aceite

| CA   | Situação                                  | Evidência                                                                                                                                                      |
| ---- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                                        | `auth.routes.spec.ts` (201, cookie com o token do novo usuário) · `RegisterForm.spec.tsx` (envia, invalida o usuário atual e faz `router.replace('/')`)        |
| CA02 | ✅                                        | `credentials.spec.ts` · `auth.routes.spec.ts` (400 sem gravar; espaços preservados) · `RegisterForm.spec.tsx` (senha fraca no campo, sem chamar a API)         |
| CA03 | ✅                                        | `auth.service.spec.ts` (repetido, simultâneo, `P2002`) · `auth.routes.spec.ts` (maiúsculas e espaços → 409) · `RegisterForm.spec.tsx` (409 no campo de e-mail) |
| CA04 | ✅                                        | `hash.spec.ts` · `auth.service.spec.ts` (`$2b$12$`) · `auth.routes.spec.ts` (corpo sem hash; log de erro sem a senha)                                          |
| CA05 | ✅                                        | `auth.service.spec.ts` (todas as categorias padrão; falha nas categorias → usuário não gravado)                                                                |
| CA06 | ✅                                        | `auth.routes.spec.ts` (corpo sem token; `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=28800`, sem `Secure`) · `auth.cookie.spec.ts`                           |
| CA07 | ✅                                        | `env.schema.spec.ts`                                                                                                                                           |
| CA08 | ✅                                        | `auth.token.spec.ts` (outro segredo, outro `iss`, outro algoritmo, `alg: none`, expirado)                                                                      |
| CA09 | ✅                                        | `credentials.spec.ts` · `register-form.schema.spec.ts` · `RegisterForm.spec.tsx` (campos vazios: mensagens, sem chamar a API)                                  |
| CA10 | ✅                                        | `RegisterForm.spec.tsx` ("Criando conta…", botão desabilitado, um só envio com clique + Enter; erro genérico preserva os valores)                              |
| CA11 | ⚠️ testes ✅; foco visível depende do dev | `RegisterForm.spec.tsx` (fluxo completo só com Tab/Enter, `aria-invalid`, `aria-describedby`, foco no primeiro erro) · `PasswordInput.spec.tsx`                |
| CA12 | ⚠️ não verificado                         | Manual (dev): comparar com `LoginOdometro.dc.html` no desktop e conferir o celular (só o formulário)                                                           |
| CA13 | ✅                                        | Ver Validações                                                                                                                                                 |

## Validações

| Data       | Comando                            | Resultado                                                                                                                                                 |
| ---------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | `pnpm lint`                        | ok                                                                                                                                                        |
| 2026-12-09 | `pnpm format:check`                | ok                                                                                                                                                        |
| 2026-12-09 | `pnpm typecheck`                   | ok                                                                                                                                                        |
| 2026-12-09 | `pnpm test`                        | ok: shared 351, web 471, database 28, api 315                                                                                                             |
| 2026-12-09 | `pnpm build`                       | ok; `/criar-conta` estática (○); na API, `bcrypt` e `jsonwebtoken` ficam externos e importam no Node ESM puro                                             |
| 2026-12-09 | `next start` + `curl /criar-conta` | `<title>tino · Criar conta</title>`, título, subtítulo, `new-password`, "Mostrar senha", painel e aviso no HTML; sem "Já tem conta" nem "Esqueci a senha" |

## Divergências do design

- `LoginOdometro.dc.html` — o artboard é do **login**; o cadastro adapta os textos (Dúvida 8): "Criar conta", "Organize suas finanças em um só lugar.", campo Nome a mais, sem "Esqueci a senha" e sem "Já tem conta? Entrar" até a T07.
- `LoginOdometro.dc.html` — a regra da senha aparece embaixo do campo (Dúvida 1); o artboard não tem.
- `LoginOdometro.dc.html` — sem artboard mobile: abaixo de 1024px, só o formulário (Dúvida 7).
- `LoginOdometro.dc.html` — cinza de apoio `#66635D` (token `muted`) no lugar de `#6B6862`, como no resto do app, por contraste.

## Como testar

1. Adicione ao `apps/api/.env`: `JWT_SECRET=` (gere com `openssl rand -base64 48`) e `SESSION_TTL_SECONDS=28800`. Sem eles, `pnpm dev` para a API com a mensagem do campo que falta.
2. Com `pnpm db:up` e `pnpm dev`, abra `http://localhost:3000/criar-conta` no desktop: a tela dividida do artboard, com o odômetro subindo um mês a cada 1,4 s.
3. Clique em "Criar conta" vazio: as três mensagens aparecem e o foco vai para Nome. Preencha com uma senha fraca: a mensagem da senha.
4. Preencha Nome, `Ana@Exemplo.com` e `Senha@123` e envie: "Criando conta…" e a Visão geral. Até a T08, ela mostra o usuário do seed (Dúvida 3). No DevTools → Application → Cookies, `session` aparece como `HttpOnly` e `Lax`.
5. Volte a `/criar-conta` e repita o e-mail: "Este e-mail já está em uso" no campo, com o foco nele.
6. Teclado: Tab por Nome, E-mail, Senha, olho (Enter mostra a senha) e botão, com foco visível em todos.
7. Celular (DevTools, 390px): só o formulário, sem o painel. Com "reduzir movimento" ligado no sistema, o odômetro fica parado em R$ 42.645,23.
8. API direto: `curl -i -X POST http://localhost:3333/auth/register -H 'content-type: application/json' -d '{"name":"Ana","email":"outra@exemplo.com","password":"Senha@123"}'` → `201` e `Set-Cookie: session=…; Max-Age=28800; Path=/; …; HttpOnly; SameSite=Lax`.
9. No `pnpm db:studio`, o usuário novo tem `password_hash` começando com `$2b$12$` e 9 categorias.

## Para os guidelines

- Feito: `backend.md` (exceção dos schemas de credenciais, rota pública antes do `currentUser`); `frontend.md` (`Button xl`, `fieldSize`, `hint`, `PasswordInput`, telas de entrada com `AuthSplitScreen`, tamanho vira variante porque o `cn` não resolve conflito); `CLAUDE.md` (bcrypt, `POST /auth/register`, variáveis de sessão, página Criar conta).
