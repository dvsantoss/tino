# Plano — #43 Página 404

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/43-pagina-404`

## Abordagem

- **`app/not-found.tsx` na raiz.** O Next usa esse arquivo para as URLs que não casam com nenhuma rota (com status HTTP 404) e para qualquer `notFound()` lançado abaixo dele. Como ele é a fronteira do segmento raiz, fica **acima** do `layout.tsx` de `(app)`: quando uma tela de dentro da moldura chama `notFound()`, a moldura inteira é trocada pela 404 (RN04). O layout raiz continua por fora, então fontes, `globals.css` e o `QueryProvider` valem na 404. Alternativa descartada: o `global-not-found.js`, que é experimental e pula o layout raiz (teria de reimportar fontes e estilos) e só serve para apps com vários layouts raiz.
- **A 404 é Server Component**, com `next/link`. O Next envia o `not-found` raiz junto com todas as páginas, e a doc recomenda não pôr componente cliente nele. A tela não tem estado nem dado, então nada nela precisa de `'use client'`.
- **Mecanismo único para o 404 da API (Dúvida 1).** Dois helpers em `shared/lib/not-found.ts`:
  - `isNotFoundError(error)`: `true` só para erro do axios com status 404.
  - `notFoundOn404(error)`: chama o `notFound()` do Next quando `isNotFoundError(error)`; para qualquer outro valor, não faz nada (RN03).

  A tela de detalhe usa assim, logo depois do hook:

  ```tsx
  const { data: account, error } = useAccount(id);
  notFoundOn404(error); // 404 da API → tela 404; outro erro segue para o estado de erro da tela
  ```

  O `notFound()` funciona por exceção: precisa ser chamado durante a renderização (não num `useEffect` nem num `.then`), para a fronteira do `not-found.tsx` capturar. Alternativa descartada: o `throwOnError` do TanStack Query, que entrega o erro ao `error.tsx`, não ao `not-found.tsx`.

- **Sem retentativa em 404.** Hoje o `QueryClient` usa o padrão do TanStack Query: 3 retentativas com espera crescente, o que deixaria a tela uns 7s em "carregando" antes de mostrar a 404. O `QueryProvider` passa a criar o client por `createQueryClient()`, com `retry` que desiste na hora para 404 e mantém as 3 tentativas para o resto.
- **A moeda (`CoinIcon`)** é o SVG do artboard em `shared/components`, com as cores por classe (`fill-paper`, `stroke-ink`, `stroke-hatch`), sem hex. O padrão da hachura ganha um id único por instância com `useId()`, para duas moedas na mesma tela não disputarem o mesmo `id`. Por padrão é decorativa (`aria-hidden`); com `label`, vira `role="img"` com nome acessível, para os estados vazios do futuro. O tamanho e a inclinação vêm do `className` de quem usa.
- **Novo token "Hachura" `#A39E92` (Dúvida 2)** em `globals.css`, só para desenho. Ele **não** entra nos pares de texto do `theme.spec.ts`.
- **Botões de 44px sem mexer no `Button` (Dúvida 3).** Os dois botões são links (`<Link>`), e o `Button` renderiza `<button>`. Como o `cn` só concatena (não resolve conflito entre `h-9` e `h-11`), reaproveitar as classes dele exigiria separar altura e respiro das variantes, ou seja, refatorar um componente base para uma única tela. A 404 escreve as classes dos dois links (as mesmas cores do `Button` primário e secundário, com `h-11 px-4.5`). Se uma segunda tela precisar de link com cara de botão, aí vale extrair um `ButtonLink`.
- **Acessibilidade do "404" (CA09).** O bloco tem `role="img"` e `aria-label="404"`, e os "4", a moeda e as linhas tracejadas ficam com `aria-hidden`. O leitor de tela anuncia "404" uma vez. O artboard aninha um `role="img"` "Moeda com cifrão" dentro do outro; tiro o de dentro porque o `role="img"` de fora já esconde os filhos e o nome repetido não acrescenta nada (registro em "Divergências do design"). A seta "→" do rodapé fica com `aria-hidden`, para o leitor não anunciar "seta para a direita".

## O que já existe e será reaproveitado

