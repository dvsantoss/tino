# Plano — #14 Lançar receita ou despesa

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/14-lancar-receita-ou-despesa`

## Abordagem

- **Sem migration.** O model `Transaction` já tem tudo (tipo, valor com sinal, data `@db.Date`, conta, categoria opcional, descrição).
- **Uma rota só: `POST /transactions`.** Listar é da T15, editar e excluir da T17. O corpo leva o valor **positivo** e o tipo; o service grava com o sinal (despesa `< 0`, receita `> 0`, RN02). Assim o web nunca decide sinal, e a regra fica num lugar testado com banco.
- **Conta e categoria do corpo são buscadas com `userId`.** De outro usuário ou inexistente: 404 ("Conta não encontrada." / "Categoria não encontrada."), como o pai e o destino na T13 (RN01). Conta arquivada e categoria de outro tipo: 400 com a mensagem do campo (RN04, RN06).
- **Descrição vazia vira o nome da categoria** (Dúvida 5): "Lazer" ou "Lazer › Shows" na subcategoria. Quem monta é o service, que já tem a categoria e o pai em mãos.
- **Subcategoria é só um `categoryId` a mais** (RN11): a API aceita qualquer categoria do usuário e do tipo, de qualquer nível. Somar no pai já é feito pelo `GET /categories` da T13, então nada muda lá.
- **O modal mora na moldura, sem rota** (Dúvida 3). O estado "aberto/fechado" vira um contexto em `shared` (`NewTransactionContext`), que o "+" da tab bar e o botão das topbars acionam. O diálogo em si é do domínio `transactions` e é montado pelo `app/(app)/layout.tsx`, a camada que pode importar de `shared` e de domínios. Assim `shared` não importa domínio:

  ```
  app/(app)/layout.tsx
   └─ NewTransactionProvider (shared: open/close)
       ├─ AppShell (shared) ── TabBar "+" ──────────────┐ open()
       │   └─ <main> página ── NewTransactionButton ────┤ open()
       └─ NewTransactionHost (domínio) ── tecla N ──────┘ open()
           └─ <Dialog> com o formulário
  ```

- **Um formulário, dois layouts.** Um hook `useNewTransactionForm` guarda o estado (tipo, valor, descrição, data, conta, categoria), valida com o schema e salva. Por cima dele há dois componentes: `NewTransactionForm` (o modal do desktop) e `MobileNewTransactionForm` (a tela cheia com teclado e passos). Quem escolhe entre eles é um `useMediaQuery('(min-width: 768px)')`, o mesmo `md` da moldura. Esconder por CSS duplicaria os campos no DOM, o que confunde leitor de tela e testes.
- **Valor como texto, um só estado.** No desktop é um `<input inputmode="decimal">` lido por `toCents`. No celular, o teclado do artboard trabalha com dígitos de centavos (`7`,`6`,`0`,`0`,`0` → `760,00`), num util puro (`keypad.ts`) que devolve o mesmo texto formatado. Validação e envio são iguais nos dois.
- **Passos no celular** (Dúvida 9): o diálogo tem um estado `step` (`form` · `category` · `account` · `date`). Cada linha com seta troca o passo; o passo mostra a lista e um "Voltar" no lugar de "Cancelar" no cabeçalho. Escolher volta ao `form`.
- **Atalhos** (Dúvida 12): um `useKeyboardShortcut` em `shared/hooks` ouve `keydown` no `document`. `N` abre só sem modificadores, fora de campo editável (`input`, `textarea`, `select`, `contenteditable`) e sem `<dialog open>` na página. `⌘↵`/`Ctrl+↵` dentro do formulário envia (é um `onKeyDown` no `<form>`, não global). A dica no botão vem de `navigator.platform`/`userAgentData`: "⌘↵" no Mac, "Ctrl ↵" nos outros.
- **Conta sugerida** (Dúvida 10): `localStorage` guarda o id da última conta usada (`tino:last-account-id`). Se ela não existir mais ou estiver arquivada, vale a primeira conta ativa na ordem da tela de Contas (`groupActiveAccounts`).
- **Depois de salvar** invalida `['accounts']` (saldo, histórico, última transação e, pelo prefixo, o patrimônio) e `['categories']` (totais do mês). A chave `['transactions']` também é invalidada, já preparando a T15 (Dúvida 1).
- **Alternativas descartadas:**
  - Valor com sinal no corpo: o web teria que acertar o sinal, e "receita negativa" viraria um caso a validar.
  - Manter a rota `/transacoes/nova`: abrir o modal sobre Transações tiraria o usuário da tela onde estava.
  - Biblioteca de atalhos de teclado: são duas teclas, que um `keydown` resolve.

## O que já existe e será reaproveitado

- `modules/accounts` e `modules/categories` como modelo de módulo (`validate`, `findOwned…`, erros 400/404).
- `@repo/shared`: `toCents`, `formatBRL`, `today`, `isIsoDate`, `formatDate` (`shortDayMonth` para "21 nov"), `MAX_INITIAL_BALANCE` como referência do teto.
- Web: `Dialog`, `DialogHeader` (desktop "×", celular "Cancelar · título · ação"), `Button`, `Input`, `Select`, `Label`, `Field`, `PlusIcon`/`CloseIcon`, `Topbar`, `api.ts`.
- Domínios: `useAccounts` + `groupActiveAccounts` (contas ativas, na ordem da tela), `useCategories` + `buildCategoryTree` (categorias do tipo com as subcategorias), `ACCOUNTS_QUERY_KEY` e `CATEGORIES_QUERY_KEY`.
- Testes de interação com jsdom (setup que simula `showModal`/`close`), como na T09 e na T13.

## Mudanças por camada

### Banco

Nenhuma. Sem migration nem mudança em `schema.prisma`.

### Shared (`@repo/shared`)

- **`dates.ts`:** novo `addDays(date, offset)` ("Ontem" é `addDays(today(), -1)`), no mesmo estilo de `addMonths`, sem fuso; com teste no `dates.spec.ts`.

`transactions.ts`, exportado no `index.ts`:

- `TRANSACTION_TYPES = ['EXPENSE', 'INCOME', 'TRANSFER']` (igual ao enum do banco) e `ENTRY_TYPES = ['EXPENSE', 'INCOME']` (os que esta feature lança; a T18 usa o terceiro).
- `MAX_TRANSACTION_AMOUNT = 1_000_000_000` (R$ 10.000.000,00, RN03) e `TRANSACTION_DESCRIPTION_MAX_LENGTH = 80`.
- `TRANSACTION_MESSAGES`: valor obrigatório ou zero, valor acima do teto, valor inválido, descrição longa, data inválida, conta obrigatória, conta arquivada, conta não encontrada, categoria obrigatória, categoria do tipo errado (despesa/receita), categoria não encontrada.

### API

Módulo `modules/transactions`, montado no `server.ts` depois do `currentUser`, junto de `categoriesRouter`.

| Método | Rota            | Corpo                                                         | Resposta         |
| ------ | --------------- | ------------------------------------------------------------- | ---------------- |
| POST   | `/transactions` | `{ type, amount, date, description?, accountId, categoryId }` | 201, a transação |

```
Corpo:     type: 'EXPENSE' | 'INCOME'   amount: centavos inteiros, 1 a 1.000.000.000
           date: 'YYYY-MM-DD'           description: texto, até 80 (opcional)
           accountId, categoryId: uuid

Resposta:  { id, type, amount,          // amount com sinal, como no banco
             date, description, accountId, categoryId }
```

- **`transactions.schema.ts`:** `createTransactionSchema` com `z.enum(ENTRY_TYPES)`, `amount` inteiro positivo até o teto, `date` com `refine(isIsoDate)`, `description` com `trim` (vazia vira `undefined`), `accountId` e `categoryId` com `z.uuid(<não encontrada>)`. Campos extras são descartados pelo `validate`.
- **`transactions.service.ts`:** `createTransaction(userId, input)`:
  1. busca a conta com `{ id, userId }`: não achou → 404; `archivedAt` preenchido → 400 "conta arquivada";
  2. busca a categoria com `{ id, userId }` e o pai: não achou → 404; tipo diferente → 400 com a mensagem do tipo;
  3. grava com `amount` assinado, `date` por `toDbDate` e a descrição (ou o nome da categoria);
  4. devolve com `fromDbDate`.
- **`transactions.controller.ts` e `transactions.routes.ts`:** como `accounts`.
- **Erros:** `ValidationError` 400 e `NotFoundError` 404. Sem classe nova.

### Web

- **Moldura:**
  - `shared/components/layout/NewTransactionContext.tsx`: `NewTransactionProvider` e `useNewTransaction()` (`isOpen`, `open`, `close`), sem nada de domínio.
  - `TabBar`: o "+" vira `<button>` que chama `open()` (o rótulo "Nova transação" continua). `NEW_TRANSACTION_HREF` sai de `navigation.ts`.
  - `app/(app)/layout.tsx`: `NewTransactionProvider` envolvendo o `AppShell` e o `NewTransactionHost`.
  - **Remove** `app/(app)/transacoes/nova/page.tsx` (a URL passa a cair na 404).
- **Topbars:** `app/(app)/page.tsx` e `app/(app)/transacoes/page.tsx` passam `actions={<NewTransactionButton />}` (primário, ícone "+", "Nova transação", só no desktop: no celular o "+" da tab bar já faz isso).
- **`shared/hooks/`:** `useMediaQuery.ts` (`useSyncExternalStore` sobre `matchMedia`) e `useKeyboardShortcut.ts` (com a regra de "fora de campo e sem modal aberto").
- **`domains/transactions/`:**
  - `services/transactions.ts`: tipos e `createTransaction(payload)`.
  - `hooks/useCreateTransaction.ts`: mutação que invalida `['accounts']`, `['categories']` e `['transactions']`.
  - `schemas/transaction-form.schema.ts`: valor (texto → `toCents`, maior que zero, até o teto), descrição, data, conta e categoria, com as mensagens de `@repo/shared`; `toTransactionFormErrors`.
  - `utils/keypad.ts`: dígitos de centavos ↔ texto ("76000" ↔ "760,00"), `⌫` e `00`, limite de 9 dígitos (o teto).
  - `utils/quick-dates.ts`: "Hoje" e "Ontem" a partir de `today()`; rótulo do celular ("Hoje, 1 dez", "Ontem, 30 nov", "21 nov").
  - `utils/default-account.ts`: a conta sugerida (última usada, senão a primeira ativa) e a leitura/escrita no `localStorage`.
  - `utils/category-options.ts`: categorias do tipo para os chips, as subcategorias da escolhida e o rótulo "Pai › Sub".
  - `hooks/useNewTransactionForm.ts`: estado, troca de tipo limpando a categoria, "Criar outra" (mantém tipo, conta e data; limpa o resto), envio e erros.
  - `components/NewTransactionHost.tsx`: o `Dialog`, o atalho `N`, a escolha desktop/celular e o carregamento de contas e categorias (carregando · sem contas · sem categorias · erro).
  - `components/NewTransactionForm.tsx` (desktop): seletor de tipo, valor grande com "−R$"/"+R$", descrição, data (Hoje · Ontem · calendário com `<input type="date">`), conta, chips de categoria e a fileira de subcategorias, rodapé com "Criar outra depois de salvar", Cancelar e Salvar `⌘↵`.
  - `components/MobileNewTransactionForm.tsx` (celular): cabeçalho "Cancelar · Nova despesa · Salvar", seletor de tipo, valor, campo de descrição, linhas Categoria/Conta/Data e o teclado; os passos de escolha.
  - `components/TypeToggle.tsx` e `components/CategoryChips.tsx`: peças usadas pelos dois layouts.
  - `components/NewTransactionButton.tsx`: o botão das topbars.
- **Artboards:** `NovaTransacao.dc.html` (sem Transferência, parcelamento, Repetir, Tags e "Sugerida pela regra") e `MobileNovaTransacao.dc.html` (sem a linha Parcelas). Os passos de escolha do celular não têm artboard e seguem as linhas de 52px do próprio artboard.
- **`/design`:** sem componente base novo; nada muda na vitrine.

## Arquivos

| Ação    | Arquivo                                                                   | Motivo                                                         |
| ------- | ------------------------------------------------------------------------- | -------------------------------------------------------------- |
| criar   | `packages/shared/src/transactions.ts` (+ `transactions.spec.ts`)          | Tipos, limites e mensagens iguais no web e na API              |
| alterar | `packages/shared/src/dates.ts` (+ `dates.spec.ts`)                        | `addDays` para o "Ontem"                                       |
| alterar | `packages/shared/src/index.ts`                                            | Exportar `transactions.ts`                                     |
| criar   | `apps/api/src/modules/transactions/transactions.schema.ts` (+ `.spec.ts`) | Validação do corpo                                             |
| criar   | `apps/api/src/modules/transactions/transactions.service.ts`               | Regras: dono, conta ativa, tipo da categoria, sinal, descrição |
| criar   | `apps/api/src/modules/transactions/transactions.controller.ts`            | Leitura da requisição e resposta                               |
| criar   | `apps/api/src/modules/transactions/transactions.routes.ts` (+ `.spec.ts`) | Rota e testes com banco                                        |
| alterar | `apps/api/src/server.ts`                                                  | Montar `transactionsRouter`                                    |
| criar   | `apps/web/src/shared/components/layout/NewTransactionContext.tsx`         | Abrir e fechar o modal de qualquer lugar da moldura            |
| alterar | `apps/web/src/shared/components/layout/TabBar.tsx` (+ `TabBar.spec.tsx`)  | "+" abre o modal em vez de navegar                             |
| alterar | `apps/web/src/shared/utils/navigation.ts`                                 | Remover `NEW_TRANSACTION_HREF`                                 |
| criar   | `apps/web/src/shared/hooks/useMediaQuery.ts` (+ `.spec.ts`)               | Escolher o layout desktop ou celular                           |
| criar   | `apps/web/src/shared/hooks/useKeyboardShortcut.ts` (+ `.spec.ts`)         | Atalho `N` com as exceções                                     |
| alterar | `apps/web/src/app/(app)/layout.tsx`                                       | Montar o provider e o `NewTransactionHost`                     |
| alterar | `apps/web/src/app/(app)/page.tsx` e `app/(app)/transacoes/page.tsx`       | Botão "Nova transação" na topbar                               |
| remover | `apps/web/src/app/(app)/transacoes/nova/page.tsx`                         | O formulário vira modal (Dúvida 3)                             |
| criar   | `apps/web/src/domains/transactions/**`                                    | Serviço, hook, schema, utils e componentes (lista acima)       |
| alterar | `CLAUDE.md`                                                               | Registrar `POST /transactions` e o modal na visão geral        |
| alterar | `.specs/guidelines/frontend.md`                                           | Registrar o contexto do modal, `useMediaQuery` e o atalho `N`  |

## Testes

**API** (`transactions.routes.spec.ts`, com banco `tino_test`, cada teste com o próprio usuário):

- Despesa grava negativo e receita positivo; a resposta devolve o valor com sinal e a data igual à enviada (CA06, CA10).
- Valor `0`, negativo, decimal e acima do teto; data inexistente (`2026-02-30`) e fora do formato: 400 com a mensagem de `TRANSACTION_MESSAGES` (CA04, CA13).
- Categoria de outro tipo: 400; subcategoria do tipo certo: aceita, e o `GET /categories` mostra o valor na subcategoria e no pai (CA13, CA20).
- Conta arquivada: 400 (CA11).
- Conta ou categoria de outro usuário e id malformado: 404, nada gravado (CA12).
- Descrição vazia grava o nome da categoria ("Pai › Sub" na subcategoria).
- Data futura não muda o `balance` do `GET /accounts`, mas entra no `monthTotal` se for do mês atual (CA14).

**Unidade:** `transactions.schema.spec.ts` (API), `transactions.spec.ts` (shared), `keypad.spec.ts`, `quick-dates.spec.ts` (Hoje/Ontem com `now` fixo, virada de mês e de fuso), `default-account.spec.ts`, `category-options.spec.ts`, `transaction-form.schema.spec.ts` (mesmas mensagens da API), `useKeyboardShortcut.spec.ts` (ignora campo editável, modificadores e modal aberto), `useMediaQuery.spec.ts`.

**Web, interação** (jsdom, `vi.mock` dos services de transações, contas e categorias):

- `NewTransactionForm.spec.tsx` (desktop): abre com Despesa e Hoje e foco no valor; valor vazio não envia e mostra erro; Receita só lista categorias de receita e trocar o tipo limpa a escolha; subcategoria aparece ao escolher a categoria e é enviada; `Ctrl+Enter` envia; "Criar outra" mantém tipo, conta e data e mostra o aviso; erro da API mantém o digitado (CA01, CA03 a CA07, CA09, CA16, CA20).
- `MobileNewTransactionForm.spec.tsx`: teclado monta o valor; passos de categoria (com subcategorias), conta e data trocam e voltam; Salvar do cabeçalho envia (CA02, CA10, CA20).
- `NewTransactionHost.spec.tsx`: `N` abre; com foco num campo não abre; sem contas ou sem categorias mostra a mensagem com o link (CA08, CA11, CA15).
- `TabBar.spec.tsx`: o "+" é botão e chama `open()`.

**Só manual, pelo dev:** CA17 (teclado, Esc e foco voltando a quem abriu), CA18 (fidelidade aos artboards) e a parte visual de CA01, CA02, CA06 e CA20 (saldos e totais atualizando nas telas). Ficam ⚠️ no `implementation.md` até a confirmação.

**CA19:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                          | Mitigação                                                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `N` disparar enquanto o usuário digita em algum campo                          | O atalho ignora qualquer campo editável e modificadores; teste cobre `input`, `textarea` e `select`           |
| `useMediaQuery` devolve um valor no servidor e outro no navegador (hidratação) | O modal só abre por ação do usuário, já no cliente; o valor do servidor é "desktop" e não chega a renderizar  |
| Data errada perto da meia-noite (UTC já virou o dia)                           | "Hoje" e "Ontem" vêm de `today()` em São Paulo; teste com `now` às 22h de 30/11                               |
| Conta guardada no `localStorage` foi arquivada ou excluída                     | A sugestão só usa o id se ele estiver entre as contas ativas; senão, cai na primeira                          |
| Remover `/transacoes/nova` quebra um link salvo                                | Aceito (Dúvida 3): é uma página vazia hoje, e a URL vira a 404 do app                                         |
| Descrição gerada ("Lazer › Shows") fica velha se a categoria for renomeada     | Aceito: a descrição é um texto do lançamento, como se o usuário tivesse digitado; a categoria continua ligada |

**Rollback:** sem migration. Reverter é remover o módulo `transactions` e a linha do `server.ts`, o domínio `transactions` no web, o contexto e os dois hooks de `shared`, e voltar o "+" a ser link com a página `/transacoes/nova`. As transações criadas ficam no banco e continuam válidas (é o mesmo formato do seed).

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa
- [x] Mudança de contrato de API — rota nova (`POST /transactions`); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
