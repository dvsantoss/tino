# Frontend — `apps/web`

Complementa a seção Arquitetura do [`CLAUDE.md`](../../CLAUDE.md). Em caso de conflito, vale o `CLAUDE.md`.

## Claude design (somente leitura)

O design de referência é o canvas **Finanças Pessoais — Telas**: <https://claude.ai/artifact/AgXNEWuc3Qh6yU537aRQBL>

- **Somente leitura**: leia os artboards para implementar; nunca publique, edite nem comente no canvas. Mudança de design é com o dev.
- Cada artboard é um arquivo `project/<Nome>.dc.html`; o índice é `project/canvas.json`. Cite na spec e no plano o artboard que a feature implementa.
- Replique fielmente espaçamento, tipografia, cores e textos. Divergência necessária vai para "Divergências do design" no `implementation.md`, com o motivo.
- Os dados nos artboards são de exemplo: nunca copie valores, nomes ou cálculos fixos para os componentes. O único lugar onde eles entram é o seed de desenvolvimento.

| Tela             | Desktop                    | Mobile                        |
| ---------------- | -------------------------- | ----------------------------- |
| Visão geral      | `Main.dc.html`             | `MobileDashboard.dc.html`     |
| Transações       | `Transacoes.dc.html`       | `MobileTransacoes.dc.html`    |
| Nova transação   | `NovaTransacao.dc.html`    | `MobileNovaTransacao.dc.html` |
| Orçamentos       | `Orcamentos.dc.html`       | `MobileOrcamentos.dc.html`    |
| Copiar orçamento | `OrcamentosCopiar.dc.html` | —                             |
| Contas           | `Contas.dc.html`           | —                             |
| Categorias       | `Categorias.dc.html`       | —                             |

Tela sem artboard mobile ainda precisa funcionar em largura de celular; siga o padrão das telas mobile existentes.

## Identidade visual

- Fontes: **Archivo** 700/800 (logo e títulos), **Space Grotesk** 400/500 (textos) e **IBM Plex Mono** 400/500 (rótulos e números), carregadas por `next/font` em `src/shared/styles/fonts.ts`. Cores e tamanhos vêm do artboard — não invente tons novos.
- **Tailwind v4.** Cores, fontes e estilos de texto são tokens no `@theme` de `src/shared/styles/globals.css`, o único arquivo do web com hex. Componentes usam as classes (`bg-ink`, `text-muted`, `border-line`); o teste `theme.spec.ts` falha se achar hex em outro lugar. A paleta padrão do Tailwind, as sombras e os cantos arredondados estão desligados.
- **O `cn` só junta classes, não resolve conflito.** Duas classes da mesma propriedade (`bg-paper` e `bg-ink`) fazem valer a que vem depois no CSS gerado, não a última do `className`. Cada variante leva sua própria cor, sem sobrescrever a da base (ver o `VARIANT_CLASSES` do `Button`).
- **Estilos de texto** são utilitários próprios: `type-page-title`, `type-section-title`, `type-figure` (o tamanho vem da tela, com `text-[…]`), `type-body`, `type-label`, `type-data` (13px) e `type-note` (12px). Foco visível é `focus-ring`.
- **Valor arbitrário** (`h-[…]`, `text-[…]`) só para medida que não cabe na escala de 4px (que aceita frações: 42px = `h-10.5`). Nunca para cor.
- **Resumo de período (Entradas · Saídas · Resultado):** como no artboard, só Entradas leva cor (`text-positive`); Saídas e Resultado ficam em tinta, qualquer que seja o sinal. Um azul para o Resultado chegou a entrar e foi removido a pedido do dev: vale o design original.
- **Cor de categoria é dado:** a tela pinta a amostra com a cor gravada, por `style={{ backgroundColor }}`. As opções ficam em `CATEGORY_COLORS`, de `@repo/shared`.
- **Largura de dado também vai em `style`** (a faixa da composição dos ativos, em `style={{ width }}`); a cor da faixa continua em classe.
- **Mini-gráfico é SVG próprio** (`Sparkline`, um `<path>` calculado por função pura), sem biblioteca. Os gráficos de verdade também são próprios, sem biblioteca: `NetWorthChart`, `PaceChart` e os do hero em SVG, e o calendário de gastos como `<table>` de células com tons `bg-ink/6` a `bg-ink/62` (dia é link, leitor de tela lê a tabela). O Sankey "Para onde foi o dinheiro" também é SVG próprio (`SankeyDiagram`, com o layout em `utils/sankey-layout.ts`), e o ECharts deixou de ser candidato: biblioteca de gráficos só com "Nova dependência" no plano.
- **SVG com texto mede a largura** (`useElementWidth`, de `shared/hooks`) e calcula o desenho nela, em vez de escalar um `viewBox` fixo, que encolheria as letras. Rótulo de `<text>` sobre faixa colorida leva `svg-label-halo` (contorno de Papel atrás das letras), para valer o contraste do texto sobre Papel.
- **Animação de entrada em painel que troca de item** (`animate-grow-y`, `animate-grow-x`) só roda quando o elemento monta. Com o dado em cache, trocar de item não passa pelo carregando, e o React reaproveita os elementos de mesma chave: ponha uma `key` com o id do item em volta do gráfico (modelo: `CategoryDetail`).
- **Hover também no toque:** no celular, o `pointerleave` dispara logo depois de soltar o dedo e fecharia o cartão na hora. Ignore o `pointerleave` de `pointerType === 'touch'` e feche com um toque fora. O cartão é `aria-hidden` e o mesmo texto vai em `sr-only` ao lado do item. Modelo: `useActiveItem` e `CategoryTooltip` de `domains/categories`.
- **Contraste:** todo texto fica em 4,5:1 ou mais. Os pares permitidos estão no `theme.spec.ts`. Ficam abaixo, e portanto proibidos para texto: Cinza de apoio sobre Superfície ativa (4,50 arredondado, 4,496 de fato), Positivo e Atenção sobre Superfície.
- **Hachura (`hatch`) é só desenho** (o miolo da moeda, as listras `bg-hatch-stripes` do comprometido na barra de orçamento), nunca texto: fica abaixo de 4,5:1 sobre Papel.
- **Gasto × comprometido:** despesa com data futura não é gasto, é comprometido; a API separa pelo `today()` dela e devolve esse `today`, e o web calcula tudo (livre, ritmo, fases do mês) com ele, nunca com o próprio relógio, para os dois lados não discordarem na virada do dia. Regras de exibição (livre, avisos, gráfico) são funções puras em `utils/`, testadas sem tela (modelo: `domains/budgets/utils`).
- **Componentes base** em `src/shared/components`: `Button` (`primary`/`secondary`, `md` 36px/`lg` 42px/`xl` 48px, `icon`), `Input` e `Select` (com `label`, `error` e `hint`; `Input` com `fieldSize="lg"` de 46px), `PasswordInput` (o `Input` de senha com o botão de olho), `Label`, `Money` (centavos, com `sign` e `tone`) `CoinIcon` (a moeda com cifrão; decorativa, ou com nome acessível via `label`; tamanho e inclinação pelo `className`) e `Dialog` (modal; `onCancel` intercepta o Esc), `DialogHeader` (cabeçalho do modal, desktop e celular; `cancelLabel` troca o "Cancelar", como o "Voltar" do detalhe) e `Tabs` (abas com setas, `aria-selected` e ids para o painel). A vitrine `/design`, só em desenvolvimento, mostra todos.
- **Modal é o `Dialog`** (`<dialog>` nativo com `showModal()`): o navegador deixa o fundo inerte, fecha no Esc e devolve o foco a quem abriu. Feche pelo `open={false}` (que chama `close()`), nunca desmontando o diálogo aberto, senão o foco não volta. No celular ele ocupa a tela inteira, com o cabeçalho "Cancelar · título · ação" do `MobileNovaTransacao.dc.html`. Confirmação de ação destrutiva é um passo dentro do próprio modal, nunca o `confirm()` do navegador. Largura maior é a variante `size="lg"` (760px, o modal de cópia de orçamento), não `className`. Foco inicial num campo que não é o primeiro vai num `requestAnimationFrame` depois de abrir, porque o `showModal()` foca o primeiro controle e o `autoFocus` do React perde para ele (modelos: `FiltersDialog`, `BudgetFormDialog`).

## Estrutura

- `src/app/(app)|(auth)` só monta a página: importa do domínio e não tem lógica.
- **Telas de entrada** (cadastro e login, grupo `(auth)`, sem a moldura) usam o `AuthSplitScreen` de `domains/auth` (`LoginOdometro.dc.html`): simulação de juros compostos à esquerda, conteúdo à direita; abaixo de `lg`, só o conteúdo. A altura não se troca por `className`: o `cn` só junta classes e não resolve conflito do Tailwind, então tamanho novo vira variante do componente. Os links de texto entre as telas ("Criar conta", "Entrar") usam o `AuthTextLink`.
- A lógica vive em `src/domains/<dominio>/{components,hooks,services,schemas,utils}`. O que é usado por mais de um domínio vai para `src/shared`.
- Antes de criar um componente, procure um equivalente em `src/shared` e no domínio.

## Moldura e navegação

- **Toda tela autenticada fica em `src/app/(app)/`**, cujo `layout.tsx` monta o `AppShell` (`shared/components/layout`): rail a partir de 768px (`md`), tab bar abaixo disso e o `<main id="main-content">`. Nenhuma tela repete a navegação.
- **A topbar é da página:** cada tela renderiza `<Topbar title="…" actions={…} />` no topo do conteúdo, com as próprias ações. `mobileBrand` troca o título pela marca no celular (só a Visão geral).
- **Rotas em pt-BR, sem acento** (`/transacoes`, `/orcamentos`), porque aparecem para o usuário; o código continua em inglês. Seção nova entra em `NAV_ITEMS` (`shared/utils/navigation.ts`), e o item ativo vem de `getActiveSection`, que também vale para as subrotas.
- **Título da aba:** a página exporta `metadata = { title: 'Contas' }`, e o layout raiz completa com " · tino". Não escreva o sufixo à mão.
- **A 404 fica fora da moldura:** `app/not-found.tsx` (tela em `shared/components/NotFoundScreen.tsx`) atende as URLs que não existem e todo `notFound()` lançado abaixo dele, trocando inclusive a moldura de `(app)`.
- **Nova transação é da moldura, não uma rota:** o `NewTransactionContext` (`shared/components/layout`) guarda só o aberto/fechado; o `+` da tab bar e o `NewTransactionButton` chamam `open()`, e o `app/(app)/layout.tsx` monta o `NewTransactionHost` do domínio. `shared` nunca importa de domínio: quem junta os dois é a camada `app`.
- **"Sair" também vem de fora da moldura:** o `AppShell` recebe `onSignOut` e `isSigningOut` por prop e os repassa ao `UserMenu` (o avatar do rail, que abre um popover com nome, e-mail e "Sair") e ao "Mais" da tab bar. Quem liga ao `useLogout` do domínio é o `SignedInShell` (`domains/auth`), montado pelo `app/(app)/layout.tsx`.
- **Atalho de tecla única** usa `useKeyboardShortcut` (`shared/hooks`), que ignora campo editável, Ctrl/⌘/Alt e modal aberto. Atalho com modificador dentro de um formulário (`⌘↵`) é `onKeyDown` do próprio `<form>`.
- **Layout diferente por largura** (não só estilo) usa `useMediaQuery('(min-width: 768px)')`, o `md` da moldura. Esconder por CSS duplicaria campos no DOM, o que confunde leitor de tela e testes.
- **Altura da tab bar** fica só em `--tab-bar-height` (`globals.css`). Algo fixo no rodapé do celular deve usar essa variável para não ficar atrás da tab bar.

## Dados

- `services/` chama a API pelo `shared/lib/api.ts`; `hooks/` envolve os services com TanStack Query. Componentes não chamam o axios direto.
- O `api.ts` usa `baseURL: '/api'`: o `rewrites` do `next.config.ts` repassa para a API (`API_URL`), então o navegador só fala com o web e não há CORS. Caminhos nos services são os da API (`api.get('/auth/me')`).
- O `QueryProvider` fica no layout raiz. O usuário logado vem de `useSession()` (`domains/auth/hooks`, `GET /auth/me`); a moldura (`shared`) o recebe por prop do `SignedInShell`, porque `shared` não importa de domínio. Componente que usa hook de dados é cliente (`'use client'`) e, nos testes, o hook ou o service é trocado por `vi.mock`.

## Sessão

- A sessão é o cookie `HttpOnly` `session`, gravado e apagado só pela API; o JavaScript da página nunca vê o token. Não há token em `sessionStorage` nem header `Authorization`.
- **Três camadas barram quem não tem sessão**: o `src/proxy.ts` (servidor do Next) redireciona para `/entrar?returnTo=…` quem abre tela interna **sem o cookie**, antes de renderizar; ele só confere se o cookie existe, quem valida é a API. O `SignedInShell` não monta a moldura enquanto o `useSession` não tem o usuário. E o interceptor do `api.ts` leva ao login, uma vez só e com navegação completa, em qualquer 401 fora de `/auth/login`, `/auth/logout` e das telas de entrada.
- Tela nova dentro de `(app)` já nasce protegida pelo `matcher` do proxy; arquivo público novo (ícone, manifest) precisa entrar na exclusão do `matcher`.
- **Retorno depois do login** passa sempre por `sanitizeReturnTo` (`shared/lib/return-to.ts`), contra _open redirect_: só caminho interno, nunca `//`, `\`, URL absoluta ou as próprias telas de entrada. Monte a URL do login com `buildLoginUrl` e leia o retorno com `consumeReturnTo(new URLSearchParams(window.location.search))`, sem `useSearchParams`, para as telas de entrada continuarem estáticas.
- Quem já está logado sai das telas de entrada pelo `GuestGuard` (navegador), nunca pelo proxy: o proxy não sabe se o cookie é válido, e um cookie morto criaria um laço.
- O logout navega com `window.location.replace('/entrar')`: o recarregamento descarta o cache. Limpar o cache com a moldura montada faria o `useSession` buscar de novo e levar um 401.
- **Recurso por id que a API responde 404** (inexistente ou de outro usuário) mostra a tela 404: chame `notFoundOn404(error)` (`shared/lib/not-found.ts`) no corpo do componente, logo após o hook, nunca num `useEffect` ou `try/catch`. Outros erros seguem para o estado de erro da tela. O `QueryClient` (`createQueryClient`) não tenta de novo em 404.
- Toda mutação invalida as queries que ela afeta (criar uma transação muda saldo, orçamento e dashboard).
- **Filtro de tela fica na URL**, não em `useState`: a tela lê com `useSearchParams` e um parser puro que ignora parâmetro a parâmetro o que for inválido, e muda navegando. Os nomes são em pt-BR (`?busca=&conta=`), como a rota, e o padrão não aparece (URL limpa). Mudança que o usuário quer desfazer pelo voltar usa `router.push`; digitação usa `router.replace` depois de uma espera (`useDebouncedValue`). Os filtros entram na chave da consulta, com `placeholderData: keepPreviousData` para a tela não piscar. Modelo: `useStatementFilters` e `utils/statement-filters.ts` de transações.
- **Detalhe aberto sobre uma lista também fica na URL** (`?transacao=<id>`), junto dos filtros e serializado pelo mesmo `serializeStatementFilters`, para trocar um filtro não fechar o painel. Abrir faz `push` (o voltar fecha); trocar de item e fechar fazem `replace`. Um 404 nesse detalhe **não** chama `notFoundOn404`: o parâmetro sai calado e a lista continua, porque o painel não é uma tela. A 404 inteira fica para a rota de um recurso.
- **Sair de um formulário com alteração pendente pergunta antes** ("Descartar as alterações?"), como um passo dentro do próprio painel ou modal. Quem pede para sair (fechar, abrir outro item, Esc) chama o `requestLeave` do formulário, exposto por `useImperativeHandle`, que só deixa sair direto quando não há alteração. No `Dialog`, o Esc passa pelo `onCancel` com `preventDefault`. Modelo: `TransactionDetail`.
- **`useSearchParams` exige `<Suspense>`** na `page.tsx` acima do componente; sem ele, o `next build` falha (no `dev` funciona, o que esconde o erro).
- Formulários validam com zod em `schemas/`, com as mesmas regras da API. Cada schema fica num arquivo `<nome>.schema.ts` só dele; componentes e hooks importam o schema. Limites e mensagens vêm das constantes de `@repo/shared`, as mesmas da API; um erro que só a API detecta (409 de nome repetido) vira o erro do campo.

## Testes

- Componente estático: `renderToStaticMarkup` no ambiente `node` (o padrão).
- **Interação** (clicar, digitar, enviar): `// @vitest-environment jsdom` na primeira linha do arquivo, com `@testing-library/react` e `user-event`. O `shared/testing/setup.ts` limpa o DOM entre os testes e simula o `showModal`/`close` do `<dialog>`, que o jsdom não tem (sem inércia nem foco: isso fica para o teste manual).
- Mocke o módulo de `services/` do domínio (`vi.mock`) e use um `QueryClient` novo por teste, com `retry: false`.
- **Popover no jsdom:** o jsdom não tem a API de popover (`showPopover`, `popoverTarget` não abre nada), mas esconde `[popover]` com `display: none`. Ache o conteúdo com `getByRole(..., { hidden: true })` e deixe a navegação por teclado dentro do popover para o teste manual.
- **Limpe mocks com `vi.clearAllMocks()`, não com `mockReset()`**: depois do `mockReset`, a promessa rejeitada de um `mockRejectedValue` chega ao Vitest como rejeição não tratada e derruba o teste, mesmo quando o código a captura.
- Contas e categorias de teste vêm de `account()` e `category()` (`shared/testing/fixtures.ts`), só com o que importa ao cenário.
- Data fixa: `vi.useFakeTimers({ toFake: ['Date'], now })`, que congela o `today()` sem travar os timers do `user-event`.
- O `DialogHeader` tem também o "Cancelar" do celular, escondido só por CSS: no jsdom os dois existem.

## Formatação

- A API envia valores em centavos (inteiro) e datas como `YYYY-MM-DD`. A conversão para `R$ 1.234,56` e `31/10/2026` acontece só na exibição, pelos helpers de `@repo/shared`: `formatBRL` (sinal, sem centavos, sem símbolo) e `formatDate` (os formatos do design). Nunca use formatação manual, `toLocaleString` nem `new Date('YYYY-MM-DD')`, que converte o fuso.
- Valor digitado vira centavos com `toCents` (aceita `1.234,56`, `R$ 12,30`, `12.30`; devolve `null` para o que não é dinheiro).
- **Campo de valor tem máscara**: o `onChange` passa por `formatTypedAmount` (`shared/utils/amount-input.ts`), em que só os dígitos contam e entram pelos centavos (`123456` → `1.234,56`), com placeholder `0,00`; o valor inicial vem de `digitsToAmount(String(centavos))`. Atalho de incremento usa `addToAmount` (o "+" de R$ 10 do formulário de orçamento). "Hoje" e o mês atual vêm de `today()`, no fuso `America/Sao_Paulo`.
- Toda tela trata os estados carregando · vazio · erro · sucesso.
