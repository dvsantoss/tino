# Implementação — #4 Layout do app: rail lateral, topbar e tab bar mobile

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-28 · **Branch:** `feat/4-layout-do-app`
- **Feito:** T01–T04 e T06; T05 com tudo o que dá para verificar sem navegador (rotas respondendo 200, HTML e CSS servidos, títulos das abas)
- **Falta:** conferência visual e por teclado no navegador (CA01, CA05–CA10 nos itens manuais), que fica com o dev, como passo manual
- **Próximo passo:** o dev roda `pnpm dev` e segue "Como testar"; depois, commit e PR

## O que foi implementado

### Web

- `shared/utils/navigation.ts`: `NAV_ITEMS` (ordem do rail; `tabLabel` "Início" na Visão geral; `inMoreMenu` em Contas e Categorias), `NEW_TRANSACTION_HREF` e `getActiveSection`, que aceita subrotas e só ativa o `/` como rota exata.
- `shared/components/icons.tsx`: os sete ícones de traço do design, com `currentColor`.
- `shared/components/layout/`:
  - `AppShell`: link "Pular para o conteúdo" (`not-focus:sr-only`), `NavRail`, `<main id="main-content">` e `TabBar`. No celular, o `<main>` reserva `--tab-bar-height` embaixo.
  - `NavRail`: 64px, `sticky top-0 h-dvh`, logo "t", cinco links com `aria-label`, `title` e `aria-current`; avatar só com `user`.
  - `TabBar`: fixa no rodapé, com Início, Transações, +, Orçamentos e `MoreMenu`.
  - `MoreMenu`: botão com `popoverTarget` e painel `popover="auto"` com Contas e Categorias; clicar num item chama `hidePopover()`.
  - `Topbar`: `<h1>` e área de ações, com `mobileBrand` para a Visão geral; `BrandMark`; `Avatar`.
  - `tabBarItem.ts`: classe comum aos links da tab bar e ao botão Mais. Não estava no plano; existe para os dois arquivos não repetirem a classe.
- `globals.css`: `--tab-bar-bottom-padding` e `--tab-bar-height` em `:root`.
- `app/(app)/`: `layout.tsx` com o `AppShell` e as seis páginas, cada uma com só a `Topbar` e o `metadata.title`.
- `app/layout.tsx`: `title.template` `'%s · tino'` e `viewport.viewportFit: 'cover'`. A vitrine passou a `title: 'Design'`. `app/page.tsx` foi removida (virou `(app)/page.tsx`).

## Decisões

| Data       | Decisão                                              | Por quê                                                                        | Quem decidiu   |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ | -------------- |
| 2026-11-28 | Sugestões das 10 dúvidas da spec aceitas             | —                                                                              | dev            |
| 2026-11-28 | URLs em pt-BR, sem acento; identificadores em inglês | A URL é texto que o usuário vê                                                 | dev            |
| 2026-11-28 | "Mais" com a Popover API nativa                      | Esc, toque fora e volta do foco vêm do navegador                               | plano aprovado |
| 2026-11-28 | `Topbar` renderizada pela página, não pelo layout    | As ações são de cada tela                                                      | plano aprovado |
| 2026-11-28 | Altura da tab bar numa variável CSS só               | O `<main>` e o painel do Mais dependem dela; dois números sairiam de sincronia | agente (plano) |

## Pegadinhas

- **Tipos antigos em `.next/dev/types`:** depois de remover `app/page.tsx`, o `typecheck` acusou `Cannot find module '../../../src/app/page.js'`. Os tipos de rota gerados por um `next dev` anterior continuam lá, e o `tsconfig` inclui `.next/dev/types`. Solução: apagar `apps/web/.next/dev/types` (o próximo `next dev` recria). Vai acontecer de novo sempre que uma página for removida ou movida.
- **`renderToStaticMarkup` com `next/link`:** o `href` sai depois dos outros atributos. Testes não devem depender da ordem dos atributos.
- **`text-muted hover:text-ink` contém `text-ink`:** num teste, `toContain('text-ink')` passa até no item inativo. Confira a ausência de `text-muted`.
- **`popoverTarget` no HTML do servidor** sai em camelCase (`popoverTarget="_R_4_"`). O HTML não diferencia maiúsculas em nomes de atributo, então funciona; o teste procura sem diferenciar.
- **`usePathname` nos testes:** `vi.mock('next/navigation')` com o caminho num objeto `vi.hoisted`, trocado antes de cada render.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                  | Onde                                | Severidade | O que estava sendo feito |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------- | ------------------------ |
| 2026-11-28 | `pnpm db:up` falhou com "required variable POSTGRES_USER is missing a value" no `.env` local da raiz; os testes do banco passaram com o container que já estava no ar | `.env` da raiz (local, fora do git) | baixa      | Validação final          |
| 2026-11-28 | O build da API avisa que `noExternal` está obsoleto (`deps.alwaysBundle` no lugar)                                                                                    | `apps/api/tsdown.config.ts`         | baixa      | Validação final          |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                    |
| ---- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ⚠️ não verificado | `NavRail.spec` (ordem e nomes) e `md:flex`/`md:hidden` no CSS servido; falta comparar no navegador em 1440px                                 |
| CA02 | ✅                | `NavRail.spec`: `aria-label` em cada link e um único `aria-current="page"`; HTML servido de `/transacoes/nova` confirma                      |
| CA03 | ✅                | `navigation.spec` e `NavRail.spec`: ativo com `bg-surface-active text-ink`, inativos `text-muted`                                            |
| CA04 | ✅                | `navigation.spec`, `NavRail.spec` e `TabBar.spec` em `/transacoes/nova`; HTML servido tem Transações com `aria-current` no rail e na tab bar |
| CA05 | ⚠️ não verificado | `Topbar.spec` (`<h1>`, ações, `mobileBrand`); `max-md:text-[24px]` sai depois de `type-page-title` no CSS. Falta a comparação visual         |
| CA06 | ⚠️ não verificado | `TabBar.spec` (ordem e itens); falta conferir em 390px                                                                                       |
| CA07 | ⚠️ não verificado | `TabBar.spec`: + aponta para `/transacoes/nova`; falta tocar no navegador                                                                    |
| CA08 | ⚠️ não verificado | `TabBar.spec`: painel com Contas e Categorias, Mais ativo nessas telas, botão ligado ao painel; falta abrir e fechar (Esc, toque fora, item) |
| CA09 | ⚠️ não verificado | `max-md:pb-(--tab-bar-height)` no `<main>` e a variável no CSS servido; falta rolar uma página longa                                         |
| CA10 | ⚠️ não verificado | Link "Pular para o conteúdo" é o primeiro do HTML; todos os itens têm `focus-ring`; falta navegar com Tab                                    |
| CA11 | ✅                | Ver "Validações"                                                                                                                             |

## Validações

| Data       | Comando             | Resultado                                                                                                      |
| ---------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| 2026-11-28 | `pnpm lint`         | ✅ sem erros                                                                                                   |
| 2026-11-28 | `pnpm format:check` | ✅                                                                                                             |
| 2026-11-28 | `pnpm typecheck`    | ✅ web e API (depois de apagar `.next/dev/types`)                                                              |
| 2026-11-28 | `pnpm test`         | ✅ 316 testes: shared 250, web 46, database 18, API 2                                                          |
| 2026-11-28 | `pnpm build`        | ✅ web com `/`, `/transacoes`, `/transacoes/nova`, `/contas`, `/orcamentos`, `/categorias` e `/design`; API ok |
| 2026-11-28 | `curl` nas 7 rotas  | ✅ todas 200; abas "tino", "Nova transação · tino", "Design · tino"; `viewport-fit=cover` no `<meta>`          |

## Divergências do design

- Todos os artboards — marca "fluxo"/"f" trocada por "tino"/"t", com o mesmo desenho (Dúvida 1).
- `Main.dc.html` — botão do Assistente ("em breve") fora do rail; entra com a T33.
- `MobileDashboard.dc.html` — nomes da tab bar em Space Grotesk, como em `MobileTransacoes` e `MobileOrcamentos`, não em IBM Plex Mono (Dúvida 7).
- `MobileDashboard.dc.html` — o link "Mais" voltava para o Início; agora abre o painel com Contas e Categorias, que não tem desenho (Dúvida 3).
- Todos os artboards — rail preso à altura da tela e tab bar fixa no rodapé; no canvas, os dois acompanham a página (Dúvida 8).
- Todos os artboards — hover do item inativo em Tinta e link "Pular para o conteúdo", que o design não desenha (Dúvidas 6 e 9).
- Avatar fora do rail até a T08 ligar o usuário da sessão (Dúvida 2).

## Como testar

1. `pnpm dev` e abrir http://localhost:3000.
2. **Desktop (1440px):** o rail aparece com "t" e os cinco ícones, e Visão geral fica com fundo Superfície ativa. Ao passar o mouse, o ícone inativo escurece e aparece a dica com o nome. Clicar em cada item troca o título da topbar e o da aba. Comparar com `Main.dc.html`.
3. Abrir `/transacoes/nova`: Transações fica ativo.
4. **Teclado:** recarregar e apertar Tab. O primeiro foco é "Pular para o conteúdo", visível no canto. Enter leva o foco para o conteúdo. Recarregar, Tab duas vezes: os itens do rail recebem o contorno de 2px, e Enter abre a tela.
5. **Celular (DevTools, 390px):** o rail some e a tab bar aparece presa ao rodapé, com Início ativo e a marca "tino / finanças" no topo no lugar de "Visão geral". Comparar com `MobileDashboard.dc.html`.
6. Tocar no +: abre Nova transação, com Transações ativo.
7. Tocar em Mais: o painel com Contas e Categorias sobe acima da tab bar. Fechar com Esc (o foco volta ao Mais), tocando fora e escolhendo Contas, que abre Contas com o Mais ativo.
8. **CA09:** no DevTools, colar `document.querySelector('main').append(Object.assign(document.createElement('div'), { style: 'height:2000px' }))` e rolar até o fim: a borda inferior do `<main>` fica acima da tab bar.
9. Abrir `/design`: a vitrine aparece sem rail nem tab bar, com a aba "Design · tino".

## Para os guidelines

- Moldura, `Topbar` por página, rotas em pt-BR, `title` sem sufixo e `--tab-bar-height`: já em `frontend.md` (seção "Moldura e navegação") e no `CLAUDE.md`.
