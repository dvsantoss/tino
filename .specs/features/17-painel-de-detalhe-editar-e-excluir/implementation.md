# Implementação — #17 Painel de detalhe: editar e excluir

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-08 · **Branch:** `feat/17-painel-de-detalhe-editar-e-excluir`
- **Feito:** T01–T09. API com `GET`, `PUT` e `DELETE /transactions/:id` e o histórico da categoria; web com o detalhe no painel (desktop) e na tela cheia (celular), linhas clicáveis, `?transacao=` na URL, edição com nota, exclusão e descarte confirmados; docs atualizadas.
- **Falta:** só verificação manual do dev (CA02 na tela cheia de verdade, CA08 recarregando, CA13 foco e teclado no navegador, CA14 comparação com o artboard). Nenhum bloqueio externo.
- **Próximo passo:** o dev segue "Como testar" e confirma os CAs ⚠️.

## O que foi implementado

### Banco

Nada. A coluna `note` já existia.

### API

- `packages/shared/src/transactions.ts`: `TRANSACTION_NOTE_MAX_LENGTH` (500), `noteTooLong` e `transactionNotFound`.
- `transactions.schema.ts`: `updateTransactionSchema` (criação + `note`; ausente, nula ou vazia → `null`) e `transactionParamsSchema` (uuid malformado → 404).
- `transactions.history.ts`: `getCategoryHistory`. Usa `lastMonths(6, data)`, a categoria principal com as subcategorias, só o tipo da transação, um `groupBy` por dia somado por mês e o valor sem sinal.
- `transactions.service.ts`: `findEntry` (só `EXPENSE`/`INCOME` do usuário; o resto é 404), `getTransaction`, `updateTransaction` (aceita a conta arquivada só se já era a dela) e `deleteTransaction`.
- `transactions.routes.ts`: as três rotas, depois de `/transactions/summary`.

### Web

- **URL:**
  - `utils/statement-filters.ts`: `DETAIL_PARAM`, `parseDetailId` e o 3º argumento de `serializeStatementFilters`.
  - `useStatementFilters`: devolve `detailId`, `openDetail` e `closeDetail`.
- **Dados:**
  - `services/transactions.ts`: `getTransaction`, `updateTransaction`, `deleteTransaction` e os tipos.
  - `useTransactionDetail`.
  - `useUpdateTransaction`: grava a resposta no cache com `setQueryData`.
  - `useDeleteTransaction`: tira o detalhe do cache.
  - `invalidateTransactionQueries`: a invalidação comum a criar, editar e excluir.
- **Formulário:**
  - `schemas/edit-transaction.schema.ts`.
  - `hooks/useEditTransactionForm.ts`: alteração pendente, reset, troca de tipo, erro da API e adoção do detalhe buscado de novo só sem edição.
  - `utils/category-history.ts`: as barras e a frase.
- **Componentes:**
  - `TransactionDetail`: carregando, erro, 404, formulário, rodapé com confirmação e `requestLeave`.
  - `CategoryHistory`.
  - `TransactionDetailPanel`: `aside` fixo, foco ao abrir e Esc.
  - `TransactionDetailDialog`: `Dialog` com `onCancel`.
  - Linhas clicáveis em `TransactionTable` e `TransactionList`.
  - `TransactionsScreen` em duas colunas.
- **`shared`:** `DialogHeader.cancelLabel`, `Dialog.onCancel` e a fixture `transactionDetail()`.

## Decisões

| Data       | Decisão                                                                                      | Por quê                                                                                                                               | Quem decidiu |
| ---------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-08 | Todas as sugestões da spec aceitas                                                           | Resposta do dev às Dúvidas 1–10                                                                                                       | dev          |
| 2026-12-08 | `?transacao=` fica no `useStatementFilters`, sem o hook `useTransactionDetailParam` do plano | O hook de filtros já reescreve a query string inteira; dois hooks escrevendo nela apagariam o parâmetro um do outro                   | agente       |
| 2026-12-08 | `Dialog` ganhou `onCancel` opcional (não listado no plano)                                   | Sem ele não dá para interceptar o Esc do celular com alteração pendente, como o plano pede; mudança aditiva, os usos atuais não mudam | agente       |
| 2026-12-08 | O `PUT` devolve o detalhe, e o web o grava no cache antes de invalidar                       | O painel mostra o gravado na hora, sem piscar o carregando                                                                            | agente       |
| 2026-12-08 | A data do cabeçalho é um `<input type="date">` transparente sobre o texto "21 nov 2026"      | Mantém o visual do artboard e abre o seletor do sistema                                                                               | agente       |
| 2026-12-08 | Categoria e Conta são `<select>` nativos com a aparência dos botões do artboard              | O artboard não mostra o que abre; o nativo é acessível e funciona no celular                                                          | agente       |

## Tentado e descartado

- `mockReset()` no `beforeEach` do teste do hook — com ele, a promessa rejeitada do `mockRejectedValue` virava rejeição não tratada e derrubava o teste, mesmo capturada; trocado por `vi.clearAllMocks()` (o padrão do projeto).
- Guardar só um `source` no hook para comparar com o detalhe recebido — depois de salvar, o prop ainda era o antigo e o formulário voltava atrás; o hook guarda o último prop visto (`seen`) separado do gravado.

## Pegadinhas

- **O detalhe precisa ter referência estável:** o hook ajusta o estado no render quando o `detail` muda. Na tela ele vem do cache do TanStack (mesma referência até ser buscado de novo). Um objeto novo a cada render entraria em loop ("Too many re-renders").
- **`onNotFound` é guardado num ref:** a tela passa uma função nova a cada render, e o efeito do 404 só depende do 404.
- **Linha clicável da tabela:** o `<button>` da descrição tem `after:absolute after:inset-0` e o `<tr>`, `relative`. Assim o clique em qualquer coluna abre a linha sem `onClick` no `<tr>` (que o Tab pularia).
- **O `cn` não resolve conflito de classes do Tailwind:** com `bg-paper` na base e `bg-ink` por cima, vence a que vem depois no CSS gerado (`bg-paper`). O "Salvar" e o "Excluir" da confirmação ficavam com texto claro sobre fundo claro. Agora cada botão do rodapé tem uma única cor de fundo (`FOOTER_SECONDARY`, `FOOTER_PRIMARY`, `FOOTER_DANGER`). Os testes do jsdom não pegam isso, porque não aplicam o CSS.
- **Botões do rodapé usam `flex-auto` e `whitespace-nowrap`:** com `flex-1`, cada um ficava com metade do painel de 340px. "Continuar editando" quebrava em duas linhas dentro dos 40px de altura e encostava na borda de baixo. Agora a largura segue o texto, e o botão desce para outra linha só se não couber.
- **No jsdom os dois "Salvar" do celular existem** (o do `DialogHeader` e o do rodapé), como já acontecia com o "Cancelar".

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada                 | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                                       |
| ---- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | `TransactionsScreen.spec.tsx` (clique abre pela URL; painel com a linha destacada) · `TransactionDetail.spec.tsx` (todos os campos e o histórico) · `transactions.detail.routes.spec.ts` (GET)                  |
| CA02 | ⚠️ não verificado | `TransactionsScreen.spec.tsx` (no celular abre o `dialog` com "Transação") · `TransactionDetail.spec.tsx` (cabeçalho "Voltar"); a tela cheia de verdade fica para o dev                                         |
| CA03 | ✅                | `transactions.detail.routes.spec.ts` (PUT grava tudo; o tipo inverte o sinal) · `TransactionDetail.spec.tsx` (salva todos os campos) · `useEditTransactionForm.spec.tsx`                                        |
| CA04 | ✅                | `transactions.detail.routes.spec.ts` (inválidos → 400; arquivada nova → 400; a que já era passa) · schemas da API e do web · `TransactionDetail.spec.tsx` (categoria obrigatória ao trocar o tipo; erro da API) |
| CA05 | ✅                | `transactions.detail.routes.spec.ts` (nota gravada, apagada e achada pela busca) · `edit-transaction.schema.spec.ts`                                                                                            |
| CA06 | ✅                | `TransactionDetail.spec.tsx` (confirmação; cancelar não chama a API; falha avisa) · `TransactionsScreen.spec.tsx` (excluir fecha) · `transactions.detail.routes.spec.ts` (DELETE some do resumo)                |
| CA07 | ✅                | `transactions.history.spec.ts` · `category-history.spec.ts` · `TransactionDetail.spec.tsx` ("Novembro já está 21% acima da média de Lazer.")                                                                    |
| CA08 | ⚠️ não verificado | `TransactionsScreen.spec.tsx` (URL com `transacao` abre; trocar filtro mantém) · `statement-filters.spec.ts`; recarregar e outra aba no navegador ficam para o dev                                              |
| CA09 | ✅                | `TransactionsScreen.spec.tsx` (404 tira o parâmetro sem erro; id malformado ignorado) · `transactions.detail.routes.spec.ts` (404)                                                                              |
| CA10 | ✅                | `transactions.detail.routes.spec.ts` (GET, PUT e DELETE de outro usuário → 404 e nada muda)                                                                                                                     |
| CA11 | ✅                | `TransactionsScreen.spec.tsx` (abrir outra linha pergunta) · `TransactionDetail.spec.tsx` (fechar pergunta; "Continuar editando" mantém)                                                                        |
| CA12 | ✅                | `TransactionsScreen.spec.tsx` (a transferência não tem botão) · `transactions.detail.routes.spec.ts` (transferência → 404)                                                                                      |
| CA13 | ⚠️ não verificado | `TransactionsScreen.spec.tsx` (Esc fecha); Enter, foco visível e o foco de volta à linha ficam para o dev                                                                                                       |
| CA14 | ⚠️ não verificado | manual (dev)                                                                                                                                                                                                    |
| CA15 | ✅                | Validações abaixo                                                                                                                                                                                               |

