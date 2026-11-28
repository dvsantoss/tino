# Plano — #3 Design tokens, fontes e componentes base

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/3-design-tokens` (antes de implementar, atualizar com a `develop`, que já tem o `@repo/shared` da T05)

## Abordagem

- **Tailwind v4** como biblioteca de estilos (Dúvida 8, escolhida pelo dev). Os tokens ficam no bloco `@theme` de um único CSS, `src/shared/styles/globals.css`, que o Tailwind transforma em variáveis CSS (`--color-ink`) e em classes (`bg-ink`, `text-ink`, `border-line`). Os três critérios da Dúvida 8:
  - **Um lugar só:** o `@theme` é a única fonte de cor, fonte e estilo de texto.
  - **Sem hex solto:** a paleta padrão do Tailwind é desligada (`--color-*: initial`), então `bg-red-500` nem existe. Um teste varre `src/` e falha se achar hex fora do `globals.css`, o que pega também o valor arbitrário `bg-[#fff]` (CA02).
  - **Tema escuro trocando só valores:** as classes apontam para `var(--color-ink)`. A T31 redefine as variáveis num seletor (`[data-theme='dark']`), sem tocar em componente.
- **RN03 garantida pelo tema:** `--shadow-*: initial` e `--radius-*: initial` tiram sombras e cantos arredondados do vocabulário. Sobram `rounded-none` e `rounded-full` (avatar da T04), que não dependem do tema.
- **Espaçamento pela escala padrão** (`--spacing: 0.25rem`, 4px). O v4 aceita frações, então os valores do design viram classes: 6px = `gap-1.5`, 14px = `px-3.5`, 36px = `h-9`, 42px = `h-10.5`. Tamanho que não cabe na escala usa valor arbitrário em px (`text-[52px]`). Valor arbitrário vale para medida, **nunca para cor**.
- **Estilos de texto como utilitários próprios** (`@utility type-label { … }`), porque cada um junta família, peso, tamanho, espaçamento, entrelinha e caixa. O prefixo `type-` evita confusão com as classes de cor `text-*`.
- **Fontes com `next/font/google`**: baixa os arquivos no build e os serve do próprio app, sem chamar o Google no navegador (CA01). Cada fonte expõe uma variável CSS que o `@theme inline` referencia.
- **Paleta de categorias em `@repo/shared`**, e não em `apps/web/src/shared`. A cor da categoria é dado (RN06): a tela pinta a amostra com a cor gravada, e o seed precisa das mesmas oito cores. Como o seed não importa do web, a única fonte que os dois alcançam é o pacote. Hoje elas estão em `COLORS`, no `seed/fixtures.ts`, e passam a ser importadas de lá (CA04 por construção).
- **Componentes sem estado e sem dependência nova**: classes concatenadas por um `cn()` de 3 linhas, sem `clsx` nem `tailwind-merge`. Funcionam em Server e Client Components.

**Descartado:**

- **CSS Modules + variáveis CSS**: zero dependência, mas mais arquivos e mais lento para montar tela. O dev preferiu o Tailwind.
- **`prettier-plugin-tailwindcss` e `eslint-plugin-tailwindcss`**: ordenar classes e validar nomes é conforto, não requisito. O teste de hex cobre a regra que importa. Podem entrar depois.
- **Tokens em TypeScript gerando o CSS**: mais uma etapa de build para resolver o que o `@theme` já resolve.

## O que já existe e será reaproveitado

- `formatBRL` e `SignDisplay` de `@repo/shared` (T05) no `Money`, com os mesmos modos de sinal (`auto`, `always`, `none`) e as opções `withCents` e `withSymbol` (Dúvida 7).
- As cores do seed (`COLORS` em `packages/database/src/seed/fixtures.ts`), que viram a paleta.
- `vitest` do `catalog:`; o `pnpm test` da raiz (`pnpm -r test`) passa a rodar o web.

## Mudanças por camada

### `packages/shared`

- `src/category-colors.ts`: `CATEGORY_COLORS`, com as chaves que o seed já usa (`housing`, `food`, `transport`, `leisure`, `health`, `subscriptions`, `other`, `income`) e `type CategoryColor`. Reexportado no `index.ts`.

### `packages/database`

- `seed/fixtures.ts`: `COLORS` deixa de declarar os hex e passa a ser o `CATEGORY_COLORS` importado. Nenhum dado do seed muda.

### Web

#### Configuração

- `package.json`: `tailwindcss` e `@tailwindcss/postcss` (dev), `vitest` (`catalog:`) e o script `test`.
- `postcss.config.mjs`: só o plugin `@tailwindcss/postcss`.
- `vitest.config.ts`: ambiente `node`, alias `@` → `src`, `include: ['src/**/*.spec.{ts,tsx}']`.

#### Tokens — `src/shared/styles/globals.css`

```css
@import 'tailwindcss';

@theme {
  --color-*: initial;
  --shadow-*: initial;
  --radius-*: initial;

  --color-ink: #16181d; /* Tinta */
  --color-paper: #f2f1ee; /* Papel */
  /* … os 11 da spec */
}

@theme inline {
  --font-*: initial;
  --font-display: var(--font-archivo), system-ui, sans-serif;
  --font-sans: var(--font-space-grotesk), system-ui, sans-serif;
  --font-mono: var(--font-plex-mono), ui-monospace, monospace;
}

@utility type-label { … }

@layer base {
  body { … } /* Papel, Tinta, Space Grotesk 14px/1,55 */
}
```

| Token (spec)     | Variável                 | Classe de exemplo     |
| ---------------- | ------------------------ | --------------------- |
| Tinta            | `--color-ink`            | `bg-ink` · `text-ink` |
| Papel            | `--color-paper`          | `bg-paper`            |
| Névoa            | `--color-mist`           | `border-mist`         |
| Cinza de apoio   | `--color-muted`          | `text-muted`          |
| Texto corrido    | `--color-prose`          | `text-prose`          |
| Linha            | `--color-line`           | `border-line`         |
| Positivo         | `--color-positive`       | `text-positive`       |
| Alerta           | `--color-alert`          | `text-alert`          |
| Superfície       | `--color-surface`        | `bg-surface`          |
| Superfície ativa | `--color-surface-active` | `bg-surface-active`   |
| Atenção          | `--color-caution`        | `text-caution`        |

Cinza de apoio entra como `#66635D` (Dúvida 3), registrado em "Divergências do design".

| Estilo (spec)      | Utilitário           | Observação                                  |
| ------------------ | -------------------- | ------------------------------------------- |
| Título da página   | `type-page-title`    |                                             |
| Título de seção    | `type-section-title` |                                             |
| Número em destaque | `type-figure`        | Sem tamanho: a tela completa com `text-[…]` |
| Texto              | `type-body`          | Também é o estilo do `body`                 |
| Rótulo             | `type-label`         | Usado pelo `Label` e por rótulos soltos     |
| Dado               | `type-data`          | 13px; notas usam `type-data text-xs`        |

Foco (Dúvida 4) é um utilitário só, `focus-ring` (`outline 2px Tinta`, afastado 2px, só em `:focus-visible`), usado por botões e campos.

#### Fontes — `src/shared/styles/fonts.ts`

`Archivo` (700, 800), `Space_Grotesk` (400, 500) e `IBM_Plex_Mono` (400, 500), `subsets: ['latin']`, `display: 'swap'`, cada uma com `variable`. O `app/layout.tsx` importa o `globals.css` e põe as três variáveis no `<html>`.

#### Componentes — `src/shared/components/`

| Componente | Props (além das nativas do elemento)                                                                                       | Regras                                                                                                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`   | `variant: 'primary' \| 'secondary'` (padrão `secondary`) · `size: 'md' \| 'lg'` (36px · 42px, Dúvida 5) · `icon?`          | Primário: `bg-ink border-ink text-paper px-3.5`. Secundário: `bg-paper border-line text-ink px-3`, hover `bg-surface`. `type="button"` por padrão, para não enviar formulário sem querer |
| `Label`    | as de `<label>`                                                                                                            | `type-label`; é sempre um `<label>`. Rótulo que não é de campo usa a classe `type-label` direto                                                                                          |
| `Input`    | `label` · `error?` · `id?`                                                                                                 | Monta `Label` + campo + mensagem, a 6px (`gap-1.5`). Sem `id`, gera um com `useId`, o que liga o rótulo ao campo (CA06)                                                                  |
| `Select`   | `label` · `error?` · `id?` · `children` (as `<option>`)                                                                    | Mesma casca do `Input`; lista nativa do navegador                                                                                                                                        |
| `Money`    | `cents` · `sign?: SignDisplay` · `tone?: 'neutral' \| 'positive' \| 'alert'` · `withCents?` · `withSymbol?` · `className?` | `<span class="tabular-nums …">` com `formatBRL`. Herda a fonte; o tom só troca a cor (`neutral` herda, `positive` → `text-positive`, `alert` → `text-alert`)                             |

- **Campo** (`Input` e `Select`): `h-10.5 px-3 border border-line bg-paper text-ink`. Em erro (Dúvida 4): `border-alert`, `aria-invalid` e a mensagem abaixo em `type-data text-xs text-alert`, ligada por `aria-describedby`. A casca comum (rótulo, mensagem, ids) fica num componente interno, `Field.tsx`, que não é exportado como componente de tela.
- **Desabilitado** (Dúvida 4): texto Cinza de apoio e `cursor-not-allowed`. No primário, texto Cinza sobre Tinta ficaria ilegível, então o desabilitado dos dois botões é o mesmo: fundo Superfície, borda Linha e texto Cinza de apoio.
- **Primário sem hover**, como diz a Dúvida 4.

#### Vitrine — `/design`

- `src/app/(dev)/design/page.tsx`: chama `notFound()` quando `process.env.NODE_ENV === 'production'` (RN07, CA11) e, fora disso, renderiza o `DesignShowcase`. O grupo `(dev)` não muda a URL; só separa a página das de `(app)` e `(auth)`.
- `src/domains/design/components/`: `DesignShowcase` e uma seção por assunto — `ColorsSection` (nome, variável e hex), `CategoryPaletteSection` (amostras pintadas a partir de `CATEGORY_COLORS`, por `style`), `TypographySection`, `ComponentsSection`.
- A seção de cores não repete os hex numa lista (seria hex solto): lê o valor de cada variável no navegador (`getComputedStyle`), num Client Component pequeno, e mostra o que o CSS de fato aplica (CA03).
- Hover e foco são vistos ao vivo (passar o mouse, usar Tab). Desabilitado e erro aparecem lado a lado com o normal. Forçar hover por atributo poria código de vitrine dentro dos componentes de produção.

### Documentação

- `CLAUDE.md`: Tailwind v4 entra na tabela da stack e sai de "A definir na M0".
- `README.md`: Tailwind na lista da stack.
- `frontend.md`, "Identidade visual": tokens e utilitários `type-*` do `globals.css`; valor arbitrário só para medida, nunca cor; cor de categoria vem do dado, por `style`; Positivo e Atenção não vão como texto sobre Superfície, nem Cinza de apoio sobre Superfície ativa (ver Riscos).

## Arquivos

| Ação    | Arquivo                                                                                              | Motivo                              |
| ------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------- |
| criar   | `packages/shared/src/category-colors.ts`                                                             | Paleta, uma fonte para seed e web   |
| alterar | `packages/shared/src/index.ts`                                                                       | Reexporta a paleta                  |
| alterar | `packages/database/src/seed/fixtures.ts`                                                             | `COLORS` vem do `@repo/shared`      |
| alterar | `apps/web/package.json`                                                                              | Tailwind, Vitest e script `test`    |
| criar   | `apps/web/postcss.config.mjs`                                                                        | Plugin do Tailwind                  |
| criar   | `apps/web/vitest.config.ts`                                                                          | Testes do web                       |
| criar   | `apps/web/src/shared/styles/globals.css`                                                             | Tokens, utilitários e estilo base   |
| criar   | `apps/web/src/shared/styles/fonts.ts`                                                                | `next/font`                         |
| criar   | `apps/web/src/shared/styles/theme.spec.ts`                                                           | Hex solto (CA02) e contraste (CA09) |
| alterar | `apps/web/src/app/layout.tsx`                                                                        | Importa CSS e fontes                |
| criar   | `apps/web/src/shared/utils/cn.ts`                                                                    | Junta classes                       |
| criar   | `apps/web/src/shared/components/Button.tsx` · `Label.tsx` · `Input.tsx` · `Select.tsx` · `Field.tsx` | Componentes base                    |
| criar   | `apps/web/src/shared/components/Money.tsx` + `Money.spec.tsx`                                        | Dinheiro na tela (CA08)             |
| criar   | `apps/web/src/app/(dev)/design/page.tsx`                                                             | Vitrine                             |
| criar   | `apps/web/src/domains/design/components/*.tsx`                                                       | Seções da vitrine                   |
| alterar | `pnpm-lock.yaml`                                                                                     | Dependências novas                  |
| alterar | `CLAUDE.md` · `README.md` · `.specs/guidelines/frontend.md`                                          | Stack e regras de estilo            |
| criar   | `.specs/features/3-design-tokens/tasks.md` · `implementation.md`                                     | Processo SDD                        |

## Testes

| Arquivo          | Cenários                                                                                                                                                                                                            | CAs  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `theme.spec.ts`  | Varre `src/**/*.{ts,tsx,css}` e falha com o arquivo e a linha de qualquer hex fora do `globals.css`                                                                                                                 | CA02 |
| `theme.spec.ts`  | Lê as variáveis do `@theme` no `globals.css` e calcula o contraste WCAG dos pares de texto permitidos (lista abaixo); cada um ≥ 4,5. Também confere que os 11 tokens da spec existem com o hex da spec              | CA09 |
| `Money.spec.tsx` | Renderiza com `renderToStaticMarkup` (do `react-dom`, sem biblioteca nova): `123456` → `R$ 1.234,56`; `sign="always"` → `+R$…`; negativo → `−R$…` (U+2212); `tone` troca a classe; `withSymbol={false}` tira o `R$` | CA08 |

**Pares de texto permitidos (CA09):** Tinta sobre Papel, Superfície e Superfície ativa; Papel sobre Tinta; Cinza de apoio sobre Papel e Superfície; Texto corrido sobre Papel e Superfície; Positivo, Alerta e Atenção sobre Papel; Alerta sobre Superfície.

**Só manual ou comando:** CA01 (DevTools: fontes e aba Rede, sem `fonts.googleapis.com`), CA03, CA05, CA06, CA07 e CA10 (vitrine no navegador, comparando com `NovaTransacao.dc.html`), CA04 (por construção: o seed importa a paleta), CA11 (`pnpm --filter web build && pnpm --filter web start`, abrir `/design`), CA12 (`lint`, `format:check`, `typecheck`, `test`).

## Riscos e rollback

| Risco                                                                                                                                                                                                         | Mitigação                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Cinza de apoio sobre Superfície ativa dá 4,4958:1**, abaixo de 4,5 (a spec arredondou para 4,50). Não há texto Cinza sobre Superfície ativa nos artboards: o item ativo do menu e o filtro ativo usam Tinta | O par fica fora da lista permitida e a regra vai para o `frontend.md`. Se uma tela precisar dele, a saída é escurecer o cinza mais um pouco (decisão do dev) |
| Positivo (4,35) e Atenção (4,34) sobre Superfície também ficam abaixo                                                                                                                                         | Mesma regra: fora da lista e citados no `frontend.md`. A spec já constatou que não aparecem assim no design                                                  |
| `next/font/google` precisa de internet no `dev` e no `build` (baixa as fontes uma vez e guarda em cache)                                                                                                      | Se virar problema (CI sem rede), trocar por `next/font/local` com os arquivos no repositório, sem mudar nada além de `fonts.ts`                              |
| O preflight do Tailwind zera estilos nativos (margem de título, fundo de botão, lista)                                                                                                                        | É o desejado: o visual vem dos tokens. A página inicial provisória só perde as margens                                                                       |
| JSX nos testes do Vitest sem o plugin do React                                                                                                                                                                | Configurar `esbuild/oxc` com `jsx: 'automatic'` no `vitest.config.ts`; conferido na primeira tarefa de testes                                                |
| Teste de hex com falso positivo (ex.: âncora `#abc` num link)                                                                                                                                                 | A mensagem aponta arquivo e linha; ajustar a expressão regular, sem lista de exceções por arquivo                                                            |

**Rollback:** não há migration nem mudança de contrato. Reverter a branch basta; o seed volta a declarar as próprias cores.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência: `tailwindcss` e `@tailwindcss/postcss` (dev, web), escolha do dev na Dúvida 8. O `vitest` vem do `catalog:`
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão
