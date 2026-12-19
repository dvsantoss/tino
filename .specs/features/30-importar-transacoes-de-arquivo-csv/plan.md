# Plano — #30 T30 · Importar transações de arquivo .csv

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/30-importar-transacoes-de-arquivo-csv`

## Abordagem

**O CSV é lido no navegador**, e a API recebe só as linhas já interpretadas, em JSON. As etapas 1 e 2 (leitura, erros, categorias, edição) acontecem sem ida ao servidor, a não ser a consulta de duplicadas. Na confirmação, a API **valida tudo de novo** (RN04) e grava num `prisma.$transaction` único: o lote, as transações, as tags e o ajuste do saldo inicial (RN11).

O lote é uma tabela nova, `import_batches`, e cada transação importada aponta para ele por `import_batch_id` (RN12). O extrato filtra por esse id (`?importacao=`), e desfazer é um `DELETE /imports/:id` que apaga as transações do lote, devolve o ajuste ao saldo inicial e apaga o lote, também numa transação só (RN14).

**Descartadas:**

- **Enviar o arquivo para a API** (multipart): pediria uma dependência nova (multer) e guardar o arquivo entre as etapas (S3/MinIO, uma "candidata para o futuro"). Também perderia o retorno imediato da etapa 1. O arquivo tem no máximo 1 MB, e o navegador lê isso na hora.
- **Biblioteca de CSV** (papaparse): o layout é fixo e pequeno. Um parser próprio com aspas, `;`/`,` e quebra de linha cabe numa função pura testável, sem "Nova dependência".
- **Marcar o lote com uma tag:** a spec recusa (RN12), porque tags são renomeadas e apagadas.

## O que já existe e será reaproveitado

- API: `authenticate`, `validate`, `findActiveAccount` (conta do usuário e ativa), `resolveTags`/`replaceTransactionTags` (tags por nome, criadas no campo), `buildStatementWhere` (o filtro do lote entra nele, e lista e resumo continuam iguais), `getAccountBalances` (saldo de hoje para a etapa 3), `NotFoundError`/`ValidationError`.
- `@repo/shared`: `toCents` (já aceita `-68,60`, `68.60` e `R$ -68,60`), `isIsoDate`, `makeIsoDate`, `today()`, `formatBRL`, `formatDate`, `MAX_TRANSACTION_AMOUNT`, `TRANSACTION_DESCRIPTION_MAX_LENGTH` (80), `TRANSACTION_NOTE_MAX_LENGTH` (500), `TRANSACTION_MESSAGES`, o schema `tags` de transações e `MAX_INITIAL_BALANCE`.
- Web: `Dialog` (`size="lg"`, `onCancel` para o Esc), `DialogHeader` (tela cheia no celular), `Button`, `Input`, `Select`, `Tabs`, `Money`, `TagInput` (o mesmo campo do lançamento), `categoryOptions`/`categoryLabel` (`domains/transactions/utils/category-options.ts`), `useAccounts`, `useCategories`, `useTags`, `invalidateTransactionQueries` (já invalida contas, categorias, transações, orçamentos, dashboard e tags), `useMediaQuery`, `useStatementFilters` e `statement-filters.ts` (parser e serializer da URL), `AppliedFilterChip` do `StatementToolbar` e o padrão de "Descartar as alterações?" do `TransactionDetail`.

## Mudanças por camada

### Banco

```prisma
model ImportBatch {
  id                String   @id @default(uuid(7)) @db.Uuid
  userId            String   @map("user_id") @db.Uuid
  accountId         String   @map("account_id") @db.Uuid
  fileName          String   @map("file_name")
  // Quantas transações foram gravadas; as excluídas depois à mão não descontam
  transactionCount  Int      @map("transaction_count")
  // Somado ao saldo inicial na importação (0 sem "Manter o saldo"); desfazer subtrai
  balanceAdjustment Int      @map("balance_adjustment")
  createdAt         DateTime @default(now()) @map("created_at")

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  account      Account       @relation(fields: [accountId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@index([userId])
  @@map("import_batches")
}
```

- `Transaction.importBatchId String? @map("import_batch_id") @db.Uuid`, com `importBatch ImportBatch? @relation(fields: [importBatchId], references: [id], onDelete: SetNull)` e `@@index([importBatchId])`.
- `User.importBatches` e `Account.importBatches`.
- Migration **aditiva** (`pnpm db:migrate --name import_batches`): uma tabela nova e uma coluna anulável. As transações existentes ficam com `NULL`.
- O `onDelete: Cascade` na conta só age numa conta sem transações, a única que o sistema deixa excluir, e leva junto um lote já esvaziado.

### `@repo/shared`

**`text.ts`** (novo): `foldText(text)` devolve o texto minúsculo, sem acento e com os espaços das pontas e os repetidos removidos. É a comparação da Dúvida 9 (categoria) e da Dúvida 10 (duplicada). Web e API usam a mesma função, para não discordarem sobre o que é duplicada.

**`imports.ts`** (novo):

- `IMPORT_MAX_FILE_BYTES = 1_048_576`, `IMPORT_MAX_ROWS = 1000`, `IMPORT_FILE_NAME_MAX_LENGTH = 255`.
- `IMPORT_MESSAGES`: os textos da spec ("O arquivo precisa ser .csv e ter até 1 MB.", "O arquivo tem mais de 1.000 linhas. Divida em partes.", `missingColumns(names)`, "O arquivo está vazio.", `rowError(line, message)` → "Linha 12: …", `adjustmentTooLarge`, `batchNotFound` "Importação não encontrada.", "Regras copiadas", "Não foi possível copiar as regras" etc.).

### API — módulo `imports` (novo; todas as rotas com `authenticate`)

| Rota                       | O que faz                                                                                                                                                                                                                                                                                                                     | Erros                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `POST /imports/duplicates` | `{ accountId, rows: [{ date, amount, description }] }` (até 1.000) → `{ duplicates: number[] }`, os índices das linhas iguais a uma transação já gravada na conta. Não grava nada. É `POST` porque 1.000 linhas não cabem numa query                                                                                          | 400 corpo inválido · 404 conta de outro usuário                                                    |
| `POST /imports`            | Grava o lote: `{ accountId, fileName, keepBalance, tags: string[], rows: [{ line, date, amount, description, categoryId, note }] }` (1 a 1.000 linhas). `amount` em centavos **com sinal**, como no banco. Devolve `{ id, fileName, account, transactionCount, income, expense, balanceAdjustment, initialBalance, balance }` | 400 com "Linha N: motivo" (RN04) ou `adjustmentTooLarge` · 404 conta ou categoria de outro usuário |
| `GET /imports/:id`         | `{ id, fileName, account: { id, name }, transactionCount, remainingCount, firstDate, lastDate, createdAt }`, para o chip e o período do extrato. `firstDate`/`lastDate` vêm das transações que ainda existem (`null` se o lote foi esvaziado)                                                                                 | 404 (de outro usuário ou inexistente)                                                              |
| `DELETE /imports/:id`      | Desfaz: `deleteMany` das transações do lote (os vínculos de tag vão em cascata), `account.update` com `initialBalance: { decrement: balanceAdjustment }` e `importBatch.delete`, num `$transaction`. Devolve `{ removedCount, initialBalance }`                                                                               | 404                                                                                                |

- **Arquivos** no formato do `accounts`: `imports.routes.ts`, `.controller.ts`, `.service.ts`, `.schema.ts`, e `imports.duplicates.ts` com a regra de duplicada.
- **Schema da linha** (`imports.schema.ts`): reaproveita as regras de transação. A data passa por `isIsoDate`, o valor é inteiro, diferente de zero e com módulo até `MAX_TRANSACTION_AMOUNT`, a descrição é obrigatória com até 80 caracteres, e a nota até 500. As tags usam o mesmo schema de `transactions.schema.ts`, exportado de lá. O erro de linha sai com o número da linha do arquivo, via `path` do zod → `IMPORT_MESSAGES.rowError`.
- **Tipo pelo sinal** (RN03, RN15): `amount < 0` é `EXPENSE` e `> 0` é `INCOME`. O service busca as categorias do usuário entre os ids das linhas, num `findMany` só. Categoria ausente responde 404 (`categoryNotFound`). Categoria do tipo errado responde 400 com "Linha N: Escolha uma categoria de despesa.".
- **Gravação** (RN11): numa só `prisma.$transaction(async (tx) => …)`:
  1. cria o lote;
  2. grava as transações num `createManyAndReturn`, com `importBatchId` e `userId`;
  3. resolve as tags e grava os vínculos de **todas** as transações num `createMany` (até 10.000 linhas);
  4. faz o `account.update` do saldo inicial.

  Qualquer erro desfaz tudo.

- **Ajuste do saldo** (RN13): com `keepBalance`, `balanceAdjustment = −(soma das linhas com data ≤ today())`. As linhas futuras não entram, porque o "saldo de hoje" (`getAccountBalances`) só soma até hoje: elas viram comprometido e mexem no saldo quando chegar o dia (ver "Decisões confirmadas"). O saldo inicial resultante precisa ficar entre `±MAX_INITIAL_BALANCE`, o limite do formulário de conta. Senão a API responde 400 `adjustmentTooLarge`, para a conta continuar editável.
- **Duplicadas** (RN09, Dúvida 10): `imports.duplicates.ts` busca, numa consulta só, as transações da conta entre a menor e a maior data das linhas (`select date, amount, description`). Ele monta as chaves `data|valor|foldText(descrição)` e devolve os índices das linhas cuja chave existe. As pontas de transferência da conta entram na comparação, porque também movem o saldo dela. A duplicada **dentro do arquivo** é do navegador: ele tem todas as linhas e refaz a conta a cada edição.
- **Corpo maior:** o `express.json()` global tem limite de 100 kB, e 1.000 linhas com nota passam disso. O `server.ts` ganha `app.use('/imports', express.json({ limit: '2mb' }))` **antes** do parser global. O body-parser marca o corpo como lido, e o global pula a requisição. As outras rotas continuam com 100 kB.
- **Isolamento** (RN01): toda consulta filtra por `userId`, e o `params` usa `z.uuid(IMPORT_MESSAGES.batchNotFound)` (404 para id malformado). Conta e categoria do corpo são buscadas com `userId`.

### API — transações (mudança de contrato, aditiva)

- `GET /transactions` e `GET /transactions/summary` ganham a query opcional `importBatch=<uuid>`. Em `buildStatementWhere`, ela vira `{ importBatchId }`, somado ao `userId` que já está no `where`: o lote de outro usuário devolve vazio. O resto do extrato não muda (RN16).
- Nenhuma resposta de transação muda.

### Web — domínio novo `domains/imports`

**`utils/`** (funções puras, testadas sem tela):

- `csv-decode.ts`: `decodeCsv(bytes)`. Tenta `TextDecoder('utf-8', { fatal: true })`, sem o BOM, e na falha lê como `windows-1252` (Dúvida 11).
- `csv-parse.ts`: `parseCsv(text)` → `{ separator, rows: string[][] }`. Detecta `;` ou `,` pelo cabeçalho, contando fora de aspas. Aceita campos entre aspas com `""`, `\r\n`/`\n` e quebra de linha dentro de aspas, e ignora linhas totalmente vazias (RN06).
- `import-file.ts`: `readImportFile(file)`. Confere extensão `.csv` e tamanho ≤ 1 MB antes de ler, arquivo vazio, até 1.000 linhas de dados e as colunas obrigatórias. Devolve o resumo da etapa 1 (nome, tamanho, linhas, separador) ou o erro com o motivo (CA03, CA04). As colunas são reconhecidas por `foldText`: `Descrição` = `descricao`, `VALOR` = `valor`. As desconhecidas são ignoradas (CA05).
- `import-rows.ts`: transforma cada linha numa `ImportRow`: `line` (número no arquivo, contando o cabeçalho), `date` (`DD/MM/AAAA` → ISO por `makeIsoDate`, ou `AAAA-MM-DD` validado por `isIsoDate`), `amount` (`toCents`, com sinal), `description`, `note` e o texto da categoria. Aplica as regras de linha (CA08) com as mensagens da spec.
- `category-match.ts`: o texto da categoria vira um id (Dúvida 9). Aceita `Categoria › Subcategoria` e `Categoria > Subcategoria`, compara por `foldText` e aceita o nome só da subcategoria quando ele é único entre as do tipo da linha. Uma categoria de outro tipo vira o aviso "Categoria “X” é de receita".
- `import-review.ts`: o estado da etapa 2. Para cada linha calcula o status (`error` › `warning` (categoria) › `duplicate` › `valid`), se está marcada e se **pode** ser marcada (RN07, RN08). Também cuida de:
  - duplicadas dentro do arquivo, em que a primeira ocorrência fica válida;
  - contagem das abas Todas · Com problema · Duplicadas;
  - totais de entradas e saídas das marcadas, o texto do botão e as "X linhas ficarão de fora" (CA07, CA10–CA12);
  - **"Categoria para as linhas sem categoria"**: cada linha guarda a origem da categoria (`file`, `bulk` ou `manual`). O campo preenche as linhas com aviso de categoria do tipo dele e as marca como `bulk`. As `bulk` acompanham uma nova escolha, editar a linha a torna `manual`, e limpar o campo devolve as `bulk` ao aviso (CA13, Dúvida 15).
- `import-wizard.ts`: o reducer do modal (etapa, conta, "Manter", arquivo, linhas, tags, categoria em lote, se há alteração, resultado). É testável sem tela e usado por `useImportWizard`.
- `import-rules.ts`: **a fonte única das regras** (Dúvida 14). Uma estrutura com obrigatórias, opcionais, formatos, limites e exemplo, que o bloco "Como montar o arquivo" desenha, e `importRulesText()`, que vira o texto copiado. Os limites vêm das constantes de `@repo/shared`.
- `import-template.ts`: o conteúdo do modelo `.csv` (cabeçalho e linhas de exemplo, com `;` e BOM UTF-8, para o Excel em pt-BR abrir com acento).

**`services/imports.ts`** + **`hooks/`**:

- `checkDuplicates`, `createImport`, `getImportBatch`, `undoImport`.
- `useImportBatch(id)`, com a query key `['imports', id]` e sem novas tentativas em 404.
- `useCreateImport` e `useUndoImport`, que chamam `invalidateTransactionQueries` e removem `['imports']`.
- `useDuplicateCheck`: uma consulta na entrada da etapa 2 com todas as linhas que têm data, valor e descrição válidos. Depois, a cada edição de data, valor ou descrição, refaz a consulta só da linha editada, com espera de 400 ms (`useDebouncedValue`).

**`components/`** (artboards `ImportarVazio`, `ImportarArquivo`, `ImportarConferir`, `ImportarPronto` e os `Mobile…`):

- `ImportButton`: "Importar" com ícone na topbar de Transações. No celular é só o ícone, com `aria-label="Importar"` (Dúvida 8).
- `ImportDialog`: o `Dialog` com as 3 etapas e o indicador `1 Arquivo → 2 Conferir → 3 Pronto`. O `onCancel` (Esc), o "Cancelar" e o "← Voltar" passam pelo "Descartar as alterações?" quando há correções (CA21, modelo `TransactionDetail`). Fica em tela cheia no celular, pelo `DialogHeader`.
- `ImportFileStep`: o `Select` de contas ativas, o interruptor "Manter o saldo atual da conta" (ligado, `role="switch"`), a área de arrastar com `<input type="file" accept=".csv,text/csv">` (o botão "escolha no computador" é o rótulo do input, acessível por teclado), o cartão do arquivo com "Remover", o erro com "Escolher outro arquivo", "Baixar modelo .csv" (`Blob` + link temporário) e o rodapé com o que falta (CA02).
- `ImportRules`: o bloco recolhível (`<details>`/`<summary>`) e o **ícone de copiar** no cabeçalho, fora do `<summary>` para clicar nele não abrir nem fechar o bloco:
  - é um `<button>` só com o ícone, sem borda nem fundo, com `aria-label="Copiar regras"`, `title="Copiar regras"` e `focus-ring`;
  - usa `navigator.clipboard.writeText(importRulesText())`;
  - na resposta, o ícone vira ✓ por 2 s, e uma região `aria-live="polite"` anuncia "Regras copiadas" ou "Não foi possível copiar as regras".
- `ImportReviewStep`: cabeçalho "arquivo → conta · saldo atual mantido", resumo, `ImportBulkFields` (o `TagInput` "Tags em todas as linhas" e os dois `Select` "Categoria para as linhas sem categoria": Despesa e Receita), `Tabs` com contagem e rodapé com "← Voltar", "X linhas ficarão de fora" e "Importar N transações".
- `ImportReviewTable` (desktop): checkbox (desabilitado quando a linha não pode ser marcada), linha, status com o motivo, data, descrição, categoria, valor (receita `text-positive`, despesa com a cor do artboard) e nota. A célula vira campo ao clicar ou com Enter e confirma com Enter ou ao sair. O status de cada linha fica no texto da célula (anunciado pelo leitor de tela, CA23).
- `ImportReviewCards` (celular): um cartão por linha, que abre para edição com "Concluir edição" (CA22).
- `ImportResultStep`: os estados importando, sucesso (contagem, conta, arquivo, linhas de fora, tags, entradas e saídas, bloco "SALDO" com o ajuste), desfeita e erro ("Nada foi salvo" com a mensagem da API e "Tentar de novo", que reenvia o mesmo estado, CA16). Mostra "Ver no extrato" e "Desfazer importação".
- `ImportBatchChip` + `UndoImportDialog`: no extrato filtrado, o chip "Importação: <arquivo>" com "×" e "Desfazer importação". O desfazer abre a confirmação num `Dialog` ("Desfazer a importação de N transações?") e mostra "Importação desfeita" no mesmo modal (CA18).

### Web — Transações (alterações)

- `statement-filters.ts`:
  - `importBatchId: string | null` em `StatementFilters` e `FILTER_PARAMS.importBatch = 'importacao'`, lido como um uuid só;
  - entra em `serializeStatementFilters`, em `hasNarrowingFilters` e em `toStatementQuery` (`importBatch`).
- **"Ver no extrato"** navega para `/transacoes?de=<firstDate>&ate=<lastDate>&importacao=<id>`: o período do lote vai explícito na URL, e o parser de período não muda (Dúvida 6). O "×" do chip tira o lote e devolve o período padrão (o mês atual), porque o período só estava ali por causa do lote.
- `StatementToolbar`: mostra o `ImportBatchChip` quando há `importBatchId`. Se `GET /imports/:id` responder 404, o parâmetro sai calado, como o detalhe (`?transacao=`).
- `TransactionsScreen`: o `ImportButton` entra nas `actions` da `Topbar`, antes de "Nova transação", e o screen controla o `ImportDialog`.
- `TransactionsEmptyState`: ganha a variante "Ainda sem transações? Importe um CSV" (`ImportarVazio.dc.html`) quando a lista está vazia, sem filtros que estreitam, e **nenhuma conta** (inclusive as arquivadas) tem `lastTransactionDate` (Dúvida 7). Os outros casos continuam como hoje.
- `icons.tsx`: `UploadIcon`, `CopyIcon` e `CheckIcon`, se ainda não existirem, no traço dos atuais.

## Arquivos

| Ação    | Arquivo                                                                                                                         | Motivo                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| alterar | `packages/database/prisma/schema.prisma` + migration `*_import_batches`                                                         | `ImportBatch` e `Transaction.importBatchId`          |
| criar   | `packages/shared/src/{text,imports}.ts` + specs; alterar `index.ts`                                                             | `foldText`, limites e mensagens                      |
| criar   | `apps/api/src/modules/imports/imports.{routes,controller,service,schema,duplicates}.ts` + specs                                 | Módulo novo                                          |
| alterar | `apps/api/src/server.ts`                                                                                                        | Parser de 2 MB em `/imports` e montar o router       |
| alterar | `apps/api/src/modules/transactions/transactions.{schema,filters}.ts`                                                            | Query `importBatch`; exportar o schema `tags`        |
| alterar | `apps/api/src/isolation.spec.ts`                                                                                                | As 4 rotas com a sessão de outro usuário             |
| criar   | `apps/web/src/domains/imports/{utils,services,hooks,components}/…`                                                              | Domínio novo                                         |
| alterar | `domains/transactions/{utils/statement-filters.ts,components/{TransactionsScreen,StatementToolbar,TransactionsEmptyState}.tsx}` | Botão, estado vazio, filtro e chip do lote           |
| alterar | `apps/web/src/shared/components/icons.tsx`                                                                                      | Ícones de importar, copiar e ✓                       |
| alterar | `CLAUDE.md`                                                                                                                     | Rotas, tabela e telas novas no parágrafo de abertura |

## Testes

- **Shared:** `text.spec.ts` (acento, maiúscula, espaços); `imports.spec.ts` (mensagens com número da linha).
- **API:**
  - `imports.schema.spec.ts`: valor zero, acima do máximo, descrição vazia ou com 81 caracteres, nota com 501, mais de 1.000 linhas e o número da linha na mensagem.
  - `imports.routes.spec.ts`:
    - grava receitas e despesas com o sinal certo e o lote (CA20);
    - tags em todas as transações (CA13);
    - "Manter" ligado: o saldo de hoje igual, o saldo inicial ajustado e linha futura fora do ajuste (CA14);
    - desligado: o saldo muda e o saldo inicial fica igual (CA15);
    - uma linha com categoria do tipo errado faz **nada** ser gravado, nem lote nem ajuste (CA16);
    - `adjustmentTooLarge`;
    - um corpo de 1.000 linhas com nota passa do limite de 100 kB e é aceito;
    - `GET /imports/:id` com o período;
    - `DELETE` depois de editar uma transação e o saldo inicial volta somando o ajuste (CA18), lote esvaziado à mão ainda desfaz;
    - importadas aparecem em `GET /transactions`, no resumo e em `GET /budgets/progress` (CA20).
  - `imports.duplicates.spec.ts`: igual sem acento ou maiúscula, valor com outro sinal não é duplicada, outra conta não é duplicada (CA10).
  - `transactions.filters.routes.spec.ts`: `importBatch` na lista e no resumo; lote de outro usuário dá vazio (CA17).
  - `isolation.spec.ts`: conta, categoria e lote de outro usuário nas 4 rotas (CA19). O `route-coverage.spec.ts` passa sem mudar `PUBLIC_ROUTES`.
- **Web — utils:**
  - `csv-decode.spec.ts` e `csv-parse.spec.ts`: UTF-8 com e sem BOM, Windows-1252, `;`/`,`, aspas e linhas vazias (CA03).
  - `import-file.spec.ts`: extensão, 1 MB, 1.001 linhas, vazio, colunas faltando, colunas fora de ordem, com acento e a mais (CA04, CA05).
  - `import-rows.spec.ts` (CA08), `category-match.spec.ts` (CA09) e `import-review.spec.ts` (status, marcação, abas, totais, duplicada no arquivo, categoria em lote; CA07, CA09–CA13).
  - `import-wizard.spec.ts` (alteração pendente, voltar, trocar arquivo; CA21) e `import-rules.spec.ts` (o texto copiado traz os limites das constantes).
- **Web — componentes** (jsdom, services mockados):
  - `ImportDialog.spec.tsx`: abre pelo botão e pelo estado vazio (CA01), "Continuar" desabilitado com a mensagem (CA02), arquivo válido e com erro (CA03, CA04), modelo e "Copiar regras" com `navigator.clipboard` mockado (CA06).
  - `ImportReviewStep.spec.tsx`: editar célula corrige a linha, categoria em lote, abas, botão e rodapé (CA07–CA13), descartar (CA21).
  - `ImportResultStep.spec.tsx`: sucesso com saldo, erro com "Tentar de novo" e desfazer (CA14, CA16, CA18).
  - `TransactionsScreen.spec.tsx`: chip do lote e "×" (CA17), estado vazio (Dúvida 7).
  - `statement-filters.spec.ts`: `?importacao=`.
- **Só manual:** CA22 (cartões no celular, parte visual), CA23 (teclado e leitor de tela), CA24 (comparação com os artboards) e a parte visual de CA01, CA06 e CA17.

## Riscos e rollback

| Risco                                                                  | Mitigação                                                                                                                                                |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Corpo de 1.000 linhas recusado pelo limite de 100 kB do `express.json` | Parser de 2 MB só em `/imports`, montado antes do global; teste de rota com 1.000 linhas e nota                                                          |
| Ajuste estourar o inteiro de 32 bits do saldo inicial                  | O resultado fica limitado a `±MAX_INITIAL_BALANCE`, com 400 claro e nada gravado                                                                         |
| Gravação de 1.000 transações + 10.000 vínculos lenta ou parcial        | Uma instrução por tabela (`createManyAndReturn`, `createMany`) dentro de um `$transaction`; erro desfaz tudo                                             |
| Tabela de 1.000 linhas editáveis pesada no navegador                   | Só a célula em edição vira campo; o resto é texto. Sem virtualização (pediria dependência). Se pesar na verificação manual, registro em "Fora do escopo" |
| Navegador e API discordarem sobre duplicada ou validade                | Mesmas constantes e o mesmo `foldText` de `@repo/shared`; a API revalida tudo na gravação                                                                |
| `navigator.clipboard` indisponível (HTTP sem `localhost`, permissão)   | O erro vira "Não foi possível copiar as regras"; o bloco continua legível para copiar à mão                                                              |
| Estado vazio errado para quem só tem transações futuras                | `lastTransactionDate` só conta até hoje: esse usuário veria "Importe um CSV", que é inofensivo. Registrado no `implementation.md`                        |

**Rollback:** reverter os commits e aplicar uma migration que remove a coluna `transactions.import_batch_id` e a tabela `import_batches`. As transações importadas continuam como transações comuns, e os saldos iniciais ajustados ficam como estão: o rollback **não** desfaz lotes. Para desfazer um lote, use o "Desfazer" antes do rollback. O contrato só ganhou rotas e uma query opcional, então o web anterior continua funcionando.

## Decisões confirmadas (dev, 2026-12-19)

1. **Ajuste só com as linhas até hoje.** A RN13 diz "inverso do total importado" e "o saldo de hoje não muda". Com linhas de data futura (Dúvida 13), as duas coisas não valem juntas. O plano segue "o saldo de hoje não muda" e deixa as futuras fora do ajuste: elas entram no saldo quando chegar o dia, como comprometido.
2. **Limite do saldo inicial ajustado** em ±R$ 10.000.000,00, o mesmo do formulário de conta. Passou disso, a importação é recusada com "nada foi salvo".
3. **"×" do chip** tira o lote e volta ao mês atual, porque o período tinha vindo do lote.

## Autorizações necessárias

- [x] Migration / `schema.prisma`: tabela `import_batches` e coluna anulável `transactions.import_batch_id` (aditiva)
- [ ] Nova dependência: não precisa (parser de CSV próprio)
- [x] Mudança de contrato de API: rotas novas autenticadas `POST /imports/duplicates`, `POST /imports`, `GET /imports/:id` e `DELETE /imports/:id`; query `importBatch` em `GET /transactions` e `/summary`; limite de corpo de 2 MB só em `/imports`
- [ ] Mudança em autenticação ou sessão: não precisa
