# Implementação — #30 T30 · Importar transações de arquivo .csv

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** implementada; falta a verificação manual do dev (CA22–CA24 e as partes visuais de CA01, CA06 e CA17)
- **Atualizado em:** 2026-12-19 · **Branch:** `feat/30-importar-transacoes-de-arquivo-csv`
- **Feito:** T01–T14. Quality gate completo verde.
- **Falta:** só a verificação manual em "Como testar" e as propostas de CLAUDE.md/guidelines aguardando o dev.
- **Próximo passo:** `/commit-plan` e `/sdd-pr-description`.

## O que foi implementado

### Banco

- Migration `20261219042842_import_batches`: tabela `import_batches` e coluna anulável `transactions.import_batch_id` (`ON DELETE SET NULL`, com índice). Aditiva.

### API

- `@repo/shared`: `foldText` (`text.ts`) e `imports.ts` (`IMPORT_MAX_FILE_BYTES`, `IMPORT_MAX_ROWS`, `IMPORT_FILE_NAME_MAX_LENGTH`, `IMPORT_MESSAGES`).
- Módulo `imports`: `POST /imports/duplicates`, `POST /imports`, `GET /imports/:id`, `DELETE /imports/:id`, todas com `authenticate`.
- `server.ts`: `express.json({ limit: '2mb' })` só em `/imports`, antes do global.
- `GET /transactions` e `/summary`: query opcional `importBatch`.
- O schema `tags` de `transactions.schema.ts` passou a ser exportado.

### Web

- `domains/imports/utils`: leitura do arquivo (`csv-decode`: UTF-8 com volta para Windows-1252; `csv-parse`: separador `;`/`,`, aspas e quebras dentro de aspas; `import-file`: colunas por `foldText`, limites e erros), validação da linha (`import-rows`), casamento de categoria (`category-match`, com `Pai › Filha`), conferência (`import-review`: status erro › aviso › duplicada › válida, abas, resumo, categoria em lote), estado do modal (`import-wizard`, reducer puro), modelo `.csv`, regras copiáveis e link do extrato do lote.
- `services/imports.ts` e hooks `useImportBatch`, `useCreateImport`/`useUndoImport` (invalidam as queries de transações) e `useDuplicateCheck` (primeira conferência na hora, edições com 400 ms; cache por importação e conta).
- Componentes: `ImportButton` (topbar), `ImportDialog` (3 etapas, foco no título a cada etapa, "Descartar as alterações?" dentro do modal, não fecha durante a gravação), `ImportFileStep`, `ImportRules`, `ImportReviewStep` + `ImportSummary`, `ImportBulkFields`, `ImportReviewTable` (célula vira campo no clique, `EditableCell`) e `ImportReviewCards` (celular), `ImportResultStep`, `ImportBatchChip` e `UndoImportDialog`.
- Transações: `?importacao=` em `statement-filters.ts` (um uuid; conta como filtro), `replace` no `useStatementFilters`, chip do lote no `StatementToolbar` (`importChip`), lote inexistente sai calado da URL, estado vazio "Ainda sem transações?" quando nenhuma conta tem transação.
- `Dialog` ganhou o tamanho `xl` (1180px); `icons.tsx` ganhou `UploadIcon` e `CopyIcon`.

## Decisões

