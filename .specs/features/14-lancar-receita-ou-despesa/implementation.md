# Implementação — #14 Lançar receita ou despesa

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-01 · **Branch:** `feat/14-lancar-receita-ou-despesa`
- **Feito:** T01 a T09. `POST /transactions`, o modal do desktop, a tela cheia do celular, o atalho `N`, o botão nas topbars e o "+" da tab bar. Testes, lint, formatação, tipos e build passam.
- **Falta:** só a verificação manual do dev no navegador: CA17, CA18 e a parte visual de CA01, CA02, CA06 e CA20 (ver "Como testar"). Não há trabalho de código pendente.
- **Próximo passo:** o dev segue o roteiro de "Como testar" e marca os ⚠️.

## O que foi implementado

### Banco

Nada. Sem migration.

### API

- Módulo `modules/transactions` com `POST /transactions` (`schema`, `service`, `controller`, `routes`), montado no `server.ts` depois de `categoriesRouter`.
- O corpo leva `amount` positivo. O service grava negativo na despesa e positivo na receita.
- Conta e categoria são buscadas com `userId`: de outro usuário ou inexistente responde 404. Conta arquivada responde 400, e categoria de outro tipo também (mensagem por tipo).
- Descrição vazia grava o nome da categoria ("Lazer" ou "Lazer › Shows").
- A resposta traz o valor com sinal e a data `YYYY-MM-DD`.
- `@repo/shared`: `transactions.ts` (`TRANSACTION_TYPES`, `ENTRY_TYPES`, `MAX_TRANSACTION_AMOUNT`, `TRANSACTION_DESCRIPTION_MAX_LENGTH`, `TRANSACTION_MESSAGES`) e `addDays` em `dates.ts`.

### Web

- **Moldura:**
  - `NewTransactionContext` (aberto/fechado, com `open`/`close` estáveis);
  - o "+" da tab bar virou botão;
  - `NEW_TRANSACTION_HREF` e a página `/transacoes/nova` foram removidos;
  - o `app/(app)/layout.tsx` monta o provider e o `NewTransactionHost`.
- **`shared/hooks`:** `useMediaQuery` (`useSyncExternalStore` sobre `matchMedia`) e `useKeyboardShortcut` (com `useEffectEvent`).
- **`shared/components/icons`:** `ChevronRightIcon`, `ChevronLeftIcon` e `CalendarIcon`.
- **`shared/testing/fixtures.ts`:** `account()` e `category()` para os testes.
- **`domains/transactions`:**
  - `services/transactions.ts`;
  - `hooks/useCreateTransaction.ts`, que invalida `['accounts']`, `['categories']` e `['transactions']`;
  - `hooks/useNewTransactionForm.ts`, o estado único dos dois layouts;
  - `schemas/transaction-form.schema.ts`;
  - `utils/`: `keypad`, `quick-dates`, `default-account`, `category-options` e `shortcut-label`;
  - `components/`:
    - `NewTransactionHost`: o `Dialog`, a tecla `N`, o carregamento e os estados;
    - `NewTransactionPanel`: escolhe o layout;
    - `NewTransactionForm`: o desktop;
    - `MobileNewTransactionForm`: o celular, com os passos;
    - `TypeToggle`, `CategoryChips` e `NewTransactionButton`.
- **Topbars:** a Visão geral e Transações passam `actions={<NewTransactionButton />}`. O botão só aparece a partir de `md`.

## Decisões

| Data       | Decisão                                                                                                                                                                                                     | Por quê                                                                                                                                                   | Quem decidiu |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-01 | Id malformado **no corpo** responde 400 ("Escolha uma conta." / "Escolha uma categoria."); de outro usuário, 404                                                                                            | O `validate` só converte em 404 os `params`. No corpo, um id malformado é um campo mal preenchido. O plano citava 404 para os dois casos                  | agente       |
| 2026-12-01 | Arquivo extra `NewTransactionPanel.tsx`, fora da lista do plano                                                                                                                                             | É quem chama o hook uma vez e escolhe entre os dois layouts; sem ele, o host misturaria carregamento e formulário                                         | agente       |
| 2026-12-01 | O conteúdo do modal desmonta ao fechar, em vez de um `formKey`                                                                                                                                              | Cada abertura começa limpa e só busca contas e categorias quando o modal abre. O `<dialog>` continua montado, então o foco volta a quem abriu             | agente       |
| 2026-12-01 | Foco no valor via `requestAnimationFrame`                                                                                                                                                                   | O efeito do filho roda antes do `showModal()` do `Dialog` pai; com o `<dialog>` ainda fechado, o `focus()` não pega                                       | agente       |
| 2026-12-01 | O modal fecha quando a rota muda                                                                                                                                                                            | Os links "Criar conta" e "Criar categoria" ficam dentro do modal, que senão continuaria aberto sobre a tela nova                                          | agente       |
| 2026-12-01 | Erro 4xx da API aparece como alerta do formulário, com a mensagem dela                                                                                                                                      | As recusas da API (conta arquivada, categoria do tipo errado, 404) já trazem o texto certo; 5xx e rede viram "Não foi possível salvar."                   | agente       |
| 2026-12-01 | Teclado do celular para em 9 dígitos (R$ 9.999.999,99)                                                                                                                                                      | É o limite do artboard e fica abaixo do teto de R$ 10 milhões; o teto continua valendo no desktop e na API                                                | agente       |
| 2026-12-01 | Chips na ordem da tela de Categorias (maior total do mês primeiro)                                                                                                                                          | Mesma ordem nas duas telas; o artboard mostra uma ordem fixa de exemplo                                                                                   | agente       |
| 2026-12-01 | Campo de valor do desktop sem `focus-ring`                                                                                                                                                                  | Pedido do dev: o contorno aparecia ao clicar e digitar (em campo de texto o foco é sempre "visível"). A linha de baixo em Tinta e o cursor marcam o campo | dev          |
| 2026-12-01 | Campo de valor do desktop formata enquanto digita (`formatTypedAmount`): só os dígitos contam e entram pelos centavos, com vírgula e ponto automáticos (`7` → `0,07`, `123456` → `1.234,56`), até 9 dígitos | Pedido do dev; é a mesma regra do teclado do celular (`digitsToAmount`). Efeito: colar "12" vira R$ 0,12, e o cursor sempre vai para o fim do campo       | dev          |

## Tentado e descartado

- `useRef` atualizado durante o render para guardar o `onPress` do atalho: o lint `react-hooks/refs` recusa. Ficou o `useEffectEvent` do React 19.
- Esconder por CSS um dos layouts (desktop/celular): os campos ficariam duplicados no DOM. Ficou o `useMediaQuery`, como no plano.

## Pegadinhas

- **`DialogHeader` tem dois "Cancelar"** (o do celular só é escondido por CSS). No jsdom os dois existem: use `getAllByRole`.
- **`showPicker()` não existe no jsdom** nem em navegadores antigos. O botão de calendário cai no `focus()` do `<input type="date">` escondido, e os testes mudam a data com `fireEvent.change`.
- **Data fixa nos testes:** `vi.useFakeTimers({ toFake: ['Date'], now })`. Falsificar todos os timers trava o `user-event`.
- **Atalho `N`** não dispara com um `<dialog open>` na página, então não abre por cima do formulário de conta ou de categoria.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                   | Onde                                                             | Severidade | O que estava sendo feito            |
| ---------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ---------- | ----------------------------------- |
| 2026-12-01 | `AccountFormDialog` tem uma cópia local do `DialogHeader`, igual à de `shared/components/DialogHeader` | `apps/web/src/domains/accounts/components/AccountFormDialog.tsx` | baixa      | Reaproveitar o `DialogHeader` (T06) |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                               |
| ---- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅ / ⚠️ visual    | `NewTransactionHost.spec.tsx` (abre pelo botão), `NewTransactionForm.spec.tsx` (foco no valor); fidelidade ao artboard é manual                                         |
| CA02 | ✅ / ⚠️ visual    | `TabBar.spec.tsx`, `NewTransactionContext.spec.tsx` (+ abre), `keypad.spec.ts`, `MobileNewTransactionForm.spec.tsx` (7,6,0,0,0 → 760,00)                                |
| CA03 | ✅                | `NewTransactionForm.spec.tsx` ("abre com Despesa e Hoje marcados…")                                                                                                     |
| CA04 | ✅                | `transactions.schema.spec.ts`, `transactions.routes.spec.ts`, `transaction-form.schema.spec.ts`, testes de valor vazio/zero no desktop e no celular                     |
| CA05 | ✅                | `NewTransactionForm.spec.tsx` ("na receita, só lista categorias de receita…"), `category-options.spec.ts`                                                               |
| CA06 | ✅ / ⚠️ visual    | `transactions.routes.spec.ts` (sinal, saldo e total do mês), `useCreateTransaction.spec.tsx` (invalidações); ver os números mudando nas telas é manual                  |
| CA07 | ✅                | `NewTransactionForm.spec.tsx` ("com Criar outra, mantém tipo, conta e data…")                                                                                           |
| CA08 | ✅                | `useKeyboardShortcut.spec.ts`, `NewTransactionHost.spec.tsx` (N abre; N num campo só digita)                                                                            |
| CA09 | ✅                | `NewTransactionForm.spec.tsx` ("salva com Ctrl+Enter"), `shortcut-label.spec.ts`                                                                                        |
| CA10 | ✅                | `quick-dates.spec.ts` (22h de 30/11 em São Paulo), `dates.spec.ts` (`addDays`), testes de Ontem e de outra data no desktop e no celular, `transactions.routes.spec.ts`  |
| CA11 | ✅                | `NewTransactionHost.spec.tsx` (só contas ativas), `default-account.spec.ts`, `transactions.routes.spec.ts` (arquivada → 400)                                            |
| CA12 | ✅                | `transactions.routes.spec.ts` (404 para conta e categoria de outro usuário; `userId` do corpo ignorado)                                                                 |
| CA13 | ✅                | `transactions.routes.spec.ts` e `transactions.schema.spec.ts` (tipo errado, valor e data inválidos, mesmas mensagens de `TRANSACTION_MESSAGES`)                         |
| CA14 | ✅                | `transactions.routes.spec.ts` ("não muda o saldo de hoje com data futura")                                                                                              |
| CA15 | ✅                | `NewTransactionHost.spec.tsx` (sem conta ativa), `NewTransactionForm.spec.tsx` (sem categoria do tipo)                                                                  |
| CA16 | ✅                | `NewTransactionForm.spec.tsx` (erro da API mantém o digitado; falha de rede)                                                                                            |
| CA17 | ⚠️ não verificado | Manual (dev): o jsdom não tem inércia nem foco real                                                                                                                     |
| CA18 | ⚠️ não verificado | Manual (dev): comparar com `NovaTransacao.dc.html` e `MobileNovaTransacao.dc.html`                                                                                      |
| CA19 | ✅                | Ver "Validações"                                                                                                                                                        |
| CA20 | ✅ / ⚠️ visual    | `transactions.routes.spec.ts` (subcategoria soma nela e no pai), `NewTransactionForm.spec.tsx` e `MobileNewTransactionForm.spec.tsx` (escolher e enviar a subcategoria) |

## Validações

| Data       | Comando             | Resultado                                                        |
| ---------- | ------------------- | ---------------------------------------------------------------- |
| 2026-12-01 | `pnpm lint`         | ✅ sem erros                                                     |
| 2026-12-01 | `pnpm format:check` | ✅                                                               |
| 2026-12-01 | `pnpm typecheck`    | ✅                                                               |
| 2026-12-01 | `pnpm test:cov`     | ✅ shared 314 · web 312 · database 25 · api 159 testes           |
| 2026-12-01 | `pnpm build`        | ✅ API e web; `/transacoes/nova` não aparece mais entre as rotas |

## Divergências do design

- `NovaTransacao.dc.html`: o seletor de tipo tem duas opções (sem Transferência, T18). Ficaram de fora "Compra parcelada" (T27), "Repetir" (T28), "Tags" e "Sugerida pela regra…" (T29), e o "· fatura dez" do cartão.
- `NovaTransacao.dc.html`: com uma data que não é Hoje nem Ontem, o botão de calendário fica marcado e a data aparece embaixo, em `type-note` ("5 out"). O artboard não mostra esse estado.
- `NovaTransacao.dc.html`: a dica do Salvar é "⌘↵" no Mac e "Ctrl ↵" nos outros sistemas. O "Atalho: N" do cabeçalho do artboard não foi reproduzido, porque ali o cabeçalho é o da página de exemplo; o botão leva `aria-keyshortcuts="N"`.
- `NovaTransacao.dc.html`: o campo Subcategoria (RN11) não existe no artboard. Ele aparece abaixo de Categoria quando a escolhida tem subcategorias, com o próprio rótulo ("SUBCATEGORIA") e os mesmos chips, como os demais campos.
- `MobileNovaTransacao.dc.html`:
  - a descrição é um campo editável no lugar do texto de exemplo;
  - sem a linha Parcelas;
  - linhas sem escolha mostram "Escolher";
  - o valor vazio aparece como "0,00" em Névoa;
  - os passos Categoria, Conta e Data não têm artboard e seguem as linhas de 52px.

## Como testar

1. **Dados de partida:** `pnpm db:up`, `pnpm db:seed` e `pnpm dev`. O usuário é Davi, com 12 meses de transações.
2. **Desktop (≥ 768px), na Visão geral:** clique em "Nova transação".
   - O modal abre com Despesa e Hoje marcados e o cursor no valor.
   - Digite 760,00 e "Ingresso festival", escolha Lazer e uma subcategoria, e salve com `⌘↵`/`Ctrl+↵`.
   - O modal fecha. Em Contas, o saldo da conta cai R$ 760,00; em Categorias, o total do mês de Lazer e da subcategoria sobe.
3. **Atalho:** em Contas, aperte `N` com o foco fora de campos: o modal abre. Com um campo focado, `N` só digita.
4. **Criar outra:** marque "Criar outra depois de salvar" e salve.
   - O modal continua aberto e limpo, com o aviso, e o mesmo tipo, conta e data.
   - Ao fechar e abrir de novo, a opção continua marcada.
5. **Validação:** salve sem valor (erro no valor) e sem categoria (erro na categoria).
6. **Teclado e foco (CA17):** só com Tab, preencha e salve; abra de novo e feche com Esc. O foco volta ao botão que abriu.
7. **Celular (< 768px):** toque no "+".
   - Abre a tela "Nova despesa" com teclado.
   - Digite 4, 0, 0 (vira 4,00). Escolha Categoria › subcategoria, Conta e Data nos passos e use "Salvar" no cabeçalho.
8. **Data futura:** lance uma despesa para amanhã. O saldo de hoje em Contas não muda.
9. **Fidelidade (CA18):** compare o modal e a tela do celular com os artboards.

## Para os guidelines

- Já subiram para `frontend.md`: o modal da moldura via contexto, `useKeyboardShortcut`, `useMediaQuery`, as fixtures de teste, a data fixa com `toFake: ['Date']` e os dois "Cancelar" do `DialogHeader`.
- Já subiu para `backend.md`: id no corpo filtrado por usuário (404), e malformado no corpo é 400.
