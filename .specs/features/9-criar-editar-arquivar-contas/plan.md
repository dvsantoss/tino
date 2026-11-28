# Plano — #9 Criar, editar e arquivar contas

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/9-criar-editar-arquivar-contas`

## Abordagem

- **Arquivar é uma data, não um booleano.** A conta ganha `archivedAt` (nulo = ativa). Custa o mesmo que um booleano e guarda quando foi arquivada, o que a T10 pode usar para decidir o patrimônio. Na API, sai como `archived: boolean`: o cliente não precisa da data agora.
- **A API fala só em centavos com sinal.** `initialBalance` segue a regra do banco (entrada > 0, saída < 0): cartão com dívida é negativo. A regra "no cartão, digite o devido em positivo" (Dúvida 5) é só do formulário, numa função de conversão pura no web. Assim a API não tem caso especial por tipo, e a T10 soma sem pensar em sinal.
- **Regras iguais por constantes compartilhadas, schemas separados.** Limites, tipos e mensagens ficam em `@repo/shared` (`accounts.ts`); a API e o web montam cada um o próprio schema zod com elas, como manda o guideline. O schema do web é diferente de propósito: recebe texto em reais e devolve o payload da API.
- **Nome repetido é checado no service**, sem diferenciar maiúsculas (`mode: 'insensitive'`). Um índice único em `lower(name)` exigiria SQL à mão na migration, que o Prisma não representa no schema e tentaria apagar na migration seguinte. A corrida entre dois cadastros simultâneos do mesmo nome é aceitável num app de um usuário só.
- **Arquivar e desarquivar são um campo do `PATCH`** (`{ archived: true }`), não rotas à parte: é uma edição da conta, e o formulário já usa o `PATCH`.
- **Id malformado responde 404**, não 400: para quem chama, um id que não é uuid é uma conta que não existe (mesma regra de "id de outro usuário"). Sem isso, o Prisma rejeitaria o uuid inválido com um 500.
- **Modal com `<dialog>` nativo** (`showModal()`), num componente `Dialog` em `shared` (a T13 e a T14 vão precisar). O navegador já entrega o que o CA12 pede: o resto da página fica inerte, Esc fecha e o foco volta ao botão que abriu. Alternativa descartada: um foco preso feito à mão ou uma biblioteca de modal.
- **Uma lista que cresce em camadas** (Dúvida 1 da spec): `AccountGroups` e `AccountRow` já nascem com a estrutura do artboard (grade de 4 colunas); nesta feature só a primeira coluna é preenchida. A T10 preenche a do saldo e o total do grupo.
- **Testes de interação no web.** Hoje os testes do web só renderizam HTML estático (`renderToStaticMarkup`), o que não alcança "salvo e a lista atualiza" nem "409 vira erro no campo". Proponho **`@testing-library/react`, `@testing-library/user-event` e `jsdom`** como dependências de desenvolvimento, ligadas só nos arquivos que precisam (`// @vitest-environment jsdom`); os testes atuais continuam como estão. Todas as próximas telas com formulário (T13, T14, T17) vão usar.

## O que já existe e será reaproveitado

- `currentUser`, `HttpError`, `errorHandler` e `startTestServer` (T42); o padrão do `users.routes.spec.ts`.
- `toCents` e `formatBRL` (`@repo/shared`) para ler e mostrar o saldo inicial.
- `Button`, `Input`, `Select`, `Label`, `Topbar` e os ícones de `shared/components`; `PlusIcon` (o "+" do "Nova conta").
- `api.ts`, `QueryProvider` e `createQueryClient` do web.
- O seed, que já cria contas com transações: serve de verificação manual do CA09.

## Mudanças por camada

### Banco

```prisma
model Account {
  // ...
  // Nulo = ativa; arquivada some das listas, mas mantém as transações
  archivedAt DateTime? @map("archived_at")
}
```

Migration aditiva (`pnpm db:migrate --name add_account_archived_at`): uma coluna que aceita nulo, sem valor padrão. As contas existentes ficam ativas. O seed não muda.

### Shared (`packages/shared/src/accounts.ts`)

```ts
export const ACCOUNT_TYPES = ['CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export const ACCOUNT_NAME_MAX_LENGTH = 40;
export const MAX_INITIAL_BALANCE = 1_000_000_000; // R$ 10.000.000,00, em centavos
export const ACCOUNT_MESSAGES = {
  nameRequired: 'Informe o nome da conta.',
  nameTooLong: 'Use até 40 caracteres.',
  nameTaken: 'Você já tem uma conta com esse nome.',
  typeRequired: 'Escolha o tipo da conta.',
  balanceInvalid: 'Informe um valor em reais, como 1.234,56.',
  balanceTooLarge: 'O valor máximo é R$ 10.000.000,00.',
  hasTransactions:
    'Essa conta tem transações e não pode ser excluída. Arquive-a para escondê-la das listas.',
  notFound: 'Conta não encontrada.',
} as const;
```

A ordem de `ACCOUNT_TYPES` é a dos grupos do artboard e a do enum no banco.

### API

**Rotas** (`modules/accounts/`, todas depois do `currentUser`)

| Método   | Caminho         | Corpo                                                              | Resposta                                                   |
| -------- | --------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| `GET`    | `/accounts`     | —                                                                  | `200 Account[]`, ativas e arquivadas, por ordem de criação |
| `POST`   | `/accounts`     | `{ name, type, initialBalance? }`                                  | `201 Account`                                              |
| `PATCH`  | `/accounts/:id` | qualquer subconjunto de `{ name, type, initialBalance, archived }` | `200 Account`                                              |
| `DELETE` | `/accounts/:id` | —                                                                  | `204`; `409` se houver transações                          |

```ts
type Account = {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
  archived: boolean;
};
```

**Erros**

| Situação                                       | Status | Mensagem                     |
| ---------------------------------------------- | ------ | ---------------------------- |
| corpo inválido                                 | 400    | a do primeiro campo inválido |
| id malformado, inexistente ou de outro usuário | 404    | `notFound`                   |
| nome repetido (criar ou editar)                | 409    | `nameTaken`                  |
| excluir conta com transações                   | 409    | `hasTransactions`            |

Entram em `shared/errors/http-error.ts`: `ValidationError` (400), `NotFoundError` (404) e `ConflictError` (409), sobre a base `HttpError`. O formato `{ message }` não muda.

**Validação** (`shared/middlewares/validate.ts`, previsto no `backend.md` e ainda inexistente)

```ts
export function validate(schemas: { body?: ZodType; params?: ZodType }): RequestHandler;
// body inválido → ValidationError com a primeira mensagem; params inválido → NotFoundError com a do schema
// sucesso: troca req.body / req.params pelo valor validado (nome já sem espaços, campos extras descartados)
```

**Schemas** (`accounts.schema.ts`): `createAccountSchema`, `updateAccountSchema` (todos opcionais, ao menos um campo) e `accountParamsSchema` (`id: z.uuid()`). Campos fora do schema, como `userId`, são descartados.

**Service** (`accounts.service.ts`), sempre com `userId` por parâmetro:

- `listAccounts(userId)` — `findMany({ where: { userId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })`.
- `createAccount(userId, input)` — checa nome repetido e cria.
- `updateAccount(userId, id, input)` — busca a conta do usuário (`findFirst({ where: { id, userId } })`, senão `NotFoundError`), checa nome repetido ignorando a própria conta, e grava; `archived` vira `archivedAt: now()` ou `null` (arquivar de novo mantém a data original).
- `deleteAccount(userId, id)` — busca a conta do usuário, conta as transações (`transaction.count({ where: { accountId: id } })`); com alguma, `ConflictError`; senão apaga.
- `toAccountResponse(account)` — monta o `Account` da tabela acima.

### Web

**Rota:** `app/(app)/contas/page.tsx` mantém o `metadata` e passa a renderizar `<AccountsScreen />`.

**Domínio `domains/accounts/`**

| Arquivo                            | O que faz                                                                                                                                                                              |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `services/accounts.ts`             | `listAccounts`, `createAccount`, `updateAccount`, `deleteAccount` sobre o `api.ts`; tipo `Account`                                                                                     |
| `hooks/useAccounts.ts`             | `useQuery(['accounts'])`                                                                                                                                                               |
| `hooks/useAccountMutations.ts`     | `useCreateAccount`, `useUpdateAccount`, `useDeleteAccount`; todos invalidam `['accounts']`                                                                                             |
| `schemas/account-form.schema.ts`   | `{ name, type, initialBalance: string }` → payload da API, com as constantes de `@repo/shared`; vazio vira 0                                                                           |
| `utils/initial-balance.ts`         | `toStoredBalance(type, cents)` e `toFormBalance(type, stored)`: no cartão, inverte o sinal (Dúvida 5)                                                                                  |
| `utils/account-groups.ts`          | `ACCOUNT_TYPE_LABELS`, `ACCOUNT_GROUP_LABELS`, `groupActiveAccounts(accounts)` (grupos na ordem de `ACCOUNT_TYPES`, sem grupo vazio) e `formatAccountCount(n)` ("1 conta", "2 contas") |
| `components/AccountsScreen.tsx`    | Cliente. `Topbar` com "Nova conta", estados da lista, grupos, arquivadas e o formulário aberto (nova ou edição)                                                                        |
| `components/AccountGroups.tsx`     | Cabeçalho do grupo (seta, nome, quantidade) e as linhas, como no artboard                                                                                                              |
| `components/AccountRow.tsx`        | Inicial no quadrado, nome e rótulo do tipo; a linha inteira é um botão que abre a edição (Dúvida 10)                                                                                   |
| `components/ArchivedAccounts.tsx`  | `<details>` "Arquivadas (n)", fechado por padrão; cada conta com o nome (abre a edição) e o botão "Desarquivar" ao lado                                                                |
| `components/AccountFormDialog.tsx` | O formulário (abaixo)                                                                                                                                                                  |

**Formulário (`AccountFormDialog`)**, sobre o `Dialog` de `shared`:

- Desktop (a partir de `md`): modal de até 600px como o do `NovaTransacao.dc.html`: título "Nova conta" / "Editar conta" e "×"; campos Nome (`autoFocus`), Tipo (`Select`) e Saldo inicial (`Input` com `inputMode="decimal"`; no cartão, rótulo "Saldo devedor inicial"); rodapé em Névoa com "Cancelar" e "Salvar" à direita e, na edição, "Arquivar" (ou "Desarquivar") e "Excluir" à esquerda.
- Celular: tela cheia, com o cabeçalho do `MobileNovaTransacao.dc.html` ("Cancelar" · título · "Salvar"); "Arquivar" e "Excluir" no fim do formulário.
- Validação no envio, com o erro embaixo de cada campo. Resposta 409 no salvar vira o erro do campo Nome. Outro erro: "Não foi possível salvar. Tente de novo." no rodapé.
- **Excluir** troca o conteúdo do mesmo modal por uma confirmação: "Excluir a conta Carteira?" / "Essa ação não pode ser desfeita.", com "Cancelar" e "Excluir". Com 409, mostra a mensagem `hasTransactions` e o botão "Arquivar". Outro erro: "Não foi possível excluir. Tente de novo."
- Salvando ou excluindo: os botões ficam desabilitados.

**`shared/components/Dialog.tsx`**: abre com `showModal()` quando `open` vira `true`, fecha com `close()`; repassa o evento `close` (Esc, "×", Cancelar) para `onClose`; fundo `rgba(22,24,29,0.42)` do artboard via `::backdrop`, com a cor já existente da Tinta (o hex continua só no `globals.css`).

**Estados da página** (textos novos, não previstos na spec):

- Carregando: "Carregando contas…".
- Erro: "Não foi possível carregar as contas." e o botão "Tentar de novo" (`refetch`).
- Vazio (nenhuma conta ativa): "Nenhuma conta cadastrada ainda." e o botão "Nova conta". As arquivadas, se houver, aparecem embaixo.

## Arquivos

| Ação    | Arquivo                                                                | Motivo                                                              |
| ------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| alterar | `packages/database/prisma/schema.prisma`                               | `archivedAt`                                                        |
| criar   | `packages/database/prisma/migrations/<data>_add_account_archived_at/`  | Migration gerada                                                    |
| criar   | `packages/shared/src/accounts.ts` · `accounts.spec.ts`                 | Tipos, limites e mensagens                                          |
| alterar | `packages/shared/src/index.ts`                                         | Exporta o `accounts.ts`                                             |
| alterar | `apps/api/src/shared/errors/http-error.ts`                             | `ValidationError`, `NotFoundError`, `ConflictError`                 |
| criar   | `apps/api/src/shared/middlewares/validate.ts` · `validate.spec.ts`     | Validação de corpo e parâmetros                                     |
| criar   | `apps/api/src/modules/accounts/accounts.routes.ts`                     | Rotas                                                               |
| criar   | `apps/api/src/modules/accounts/accounts.controller.ts`                 | Lê `req.userId`, corpo e parâmetros                                 |
| criar   | `apps/api/src/modules/accounts/accounts.service.ts`                    | Regras                                                              |
| criar   | `apps/api/src/modules/accounts/accounts.schema.ts` · `.schema.spec.ts` | Schemas zod                                                         |
| criar   | `apps/api/src/modules/accounts/accounts.routes.spec.ts`                | CA01–CA10 na API                                                    |
| alterar | `apps/api/src/server.ts`                                               | Monta `accountsRouter`                                              |
| alterar | `apps/web/package.json` · `pnpm-lock.yaml`                             | `zod`; `@testing-library/*` e `jsdom` (desenvolvimento)             |
| alterar | `apps/web/vitest.config.ts`                                            | Arquivo de setup (limpeza do DOM entre testes)                      |
| criar   | `apps/web/src/shared/testing/setup.ts`                                 | `cleanup` do Testing Library                                        |
| criar   | `apps/web/src/shared/components/Dialog.tsx` · `Dialog.spec.tsx`        | Modal nativo reaproveitável                                         |
| alterar | `apps/web/src/shared/components/icons.tsx`                             | Seta do grupo (`ChevronDownIcon`, traço `M6 9l6 6 6-6` do artboard) |
| criar   | `apps/web/src/domains/accounts/**`                                     | Services, hooks, schema, utils e componentes da tabela              |
| alterar | `apps/web/src/app/(app)/contas/page.tsx`                               | Renderiza `AccountsScreen`                                          |
| alterar | `apps/web/src/domains/design/components/ComponentsSection.tsx`         | `Dialog` na vitrine `/design`                                       |
| alterar | `.specs/guidelines/backend.md`                                         | `validate`, classes de erro, id malformado → 404                    |
| alterar | `.specs/guidelines/frontend.md`                                        | `Dialog`, testes com Testing Library                                |
| alterar | `CLAUDE.md`                                                            | O esqueleto passa a citar o módulo de contas                        |

## Testes

| Arquivo                           | Cenários                                                                                                                                                                                                                                                                                                                                                                                                                   | CA                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `accounts.routes.spec.ts`         | cria (com e sem saldo inicial, cartão negativo); lista só as do usuário, na ordem de criação, com `archived`; edita nome, tipo e saldo; arquiva e desarquiva, e as transações continuam; nome repetido em outra caixa (inclusive de arquivada) → 409; exclui sem transações → 204; com transações → 409 e nada some; editar/excluir conta de outro usuário e id malformado → 404 e nada muda; `userId` no corpo é ignorado | CA01–CA10                          |
| `accounts.schema.spec.ts`         | nome vazio, só espaços, com 41 caracteres; tipo inválido; saldo não inteiro e acima do limite; `PATCH` vazio                                                                                                                                                                                                                                                                                                               | CA05                               |
| `validate.spec.ts`                | corpo inválido → 400 com a primeira mensagem; params inválido → 404; sucesso troca o corpo pelo validado                                                                                                                                                                                                                                                                                                                   | CA05, CA10                         |
| `account-form.schema.spec.ts`     | mesmas regras do da API; "1.284,90" no cartão vira `−128490`; vazio vira 0; "abc" e "10.000.000,01" dão a mensagem certa                                                                                                                                                                                                                                                                                                   | CA02, CA03, CA05                   |
| `initial-balance.spec.ts`         | ida e volta do sinal por tipo; troca de tipo mantém o número digitado                                                                                                                                                                                                                                                                                                                                                      | CA03                               |
| `account-groups.spec.ts`          | grupos na ordem do artboard, sem vazio, sem arquivadas; "1 conta" / "2 contas"                                                                                                                                                                                                                                                                                                                                             | CA11                               |
| `AccountsScreen.spec.tsx` (jsdom) | carregando, erro com "Tentar de novo", vazio; criar → chama o service e fecha; editar mostra o saldo do cartão em positivo; 409 no salvar vira erro no Nome; excluir com 409 mostra a mensagem e "Arquivar"; arquivada aparece em "Arquivadas (n)"                                                                                                                                                                         | CA01, CA03, CA04, CA06, CA09, CA14 |
| `Dialog.spec.tsx` (jsdom)         | abre e fecha com `open`; Esc chama `onClose`                                                                                                                                                                                                                                                                                                                                                                               | CA12                               |

O jsdom não implementa todo o `<dialog>` (inércia do fundo e devolução do foco). Se faltar o `showModal`, o setup troca por um substituto mínimo, e o foco fica para o teste manual. **Ficam manuais:** foco e teclado no navegador (CA12), largura de 390px (CA13), a lista com o seed e a exclusão de uma conta do seed com transações (CA09). CA15 com os cinco comandos da raiz.

## Riscos e rollback

| Risco                                                            | Mitigação                                                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Dois cadastros simultâneos com o mesmo nome passam pela checagem | Um usuário por conta; aceito e registrado. Se virar problema, índice único em `lower(name)`      |
| Sinal invertido do cartão confundir a T10                        | A API e o banco só conhecem o valor com sinal; a inversão vive numa função testada do formulário |
| jsdom sem suporte completo ao `<dialog>`                         | Substituto no setup e verificação manual do foco                                                 |
| Migration aplicada no banco de desenvolvimento antes do merge    | Coluna nula e aditiva: o código antigo continua funcionando com ela                              |

**Rollback:** reverter os commits e criar uma migration que remove `archived_at` (perde só a marcação de arquivada). As rotas de contas são novas e só o web desta feature as usa.

## Autorizações necessárias

- [x] Migration / `schema.prisma`: coluna `archived_at` em `accounts`
- [x] Nova dependência: `zod` no web (já na stack); `@testing-library/react`, `@testing-library/user-event` e `jsdom` como dependências de desenvolvimento do web
- [x] Mudança de contrato de API: rotas novas de `/accounts` e os status 400, 404 e 409
- [ ] Mudança em autenticação ou sessão