| Data       | Decisão                                                                                                                       | Por quê                                                                                                               | Quem decidiu |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-19 | O limite do saldo inicial é conferido **depois** do `increment`, dentro do `$transaction`                                     | Lê o valor real gravado (sem corrida com outra edição); o erro desfaz lote, linhas e ajuste                           | Claude       |
| 2026-12-19 | `line` vai por último no schema da linha e tem mensagem própria ("Número da linha inválido")                                  | O primeiro erro mostrado é o motivo que o usuário entende, não o do campo técnico                                     | Claude       |
| 2026-12-19 | `GET /imports/:id` conta e data só receitas e despesas do lote                                                                | A importação só gera receitas e despesas (RN15)                                                                       | Claude       |
| 2026-12-19 | A conferência roda duas vezes: sem as duplicadas da conta (para saber o que perguntar à API) e com elas                       | O status de duplicada depende da resposta da API, mas as chaves a conferir não                                        | Claude       |
| 2026-12-19 | O cache das duplicadas já conferidas é zerado a cada importação e troca de conta                                              | Depois de importar, as mesmas linhas passam a existir na conta: reaproveitar a resposta antiga esconderia a duplicada | Claude       |
| 2026-12-19 | Remover o chip do lote volta ao mês atual                                                                                     | O período da URL só existia por causa do lote ("Ver no extrato")                                                      | Claude       |
| 2026-12-19 | No erro da etapa 3, além de "Tentar de novo", há "← Conferir" (volta à etapa 2 com as correções)                              | Quando a API recusa uma linha, só reenviar falharia de novo                                                           | Claude       |
| 2026-12-19 | Importar com linhas de fora pergunta antes, no rodapé da etapa 2, com o motivo de cada linha ("1 com erro e 1 com aviso")     | Evita importar sem perceber o que ficou de fora; a pergunta fica no próprio modal, como "Descartar as alterações?"    | dev          |
| 2026-12-19 | O bloco SALDO da etapa 3 virou duas linhas (saldo de hoje e saldo inicial de antes → depois) e uma frase com o total até hoje | A frase única ("ajustado em −R$ X") não explicava de onde vinha o número nem por que o saldo inicial mudou            | dev          |

## Tentado e descartado

## Pegadinhas

- **`pnpm db:migrate` (Prisma 7) não regenerou o client**: o `typecheck` acusou `importBatch` inexistente até rodar `npx prisma generate` em `packages/database`.
- **Banco de teste**: a migration nova chega ao `tino_test` pelo `globalSetup` do `@repo/database` (`pnpm -F @repo/database test`). Rode-o antes de `pnpm -F api test`.
- **user-event 14**: `applyAccept` é opção do `userEvent.setup()`, não do `upload()`; passada no `upload()` é ignorada e o arquivo fora do `accept` nem chega ao `onChange`.
- **Lint em testes**: `getByRole(...) as HTMLInputElement` quebra o `no-unnecessary-type-assertion`; use o genérico `getByRole<HTMLInputElement>(...)`.
- **`react-hooks/set-state-in-effect`**: `setState` síncrono no corpo do `useEffect` é recusado; só dentro do `.then`/`.catch`.
- O body-parser 2 pula o corpo já lido (`onFinished.isFinished(req)`), por isso o parser de 2 MB em `/imports` antes do global funciona.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |

## Critérios de aceite

| CA   | Situação | Evidência                                                                                                                                                 |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️       | `TransactionsScreen.spec` ("Importar" e "Importe um CSV" abrem a etapa 1; estado vazio só sem transações); tela cheia e ícone no celular: manual          |
| CA02 | ✅       | `ImportDialog.spec` (etapa 1), `import-wizard.spec`                                                                                                       |
| CA03 | ✅       | `csv-decode.spec`, `csv-parse.spec`, `import-file.spec`; `ImportDialog.spec` (nome, linhas, separador, "Remover")                                         |
| CA04 | ✅       | `import-file.spec`; `ImportDialog.spec` (`.xlsx` e colunas faltando, "Escolher outro arquivo")                                                            |
| CA05 | ✅       | `import-file.spec`                                                                                                                                        |
| CA06 | ⚠️       | `ImportDialog.spec` (modelo, abrir/fechar regras, copiar e falha ao copiar), `import-rules.spec`; foco visível: manual                                    |
| CA07 | ✅       | `import-review.spec`; `ImportDialog.spec` (resumo e linhas)                                                                                               |
| CA08 | ✅       | `import-rows.spec`, `import-review.spec`; `ImportDialog.spec` (corrigir o valor marca a linha)                                                            |
| CA09 | ✅       | `category-match.spec`, `import-review.spec`; seletor só do tipo (`CategoryOptions`)                                                                       |
| CA10 | ✅       | `imports.routes.spec`, `imports.duplicates.spec`, `import-review.spec`; `ImportDialog.spec` (abas)                                                        |
| CA11 | ✅       | `ImportDialog.spec` (abas com contagem)                                                                                                                   |
| CA12 | ✅       | `import-review.spec` (rótulos); `ImportDialog.spec`                                                                                                       |
| CA13 | ✅       | `imports.routes.spec` (tags); `import-review.spec` (categoria em lote); `ImportDialog.spec`                                                               |
| CA14 | ✅       | `imports.routes.spec` (manter ligado, com linha futura); `ImportDialog.spec` (texto do saldo)                                                             |
| CA15 | ✅       | `imports.routes.spec` (manter desligado)                                                                                                                  |
| CA16 | ✅       | `imports.routes.spec` (tipo errado e limite do saldo: nada gravado); `ImportDialog.spec` ("Nada foi salvo" e "Tentar de novo" reenvia o mesmo lote)       |
| CA17 | ⚠️       | `ImportDialog.spec` (URL do lote), `import-links.spec`, `statement-filters.spec`, `TransactionsScreen.spec` (chip e "×"); visual: manual                  |
| CA18 | ✅       | `imports.routes.spec` (desfazer depois de editar transação e saldo inicial); `ImportDialog.spec` e `TransactionsScreen.spec` (pelo chip, com confirmação) |
| CA19 | ✅       | `isolation.spec`                                                                                                                                          |
| CA20 | ✅       | `imports.routes.spec` (extrato, resumo, orçamentos, editar e excluir)                                                                                     |
| CA21 | ✅       | `ImportDialog.spec` ("← Voltar" pergunta), `import-wizard.spec` (`needsDiscardConfirm`); Esc pelo `onCancel`                                              |
| CA22 | ⚠️       | `ImportDialog.spec` (cartões e "Concluir edição"); tela cheia: manual                                                                                     |
| CA23 | ⚠️       | manual (dev)                                                                                                                                              |
| CA24 | ⚠️       | manual (dev)                                                                                                                                              |
| CA25 | ✅       | quality gate abaixo                                                                                                                                       |

## Validações

| Data       | Comando             | Resultado                                                                                                              |
| ---------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 2026-12-19 | `pnpm lint`         | limpo                                                                                                                  |
| 2026-12-19 | `pnpm format:check` | limpo                                                                                                                  |
| 2026-12-19 | `pnpm typecheck`    | limpo                                                                                                                  |
| 2026-12-19 | `pnpm test:cov`     | shared 411 · database 40 · web 1054 · api 650, todos passando (cobertura: shared 100%, api 98,9%, web 93,5% em linhas) |
| 2026-12-19 | `pnpm build`        | ok                                                                                                                     |

## Divergências do design

- Sem "Sem categoria" (Dúvida 1) e descrição até 80 caracteres (Dúvida 2), como na spec.
- Etapas 1 e 3 usam o `Dialog` `md` (600px) em vez de 640px; a etapa 2 usa o `xl` (1180px).
- Células da tabela são texto e viram campo no clique (decisão do plano, por desempenho com 1.000 linhas), em vez de campos sempre visíveis.
- "Como montar o arquivo" é um botão com `aria-expanded`, como no artboard, em vez do `details/summary` do plano (o ícone de copiar fica fora do botão).
- Campos de categoria em lote (Dúvida 15, sem artboard) ficam ao lado de "Tags em todas as linhas".
- Na linha duplicada (fundo Superfície), o valor fica em Tinta, pelo contraste (Positivo sobre Superfície é proibido).
- Erro da etapa 3 tem "← Conferir" além de "Fechar" e "Tentar de novo".

## Como testar

1. `pnpm db:up && pnpm db:migrate && pnpm dev`, entre com o usuário do seed e abra Transações.
2. "Importar" na topbar: escolha a conta, baixe o modelo, edite e solte o arquivo; confira o cartão (tamanho, linhas, separador). Teste um `.xlsx`, um arquivo sem `valor` e um vazio.
3. Na etapa 2, confira resumo, abas, edição de célula (clique, Enter/Esc), categoria em lote e tags; feche com Esc depois de editar (deve perguntar).
4. Importe: confira o texto do saldo; "Ver no extrato" abre o lote com o chip; "×" volta ao mês; "Desfazer importação" pelo chip ou na etapa 3.
5. Celular (DevTools, 375px): tela cheia, botão de ícone, cartões com "Concluir edição".
6. Teclado e leitor de tela (CA23) e comparação com os artboards `ImportarArquivo`, `ImportarConferir`, `ImportarPronto`, `ImportarVazio` e `MobileImportarConferir` (CA24).
7. Usuário novo (criar conta): Transações mostra "Ainda sem transações?" com "Importe um CSV".

## Para os guidelines

- Propostas no fechamento (aguardando o dev): parâmetro que deixou de valer sai da URL com `replace` (como `?transacao=` e `?importacao=`); testes com `getByRole<T>` em vez de `as`.
