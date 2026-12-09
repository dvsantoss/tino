# Implementação — #16 Busca e filtros do extrato

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída (falta só a verificação manual do dev)
- **Atualizado em:** 2026-12-07 · **Branch:** `feat/16-busca-e-filtros-do-extrato`
- **Feito:** T01–T06. Da T07, os comandos (lint, format, typecheck, test e build) passam e as docs estão atualizadas.
- **Falta:** a verificação manual do dev: voltar/avançar no navegador (CA10), uso só pelo teclado (CA16) e comparação com os artboards (CA17).
- **Próximo passo:** o roteiro de "Como testar".

## O que foi implementado

### Banco

Nada. Sem migration.

### Shared

- `amountSearchRange(text)` (`money.ts`): a faixa de centavos que um valor digitado cobre, sem sinal, até a casa digitada.
- Em `transactions.ts`:
  - `TRANSACTION_SEARCH_MAX_LENGTH` (80);
  - as mensagens `periodOrderInvalid`, `amountRangeInvalid` e `filtersInvalid`.

### API

- **`statementFiltersSchema`:** o período mais `q`, `accounts`, `categories`, `types`, `min` e `max`, todos opcionais. As listas vêm separadas por vírgula. `listTransactionsSchema` é esse schema mais o `offset`.
- **`transactions.filters.ts`, com `buildStatementWhere`:** é o `where` único da lista e do resumo.
  - **Busca de texto:** `$queryRaw` com `translate(lower(...))` sobre descrição, nota, categoria e categoria-pai. Os curingas são escapados com `!`.
  - **Busca de valor:** usa o `amountSearchRange`.
  - **Faixa sem sinal:** dois intervalos, um positivo e um negativo.
  - **Categoria:** expande para as subcategorias.
  - **Conta:** inclui a transferência pela conta de destino, via `transferId`.
  - **Id de outro usuário:** some nas consultas prévias. Se não sobrar nenhum, o filtro é descartado.
- **Resumo:** conta as transferências pelo grupo `TRANSFER` do `groupBy`, sem o `count` à parte.

### Web

- **URL ⇄ filtros:** `utils/statement-filters.ts` (parse, serialize, `toStatementQuery`) e `hooks/useStatementFilters.ts` (`push` para chips e modal, `replace` para a busca).
- **Textos dos chips:** `utils/filter-labels.ts`.
- **Modal "Filtros":** `FiltersDialog` com as seções em `components/filters/`. Guarda um rascunho validado por `schemas/statement-filters.schema.ts` e abre com o foco na seção do chip.
- **Barra:** `StatementToolbar` (busca, chips e "Limpar filtros"), `SearchField` (espera de 300 ms com `useDebouncedValue`), `FilterChip` (chip a adicionar e chip aplicado), `PeriodChip` (clicável, com "×" fora do mês atual) e `FiltersButton` (celular).
- **Vazio com filtros:** variante do `TransactionsEmptyState`.
- **Consultas:** usam `keepPreviousData`, e a lista ganha `aria-busy` enquanto o novo filtro carrega.
- **`page.tsx`:** ganhou o `<Suspense>`.
- **Ícones:** `SearchIcon` e `FilterIcon`.

## Decisões

| Data       | Decisão                                                                                  | Por quê                                                                                  | Quem decidiu  |
| ---------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------- |
| 2026-12-07 | Valor da busca vale até a casa digitada ("66" → 66,00–66,99)                             | Pedido do dev; mesma lógica do "começa com" do texto                                     | dev           |
| 2026-12-07 | Modal "Filtros" no desktop e no celular, sem lista suspensa                              | Pedido do dev: mais espaço para detalhar; segue o Nova transação                         | dev           |
| 2026-12-07 | `translate` no SQL em vez da extensão `unaccent`                                         | Sem migration; cobre o português                                                         | plano         |
| 2026-12-07 | A API descarta id que não é do usuário; o web não confere antes                          | Um lugar só garante o RN01; o web não precisa esperar contas e categorias para consultar | plano         |
| 2026-12-07 | Contas e categorias da tela vêm de `useAccounts`/`useCategories`, sem bloquear o extrato | Elas só dão nome aos chips e opções ao modal; o extrato não depende delas                | implementação |
| 2026-12-07 | O "Limpar" do modal só limpa o rascunho; vale ao "Aplicar"                               | Igual ao resto do modal: nada muda antes de aplicar                                      | implementação |

## Tentado e descartado

- `jest-dom` (`toBeInTheDocument`, `toHaveFocus`) no teste do modal: o projeto não tem a biblioteca, então os testes usam asserções nativas (`document.activeElement`, `.checked`).

## Pegadinhas

- **O foco no modal vai num `requestAnimationFrame`.** Os efeitos do filho rodam antes do `showModal` do `Dialog`, e o `showModal` põe o foco no primeiro controle. Focar direto no `useEffect` perderia para ele.
- **O `SearchField` acompanha a URL durante o render**, comparando com o último valor enviado (`debounced`). Por isso o eco da própria busca não apaga o que o usuário continua digitando.
- **O testing-library normaliza o espaço não separável** do `formatBRL` para espaço comum no `getByText`.
- **`useSearchParams` sem `Suspense` funciona no `dev` e só quebra no `next build`.**

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
|      |                      |      |            |                          |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                            |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| CA01 | ✅                | `transactions.filters.routes.spec` (trecho, maiúscula e acento em descrição, nota e categoria)                                       |
| CA02 | ✅                | `money.spec` (faixas) e teste de rota ("66", "66,6", "66,60", de qualquer sinal)                                                     |
| CA03 | ✅                | `FiltersDialog.spec` (setas e intervalo) e teste de rota (período personalizado)                                                     |
| CA04 | ✅                | `FiltersDialog.spec` e teste de rota (transferência pela origem e pelo destino)                                                      |
| CA05 | ✅                | `FiltersDialog.spec` (subcategoria travada) e teste de rota (pai inclui filhos, transferência fora)                                  |
| CA06 | ✅                | `TransactionsScreen.spec` (`+ Tipo` → URL) e teste de rota                                                                           |
| CA07 | ✅                | `statement-filters.schema.spec`, `FiltersDialog.spec`, schema da API e teste de rota (limites inclusos)                              |
| CA08 | ✅                | Teste de rota (busca, conta, categoria e valor juntos)                                                                               |
| CA09 | ✅                | `TransactionsScreen.spec`: o "×" remove só o filtro e o período volta ao mês atual                                                   |
| CA10 | ⚠️ não verificado | `statement-filters.spec` (ida e volta) e `TransactionsScreen.spec` (URL → consultas) ✅; voltar/avançar no navegador fica para o dev |
| CA11 | ✅                | `statement-filters.spec` (inválido ignorado) e teste de rota (id de outro usuário ignorado)                                          |
| CA12 | ✅                | `TransactionsScreen.spec`: vazio com filtros e "Limpar filtros"                                                                      |
| CA13 | ✅                | Teste de rota (paginação de 50 com busca) e a chave da consulta inclui os filtros                                                    |
| CA14 | ✅                | `TransactionsScreen.spec`: botão "Filtros" e chips sem "+ Valor" no celular                                                          |
| CA15 | ✅                | Teste de rota: lista e resumo sem dado do outro usuário                                                                              |
| CA16 | ⚠️ não verificado | Manual (dev)                                                                                                                         |
| CA17 | ⚠️ não verificado | Manual (dev)                                                                                                                         |
| CA18 | ✅                | lint, format, typecheck, test (shared 331, web 374, database 25, api 224) e build                                                    |

## Validações

| Data       | Comando             | Resultado                                                                                                |
| ---------- | ------------------- | -------------------------------------------------------------------------------------------------------- |
| 2026-12-07 | `pnpm lint`         | ✅                                                                                                       |
| 2026-12-07 | `pnpm format:check` | ✅                                                                                                       |
| 2026-12-07 | `pnpm typecheck`    | ✅                                                                                                       |
| 2026-12-07 | `pnpm test`         | ✅ shared 331, web 374, database 25, api 224 (16 do filtro); na 1ª rodada a API não rodou: Docker parado |
| 2026-12-07 | `pnpm build`        | ✅ `/transacoes` continua estática                                                                       |

## Divergências do design

- `Transacoes.dc.html` / `MobileTransacoes.dc.html`: no mês atual, o chip de período fica sem "×", porque o "×" volta ao mês atual (Dúvida 2).
- Sem artboard: o modal "Filtros" segue o `NovaTransacao.dc.html`/`MobileNovaTransacao.dc.html` (`Dialog`, `DialogHeader` e o rodapé `surface`). O chip aplicado usa o estilo do chip de período, com o "×" como botão próprio. "Limpar filtros" é o `Button` secundário.
- `MobileTransacoes.dc.html`: o botão "Filtros" abre o modal na seção Período.

## Como testar

1. `pnpm db:up && pnpm db:seed && pnpm dev`. Abra `/transacoes`: mês atual, sem "×" no período e sem "Limpar filtros".
2. Digite "merc" na busca: depois de uma pausa, a lista, o resumo e os totais do dia mostram só o que bate, e a URL vira `?busca=merc`. Teste "cafe" contra uma descrição com "Café" e um valor ("66" e depois "66,60").
3. Clique em "+ Conta": o modal abre com o foco na primeira conta. Marque uma conta que tenha transferências e aplique. O chip vira "Conta: …" e as transferências aparecem pela origem e pelo destino.
4. Clique no chip de período, volte um mês pela seta ‹ e aplique: o chip mostra o mês, ganha "×" e a URL leva `de`/`ate`. O "×" volta ao mês atual.
5. Combine "+ Categoria" (uma categoria-pai) com "+ Valor" ("De" maior que "Até" mostra o erro). Depois corrija e aplique.
6. Use o voltar e o avançar do navegador: os filtros desfazem e refazem. Copie a URL para outra aba: abre igual.
7. Filtre algo sem resultado: "Nenhuma transação encontrada." com "Limpar filtros", que volta a `/transacoes`.
8. Na largura de celular: a busca, os chips roláveis sem "+ Valor" e o botão "Filtros" na topbar, que abre o modal em tela cheia com "Cancelar · Filtros · Aplicar".
9. Só pelo teclado: Tab até a busca e os chips, Enter abre o modal, Espaço marca, Esc fecha e o foco volta ao chip.

## Para os guidelines

- Feito nesta feature:
  - `frontend.md`: filtro de tela na URL e `Suspense` com `useSearchParams`;
  - `backend.md`: busca sem acento com `$queryRaw` e lista separada por vírgula na query;
  - `CLAUDE.md`: o esqueleto atualizado.
