# Implementação — #15 Extrato agrupado por dia

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-06 · **Branch:** `feat/15-extrato-agrupado-por-dia`
- **Feito:** T01 a T10. `GET /transactions` (paginado) e `GET /transactions/summary`, a página Transações no desktop (tabela) e no celular (lista), com resumo, estados e "Carregar mais". Testes, lint, formatação, tipos e build passam.
- **Falta:** só a verificação manual do dev no navegador: CA14 e a parte visual de CA01, CA04, CA07, CA10 e CA12 (ver "Como testar"). Não há trabalho de código pendente.
- **Próximo passo:** o dev segue o roteiro de "Como testar" e marca os ⚠️.

## O que foi implementado

### Banco

Nada. Sem migration.

### API

- **`validate`** aceita `query`: inválida responde 400 com a mensagem do campo. O valor convertido entra em `req.query` por `Object.defineProperty`, porque no Express 5 `req.query` é só getter.
- **`shared/pagination/pagination.ts`** (helper único): `offsetSchema` (texto → inteiro ≥ 0, padrão 0, mensagem própria), `pageQuery(offset, size)` (`skip` e `take: size + 1`) e `toPage` (`{ items, nextOffset }`).
- **`transactions.schema.ts`:** `periodSchema` (`from`/`to` em `YYYY-MM-DD`, `from <= to`) e `listTransactionsSchema` (período + `offset`).
- **`GET /transactions?from&to&offset`:**
  - lista o período em `date desc, createdAt desc, id desc`, 50 por página;
  - a transferência entra só pela ponta de saída, e uma segunda consulta traz a conta de destino pelo `transferId`;
  - cada linha traz `category: { label, color }` ("Pai › Sub" na subcategoria), `account` e `toAccount`.
- **`GET /transactions/summary?from&to`:** `groupBy` por `date` e `type` mais a contagem das transferências de saída. Devolve `income`, `expense`, as contagens e `days: [{ date, total }]`, com `total: null` no dia só de transferências.
- **`categoryLabel`** virou função do módulo; o `createTransaction` usa a mesma para a descrição padrão.
- **`@repo/shared`:** formato `monthYear` em `formatDate`, `TRANSACTION_MESSAGES.periodInvalid` e `TRANSACTIONS_PAGE_SIZE = 50`.

### Web

- **`services/transactions.ts`:** tipos `TransactionListItem`, `TransactionPage`, `TransactionsSummary`; `listTransactions(period, offset)` e `getTransactionsSummary(period)`.
- **Hooks:** `useTransactionList` (`useInfiniteQuery`, chave `['transactions', 'list', period]`) e `useTransactionsSummary` (`['transactions', 'summary', period]`), os dois sob o prefixo que o `useCreateTransaction` já invalida.
- **Utils:**
  - `statement-days.ts` junta as linhas por dia com o total do resumo;
  - `transaction-display.ts` dá o valor e o tom, a categoria, a conta ("Origem → Destino"), o total do dia ("—") e as contagens no singular/plural;
  - `period-label.ts` dá "Dezembro 2026" e "Dez 2026".
- **Componentes:** `TransactionsScreen` (estados e escolha desktop/celular por `useMediaQuery`), `PeriodChip`, `TransactionsSummary`, `TransactionTable`, `TransactionList` e `TransactionsEmptyState`.
- **`app/(app)/transacoes/page.tsx`** monta a `TransactionsScreen`, que tem a própria topbar.

## Decisões

| Data       | Decisão                                                                                                                                           | Por quê                                                                                                                                         | Quem decidiu        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 2026-12-06 | Testes das rotas `GET` num arquivo próprio (`transactions.statement.routes.spec.ts`)                                                              | O `afterAll` do bloco do `POST` desconecta o Prisma; separar evita depender da ordem dos blocos e deixa cada arquivo com o próprio setup        | agente              |
| 2026-12-06 | Mensagem do `offset` inválido fica no helper de paginação (`PAGINATION_MESSAGES`)                                                                 | O plano previa reusar `periodInvalid`, mas "Informe um período válido." para um `offset` errado confundiria                                     | agente              |
| 2026-12-06 | A maiúscula da etiqueta do período ("Dezembro 2026") vem do `periodLabel`, não do CSS                                                             | O texto certo fica no DOM para leitor de tela e testes; o plano previa `capitalize`                                                             | agente              |
| 2026-12-06 | Falha só no "Carregar mais" mostra o aviso ao lado do botão, sem trocar a tela pelo erro                                                          | As páginas já carregadas continuam válidas (`isFetchNextPageError`)                                                                             | plano (dev aprovou) |
| 2026-12-06 | "N transações" soma receitas, despesas e transferências                                                                                           | Como no artboard: 47 = 2 + 44 + 1                                                                                                               | plano (dev aprovou) |
| 2026-12-06 | Saídas do resumo sempre em vermelho (`alert`); Resultado em azul (`surplus`, `#2E62B0`) quando positivo, vermelho quando negativo e tinta no zero | Saídas é sempre dinheiro saindo; o Resultado é o que alterna e diz se o mês fechou "no azul" ou "no vermelho". Azul novo com 5,33:1 sobre Papel | dev                 |
| 2026-12-08 | Revertida a decisão acima: Saídas e Resultado voltam à tinta, como no artboard, e o token `surplus` saiu do tema                                  | Vale o design original                                                                                                                          | dev                 |

## Tentado e descartado

- Escrever arquivos por heredoc no shell — o verificador de segurança do Claude Code barrou dois comandos (só edições, nenhuma remoção) por não conseguir ler o `${…}` dentro do heredoc. Os arquivos foram escritos com as ferramentas de edição.

## Pegadinhas

- **Dias da semana dos artboards não são os de 2026:** o artboard mostra "Sábado, 22 nov", mas 22/11/2026 é domingo. Os testes usam o calendário real.
- **`req.query` no Express 5** não aceita atribuição; sem o `Object.defineProperty`, o controller receberia o texto cru (`offset: '50'`).
- **Botão "Nova transação" da topbar** está no DOM também no celular (só escondido por CSS); no teste do estado vazio, busque o botão dentro do bloco do vazio.
- **Contagem de transferências** conta as pontas de saída (`amount < 0`), não `count / 2`: um dado com só uma ponta não vira meia transferência.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
|      |                      |      |            |                          |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                          |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️ não verificado | Rota: ordem por dia e por criação, período e datas futuras (`transactions.statement.routes.spec.ts`); tela: cabeçalhos em ordem (`TransactionsScreen.spec.tsx`); falta o navegador |
| CA02 | ✅                | Cabeçalho "Domingo, 22 nov" com total e "—" no dia só de transferência (`TransactionsScreen.spec.tsx`, `transaction-display.spec.ts`); total por dia na rota                       |
| CA03 | ✅                | Resumo do período inteiro além da primeira página (rota); valores e contagens na tela; 34px por `type-figure text-[34px]`                                                          |
| CA04 | ⚠️ não verificado | Sinais e tons em `transaction-display.spec.ts` e `TransactionsScreen.spec.tsx`; falta conferir a fonte Plex Mono no navegador                                                      |
| CA05 | ✅                | Transferência numa linha, fora de Entradas, Saídas e do total do dia (rota e tela)                                                                                                 |
| CA06 | ✅                | Rota: 50 + 1 com `nextOffset`; tela: "Carregar mais" junta no dia certo e some; falha avisa sem perder a lista                                                                     |
| CA07 | ⚠️ não verificado | Teste do celular (resumo arredondado sem "R$", lista com "Categoria · Conta", sem link); falta o navegador                                                                         |
| CA08 | ✅                | "Lazer › Shows" na rota e na tela                                                                                                                                                  |
| CA09 | ✅                | Nota embaixo da descrição (rota e tela)                                                                                                                                            |
| CA10 | ⚠️ não verificado | Invalidar `['transactions']` refaz lista e resumo (`TransactionsScreen.spec.tsx`); a mutação já invalidava (T14); falta lançar pelo modal no navegador                             |
| CA11 | ✅                | Outro usuário não aparece na lista nem no resumo (rota)                                                                                                                            |
| CA12 | ⚠️ não verificado | Vazio com botão que abre o modal, também no celular (tela); falta o navegador                                                                                                      |
| CA13 | ✅                | Erro com "Tentar de novo" refazendo as duas consultas (tela)                                                                                                                       |
| CA14 | ⚠️ não verificado | Manual (dev)                                                                                                                                                                       |
| CA15 | ✅                | Ver "Validações"                                                                                                                                                                   |

## Validações

| Data       | Comando             | Resultado                                            |
| ---------- | ------------------- | ---------------------------------------------------- |
| 2026-12-06 | `pnpm lint`         | ok, sem avisos                                       |
| 2026-12-06 | `pnpm format:check` | ok                                                   |
| 2026-12-06 | `pnpm typecheck`    | ok (web, api, database)                              |
| 2026-12-06 | `pnpm test`         | ok: shared 318, web 334, database 25, api 193 testes |
| 2026-12-06 | `pnpm build`        | ok; `/transacoes` estática no web                    |

## Divergências do design

- `Transacoes.dc.html` — a transferência mostra "Origem → Destino" na coluna Conta (o artboard tem uma conta só), como decidido na Dúvida 2 da spec.
- `MobileTransacoes.dc.html` — a meta da transferência é "Transferência · Origem → Destino" (o artboard tem "Transferência · entre contas") e ganha reticências, porque as duas contas podem não caber.
- `MobileTransacoes.dc.html` — a linha é `<li>`, não `<a>`: ainda não abre o detalhe (Dúvida 7; a T17 põe o clique).
- Ambos — busca, chips de filtro, "Importar extrato", seleção e painel de detalhe ficam de fora (outras tasks); a faixa do período fica só com a etiqueta.

## Como testar

1. `pnpm db:up`, `pnpm db:seed` e `pnpm dev`. Abra `/transacoes` com o usuário do seed.
2. **Desktop (≥ 768px):** confira a etiqueta "Dezembro 2026", o resumo (Entradas verde com "+R$", Saídas "−R$", Resultado e as contagens) e a tabela agrupada por dia, do mais recente ao mais antigo. Compare com `Transacoes.dc.html` (CA01, CA03, CA14).
3. Ache uma transferência do seed (ex.: "Transferência para a conta digital", dia 2): uma linha só, "Transferência" com bolinha cinza, "Conta corrente → Conta digital" e "⇄ R$ …" em cinza; o dia dela, se não tiver mais nada, mostra "—" (CA04, CA05).
4. Valores em Plex Mono: receita verde "+", despesa em tinta "−" (CA04).
5. Se o mês tiver mais de 50 linhas, role até o fim e clique em "Carregar mais"; o botão some quando acabar (CA06).
6. Lance uma despesa pelo botão "Nova transação" ou pela tecla `N`: ela aparece no dia certo e o resumo muda, sem recarregar (CA10).
7. **Celular (< 768px, DevTools):** chip "Dez 2026", resumo em três colunas sem "R$" e lista com "Categoria · Conta"; cabeçalho do dia em caixa alta. Compare com `MobileTransacoes.dc.html` (CA07, CA14).
8. **Vazio:** com um usuário sem transações no mês (ou após `pnpm db:reset` sem seed), veja "Nenhuma transação em dezembro." e o botão que abre o modal, também no celular (CA12).

## Para os guidelines

- Subiu para o `backend.md`: `validate` com `query` (e o porquê do `Object.defineProperty`) e o helper de paginação por `offset`, com o desempate por `id`.
