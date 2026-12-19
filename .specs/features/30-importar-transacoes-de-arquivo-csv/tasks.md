# Tarefas — #30 T30 · Importar transações de arquivo .csv

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Banco] Tabela do lote e vínculo na transação

- **Cobre:** RN12
- **Depende de:** —
- **Arquivos:** `packages/database/prisma/schema.prisma`, migration `*_import_batches`
- **Pronto quando:** `pnpm db:migrate` cria `import_batches` e `transactions.import_batch_id` (anulável, com índice); `typecheck` passa com o client gerado.

## [x] T02 [Back] Regras compartilhadas da importação

- **Cobre:** RN04, RN05, RN06, Dúvidas 9 e 10 (comparação)
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{text,imports}.ts` + specs, `index.ts`
- **Pronto quando:** `foldText`, os limites (`IMPORT_MAX_FILE_BYTES`, `IMPORT_MAX_ROWS`, `IMPORT_FILE_NAME_MAX_LENGTH`) e `IMPORT_MESSAGES` estão exportados e testados.

## [x] T03 [Back] Consulta de duplicadas

- **Cobre:** RN01, RN09, CA10, CA19
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/imports/imports.{routes,controller,service,schema,duplicates}.ts`, `imports.duplicates.spec.ts`, `server.ts` (router e parser de 2 MB), `isolation.spec.ts`
- **Pronto quando:** `POST /imports/duplicates` devolve os índices iguais a transações da conta (sem acento, maiúscula ou espaços extras, mesmo sinal), não acha em outra conta, recusa conta de outro usuário com 404, e o `route-coverage.spec.ts` passa.

## [x] T04 [Back] Gravar o lote

- **Cobre:** RN01–RN04, RN10, RN11, RN12, RN13, RN15, RN16, CA13, CA14, CA15, CA16, CA19, CA20
- **Depende de:** T01, T03
- **Arquivos:** `imports.{schema,service,controller,routes}.ts`, `imports.schema.spec.ts`, `imports.routes.spec.ts`, `transactions.schema.ts` (exportar `tags`)
- **Pronto quando:** `POST /imports` grava lote, transações com o sinal certo, tags e ajuste numa transação só; "Manter" deixa o saldo de hoje igual (linhas futuras fora do ajuste); desligado, o saldo muda; uma linha inválida devolve "Linha N: …" e nada é gravado; ajuste acima de `±MAX_INITIAL_BALANCE` é 400; corpo de 1.000 linhas com nota é aceito; as importadas aparecem no extrato, resumo e orçamentos.

## [x] T05 [Back] Consultar, filtrar e desfazer o lote

- **Cobre:** RN01, RN14, CA17, CA18, CA19
- **Depende de:** T04
- **Arquivos:** `imports.{routes,controller,service,schema}.ts`, `imports.routes.spec.ts`, `transactions.{schema,filters}.ts`, `transactions.filters.routes.spec.ts`, `isolation.spec.ts`
- **Pronto quando:** `GET /imports/:id` traz arquivo, conta, contagens e período (nulo se esvaziado); `importBatch` filtra lista e resumo (lote de outro usuário dá vazio); `DELETE /imports/:id` apaga as transações (mesmo editadas), subtrai o ajuste do saldo inicial atual e apaga o lote, numa transação; lote esvaziado ainda desfaz; ids de outro usuário são 404.

## [x] T06 [Front] Leitura do arquivo

- **Cobre:** RN04, RN05, RN06, CA03, CA04, CA05, CA08 (regras de linha), Dúvida 11
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/imports/utils/{csv-decode,csv-parse,import-file,import-rows}.ts` + specs
- **Pronto quando:** UTF-8 (com e sem BOM) e Windows-1252, `;` e `,` dão as mesmas linhas; arquivo não `.csv`, acima de 1 MB, com 1.001 linhas, vazio ou sem coluna obrigatória devolve o motivo; colunas fora de ordem, com acento ou maiúscula são reconhecidas e as desconhecidas ignoradas; cada linha sai com número, data ISO, centavos com sinal e os erros de linha da spec.

## [x] T07 [Front] Conferência e estado do modal (lógica)

- **Cobre:** RN07, RN08, RN09, RN10, CA07–CA13 (lógica), CA21 (lógica), Dúvidas 1, 9, 10, 12 e 15
- **Depende de:** T06
- **Arquivos:** `domains/imports/utils/{category-match,import-review,import-wizard}.ts` + specs
- **Pronto quando:** os testes cobrem status por linha (erro › aviso › duplicada › válida), quem pode ser marcado, duplicada no arquivo (primeira fica válida), abas com contagem, totais e texto do botão, categoria em lote (`bulk` acompanha, `manual` não muda, limpar devolve o aviso) e alteração pendente / trocar arquivo.

## [x] T08 [Front] Regras, modelo, services e hooks

- **Cobre:** CA06 (lógica), Dúvida 14, base de CA10, CA13–CA18
- **Depende de:** T03, T05, T06
- **Arquivos:** `domains/imports/utils/{import-rules,import-template}.ts` + specs, `services/imports.ts`, `hooks/{useImportBatch,useCreateImport,useUndoImport,useDuplicateCheck}.ts`
- **Pronto quando:** `importRulesText()` traz os limites das constantes; o modelo tem cabeçalho e exemplos com `;` e BOM; os hooks chamam as 4 rotas e as mutações invalidam o cache das transações.

## [x] T09 [Front] Entradas e etapa 1

- **Cobre:** RN02, CA01, CA02, CA03, CA04, CA06, CA22 (etapa 1), Dúvidas 7, 8 e 14
- **Depende de:** T06, T08
- **Arquivos:** `domains/imports/components/{ImportButton,ImportDialog,ImportFileStep,ImportRules}.tsx`, `ImportDialog.spec.tsx`, `TransactionsScreen.tsx`, `TransactionsEmptyState.tsx`, `icons.tsx`
- **Pronto quando:** "Importar" na topbar (ícone no celular) e "Importe um CSV" (só sem nenhuma transação) abrem a etapa 1; "Continuar" desabilitado com a mensagem do que falta; cartão do arquivo e erro com "Escolher outro arquivo"; "Baixar modelo .csv"; bloco recolhível; o ícone de copiar põe as regras na área de transferência, vira ✓ e anuncia "Regras copiadas".

## [x] T10 [Front] Etapa 2 no desktop

- **Cobre:** RN07–RN10, CA07–CA13, CA21
- **Depende de:** T07, T08, T09
- **Arquivos:** `domains/imports/components/{ImportReviewStep,ImportReviewTable,ImportBulkFields}.tsx`, `ImportReviewStep.spec.tsx`
- **Pronto quando:** resumo, tags e categoria em lote, abas e tabela editável funcionam; corrigir uma célula muda o status e marca a linha; duplicadas vêm da API e são refeitas ao editar; botão "Importar N transações" / "Nada para importar" e "X linhas ficarão de fora"; sair com correções pergunta "Descartar as alterações?".

## [x] T11 [Front] Etapa 2 no celular

- **Cobre:** CA22
- **Depende de:** T10
- **Arquivos:** `domains/imports/components/ImportReviewCards.tsx`, `ImportReviewStep.spec.tsx`
- **Pronto quando:** abaixo de 768px a etapa 2 mostra cartões que abrem para edição com "Concluir edição", com as mesmas regras da tabela.

## [x] T12 [Front] Etapa 3

- **Cobre:** RN11, RN13, RN14, CA14, CA16, CA17, CA18
- **Depende de:** T10
- **Arquivos:** `domains/imports/components/ImportResultStep.tsx`, `ImportResultStep.spec.tsx`
- **Pronto quando:** importando, sucesso (com o bloco "SALDO" e o ajuste), erro ("Nada foi salvo" e "Tentar de novo" com o estado preservado) e desfeita ("Importar de novo", "Fechar"); "Ver no extrato" leva a `/transacoes?de=&ate=&importacao=`.

## [x] T13 [Front] Extrato filtrado pelo lote

- **Cobre:** CA17, CA18, Dúvidas 4 e 6
- **Depende de:** T05, T08
- **Arquivos:** `domains/transactions/utils/statement-filters.ts` + spec, `StatementToolbar.tsx`, `domains/imports/components/{ImportBatchChip,UndoImportDialog}.tsx`, `TransactionsScreen.spec.tsx`
- **Pronto quando:** `?importacao=` filtra lista e resumo; o chip "Importação: <arquivo>" aparece com "×" (tira o lote e volta ao mês atual) e "Desfazer importação" (confirma no modal e mostra "Importação desfeita"); lote inexistente tira o parâmetro calado.

## [x] T14 [Front] Fechamento da feature

- **Cobre:** CA22, CA23, CA24, CA25
- **Depende de:** T01–T13
- **Arquivos:** `implementation.md`, `CLAUDE.md` (proposta)
- **Pronto quando:** `pnpm lint`, `format:check`, `typecheck` e `test` passam na raiz; "Como testar" do `implementation.md` lista os passos manuais de CA22, CA23 e CA24 (ficam ⚠️ até o dev confirmar); a atualização do `CLAUDE.md` está proposta.