- `BrandMark` (`shared/components/layout`): o logotipo do cabeçalho, embrulhado num `<Link href="/" aria-label="tino, ir para a visão geral">`.
- Tokens `ink`, `paper`, `line`, `prose`, `muted`, `surface`; utilitários `type-page-title`, `type-label`, `type-data`, `type-note`, `type-body` e `focus-ring`.
- `cn` (`shared/utils/cn.ts`).
- Padrão de teste das features anteriores: `renderToStaticMarkup`, sem biblioteca nova.
- Vitrine `/design` (`ComponentsSection`), que ganha a moeda.

## Mudanças por camada

### Banco

Nenhuma.

### API

Nenhuma. A API já responde 404 como `{ message }` pelo `HttpError`; esta feature só trata isso no web.

### Web

Mapa do artboard `NotFound.dc.html` para o código:

| Artboard                                                                          | Código                                                                                                    |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Tela `min-height: 100vh`, coluna                                                  | `flex min-h-dvh flex-col`                                                                                 |
| Cabeçalho `padding: 18px clamp(20px, 4vw, 32px)`, borda inferior Linha            | `px-[clamp(20px,4vw,32px)] py-4.5 border-b border-line`                                                   |
| "Erro 404" Plex Mono 11px 500, 0.14em, maiúsculo, cinza                           | `type-label`                                                                                              |
| Conteúdo `padding: clamp(32px,6vw,64px) clamp(20px,4vw,32px)`, largura máx. 760px | `py-[clamp(32px,6vw,64px)]` · `max-w-190` · `gap-7`                                                       |
| Três linhas tracejadas a 22%, 50% e 78%                                           | `absolute inset-x-0 top-[22%] border-t border-dashed border-line` (×3)                                    |
| "404" Archivo 800, `clamp(120px, 24vw, 260px)`, `-0.04em`, `gap: 0.04em`          | `font-display font-extrabold text-[clamp(120px,24vw,260px)] tracking-[-0.04em] leading-none gap-[0.04em]` |
| Moeda `0.78em`, `rotate(-12deg)`                                                  | `<CoinIcon className="size-[0.78em] -rotate-12" />`                                                       |
| Título 800, `clamp(28px, 4vw, 40px)`                                              | `type-page-title text-[clamp(28px,4vw,40px)]`                                                             |
| Texto de apoio `#45433E`, máx. 460px, `line-height: 1.6`                          | `text-prose max-w-115 leading-[1.6]`                                                                      |
| Botões 44px, `padding: 0 18px`, `gap: 8px`, quebram linha                         | `h-11 px-4.5` · `flex flex-wrap justify-center gap-2`                                                     |
| "SALDO DESTA PÁGINA" 12px · "R$ 0,00" 13px tabular, separados por borda           | `type-note text-muted` · `type-data border-l border-line`, `px-3.5 py-2`, borda em volta                  |
| Rodapé 16px de altura de padding, borda superior, textos 12px cinza               | `py-4 border-t border-line` · `type-note text-muted`                                                      |

Os valores exatos (ex.: `max-w-190` = 760px) são conferidos contra o artboard na implementação.

## Arquivos

| Ação    | Arquivo                                                        | Motivo                                                                                     |
| ------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| criar   | `apps/web/src/app/not-found.tsx`                               | Fronteira 404 do app: `metadata.title` "Página não encontrada" e `<NotFoundScreen />`      |
| criar   | `apps/web/src/shared/components/NotFoundScreen.tsx`            | A tela do artboard                                                                         |
| criar   | `apps/web/src/shared/components/NotFoundScreen.spec.tsx`       | Textos, links, nome acessível e ausência da moldura                                        |
| criar   | `apps/web/src/shared/components/CoinIcon.tsx`                  | A moeda reaproveitável                                                                     |
| criar   | `apps/web/src/shared/components/CoinIcon.spec.tsx`             | Decorativa × com nome, id único da hachura, cores por classe                               |
| criar   | `apps/web/src/shared/lib/not-found.ts`                         | `isNotFoundError` e `notFoundOn404`                                                        |
| criar   | `apps/web/src/shared/lib/not-found.spec.tsx`                   | 404 × outros erros, e uma tela de exemplo que chama o helper                               |
| criar   | `apps/web/src/shared/lib/query-client.ts`                      | `createQueryClient()` com o `retry` que desiste em 404                                     |
| criar   | `apps/web/src/shared/lib/query-client.spec.ts`                 | Regra de retentativa                                                                       |
| alterar | `apps/web/src/shared/providers/QueryProvider.tsx`              | Usar `createQueryClient()`                                                                 |
| alterar | `apps/web/src/shared/styles/globals.css`                       | Token `--color-hatch`                                                                      |
| alterar | `apps/web/src/shared/styles/theme.spec.ts`                     | `hatch` na tabela de cores (fora dos pares de texto)                                       |
| alterar | `apps/web/src/domains/design/components/ComponentsSection.tsx` | Grupo "CoinIcon" na vitrine                                                                |
| alterar | `.specs/guidelines/frontend.md`                                | Hachura só para desenho; a 404 fica fora da moldura; telas de detalhe usam `notFoundOn404` |

## Testes

- **`not-found.spec.tsx`**: `isNotFoundError` é `true` para erro do axios com 404 e `false` para 500, erro de rede (sem `response`), `Error` comum, `null` e `undefined`. `notFoundOn404` lança o erro do Next (`digest` `NEXT_HTTP_ERROR_FALLBACK;404`, o valor documentado) só no 404. Uma tela de exemplo, criada só no teste, chama o helper com o erro do hook: com 404, a renderização lança o erro do Next; com 500, renderiza o próprio estado de erro (CA08).
- **`query-client.spec.ts`**: o `retry` do client devolve `false` para 404 na primeira falha e `true` para 500 até a terceira (RN03, CA08).
- **`CoinIcon.spec.tsx`**: sem `label`, `aria-hidden="true"` e sem `role`; com `label`, `role="img"` e `aria-label`; duas moedas na mesma árvore têm ids de hachura diferentes, e cada uma referencia o próprio; sem hex no SVG (CA02).
- **`NotFoundScreen.spec.tsx`**: título num `h1`, texto de apoio, "Erro 404", "SALDO DESTA PÁGINA" e "R$ 0,00", rodapé; links para `/` (logotipo com o `aria-label`, botão principal, rodapé) e `/transacoes`; o bloco do "404" com `role="img"` e `aria-label="404"`; sem `<nav>` (CA01, CA03 a CA06, CA09).
- **`theme.spec.ts`**: passa a esperar o `hatch`.
- **Com o build (`pnpm build` + `next start`):** `curl -o /dev/null -w '%{http_code}'` numa URL inexistente devolve 404, e o HTML traz `<title>Página não encontrada · tino</title>` e os textos da tela, sem o rail (CA01). Para confirmar a RN04 com uma tela de dentro de `(app)`, crio uma página temporária em `(app)` que chama `notFound()`, confiro com `curl` que o HTML sai sem rail e sem tab bar, e apago a página antes de terminar.
- **Só manual** (no "Como testar"): visual em 1440px e 390px e escala do "404" (CA07), navegação por teclado com foco visível (CA09), a moeda na vitrine (CA10), e o 404 vindo do cliente depois de uma busca (o `curl` só vê a renderização do servidor, em que a query ainda não rodou).

## Riscos e rollback

| Risco                                                                                    | Mitigação                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A doc do Next 16 cita `notFound()` em Server Components, sem falar dos Client Components | O roteador do cliente tem a mesma fronteira, e o `notFound()` é uma exceção comum na renderização. Fica no "Como testar" com uma página temporária cliente; se não funcionar, o plano volta para o dev antes da T03 deste plano |
| O `notFound()` ser chamado dentro de um `try/catch` ou efeito e não chegar à fronteira   | O guideline diz para chamar `notFoundOn404` direto no corpo do componente, logo após o hook                                                                                                                                     |
| O `retry` novo mudar o comportamento de outras queries                                   | Só o 404 muda; o resto mantém as 3 tentativas do padrão, coberto pelo teste                                                                                                                                                     |

Sem migration nem mudança de contrato: o rollback é reverter o commit.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão
