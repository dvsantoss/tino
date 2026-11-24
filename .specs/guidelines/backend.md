# Backend — `apps/api` e `packages/*`

Complementa a seção Arquitetura do [`CLAUDE.md`](../../CLAUDE.md). Em caso de conflito, vale o `CLAUDE.md`.

## Antes de escrever

- Procure um módulo análogo em `apps/api/src/modules/` e siga o formato dele. Enquanto não houver nenhum, siga este guia: o primeiro módulo criado vira o modelo dos próximos.
- **Tudo em inglês**: as tabelas são em inglês (`User`, `Account`, `Category`, `Transaction`, `Budget`), então módulos, funções e arquivos também (`modules/transactions`, `listTransactions`, `createAccount`). Em pt-BR, só comentários e mensagens ao usuário.

## Módulo

- `<dominio>.routes.ts` → `.controller.ts` → `.service.ts`, com `.schema.ts` (zod) e `.spec.ts` ao lado do arquivo testado.
- O controller só lê a requisição e devolve a resposta; a regra de negócio fica no service.
- Imports pelos aliases `@modules/*` e `@shared/*`, sempre com extensão `.js`.
- Arquivo grande demais vira arquivos por responsabilidade no mesmo módulo (`transactions.recurrence.ts`, `transactions.import.ts`), não uma pasta `utils` genérica.

## Dados do usuário

- Toda rota de dados é autenticada e o service recebe o id do usuário logado — nunca do corpo ou da query.
- Toda consulta filtra por esse usuário, inclusive buscas por id: registro de outro usuário responde `NotFoundError`, como se não existisse.

## Dinheiro e datas

- **Dinheiro é centavo inteiro** em todo lugar: no banco (`Int`), nos cálculos e no JSON da API (`123456` = R$ 1.234,56). A conversão de/para reais usa os helpers de dinheiro (issue T05).
- **Data de transação é data, não instante**: `YYYY-MM-DD`, guardada como `@db.Date`, sem conversão de fuso. Uma despesa de 31/10 é de 31/10 em qualquer lugar.
- Períodos ("o mês", "últimos 6 meses") são intervalos dessas datas, montados pelos helpers de período — nunca com `Date` em UTC.

## Entrada, saída e erros

- Valide a entrada com o middleware `validate` e um schema zod em `<dominio>.schema.ts`.
- Paginação e ordenação ficam num helper único em `shared/`. Crie no primeiro uso; depois, não reimplemente.
- Erros: lance as classes de `shared/errors/http-error.ts` (`NotFoundError`, `ConflictError`, `ValidationError`…). Mensagens ao usuário em pt-BR, sem stack trace nem detalhe interno.
- Mudar rota, payload ou código de erro é mudança de contrato: precisa estar no plano e ter autorização.