## Validações

| Data       | Comando                  | Resultado                                      |
| ---------- | ------------------------ | ---------------------------------------------- |
| 2026-12-08 | `pnpm lint`              | passou                                         |
| 2026-12-08 | `pnpm format:check`      | passou                                         |
| 2026-12-08 | `pnpm typecheck`         | passou                                         |
| 2026-12-08 | `pnpm test` (por pacote) | api 245 · web 416 · shared 331, todos passaram |
| 2026-12-08 | `pnpm test:cov`          | não rodado                                     |
| 2026-12-08 | `pnpm build`             | passou (web e api)                             |

## Divergências do design

- `Transacoes.dc.html`:
  - Sem a linha "Parcela 1 de 2…" (T27), sem "· fatura dez" (T27), sem Tags e sem "Dividir"/"Anexar comprovante". Tudo isso está fora do escopo.
  - Seletor Despesa/Receita acima da descrição. Não está no artboard, mas a issue pede editar todos os campos (Dúvida 3).
  - "Cancelar · Salvar" aparecem no rodapé ao lado de "Excluir" só com alteração; sem alteração, "Excluir" ocupa o rodapé sozinho (Dúvida 2).
  - O valor da receita fica verde (`text-positive`), como na lista; o artboard só mostra uma despesa.
  - No "Histórico em …", os meses anteriores usam um tom claro da cor da categoria (32% misturado ao `--color-paper`), e não o cinza do artboard. Pedido do dev (2026-12-08); o mês atual continua na cor cheia.
  - Uma linha tracejada, sem rótulo, marca a média dos meses anteriores, a mesma da frase. A linha tem traço de 4px e espaço de 3px, num tom mais escuro da cor da categoria (75% misturado ao `--color-ink`); o valor aparece ao passar o mouse. Também não está no artboard (pedido do dev, 2026-12-08).
  - O painel tem largura fixa de 340px (`w-85`); no artboard é `flex: 1 1 340px`, que na prática dá 340px ao lado da lista.
- Celular: não há artboard. Usa o `Dialog` em tela cheia com o cabeçalho "Voltar · Transação · Salvar" do `MobileNovaTransacao.dc.html` (Dúvida 1).

## Como testar

1. `pnpm db:up`, `pnpm db:seed` e `pnpm dev`; abra `/transacoes` no desktop (≥ 768px).
2. Clique numa despesa:
   - o painel abre à direita, a linha fica destacada e a URL ganha `?transacao=…`;
   - recarregue: o painel reabre; abra o link em outra aba: o mesmo (CA01, CA08).
3. Mude o valor e a nota:
   - "Cancelar · Salvar" aparecem; "Salvar" mantém o painel aberto;
   - extrato, resumo, saldo em Contas e total em Categorias mostram o novo valor (CA03, CA05).
4. Troque para Receita: a categoria limpa e só há categorias de receita; "Salvar" sem categoria mostra o erro (CA04).
5. Edite algo e clique em outra linha: aparece "Descartar as alterações?"; "Continuar editando" mantém, "Descartar" abre a outra (CA11).
6. "Excluir" → "Cancelar" não muda nada; "Excluir" de novo → confirmar: a linha some e o painel fecha (CA06).
7. Confira o "Histórico em …": 6 barras, a do mês na cor da categoria e as anteriores num tom claro dela, a linha tracejada da média, o valor ao passar o mouse e a frase (CA07).
8. Clique numa transferência: nada abre (CA12).
9. Troque `transacao=` na URL por um id inexistente: o extrato abre sem painel e sem erro (CA09).
10. Só com o teclado:
    - Tab até uma linha, Enter abre e o foco vai para o painel;
    - edite, salve e feche com Esc: o foco volta à linha, sempre com o foco visível (CA13).
11. Em 1024px de largura: a lista estreita e a tabela rola na horizontal sem quebrar.
12. No celular (< 768px): toque numa transação.
    - abre em tela cheia com "Voltar · Transação" e "Salvar" aparece ao editar;
    - "Voltar" com alteração pergunta antes;
    - o voltar do navegador fecha (CA02).
13. Compare o painel com o `Transacoes.dc.html` (CA14).

## Para os guidelines

- Subiu para o `frontend.md`:
  - o detalhe sobre a lista fica na URL, e um 404 nele é silencioso (não chama `notFoundOn404`);
  - sair com alteração pendente passa por `requestLeave`;
  - `vi.clearAllMocks()` em vez de `mockReset()`;
  - `Dialog.onCancel` e `DialogHeader.cancelLabel`;
  - não sobrescrever uma cor da base com outra pelo `cn`.
- Subiu para o `CLAUDE.md`: as rotas `/transactions/:id` e o detalhe da transação.
