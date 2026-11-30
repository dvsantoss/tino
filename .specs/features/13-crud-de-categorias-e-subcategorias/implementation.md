# Implementação — #13 CRUD de categorias e subcategorias

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-30 · **Branch:** `feat/13-crud-de-categorias-e-subcategorias` (sem git neste diretório: nada foi commitado)
- **Feito:** T01 a T11 (constantes, API completa, `Tabs`, serviço/hooks/schema/utils, tela com abas e painel enxuto, formulários, exclusão com destino, docs).
- **Falta:** só a verificação visual e de teclado, que é do dev (CA17, CA18 e a parte visual de CA05, CA08 e CA13). Não é bloqueio externo: nenhum trabalho de código pendente.
- **Próximo passo:** o dev confere o roteiro de "Como testar" no navegador e confirma os ⚠️; depois commit. O resto do painel de detalhe está na issue #51 (T46).

## O que foi implementado

### Banco

Nada: sem migration nem mudança em `schema.prisma`.

### API

- `modules/categories/`: `categories.schema.ts`, `categories.totals.ts`, `categories.service.ts`, `categories.controller.ts`, `categories.routes.ts`, montado no `server.ts` depois do `currentUser`.
- `GET /categories` (lista plana com `transactionCount`, `monthCount`, `monthTotal`, o pai somando as subcategorias), `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id?moveTo=<id>`.
- Subcategoria herda tipo e cor do pai; a cor do pai leva as subcategorias junto; tipo nunca muda; nome repetido (mesmo usuário, tipo e pai, sem diferenciar maiúsculas) responde 409.
- Excluir: com transações exige `moveTo` (400 sem ele); valida destino (do usuário, mesmo tipo, fora da categoria e das subcategorias dela); move as transações, apaga orçamentos e subcategorias e depois a categoria, tudo em `prisma.$transaction`.

### Web

- `shared/components/Tabs.tsx` (e na vitrine `/design`) e `shared/components/DialogHeader.tsx`.
- `domains/categories/`: `services`, `hooks`, `schemas/category-form.schema.ts`, `utils/{category-tree,delete-targets,color-names}.ts` e os componentes `CategoriesScreen`, `CategoryList`, `CategoryRow`, `CategoryDetail`, `CategoryFormDialog`, `CategoryDeleteDialog`, `ColorPicker`.
- `app/(app)/categorias/page.tsx` monta a tela.
- Em `@repo/shared`: `categories.ts` (tipos, limite do nome, cores, mensagens).

## Decisões

| Data       | Decisão                                                                                          | Por quê                                                                                                                                          | Quem decidiu |
| ---------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| 2026-11-30 | Painel de detalhe enxuto; o resto na issue #51                                                   | A issue #13 deixa os gráficos de fora; partes dependem de T15/T16, T19/T20 e T29                                                                 | dev          |
| 2026-11-30 | Ordem da lista: maior total do mês primeiro                                                      | Pedido do dev (Dúvida 10)                                                                                                                        | dev          |
| 2026-11-30 | Demais dúvidas (2 a 9, 11 a 13) seguem as sugestões da spec                                      | Aceitas pelo dev                                                                                                                                 | dev          |
| 2026-11-30 | Exclusão num componente próprio (`CategoryDeleteDialog`), não como passo do `CategoryFormDialog` | O Excluir fica no painel, fora do formulário de edição; um componente por assunto                                                                | agente       |
| 2026-11-30 | `DialogHeader` novo em `shared`, sem mexer no `AccountFormDialog`                                | Evita copiar o cabeçalho; refatorar a conta não foi pedido (ver "Fora do escopo encontrado")                                                     | agente       |
| 2026-11-30 | `moveTo` validado no controller, não no `validate`                                               | O Express 5 não deixa trocar `req.query`, e o `validate` só sabe corpo e params                                                                  | agente       |
| 2026-11-30 | Constantes de tipo conferidas por teste de valores, não por import do banco                      | `@repo/shared` não pode depender de `@repo/database` (a dependência é no sentido contrário); o `tsc` da API confere a compatibilidade com o enum | agente       |

## Tentado e descartado

- Conferir o enum do banco dentro do `@repo/shared` — dependência circular entre pacotes; a compatibilidade ficou com o `tsc` da API.

## Pegadinhas

- **`-0` no total:** negar zero em JavaScript dá `-0`, e `toEqual` o distingue de `0`. O total usa `0 - soma`.
- **Chave repetida em objeto do Prisma:** `{ id: moveTo, id: { notIn } }` compila em JS, mas a segunda chave apaga a primeira e o destino deixaria de ser checado; o `tsc` acusou. Usa `AND: [{ id: moveTo }, { id: { notIn } }]`.
- **TanStack Query chama o `mutationFn` com um segundo argumento** (contexto): nos testes, confira `mock.calls[0][0]`, não `toHaveBeenCalledWith`.
- **Dois "Salvar" no DOM** (cabeçalho do celular e rodapé do desktop): o CSS esconde um, o jsdom não; os testes clicam o primeiro, como no de contas.
- **A categoria excluída some da lista, mas a seleção só se corrige porque `resolveSelectedId` cai na primeira** quando o id não existe mais; não há `useEffect`.
- **`DELETE` sem destino com transações responde 400, não 409:** é erro de entrada (falta o parâmetro), não conflito de estado.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                       | Onde                                                | Severidade | O que estava sendo feito               |
| ---------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------- | ---------- | -------------------------------------- |
| 2026-11-30 | O `AccountFormDialog` tem uma cópia privada do `DialogHeader`, agora duplicada em `shared` | `domains/accounts/components/AccountFormDialog.tsx` | baixa      | Criando o `DialogHeader` compartilhado |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                              |
| ---- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅ (visual ⚠️)    | `categories.routes.spec.ts` (POST) · `CategoriesScreen.spec.tsx` "cria uma categoria…"                                                 |
| CA02 | ✅                | rota "cria a subcategoria com o tipo e a cor do pai" · tela "cria uma subcategoria só com o nome…"                                     |
| CA03 | ✅                | rota "recusa subcategoria dentro de subcategoria"                                                                                      |
| CA04 | ✅                | rota "renomeia a categoria…" · tela "edita nome e cor…" e "edita só o nome de uma subcategoria"                                        |
| CA05 | ✅ (visual ⚠️)    | rota "troca a cor do pai e leva as subcategorias junto" · tela "edita nome e cor…"                                                     |
| CA06 | ✅                | rota "recusa nome repetido…" e "aceita o mesmo nome em outro tipo…" · tela "transforma o 409 em erro no campo nome…"                   |
| CA07 | ✅                | rota "exclui a categoria sem transações junto com as subcategorias" · tela "só confirma quando a categoria não tem transações…"        |
| CA08 | ✅ (visual ⚠️)    | tela "com transações, pede o destino e só habilita Excluir depois de escolher"                                                         |
| CA09 | ✅                | rota "move as transações da categoria e das subcategorias para o destino" e "apaga os orçamentos…"                                     |
| CA10 | ✅                | rota "recusa destino de outro tipo, a própria categoria, uma subcategoria dela ou de outro usuário" · tela "lista como destino só…"    |
| CA11 | ✅                | rota "trata as categorias padrão como as demais" (PATCH e DELETE, com `createDefaultCategories`)                                       |
| CA12 | ✅                | rota "soma as subcategorias no pai e separa o mês do histórico" · tela "lista a aba de despesas do maior total para o menor…"          |
| CA13 | ✅ (visual ⚠️)    | `Tabs.spec.tsx` · tela "mostra as abas com a contagem…" e "alterna entre as abas…"                                                     |
| CA14 | ✅ (visual ⚠️)    | tela "mostra o estado vazio da aba sem categorias, sem painel"                                                                         |
| CA15 | ✅                | rota: lista, POST (pai), PATCH, DELETE (destino) e 404 de outro usuário e de id malformado                                             |
| CA16 | ✅                | tela "mostra o erro e tenta de novo" · "mostra o erro de falha ao salvar sem perder o digitado…" · "mostra o erro de falha ao excluir" |
| CA17 | ⚠️ não verificado | o jsdom não tem inércia nem foco real: depende do dev no navegador                                                                     |
| CA18 | ⚠️ não verificado | depende do dev comparar com `Categorias.dc.html`                                                                                       |
| CA19 | ✅                | tabela "Validações" abaixo                                                                                                             |

## Validações

| Data       | Comando             | Resultado                                                  |
| ---------- | ------------------- | ---------------------------------------------------------- |
| 2026-11-30 | `pnpm lint`         | passou, sem erros                                          |
| 2026-11-30 | `pnpm format:check` | passou                                                     |
| 2026-11-30 | `pnpm typecheck`    | passou nos 4 projetos                                      |
| 2026-11-30 | `pnpm test`         | shared 283, web 195, database 25, api 105 — todos passando |
| 2026-11-30 | `pnpm build`        | passou; `/categorias` aparece nas rotas estáticas do web   |

`pnpm test:cov` não foi rodado.

## Divergências do design

- `Categorias.dc.html` — fica de fora o botão "Regras automáticas", o bloco "Regras de categorização" e, no painel, a variação "vs outubro", o gráfico de 12 meses, as barras de subcategorias, "Onde mais gastou" e "Ver transações": issue #51 e T29.
- `Categorias.dc.html` — o total grande do painel usa `text-[40px]` no celular e `text-[56px]` a partir de `md`; o artboard só tem o tamanho desktop.
- O artboard não tem formulário, confirmação de exclusão nem versão mobile: seguem o padrão do formulário de contas (Dúvidas 11 e 12).
- O cinza de apoio é `#66635d`, não `#6B6862` (já era assim no tema, por contraste).

## Como testar

Pré-requisito: `pnpm db:up`, `pnpm db:seed` e `pnpm dev`; abrir `/categorias`.

1. **Lista:** a aba Despesas mostra 7 categorias (a do seed) do maior total do mês para o menor; "Alimentação" abre com Mercado, Restaurantes e Delivery, e os números dela somam as subcategorias. A coluna do total tem o nome do mês atual.
2. **Criar:** "Nova categoria" → nome, tipo, cor → Salvar. Ela aparece na aba do tipo, selecionada. Repita o nome para ver o erro no campo.
3. **Subcategoria:** selecione uma categoria → "+ subcategoria" → só o nome. Confirme que não pede tipo nem cor.
4. **Editar:** Editar no painel → troque o nome e a cor; as subcategorias passam para a nova cor. O tipo não aparece.
5. **Excluir sem transações:** crie uma categoria nova e exclua. Some da lista.
6. **Excluir com transações:** exclua "Alimentação": o diálogo mostra a quantidade de transações, avisa das subcategorias e só habilita "Excluir" depois de escolher um destino. Depois, o destino ganha as transações.
7. **Teclado (CA17):** Tab até "Nova categoria", Enter abre; Esc fecha e o foco volta ao botão; as setas trocam as abas e as cores.
8. **Celular (CA18):** com a janela estreita, a lista ocupa a largura toda e o painel fica embaixo.

## Para os guidelines

- Query string de `DELETE`/`GET` não passa pelo `validate` (Express 5 não deixa trocar `req.query`): validar no controller com `safeParse` e lançar `ValidationError`. Vale subir para o `backend.md` se outra rota precisar.
- `DialogHeader` já está registrado no `frontend.md`; o `AccountFormDialog` deveria passar a usá-lo numa próxima mudança em contas.
