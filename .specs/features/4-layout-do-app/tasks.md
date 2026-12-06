# Tarefas — #4 Layout do app: rail lateral, topbar e tab bar mobile

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Front] Itens de navegação, seção ativa e ícones

- **Cobre:** RN02, CA03, CA04
- **Depende de:** —
- **Arquivos:** `apps/web/src/shared/utils/{navigation.ts,navigation.spec.ts}`, `apps/web/src/shared/components/icons.tsx`
- **Pronto quando:** `getActiveSection` devolve a seção certa para cada rota e subrota, `null` para rota desconhecida, e o `/` não fica ativo nas outras telas; os testes passam

## [x] T02 [Front] `Topbar`, `BrandMark` e `Avatar`

- **Cobre:** RN03, CA05
- **Depende de:** —
- **Arquivos:** `apps/web/src/shared/components/layout/{Topbar,Topbar.spec,BrandMark,Avatar}.tsx`
- **Pronto quando:** a `Topbar` renderiza o título num `<h1>` e as ações à direita, com as medidas de desktop e celular; com `mobileBrand`, a marca aparece no celular e o `<h1>` continua lá para o leitor de tela; os testes passam

## [x] T03 [Front] Rail lateral

- **Cobre:** RN02, RN03, RN04, CA01, CA02, CA03, CA04
- **Depende de:** T01, T02
- **Arquivos:** `apps/web/src/shared/components/layout/{NavRail,NavRail.spec}.tsx`
- **Pronto quando:** o rail mostra o logo e os cinco links na ordem da spec, cada um com `aria-label` e `title`; só o da tela aberta tem `aria-current="page"` e fundo Superfície ativa; o avatar só aparece com usuário; os testes passam

## [x] T04 [Front] Tab bar e menu "Mais"

- **Cobre:** RN02, RN03, RN04, RN05, CA04, CA06, CA07, CA08
- **Depende de:** T01
- **Arquivos:** `apps/web/src/shared/components/layout/{TabBar,TabBar.spec,MoreMenu}.tsx`, `apps/web/src/shared/styles/globals.css`
- **Pronto quando:** a tab bar tem Início, Transações, + (para `/transacoes/nova`), Orçamentos e Mais; o Mais abre Contas e Categorias e fica ativo nessas telas; a altura da tab bar fica numa variável só; os testes passam

## [~] T05 [Front] Moldura e páginas vazias

- **Cobre:** RN01, RN04, RN05, CA01, CA05, CA06, CA07, CA08, CA09, CA10
- **Depende de:** T02, T03, T04
- **Arquivos:** `apps/web/src/shared/components/layout/AppShell.tsx`, `apps/web/src/app/(app)/**`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/(dev)/design/page.tsx`, remove `apps/web/src/app/page.tsx`
- **Pronto quando:** em `pnpm dev`, as seis rotas abrem dentro da moldura com o título certo na topbar e na aba; em 1440px aparece o rail, em 390px a tab bar; o fim da página fica acima da tab bar; Tab começa por "Pular para o conteúdo"; `/design` continua fora da moldura e com o título "Design · tino"

## [x] T06 [Docs] Guidelines, `CLAUDE.md` e validação final

- **Cobre:** CA11
- **Depende de:** T01–T05
- **Arquivos:** `.specs/guidelines/frontend.md`, `CLAUDE.md`, `implementation.md`
- **Pronto quando:** o `frontend.md` explica a moldura, a `Topbar` por página e as rotas em pt-BR; o `CLAUDE.md` bate com o código; `lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz
