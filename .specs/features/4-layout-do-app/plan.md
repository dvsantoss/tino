# Plano — #4 Layout do app: rail lateral, topbar e tab bar mobile

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/4-layout-do-app`

## Abordagem

- **Grupo de rotas `(app)`.** Um `layout.tsx` em `src/app/(app)/` monta a moldura (rail, tab bar e `<main>`) uma vez para todas as telas autenticadas (RN01). É o mesmo arquivo em que a T08 vai pôr a guarda de sessão. A vitrine `/design` continua no grupo `(dev)`, fora da moldura.
- **A topbar é da página, não do layout.** Cada página renderiza `<Topbar title actions>` no topo do próprio conteúdo. Assim as ações (seletor de período, "Nova transação"…) nascem junto da tela que as usa, sem contexto global nem portal. Alternativa descartada: o layout descobrir o título pela URL, porque ele não teria como receber as ações.
- **Item ativo por função pura.** `getActiveSection(pathname)` decide qual seção está aberta: a rota exata ou qualquer subrota (`/transacoes/nova` → Transações). O `/` só vale como exato. Rail e tab bar leem o `usePathname()` do Next e chamam a função. Isso deixa a regra testável sem navegador (CA03 e CA04).
- **Breakpoint `md` do Tailwind** (48rem = 768px, o da issue): o rail usa `hidden md:flex` e a tab bar usa `md:hidden`.
- **O "Mais" usa a Popover API nativa** (`popover` + `popoverTarget`, que o React 19 já tipa). O navegador entrega de graça o fechamento com Esc e com toque fora, a camada por cima de tudo e a volta do foco ao botão. Só o "fechar ao escolher um item" precisa de código (`hidePopover()` no clique). Alternativa descartada: um painel controlado por `useState` com listeners de teclado e clique fora, mais código para o mesmo resultado.
- **Ícones em SVG inline**, copiados do design, com `stroke="currentColor"`. A cor vem da classe do link, então ativo, inativo e hover são só `text-ink` e `text-muted`, sem hex (o `theme.spec.ts` continua passando).

### URLs em pt-BR

As rotas aparecem na barra de endereço, então trato como texto de interface: **`/`, `/transacoes`, `/transacoes/nova`, `/contas`, `/orcamentos` e `/categorias`**, sem acento. Os identificadores no código ficam em inglês (`NAV_ITEMS`, `section: 'transactions'`, `getActiveSection`). Confirmado pelo dev em 2026-11-28.

## O que já existe e será reaproveitado

- Tokens `ink`, `paper`, `line`, `muted`, `surface-active`; utilitários `type-page-title`, `type-note` e `focus-ring` (`globals.css`).
- `cn` (`shared/utils/cn.ts`).
- Padrão de teste da T03: `renderToStaticMarkup` do `react-dom/server`, sem biblioteca nova.
- `rounded-full` para o avatar, que sobrevive ao `--radius-*: initial`, como já previsto no plano da T03.

## Mudanças por camada

### Banco

Nenhuma.

### API

Nenhuma.

### Web

**Navegação** (`src/shared/utils/navigation.ts`)

```ts
type NavSection = 'overview' | 'transactions' | 'accounts' | 'budgets' | 'categories';

NAV_ITEMS: Array<{ section; href; label; tabLabel?; inMoreMenu?; icon }>;
// overview     /             Visão geral   (tab bar: Início)
// transactions /transacoes   Transações
// accounts     /contas       Contas        (tab bar: dentro de Mais)
// budgets      /orcamentos   Orçamentos
// categories   /categorias   Categorias    (tab bar: dentro de Mais)

getActiveSection(pathname: string): NavSection | null;
NEW_TRANSACTION_HREF = '/transacoes/nova';
```

**Componentes** (`src/shared/components/layout/`): a moldura é usada por todos os domínios, por isso fica em `shared`.

| Componente  | Tipo     | O que faz                                                                                                                                                                                                                                                |
| ----------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`  | servidor | Link "Pular para o conteúdo" (`sr-only` até o foco) → `NavRail` → `<main id="main-content" tabIndex={-1}>` → `TabBar`. Recebe `user?: { name }`; sem `user`, não há avatar (Dúvida 2). No celular, o `<main>` reserva embaixo a altura da tab bar (RN05) |
| `NavRail`   | cliente  | `<nav aria-label="Principal">` de 64px, `sticky top-0 h-dvh` (Dúvida 8). Logo `t` com `role="img" aria-label="tino"`; itens 44×44 com `aria-label`, `title` e `aria-current="page"` no ativo; `Avatar` no rodapé, se houver usuário                      |
| `TabBar`    | cliente  | `<nav aria-label="Principal">` `fixed bottom-0`, grade de 5 colunas, respiro inferior `max(22px, env(safe-area-inset-bottom))`. Início, Transações, + (link com `aria-label="Nova transação"`), Orçamentos e `MoreMenu`                                  |
| `MoreMenu`  | cliente  | Botão "Mais" (`popoverTarget`) e painel `popover` acima da tab bar com Contas e Categorias, em linhas de 52px. O botão fica ativo quando a seção é `accounts` ou `categories`; clicar num item chama `hidePopover()`                                     |
| `Topbar`    | servidor | `<header>` com `<h1>` (`type-page-title`, 24px abaixo de `md`) e a área de ações. Com `mobileBrand`, no celular o `<h1>` vira `sr-only` e aparece a `BrandMark` (Dúvida 5)                                                                               |
| `BrandMark` | servidor | "tino" (Archivo 800, 24px, −0,05em) com "finanças" embaixo (IBM Plex Mono 9px, +0,3em, maiúsculo, Cinza de apoio)                                                                                                                                        |
| `Avatar`    | servidor | Círculo de 32px, Superfície ativa, borda Linha, inicial maiúscula do nome em 13px; `role="img" aria-label={name}`                                                                                                                                        |
| `icons.tsx` | servidor | Os sete ícones do design (barras, linhas, prédio, pizza, quadrados, mais, três pontos), com `aria-hidden` e tamanho por prop                                                                                                                             |

Estados de hover e foco (Dúvida 6): inativo `text-muted hover:text-ink`; ativo `bg-surface-active text-ink` no rail e `text-ink` na tab bar; todos com `focus-ring`. Os nomes da tab bar ficam em Space Grotesk 11px (Dúvida 7).

**Rotas** (`src/app/(app)/`): cada página só monta `<Topbar title="…" />` e exporta `metadata`.

| Rota               | Título na topbar | Aba do navegador      |
| ------------------ | ---------------- | --------------------- |
| `/`                | Visão geral      | tino (`mobileBrand`)  |
| `/transacoes`      | Transações       | Transações · tino     |
| `/transacoes/nova` | Nova transação   | Nova transação · tino |
| `/contas`          | Contas           | Contas · tino         |
| `/orcamentos`      | Orçamentos       | Orçamentos · tino     |
| `/categorias`      | Categorias       | Categorias · tino     |

**Layout raiz:** o `metadata.title` vira `{ default: 'tino', template: '%s · tino' }` (Dúvida 10), e entra `export const viewport = { viewportFit: 'cover' }`, sem o qual o iPhone não informa a área do gesto ao `env(safe-area-inset-bottom)`. A vitrine passa de `'Design · tino'` para `'Design'`; sem essa troca, o template a deixaria "Design · tino · tino".

## Arquivos

| Ação    | Arquivo                                                  | Motivo                                  |
| ------- | -------------------------------------------------------- | --------------------------------------- |
| criar   | `apps/web/src/shared/utils/navigation.ts`                | Itens de navegação e `getActiveSection` |
| criar   | `apps/web/src/shared/utils/navigation.spec.ts`           | Testes da seção ativa                   |
| criar   | `apps/web/src/shared/components/layout/AppShell.tsx`     | Moldura                                 |
| criar   | `apps/web/src/shared/components/layout/NavRail.tsx`      | Rail                                    |
| criar   | `apps/web/src/shared/components/layout/NavRail.spec.tsx` | Nomes acessíveis e item ativo           |
| criar   | `apps/web/src/shared/components/layout/TabBar.tsx`       | Tab bar                                 |
| criar   | `apps/web/src/shared/components/layout/TabBar.spec.tsx`  | Itens, botão + e Mais ativo             |
| criar   | `apps/web/src/shared/components/layout/MoreMenu.tsx`     | Painel do Mais                          |
| criar   | `apps/web/src/shared/components/layout/Topbar.tsx`       | Título e ações                          |
| criar   | `apps/web/src/shared/components/layout/Topbar.spec.tsx`  | `<h1>`, ações e `mobileBrand`           |
| criar   | `apps/web/src/shared/components/layout/BrandMark.tsx`    | Marca do Início mobile                  |
| criar   | `apps/web/src/shared/components/layout/Avatar.tsx`       | Avatar                                  |
| criar   | `apps/web/src/shared/components/icons.tsx`               | Ícones do design                        |
| criar   | `apps/web/src/app/(app)/layout.tsx`                      | Monta o `AppShell`                      |
| criar   | `apps/web/src/app/(app)/page.tsx`                        | Visão geral (vazia)                     |
| criar   | `apps/web/src/app/(app)/transacoes/page.tsx`             | Transações (vazia)                      |
| criar   | `apps/web/src/app/(app)/transacoes/nova/page.tsx`        | Nova transação (vazia)                  |
| criar   | `apps/web/src/app/(app)/contas/page.tsx`                 | Contas (vazia)                          |
| criar   | `apps/web/src/app/(app)/orcamentos/page.tsx`             | Orçamentos (vazia)                      |
| criar   | `apps/web/src/app/(app)/categorias/page.tsx`             | Categorias (vazia)                      |
| alterar | `apps/web/src/app/layout.tsx`                            | Template de título e `viewportFit`      |
| alterar | `apps/web/src/app/(dev)/design/page.tsx`                 | Título `'Design'` por causa do template |
| remover | `apps/web/src/app/page.tsx`                              | Substituída por `(app)/page.tsx`        |
| alterar | `.specs/guidelines/frontend.md` · `CLAUDE.md`            | Moldura, `Topbar` por página, rotas     |

## Testes

Mesmo padrão da T03: `renderToStaticMarkup`, com o `usePathname` trocado por `vi.mock('next/navigation')`.

| Arquivo              | Cenários                                                                                                                                                                      | CA              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `navigation.spec.ts` | `/` → overview; `/transacoes` e `/transacoes/nova` → transactions; `/contas` → accounts; `/` não ativa em `/contas`; `/contasx` → null; rota desconhecida → null              | CA03, CA04      |
| `NavRail.spec.tsx`   | cinco links na ordem da spec, cada um com `aria-label`; só o da rota tem `aria-current="page"` e `bg-surface-active`; sem `user` não há avatar; com `user`, inicial maiúscula | CA01–CA04       |
| `TabBar.spec.tsx`    | Início, Transações, Orçamentos e Mais com nome; + aponta para `/transacoes/nova` com `aria-label`; em `/categorias` o Mais está ativo; em `/transacoes/nova`, Transações      | CA04, CA06–CA08 |
| `Topbar.spec.tsx`    | título num `<h1>`; ações renderizadas; com `mobileBrand`, `<h1>` com `max-md:sr-only` e a marca presente                                                                      | CA05            |

**Só manuais** (não há DOM nos testes): CA01, CA05 e CA06 visuais contra os artboards, em 1440px e 390px; CA07; abrir e fechar o Mais com Esc, toque fora e item (CA08); rolagem até o fim no celular (CA09); Tab, foco visível e "Pular para o conteúdo" (CA10). CA11 com os quatro comandos da raiz.

## Riscos e rollback

| Risco                                                                    | Mitigação                                                                                             |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| O `popover` tem estilo padrão do navegador (margem, borda, centralizado) | Zerar no próprio componente (`m-0 inset-auto p-0 border-0`) e posicionar com `fixed` acima da tab bar |
| Popover API indisponível em navegador antigo (Safari < 17)               | Aceito: é a versão de 2023 em diante; o Mais fica sem abrir, e o resto da navegação funciona          |
| Altura reservada para a tab bar sair de sincronia com a tab bar          | Um valor só, usado nos dois lugares                                                                   |
| `h-dvh` no rail pula ao abrir o teclado em alguns celulares              | O rail só existe no desktop                                                                           |

Rollback: só código do web, sem migration nem contrato; reverter os commits basta.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão
