# Implementação — #9 Criar, editar e arquivar contas

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-28 · **Branch:** `feat/9-criar-editar-arquivar-contas`
- **Feito:** T01–T07: coluna `archived_at`, constantes em `@repo/shared`, `validate` e classes de erro, CRUD de `/accounts`, `Dialog`, testes com DOM no web, página Contas com lista, arquivadas e formulário, guidelines e `CLAUDE.md`.
- **Falta:** só verificação manual do dev (CAs ⚠️ abaixo): visual, teclado e celular. Nenhum bloqueio.
- **Próximo passo:** o dev segue "Como testar"; depois, commit e PR. Em seguida, a T10 (saldo calculado).

## O que foi implementado

### Banco

- `Account.archivedAt DateTime? @map("archived_at")`, migration `20261128201843_add_account_archived_at` (aditiva, coluna nula). Seed sem mudança.

### Shared

- `packages/shared/src/accounts.ts`: `ACCOUNT_TYPES` (ordem dos grupos e do enum), `AccountType`, `ACCOUNT_NAME_MAX_LENGTH` (40), `MAX_INITIAL_BALANCE` (R$ 10 milhões em centavos) e `ACCOUNT_MESSAGES`. As mensagens com limite são montadas a partir das constantes (`formatBRL` no do saldo, por isso há um espaço não separável depois do "R$").

### API

- `shared/errors/http-error.ts`: `ValidationError` (400), `NotFoundError` (404), `ConflictError` (409).
- `shared/middlewares/validate.ts`: `validate({ body, params })`. Parâmetros inválidos → 404; corpo inválido → 400 com a primeira mensagem; corpo ausente vale `{}`.
- `modules/accounts/`: `GET /accounts`, `POST /accounts`, `PATCH /accounts/:id`, `DELETE /accounts/:id`, como na tabela do plano. Nome repetido checado no service com `mode: 'insensitive'`, entre ativas e arquivadas, ignorando a própria conta na edição. Arquivar de novo mantém a data original.

### Web

- `shared/components/Dialog.tsx` (na vitrine `/design` pelo `DialogDemo`), `ChevronDownIcon` e `CloseIcon` em `icons.tsx`.
- `shared/testing/setup.ts` (no `setupFiles` do Vitest): `cleanup` e substituto de `showModal`/`close` só quando há `window`.
- `domains/accounts/`: services, `useAccounts`, `useCreateAccount`/`useUpdateAccount`/`useDeleteAccount` (invalidam `['accounts']`), `account-form.schema.ts`, `initial-balance.ts` (sinal do cartão), `account-groups.ts` (rótulos e grupos) e os componentes `AccountsScreen`, `AccountGroups`, `AccountSummary`, `ArchivedAccounts`, `AccountFormDialog`.
- `app/(app)/contas/page.tsx` renderiza `AccountsScreen`, que põe a própria `Topbar` com "Nova conta".

## Decisões

| Data       | Decisão                                                                                                          | Por quê                                                                                | Quem decidiu            |
| ---------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------- |
| 2026-11-28 | Todas as sugestões das Dúvidas 1–10 da spec                                                                      | —                                                                                      | dev                     |
| 2026-11-28 | Plano aprovado: `archivedAt`, sinal do cartão só no formulário, nome repetido no service, `Dialog` nativo, jsdom | ver plano                                                                              | dev                     |
| 2026-11-28 | O formulário fica montado (escondido) com o diálogo fechado; a cada abertura, um `key` novo zera o estado        | Fechar pelo `close()` é o que devolve o foco; desmontar o diálogo aberto perderia isso | agente, dentro do plano |
| 2026-11-28 | Na confirmação de exclusão, "Cancelar" volta ao formulário em vez de fechar                                      | Quem desiste de excluir provavelmente queria editar                                    | agente, dentro do plano |
| 2026-11-28 | Conta já arquivada com transações: a confirmação só oferece "Cancelar" (sem "Arquivar")                          | O botão arquivar viraria "desarquivar" e faria o contrário do esperado                 | agente                  |

## Tentado e descartado

