# Tarefas — #3 Design tokens, fontes e componentes base

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Infra] Tailwind e Vitest no web

- **Cobre:** —
- **Depende de:** —
- **Arquivos:** `apps/web/{package.json,postcss.config.mjs,vitest.config.ts}`, `pnpm-lock.yaml`
- **Pronto quando:** `pnpm --filter web build` passa com o Tailwind no pipeline e `pnpm --filter web test` roda (um teste `.spec.tsx` provisório renderiza JSX, não versionado)

## [x] T02 [Front] Tokens, fontes e estilo base

- **Cobre:** RN01, RN02, RN03, CA01
- **Depende de:** T01
- **Arquivos:** `apps/web/src/shared/styles/{globals.css,fonts.ts}`, `apps/web/src/app/layout.tsx`
- **Pronto quando:** a página inicial abre com fundo Papel, texto Tinta e Space Grotesk; o DevTools mostra as três famílias servidas pelo próprio app, sem `fonts.googleapis.com`; `bg-red-500`, `shadow` e `rounded` não geram CSS

## [x] T03 [Front] Teste do tema: hex solto e contraste

- **Cobre:** RN01, RN04, CA02, CA09
- **Depende de:** T02
- **Arquivos:** `apps/web/src/shared/styles/theme.spec.ts`
- **Pronto quando:** o teste passa; um hex colocado de propósito num `.tsx` o faz falhar apontando arquivo e linha; os pares permitidos ficam todos em 4,5:1 ou mais

## [x] T04 [Back] Paleta de categorias em `@repo/shared`

- **Cobre:** RN06, CA04
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{category-colors.ts,index.ts}`, `packages/database/src/seed/fixtures.ts`
- **Pronto quando:** o seed importa a paleta do pacote, sem hex próprio; `typecheck` e `pnpm --filter @repo/database test` passam

## [x] T05 [Front] `Button`, `Label`, `Input` e `Select`

- **Cobre:** RN02, RN03, RN04, CA05, CA06, CA07, CA10
- **Depende de:** T02
- **Arquivos:** `apps/web/src/shared/components/{Button,Label,Input,Select,Field}.tsx`, `apps/web/src/shared/utils/cn.ts`
- **Pronto quando:** os componentes seguem as medidas do `NovaTransacao.dc.html`, com os estados da Dúvida 4; clicar no rótulo foca o campo; o erro liga a mensagem por `aria-describedby`

## [x] T06 [Front] `Money`

- **Cobre:** RN05, CA08
- **Depende de:** T01, T02
- **Arquivos:** `apps/web/src/shared/components/{Money.tsx,Money.spec.tsx}`
- **Pronto quando:** os testes cobrem `R$ 1.234,56`, `+R$`, `−R$` (U+2212), os tons e o modo sem símbolo

## [~] T07 [Front] Vitrine `/design`

- **Cobre:** RN07, CA03, CA05, CA06, CA07, CA10, CA11
- **Depende de:** T04, T05, T06
- **Arquivos:** `apps/web/src/app/(dev)/design/page.tsx`, `apps/web/src/domains/design/components/*.tsx`
- **Pronto quando:** em `pnpm dev`, `/design` mostra cores (com os hex lidos do CSS), paleta, estilos de texto e componentes em todos os estados, navegável só com Tab; no build de produção, `/design` responde "não encontrada"

## [x] T08 [Docs] Guidelines, `CLAUDE.md`, `README.md` e validação final

- **Cobre:** CA12
- **Depende de:** T01–T07
- **Arquivos:** `.specs/guidelines/frontend.md`, `CLAUDE.md`, `README.md`, `implementation.md`
- **Pronto quando:** Tailwind consta na stack, o `frontend.md` tem as regras de token, valor arbitrário e pares de contraste, e `lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz
