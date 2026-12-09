# Plano — #16 Busca e filtros do extrato

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/16-busca-e-filtros-do-extrato`

## Abordagem

- **Sem migration.** As colunas que a busca e os filtros usam já existem (`description`, `note`, `amount`, `type`, `accountId`, `categoryId`, `transferId`) e o índice `[userId, date]` continua sendo o ponto de partida de toda consulta, porque o período é sempre obrigatório.
- **As mesmas duas rotas da T15, com filtros opcionais na query.** `GET /transactions` e `GET /transactions/summary` ganham `q`, `accounts`, `categories`, `types`, `min` e `max`. Sem eles, a resposta é igual à de hoje (mudança aditiva de contrato).
- **Um único montador de `where` para lista e resumo.** `buildStatementWhere(userId, filters)` (arquivo novo `transactions.filters.ts`) devolve o `where` do Prisma. Lista e resumo usam o mesmo, então nunca divergem (RN04):

  ```
  query ──► statementFiltersSchema (zod) ──► buildStatementWhere ─┬─► findMany  (lista, 50 por vez)
                                                                  └─► groupBy   (resumo e total do dia)
  ```

  O `where` já inclui a regra da T15 de considerar a transferência só pela ponta de saída. Com isso, o resumo passa a contar as transferências pelo próprio `groupBy` (grupo `TRANSFER`), sem o `count` à parte.

- **Cada filtro vira um pedaço do `where`, e os pedaços se combinam com `AND` (RN02):**
  - **Tipo:** `type in types`. Se os três tipos estiverem marcados, é o mesmo que nenhum: o web nem manda o filtro.
  - **Faixa de valor, sem sinal (RN07):** o banco guarda despesa como negativa. Por isso a faixa vira duas: `amount entre min e max` **ou** `amount entre −max e −min`. A ponta de saída da transferência também é negativa e cai na mesma regra.
  - **Categoria (RN06):** antes da consulta principal, o service busca as categorias do usuário com `id in categories` **ou** `parentId in categories`. A lista resultante (pais e filhos) vira `categoryId in [...]`. Como a transferência não tem categoria, ela sai sozinha (Dúvida 7).
  - **Conta e transferência (RN05):** a linha da transferência é a ponta de saída, cuja conta é a de origem. Para ela entrar também quando o filtro é a conta de **destino**, o service busca antes os `transferId` do período que têm alguma ponta numa das contas, e o pedaço do `where` fica `accountId in accounts` **ou** `transferId in [...]`.
  - **Ids que não são do usuário (RN01, CA11):** as consultas prévias de conta e categoria já filtram por `userId`. Id de outro usuário (ou inexistente) some ali. Se não sobrar nenhum id, o filtro é descartado e a tela abre como se ele não estivesse na URL (Dúvida 10). Nada de outro usuário entra na consulta.
- **Busca (Dúvida 1, RN10).** O termo pode achar a transação por texto **ou** por valor:
  - **Texto, sem diferenciar maiúscula nem acento:** o `contains` do Prisma com `mode: 'insensitive'` ignora maiúscula mas não acento ("cafe" não acharia "Café"). Por isso a parte de texto é uma consulta SQL crua (`prisma.$queryRaw`, com parâmetros, nunca concatenando o termo), restrita ao usuário e ao período. Ela devolve os ids que batem em descrição, nota, nome da categoria ou nome da categoria-pai, e esses ids entram no `where` como `id in [...]`. Para tirar o acento, o SQL usa `translate(lower(coluna), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`; o termo passa pela mesma normalização no JS. Os curingas do `LIKE` (`%`, `_`, `\`) digitados pelo usuário são escapados.
  - **Valor, até a casa digitada:** `amountSearchRange(text)` (`@repo/shared`) diz se o termo é dinheiro e devolve a faixa em centavos:

    | Digitado  | Faixa           | Por quê                              |
    | --------- | --------------- | ------------------------------------ |
    | `66`      | 6600 – 6699     | faltam as duas casas de centavos     |
    | `66,6`    | 6660 – 6669     | falta uma casa                       |
    | `66,60`   | 6660 – 6660     | valor exato                          |
    | `1.234`   | 123400 – 123499 | ponto de milhar, como no `toCents`   |
    | `mercado` | —               | não é dinheiro: só a busca por texto |

    Ela reaproveita o `toCents` para ler o número e só conta quantas casas decimais foram digitadas. A faixa entra pela mesma regra sem sinal da faixa de valor.

  - O pedaço do `where` fica `id in [ids do texto]` **ou** `valor na faixa`.
  - **Alternativa descartada:** a extensão `unaccent` do Postgres. Ela é mais completa (cobre qualquer acento), mas exige migration (`CREATE EXTENSION`) e cuidado com o histórico de migrations do Prisma. Para os nomes em pt-BR, o `translate` cobre tudo, sem migration.

- **No web, a URL é a fonte da verdade dos filtros (Dúvida 8).** Hoje o período vive num `useState`. Ele sai, e a tela passa a ler os filtros de `useSearchParams()`:

  ```
  /transacoes?busca=mercado&conta=<id>,<id>&tipo=despesa&min=50&max=200&de=2026-11-01&ate=2026-11-30
        │
        ▼ parseStatementFilters (util puro: o que for inválido é ignorado, Dúvida 10)
   StatementFilters ──► useTransactionList(filters) / useTransactionsSummary(filters)
        ▲
        └── applyFilters(next) ──► serializeStatementFilters ──► router.push('/transacoes?…')
  ```

  - **Parâmetros em pt-BR** (`busca`, `de`, `ate`, `conta`, `categoria`, `tipo`, `min`, `max`), com várias opções separadas por vírgula e o tipo como `receita`, `despesa` e `transferencia`. Os valores vão em reais (`min=50`, `min=50.5`), lidos pelo `toCents`. O mês atual e os filtros vazios não aparecem na URL, que fica limpa em `/transacoes`.
  - **Período fora da URL = mês atual** (RN03), calculado uma vez por montagem da tela, como hoje. Um mês inteiro vai como `de`/`ate` do mês, e o chip mostra "Novembro 2026".
  - **Chips, modal e "×" usam `router.push`** e criam uma entrada no histórico (voltar desfaz o filtro, CA10). **A busca usa `router.replace`**, para cada pausa na digitação não virar uma entrada no histórico. Todos com `scroll: false`.
  - **O filtro está na chave das consultas** (`[...TRANSACTIONS_QUERY_KEY, 'list', filters]`). Trocar um filtro troca a chave, e o `useInfiniteQuery` recomeça da primeira página (CA13). Lançar uma transação continua invalidando o prefixo `['transactions']`.
  - **`placeholderData: keepPreviousData`** nas duas consultas: enquanto a nova resposta não chega, a tela mantém o resultado anterior em vez de voltar ao "Carregando transações…" a cada letra. A região da lista ganha `aria-busy` nesse intervalo. O "Carregando…" fica só para a primeira carga.
  - **`useSearchParams` pede um `<Suspense>`** acima dele. Sem isso, o `next build` falha com "Missing Suspense boundary with useSearchParams" (docs do Next 16 em `node_modules/next/dist/docs`). A `page.tsx` envolve o `TransactionsScreen`, com o mesmo "Carregando transações…" como fallback.
  - **O web não confere ids antes de mandar.** Quem descarta id de outro usuário é a API (acima). O web só deixa de fora o que está malformado (não é uuid, data inválida…). Os chips mostram só as contas e categorias que existem em `useAccounts`/`useCategories`.

- **Modal "Filtros" (Dúvida 9).** É o `Dialog` com o `DialogHeader` do Nova transação: no desktop, título e "×" e rodapé com "Limpar", "Cancelar" e "Aplicar"; no celular, tela cheia com "Cancelar · Filtros · Aplicar". Tem cinco seções (Período, Conta, Categoria, Tipo e Valor) e guarda um **rascunho**: as escolhas só valem em "Aplicar", e "Cancelar" ou Esc descarta. Clicar num chip abre o modal já na seção dele (rola até ela e põe o foco no primeiro controle). O botão "Filtros" do celular abre na primeira seção.
  - **Período:** "Mês" (‹ Dezembro 2026 ›) ou "Personalizado" (dois campos de data). Intervalo invertido mostra o erro e não aplica.
  - **Conta:** caixas de seleção, ativas na ordem da tela de Contas e um grupo "Arquivadas" ao fim (RN08).
  - **Categoria:** grupos "Despesas" e "Receitas", cada categoria com as subcategorias recuadas embaixo. Marcar a categoria marca e desabilita as subcategorias, que já estão incluídas (RN06). A URL leva só o id da categoria.
  - **Tipo:** Receita, Despesa e Transferência.
  - **Valor:** "De" e "Até" em reais, os dois opcionais. Mínimo maior que o máximo mostra o erro e não aplica.
- **Barra de filtros:** a faixa da T15 vira busca + chips, como no artboard. Chip a adicionar: tracejado, "+ Conta". Chip aplicado: fundo `surface-active` (o do período), "Conta: Nubank ×" ou "Conta: 2 contas ×". O texto abre o modal, e o "×" é um botão próprio, com `aria-label="Remover filtro de conta"`. "Limpar filtros" aparece no fim dos chips quando há filtro aplicado (Dúvida 11). No celular, os chips rolam na horizontal, sem "+ Valor" (como no artboard; o valor fica no modal), e o botão "Filtros" (44px, ícone) entra na topbar.
- **Dois estados vazios:** sem resultado num mês inteiro, sem busca e sem outros filtros, continua o vazio da T15 ("Nenhuma transação em novembro." com "Nova transação"). Nos outros casos, "Nenhuma transação encontrada." com "Limpar filtros" (CA12).

## O que já existe e será reaproveitado

- API: `modules/transactions` (rotas, controller, service, `periodSchema`), `validate` com `query`, `pageQuery`/`toPage`, `categoryLabel`, `startTestServer` e os specs da T15 como modelo de cenário.
- `@repo/shared`: `toCents`, `formatBRL`, `formatDate`, `monthPeriod`, `addMonths`, `today`, `isIsoDate`, `TRANSACTION_TYPES`, `TRANSACTION_MESSAGES`.
- Web: `Dialog`, `DialogHeader`, `Button`, `Input`, `Label`, `useMediaQuery`, `useAccounts`, `useCategories`, `activeAccountsInOrder` (ordem das contas), `periodLabel`, `PeriodChip`, `TransactionsEmptyState`, `TRANSACTIONS_QUERY_KEY`, `fixtures.ts` e o setup jsdom.

## Mudanças por camada

### Banco

Nenhuma. Sem migration nem mudança em `schema.prisma`.

### Shared (`@repo/shared`)

- **`money.ts`:** `amountSearchRange(text): { min: number; max: number } | null`, com a tabela da Abordagem. Valor sem sinal: "−66" dá a mesma faixa de "66".
- **`transactions.ts`:**
  - `TRANSACTION_SEARCH_MAX_LENGTH = 80`, o mesmo limite da descrição.
  - `TRANSACTION_MESSAGES.amountRangeInvalid`: "O valor mínimo deve ser menor que o máximo."
  - `TRANSACTION_MESSAGES.periodOrderInvalid`: "A data inicial deve ser anterior à final."
  - `TRANSACTION_MESSAGES.filtersInvalid`: "Informe filtros válidos." (400 da API para lista malformada).

### API

- **`transactions.schema.ts`:** `statementFiltersSchema` = o período atual + os opcionais:
  - `q`: texto com `trim`, até 80 caracteres; vazio vira ausente.
  - `accounts` e `categories`: texto separado por vírgula, que vira lista de uuid.
  - `types`: lista de `TRANSACTION_TYPES`.
  - `min` e `max`: centavos inteiros ≥ 0, com `min ≤ max`.

  Qualquer um malformado é `ValidationError` (400): a API é estrita, e quem tolera lixo na URL é o web (Dúvida 10). `listTransactionsSchema` passa a ser esse schema + `offset`, e o resumo usa o mesmo sem `offset`.

- **`transactions.filters.ts` (novo):** `buildStatementWhere(userId, filters)`, que monta cada pedaço da Abordagem e faz as consultas prévias (categorias, transferências da conta, ids da busca). Fica separado porque o service já tem criação, lista e resumo (o `backend.md` manda dividir por responsabilidade no mesmo módulo).
- **`transactions.service.ts`:** `listTransactions` e `summarizeTransactions` recebem os filtros e usam o `where` montado. O resumo tira o `count` à parte e conta as transferências pelo grupo `TRANSFER` do `groupBy`.
- **`transactions.routes.ts`/`controller.ts`:** trocam o schema da query e os tipos de entrada. Os caminhos não mudam.

### Web

- **`app/(app)/transacoes/page.tsx`:** `<Suspense fallback={…}>` em volta do `TransactionsScreen`.
- **`domains/transactions/utils/statement-filters.ts` (novo):**
  - o tipo `StatementFilters`: `period`, `search`, `accountIds`, `categoryIds`, `types`, `minAmount`, `maxAmount`;
  - `parseStatementFilters(params, today)`, que ignora parâmetro a parâmetro o que for inválido;
  - `serializeStatementFilters(filters, today)`, que omite o default;
  - `hasActiveFilters` e `isMonthOnly`, para decidir o vazio e o "Limpar filtros";
  - `toStatementQuery(filters)`, os nomes em inglês da API.
- **`utils/filter-labels.ts` (novo):** os textos dos chips ("Conta: Nubank", "Conta: 2 contas", "Tipo: Despesa, Receita", "Valor: R$ 50 – R$ 200", "Valor: a partir de R$ 50", "Valor: até R$ 200") e do período personalizado ("01/11 – 15/11/2026").
- **`hooks/useStatementFilters.ts` (novo):** lê `useSearchParams`, devolve `filters` e `apply(next)`, `remove(key)`, `clear()` e `setSearch(text)` (este com `replace`).
- **`shared/hooks/useDebouncedValue.ts` (novo):** a espera de 300 ms depois da última tecla (Dúvida 12). É genérico, por isso vai para `shared`.
- **`services/transactions.ts`:** `listTransactions(filters, offset)` e `getTransactionsSummary(filters)` mandam `toStatementQuery(filters)`.
- **`hooks/useTransactionList.ts`/`useTransactionsSummary.ts`:** recebem `filters` e usam `keepPreviousData`.
- **`schemas/statement-filters.schema.ts` (novo):** a validação do rascunho do modal (faixa de valor com `toCents` e `min ≤ max`, intervalo com `de ≤ ate`), com as mensagens de `@repo/shared`.
- **Componentes:**
  - `StatementToolbar.tsx` (novo): busca, chips e "Limpar filtros".
  - `SearchField.tsx` (novo): `type="search"`, rótulo só para leitor de tela "Buscar transações", lupa, placeholder por largura. Guarda o texto digitado e acompanha a URL quando ela muda por fora (voltar, "Limpar filtros").
  - `FilterChip.tsx` (novo): as variantes "adicionar" e "aplicado".
  - `PeriodChip.tsx` (alterar): vira botão que abre o modal na seção Período, com "×" fora do mês atual.
  - `FiltersDialog.tsx` (novo): o modal, o rascunho e o rodapé.
  - `filters/PeriodSection.tsx`, `AccountSection.tsx`, `CategorySection.tsx`, `TypeSection.tsx` e `AmountSection.tsx` (novos): as seções.
  - `FiltersButton.tsx` (novo): o botão da topbar do celular.
  - `TransactionsEmptyState.tsx` (alterar): ganha a variante "com filtros".
  - `TransactionsScreen.tsx` (alterar): troca o `useState` do período pelo `useStatementFilters` e monta a barra e o modal.
- **`shared/components/icons.tsx`:** `SearchIcon` (lupa) e `FilterIcon` (três linhas), com os `path` dos artboards.

## Arquivos

| Ação    | Arquivo                                                                                                                          | Motivo                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| alterar | `packages/shared/src/money.ts` · `money.spec.ts`                                                                                 | `amountSearchRange`                                |
| alterar | `packages/shared/src/transactions.ts`                                                                                            | limite da busca e mensagens                        |
| alterar | `apps/api/src/modules/transactions/transactions.schema.ts` · `.spec.ts`                                                          | `statementFiltersSchema`                           |
| criar   | `apps/api/src/modules/transactions/transactions.filters.ts`                                                                      | `buildStatementWhere`                              |
| alterar | `apps/api/src/modules/transactions/transactions.service.ts`                                                                      | lista e resumo com filtros                         |
| alterar | `apps/api/src/modules/transactions/transactions.controller.ts` · `.routes.ts`                                                    | schema e tipos da query                            |
| criar   | `apps/api/src/modules/transactions/transactions.filters.routes.spec.ts`                                                          | cenários de busca e filtros                        |
| alterar | `apps/web/src/app/(app)/transacoes/page.tsx`                                                                                     | `Suspense`                                         |
| criar   | `apps/web/src/domains/transactions/utils/statement-filters.ts` · `.spec.ts`                                                      | URL ⇄ filtros                                      |
| criar   | `apps/web/src/domains/transactions/utils/filter-labels.ts` · `.spec.ts`                                                          | textos dos chips                                   |
| criar   | `apps/web/src/domains/transactions/hooks/useStatementFilters.ts`                                                                 | filtros da URL                                     |
| criar   | `apps/web/src/shared/hooks/useDebouncedValue.ts` · `.spec.ts`                                                                    | espera da busca                                    |
| criar   | `apps/web/src/domains/transactions/schemas/statement-filters.schema.ts` · `.spec.ts`                                             | validação do modal                                 |
| alterar | `apps/web/src/domains/transactions/services/transactions.ts`                                                                     | filtros nas chamadas                               |
| alterar | `apps/web/src/domains/transactions/hooks/useTransactionList.ts` · `useTransactionsSummary.ts`                                    | filtros na chave, `keepPreviousData`               |
| criar   | `apps/web/src/domains/transactions/components/StatementToolbar.tsx` · `SearchField.tsx` · `FilterChip.tsx` · `FiltersButton.tsx` | barra de filtros                                   |
| criar   | `apps/web/src/domains/transactions/components/FiltersDialog.tsx` · `.spec.tsx` e `filters/*Section.tsx`                          | modal                                              |
| alterar | `apps/web/src/domains/transactions/components/PeriodChip.tsx`                                                                    | chip clicável com "×"                              |
| alterar | `apps/web/src/domains/transactions/components/TransactionsEmptyState.tsx`                                                        | vazio com filtros                                  |
| alterar | `apps/web/src/domains/transactions/components/TransactionsScreen.tsx` · `.spec.tsx`                                              | filtros da URL, barra e modal                      |
| alterar | `apps/web/src/shared/components/icons.tsx`                                                                                       | `SearchIcon`, `FilterIcon`                         |
| alterar | `CLAUDE.md` · `.specs/guidelines/frontend.md`                                                                                    | estado na URL e `Suspense` (aprendizado duradouro) |

## Testes

- **`money.spec.ts`:** a tabela do `amountSearchRange` ("66", "66,", "66,6", "66,60", "68.6", "1.234", "R$ 66", "−66", "mercado", "", "66,601") (CA02).
- **`transactions.schema.spec.ts`:** listas separadas por vírgula, uuid malformado, tipo desconhecido, `min > max`, `q` vazio e longo (CA07, CA11).
- **`transactions.filters.routes.spec.ts`** (banco real, dois usuários):
  - busca por trecho, maiúscula e acento ("cafe" acha "Café") em descrição, nota, categoria e categoria-pai; "%" literal (CA01);
  - busca por valor na precisão digitada, despesa e receita (CA02);
  - período personalizado (CA03);
  - conta, com transferência pela origem e pelo destino (CA04);
  - categoria-pai incluindo a subcategoria, só a subcategoria, e a transferência fora (CA05);
  - tipos (CA06); faixa de valor com limites inclusos (CA07); combinação de filtros com busca (CA08);
  - resumo e total do dia batendo com a lista filtrada (RN04);
  - "Carregar mais" com filtro (CA13);
  - id de conta ou categoria de outro usuário sem trazer nada dele, nem na lista nem no resumo (CA11, CA15);
  - query malformada → 400.
- **`statement-filters.spec.ts`:** ida e volta URL ⇄ filtros; mês atual com URL limpa; parâmetros inválidos ignorados um a um (CA10, CA11).
- **`filter-labels.spec.ts`:** textos dos chips e do período personalizado.
- **`statement-filters.schema.spec.ts`:** faixa e intervalo inválidos com as mensagens (CA07).
- **`useDebouncedValue.spec.ts`:** só entrega o último valor depois da espera.
- **`FiltersDialog.spec.tsx`** (jsdom): o chip abre a seção certa; "Aplicar" chama `apply` com o rascunho; "Cancelar" descarta; categoria marcada desabilita as subcategorias; erro de faixa não aplica (CA04–CA07, CA09).
- **`TransactionsScreen.spec.tsx`** (jsdom, com `next/navigation` mockado):
  - a URL vira os filtros das consultas;
  - o "×" e o "Limpar filtros" mudam a URL;
  - a busca chama `replace` depois da espera;
  - os dois estados vazios;
  - no celular, o botão "Filtros" e os chips sem "+ Valor" (CA09, CA10, CA12, CA14).
- **Só manual:** voltar/avançar no navegador e o link em outra aba (CA10), o teclado e o foco no modal (CA16) e a comparação com os artboards (CA17).

## Riscos e rollback

| Risco                                                           | Mitigação                                                                                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| SQL cru da busca com injeção ou curinga do usuário              | `$queryRaw` com template (parâmetros, nunca concatenação) e escape de `%`, `_`, `\`; teste com "%" literal                                 |
| Busca num período longo devolve muitos ids para o `id in [...]` | O período é obrigatório e a consulta crua já filtra usuário e período pelo índice `[userId, date]`; o histórico de uma pessoa cabe folgado |
| `translate` não cobre um acento raro                            | Cobre o português; trocar por `unaccent` depois é mudança local, numa função só                                                            |
| `useSearchParams` sem `Suspense` quebra o `next build`          | `Suspense` na `page.tsx`; o `pnpm build` entra na verificação da última tarefa                                                             |
| Busca rodando a cada letra                                      | Espera de 300 ms e `keepPreviousData`                                                                                                      |
| Lista e resumo divergirem                                       | Um único `buildStatementWhere`, com teste comparando os dois                                                                               |

**Rollback:** sem migration. A mudança de contrato é aditiva (parâmetros opcionais), então reverter os commits da branch volta ao comportamento da T15, sem quebrar cliente.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`: não precisa
- [ ] Nova dependência: não precisa
- [x] Mudança de contrato de API: parâmetros opcionais novos em `GET /transactions` e `GET /transactions/summary` (aditiva)
- [ ] Mudança em autenticação ou sessão: não precisa

## Divergências do design previstas

- **"×" no chip do mês atual:** o artboard mostra "Novembro 2026 ×". Aqui, o "×" volta ao mês atual (Dúvida 2), então no próprio mês atual ele não aparece, porque não teria o que fazer.
- **Modal "Filtros" no desktop:** não há artboard. Segue o Nova transação (`Dialog`, `DialogHeader` e o rodapé com fundo `surface`).
- **Chip aplicado e "Limpar filtros":** não há artboard. Usam o estilo do chip de período e o `Button` secundário.