- `showModal ??= …` no setup de testes — o lint (`unbound-method`) recusa ler o método sem chamá-lo; ficou `if (!('showModal' in prototype))` com um tipo próprio.

## Pegadinhas

- **Depois de puxar a branch:** rode `pnpm install` (gera o client do Prisma com `archivedAt` e instala as dependências novas do web) e `pnpm db:migrate` (aplica a coluna no banco de desenvolvimento). O `prisma migrate dev` do Prisma 7 não regenera o client sozinho; aqui foi preciso `prisma generate`.
- O jsdom 31 não tem `HTMLDialogElement.showModal`/`close`: o substituto do setup só abre e fecha pelo atributo `open`. Inércia do fundo, Esc e devolução do foco são do navegador e só aparecem no teste manual.
- Com o diálogo fechado, o formulário continua no DOM (escondido). Em teste, busque textos da lista dentro da região "Lista de contas", senão as opções do `Select` duplicam resultados.
- O `mutationFn` do TanStack Query recebe um segundo argumento (contexto); nos testes, confira `mock.calls[0][0]` em vez de `toHaveBeenCalledWith(payload)` nos serviços de um argumento só.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                                                           | Onde                        | Severidade | O que estava sendo feito |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ---------- | ------------------------ |
| 2026-11-28 | Os testes da API não aplicam as migrations no `tino_test`: dependem do `globalSetup` do `@repo/database` já ter rodado. Num banco de teste novo, ou com migration nova, `pnpm --filter api test` sozinho falha | `apps/api/vitest.config.ts` | média      | T01, migration nova      |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                    |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅ (visual ⚠️)    | `accounts.routes.spec.ts` (POST) · `AccountsScreen.spec.tsx` "cria uma conta e fecha o formulário"; visual no navegador pendente                                             |
| CA02 | ✅                | `accounts.routes.spec.ts` e `accounts.schema.spec.ts` (sem saldo → 0) · `account-form.schema.spec.ts` (vazio → 0)                                                            |
| CA03 | ✅                | `account-form.schema.spec.ts` e `initial-balance.spec.ts` (1.284,90 → −128490) · `AccountsScreen.spec.tsx` "edita o cartão mostrando a dívida em positivo"                   |
| CA04 | ✅ (visual ⚠️)    | `accounts.routes.spec.ts` (PATCH nome, tipo e saldo) · `AccountsScreen.spec.tsx` (edição); troca de grupo pela invalidação da lista, ver no navegador                        |
| CA05 | ✅                | `accounts.schema.spec.ts`, `account-form.schema.spec.ts`, `validate.spec.ts` · rotas: 400 sem gravar e 409 de nome repetido                                                  |
| CA06 | ✅                | `accounts.routes.spec.ts` "arquiva e desarquiva, mantendo as transações" · `AccountsScreen.spec.tsx` "arquiva a conta pelo formulário"                                       |
| CA07 | ✅ (visual ⚠️)    | `accounts.routes.spec.ts` · `AccountsScreen.spec.tsx` "desarquiva pela lista de arquivadas"                                                                                  |
| CA08 | ✅ (visual ⚠️)    | `accounts.routes.spec.ts` "exclui conta sem transações" · `AccountsScreen.spec.tsx` "exclui depois de confirmar"                                                             |
| CA09 | ✅                | `accounts.routes.spec.ts` (409 e nada some) · `AccountsScreen.spec.tsx` (mensagem e "Arquivar") · `curl -X DELETE` no cartão do seed → 409                                   |
| CA10 | ✅                | `accounts.routes.spec.ts` "conta de outro usuário ou inexistente" (PATCH, arquivar, DELETE e id malformado → 404; listagem sem contas de outros) · `curl` com id `abc` → 404 |
| CA11 | ✅ (visual ⚠️)    | `account-groups.spec.ts` · `AccountsScreen.spec.tsx` (títulos dos grupos na ordem)                                                                                           |
| CA12 | ⚠️ não verificado | `Dialog.spec.tsx` cobre abrir, fechar e o evento de Esc; foco inicial, fundo inerte e retorno do foco só no navegador                                                        |
| CA13 | ⚠️ não verificado | Manual em 390px                                                                                                                                                              |
| CA14 | ✅                | `AccountsScreen.spec.tsx` (carregando, erro com "Tentar de novo")                                                                                                            |
| CA15 | ✅                | Validações abaixo                                                                                                                                                            |

## Validações

| Data       | Comando             | Resultado                                                  |
| ---------- | ------------------- | ---------------------------------------------------------- |
| 2026-11-28 | `pnpm lint`         | ok (sai 0)                                                 |
| 2026-11-28 | `pnpm format:check` | ok                                                         |
| 2026-11-28 | `pnpm typecheck`    | ok (sai 0)                                                 |
| 2026-11-28 | `pnpm test`         | shared 253 · web 113 · database 18 · api 53 — todos passam |
| 2026-11-28 | `pnpm build`        | ok; `/contas` estática                                     |

## Divergências do design

- **Sem artboard do formulário** — modal adaptado do `NovaTransacao.dc.html` (600px, cabeçalho com "×", rodapé em Superfície) e, no celular, do `MobileNovaTransacao.dc.html` (tela cheia, "Cancelar · título · Salvar"). Sem o atalho "⌘↵" do botão Salvar, que não existe no app.
- `Contas.dc.html` — a linha da conta ganhou `hover:bg-surface`, que o artboard não tem, porque agora ela é clicável (abre a edição).
- `Contas.dc.html` — a seção "Arquivadas (n)" não existe no artboard (Dúvida 6 da spec); segue o estilo do cabeçalho de grupo, com a seta girando ao abrir.
- `Contas.dc.html` — abaixo de `md`, a linha usa 2 colunas em vez das 4 do artboard, que não cabem em 390px. As colunas de saldo, mini-gráfico e "atualizado" ainda não existem (T10 e depois); o total do grupo também fica para a T10.

## Como testar

1. `pnpm install`, `pnpm db:up`, `pnpm db:migrate` (aplica `archived_at`) e `pnpm dev`. O seed do Davi já tem 5 contas, todas com transações.
2. Abra `/contas`: grupos "Contas bancárias" (2 contas), "Reservas", "Dinheiro" e "Cartões de crédito", cada conta com inicial, nome e tipo.
3. **Nova conta:** clique em "Nova conta". O foco vai para "Nome". Tente salvar vazio (erro no Nome), digite "abc" no saldo (erro no saldo), depois crie "Teste" do tipo Dinheiro com 10,00 → o modal fecha e "Teste" aparece em "Dinheiro".
4. **Nome repetido:** crie "carteira" → "Você já tem uma conta com esse nome." no campo.
5. **Cartão:** crie um cartão com "Saldo devedor inicial" 500,00; abra de novo → o campo mostra 500,00. Troque o tipo para Conta corrente → o rótulo vira "Saldo inicial" e a conta muda de grupo ao salvar.
6. **Teclado:** abra o modal pelo teclado (Tab até "Nova conta", Enter), navegue com Tab (o foco não sai do modal para a página), feche com Esc → o foco volta para "Nova conta".
7. **Arquivar:** abra "Teste", clique em "Arquivar" → some do grupo e aparece em "Arquivadas (1)" (fechada); abra a seção e clique em "Desarquivar" → volta ao grupo.
8. **Excluir:** abra "Teste" → "Excluir" → confirmação "Excluir a conta Teste?" → "Excluir" → some. Abra "Carteira" (tem transações) → "Excluir" → "Excluir" → mensagem de que tem transações, com "Arquivar".
9. **Erro:** pare a API e recarregue `/contas` → "Não foi possível carregar as contas." com "Tentar de novo" (as retentativas do TanStack Query levam alguns segundos).
10. **Celular:** em 390px, a lista não transborda, e o modal ocupa a tela com "Cancelar · Nova conta · Salvar" no topo.

## Para os guidelines

- Já subiram: `validate` e o 404 de id malformado, as classes de erro e o modelo `modules/accounts` (`backend.md`); o `Dialog`, as constantes compartilhadas no formulário e a seção "Testes" (`frontend.md`).
