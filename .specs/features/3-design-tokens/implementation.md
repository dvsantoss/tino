# Implementação — #3 Design tokens, fontes e componentes base

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-27 · **Branch:** `feat/3-design-tokens`
- **Feito:** T01–T06 e T08; T07 com tudo o que dá para verificar sem navegador (HTML servido, 404 em produção)
- **Falta:** conferência visual da vitrine no navegador (CA03, CA05, CA06, CA07, CA10): a extensão do Chrome não estava conectada nesta sessão
- **Próximo passo:** o dev abre `/design` com `pnpm dev` e segue "Como testar"; depois, commit, `git push --force-with-lease` (a branch foi rebaseada) e PR

## O que foi implementado

### Banco

- `seed/fixtures.ts`: as cores das categorias vêm de `CATEGORY_COLORS` (`@repo/shared`); o `COLORS` local foi removido. Nenhum dado do seed mudou.

### `@repo/shared`

- `category-colors.ts`: `CATEGORY_COLORS` (as oito cores) e `CategoryColorKey`.

### Web

- **Infra:** `tailwindcss` e `@tailwindcss/postcss` 4.3.5 (dev), `vitest` (`catalog:`) e `@vitest/coverage-v8`; scripts `test`/`test:cov`; `postcss.config.mjs`; `vitest.config.ts` (alias `@`, `src/**/*.spec.{ts,tsx}`).
- **Tokens** (`src/shared/styles/globals.css`): 11 cores no `@theme`; paleta padrão, sombras e cantos desligados; fontes no `@theme inline`; utilitários `type-page-title`, `type-section-title`, `type-figure`, `type-body`, `type-label`, `type-data`, `type-note` e `focus-ring`; `body` em Papel/Tinta/Space Grotesk 14px/1,55; cursor de mão em botão habilitado.
- **Fontes** (`src/shared/styles/fonts.ts`): Archivo 700/800, Space Grotesk 400/500 e IBM Plex Mono 400/500 por `next/font/google`, como variáveis CSS no `<html>`.
- **Componentes** (`src/shared/components`): `Button`, `Label`, `Input`, `Select`, `Money` e o interno `Field` (rótulo, ids e mensagem de erro); `cn()` em `src/shared/utils`.
- **Vitrine:** `src/app/(dev)/design/page.tsx` (chama `notFound()` em produção) e `src/domains/design/components/*` (cores, paleta, estilos de texto e componentes).
- **Testes:** `theme.spec.ts` (tokens iguais à spec, contraste dos pares permitidos, hex solto) e `Money.spec.tsx`.

## Decisões

| Data       | Decisão                                                                        | Por quê                                                                                                                          | Quem decidiu |
| ---------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-11-26 | Tailwind v4 como biblioteca de estilos                                         | Dúvida 8 da spec; atende os três critérios e acelera as telas                                                                    | dev          |
| 2026-11-27 | Sem `passWithNoTests` no Vitest do web                                         | Esconderia um `include` quebrado no futuro                                                                                       | agente       |
| 2026-11-27 | Sem configuração de JSX no `vitest.config.ts`                                  | O Vitest 5 já transforma `.tsx` com o JSX automático; o risco do plano não se confirmou                                          | agente       |
| 2026-11-27 | `type-note` (Plex Mono 12px) em vez de `type-data text-xs`, como dizia o plano | `text-xs` também muda a entrelinha, e a ordem entre ele e o utilitário próprio não é garantida; um utilitário a mais é explícito | agente       |
| 2026-11-27 | Desabilitado igual nas duas variantes do `Button` (Superfície, Linha, Cinza)   | Texto Cinza sobre Tinta, no primário, ficaria ilegível (Dúvida 4 só falava do texto)                                             | agente       |
| 2026-11-27 | Também zerados `--inset-shadow-*` e `--drop-shadow-*`                          | Completam o "sem sombra" da RN03; o plano só citava `--shadow-*`                                                                 | agente       |
| 2026-11-27 | `placeholder:text-muted` nos campos                                            | O preflight pinta o placeholder com 50% da cor do texto, abaixo de 4,5:1                                                         | agente       |
| 2026-11-27 | Hex da vitrine lido com `useSyncExternalStore` + `getComputedStyle`            | Mostra o valor que o CSS aplica sem repetir hex no código; evita `setState` dentro de `useEffect`                                | agente       |
| 2026-11-27 | Tipo da paleta chamado `CategoryColorKey` (o plano dizia `CategoryColor`)      | O tipo é a chave (`housing`…), não a cor                                                                                         | agente       |

## Tentado e descartado

- Verificar a vitrine pelo Chrome — a extensão não estava conectada; a conferência ficou pelo HTML servido (`curl`) e pelo CSS gerado no build.

## Pegadinhas

- **Tailwind só gera a variável de um token que alguma classe usa.** Por isso a vitrine escreve as classes por extenso (`swatch: 'bg-caution'`): classe montada por concatenação (`` `bg-${nome}` ``) não é encontrada pelo scanner.
- **O Prettier passa os hex do CSS para minúsculas.** O `theme.spec.ts` compara sem caixa.
- **Os hex da vitrine só aparecem no navegador.** No HTML do servidor a célula vem vazia (o `getServerSnapshot` devolve `''`) e é preenchida na hidratação.
- **`vitest run` falha quando não há teste.** O web já tem dois; se um dia ficar sem, o erro é "No test files found".
- **`pkill -f` com o nome do comando** também mata o shell que o executa (saída 144). Pare o `next start` pelo PID.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                            | Onde           | Severidade | O que estava sendo feito |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------- | ------------------------ |
| 2026-11-27 | `pnpm db:up` falha: não há `.env` na raiz do repositório (`POSTGRES_PORT` ausente). O Postgres já estava de pé por outro caminho, e os testes do banco passaram | `.env` da raiz | baixa      | Validação final (T08)    |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                     |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | CSS do build: `@font-face` das três famílias com `src: url(../media/*.woff2)`; zero ocorrências de `fonts.googleapis`/`gstatic` no CSS e no HTML de `/design` |
| CA02 | ✅                | `theme.spec.ts` ("hex solto"); um `bg-[#fff]` plantado num `.ts` fez o teste falhar com arquivo e linha                                                       |
| CA03 | ⚠️ não verificado | Os nomes e variáveis estão no HTML; o hex lido no navegador precisa de conferência visual                                                                     |
| CA04 | ✅                | Por construção: `fixtures.ts` usa `CATEGORY_COLORS`; `pnpm --filter @repo/database test` passa (18 testes)                                                    |
| CA05 | ⚠️ não verificado | Classes conferidas com `NovaTransacao.dc.html` e `Contas.dc.html` (36/42px, `px-3`/`px-3.5`, `gap-2`); falta comparar no navegador                            |
| CA06 | ⚠️ não verificado | HTML: cada `<label for>` aponta para o `id` do campo; o campo em erro tem `aria-invalid` e `aria-describedby` = id da mensagem. Falta clicar no navegador     |
| CA07 | ⚠️ não verificado | `type-label` = Plex Mono 500, 11px, maiúsculo, 0,14em, Cinza de apoio (CSS gerado); falta comparar no navegador                                               |
| CA08 | ✅                | `Money.spec.tsx` (7 testes)                                                                                                                                   |
| CA09 | ✅                | `theme.spec.ts`: 12 pares permitidos, todos ≥ 4,5:1                                                                                                           |
| CA10 | ⚠️ não verificado | A ordem do DOM segue a da tela e todo controle tem `focus-ring`; falta navegar com Tab                                                                        |
| CA11 | ✅                | `next build` + `next start`: `/` → 200, `/design` → 404                                                                                                       |
| CA12 | ✅                | Ver "Validações"                                                                                                                                              |

## Validações

| Data       | Comando                                      | Resultado                                                                                                                             |
| ---------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-27 | `pnpm --filter web test` (teste provisório)  | ✅ um `.spec.tsx` com `renderToStaticMarkup` passou; arquivo removido                                                                 |
| 2026-11-27 | `pnpm --filter web build` (classes de sonda) | ✅ `bg-red-500`, `shadow`, `shadow-md`, `rounded`, `rounded-md` e `text-white` não geram CSS; `bg-ink`, `type-label` e `h-10.5` geram |
| 2026-11-27 | `pnpm lint`                                  | ✅                                                                                                                                    |
| 2026-11-27 | `pnpm format:check`                          | ✅                                                                                                                                    |
| 2026-11-27 | `pnpm typecheck`                             | ✅ shared, database, web, api                                                                                                         |
| 2026-11-27 | `pnpm test`                                  | ✅ shared 250 · web 21 · database 18 · api 2                                                                                          |
| 2026-11-27 | `pnpm build`                                 | ✅ web (com `/design` estática) e api                                                                                                 |

## Divergências do design

- Todos os artboards — Cinza de apoio passa de `#6B6862` para `#66635D` em todo o app, para o contraste de 4,5:1 sobre Superfície (Dúvida 3 da spec).
- Todos os artboards — o design carrega as fontes do Google Fonts; o app as serve do próprio domínio, por `next/font` (CA01).

## Como testar

1. `pnpm dev` e abrir `http://localhost:3000/design`.
2. **Cores:** cada token mostra nome, hex (ex.: Cinza de apoio `#66635D`), variável e uso.
3. **Paleta:** as oito amostras com as cores do seed.
4. **Componentes:** passar o mouse no botão secundário (fundo Superfície; o primário não muda); clicar no rótulo "Descrição" (o campo recebe o foco); o campo "Valor" está com borda Alerta e mensagem abaixo.
5. **Teclado:** recarregar e usar só Tab: o foco passa por botões e campos na ordem da tela, sempre com o contorno de 2px.
6. **Produção:** `pnpm --filter web build && pnpm --filter web start`; `/design` mostra a página "não encontrada".

## Para os guidelines

- Feito nesta feature: regras de tokens, valor arbitrário, cor de categoria, pares de contraste e componentes base no `frontend.md`; Tailwind e a paleta no `CLAUDE.md` e no `README.md`.
