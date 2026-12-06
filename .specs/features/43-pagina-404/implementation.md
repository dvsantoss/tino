# Implementação — #43 Página 404

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-28 · **Branch:** `feat/43-pagina-404`
- **Feito:** T01 a T04: token Hachura, `CoinIcon`, tela 404 com a fronteira `app/not-found.tsx`, `notFoundOn404` e o `retry` que desiste em 404, guideline atualizado.
- **Falta:** só verificação manual do dev no navegador (CA07, parte do CA09, CA10 e o 404 vindo do cliente depois de uma busca, ver "Como testar"). Nenhum trabalho de código pendente.
- **Próximo passo:** o dev roda o "Como testar" e faz o commit.

## O que foi implementado

### Banco

Nada.

### API

Nada.

### Web

- `shared/styles/globals.css`: token `--color-hatch` (`#A39E92`), só para desenho; `theme.spec.ts` passa a esperá-lo, fora dos pares de texto.
- `shared/components/CoinIcon.tsx`: o SVG do artboard com cores por classe (`fill-paper`, `stroke-ink`, `stroke-hatch`). Id da hachura único por instância (`useId`). Decorativa por padrão; com `label`, `role="img"`. Na vitrine `/design`, em três tamanhos.
- `shared/components/NotFoundScreen.tsx`: a tela do artboard (Server Component, links com `next/link`).
- `app/not-found.tsx`: fronteira do app, com `metadata.title` "Página não encontrada".
- `shared/lib/not-found.ts`: `isNotFoundError` (erro do axios com 404) e `notFoundOn404` (chama o `notFound()` do Next só nesse caso).
- `shared/lib/query-client.ts`: `createQueryClient()` com `retry: shouldRetry`, que desiste na hora em 404 e mantém as 3 tentativas para o resto. O `QueryProvider` passou a usá-lo.
- `.specs/guidelines/frontend.md`: Hachura só para desenho, `CoinIcon` nos componentes base, a 404 fora da moldura e o uso de `notFoundOn404`.

## Decisões

| Data       | Decisão                                                                             | Por quê                                                                                                                | Quem decidiu        |
| ---------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 2026-11-28 | Mecanismo único `notFoundOn404`, adotado por cada tela de detalhe quando ela nascer | Ainda não há tela que busque recurso por id                                                                            | dev (Dúvida 1)      |
| 2026-11-28 | Novo token Hachura `#A39E92`                                                        | Fidelidade ao artboard                                                                                                 | dev (Dúvida 2)      |
| 2026-11-28 | Botões de 44px com classes próprias na 404, sem mexer no `Button`                   | O `Button` é `<button>` e o `cn` não resolve conflito de altura; refatorar o componente base por uma tela não compensa | dev (Dúvida 3)      |
| 2026-11-28 | Rodapé e "Erro 404" entram; "R$ 0,00" é texto fixo                                  | Replicar o artboard; é piada visual, não saldo                                                                         | dev (Dúvidas 4 e 5) |
| 2026-11-28 | `createQueryClient` sem retentativa em 404                                          | Com o padrão (3 tentativas com espera), a 404 demoraria uns 7s a aparecer                                              | plano aprovado      |

## Tentado e descartado

- `global-not-found.js` — experimental, pula o layout raiz (teria de reimportar fontes e CSS) e só serve para apps com vários layouts raiz.
- `throwOnError` do TanStack Query — entrega o erro ao `error.tsx`, não ao `not-found.tsx`.

## Pegadinhas

- O Next manda o `not-found` raiz junto com **toda** página: o texto "Essa página não está no extrato" aparece no payload do HTML de `/`, mesmo sem a tela estar visível. Para conferir com `curl` se a 404 foi renderizada, procure o `<h1>` dela, não o texto solto.
- O `notFound()` funciona por exceção: precisa rodar durante a renderização. Num `useEffect`, num `.then` ou dentro de um `try/catch` ele não chega à fronteira.
- `type-page-title` fixa 26px; o título da 404 troca o tamanho com `text-[clamp(…)]`. Funciona porque, no CSS gerado, o utilitário arbitrário vem depois do `@utility` (conferido no build), não pela ordem no `className`.
- `pkill -f "next start -p 3100"` dentro de um comando de shell mata o próprio shell (o padrão casa com a linha do comando). Rode a limpeza num comando separado.

## Fora do escopo encontrado

| Data | O que foi encontrado | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------- | ---- | ---------- | ------------------------ |
| —    | Nada                 | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                                                                                                                    |
| ---- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | `curl` no build: `/xyz` e `/contas/abc/def` → 404, `<title>Página não encontrada · tino</title>`, `<h1>` da 404, sem `<nav>` e sem `#main-content`, `robots noindex`. `NotFoundScreen.spec.tsx` (sem `<nav>`)                                                                                |
| CA02 | ✅ / ⚠️ visual    | `CoinIcon.spec.tsx` (SVG do artboard, cores por token, sem hex, hachura por instância); a inclinação `-rotate-12` está na tela. A aparência fica para o dev conferir                                                                                                                         |
| CA03 | ✅                | `NotFoundScreen.spec.tsx` (h1 e texto de apoio); `type-page-title` (Archivo 800) e `text-prose` por construção                                                                                                                                                                               |
| CA04 | ✅                | `NotFoundScreen.spec.tsx`: links para `/` e `/transacoes`; `curl` mostra o `href="/transacoes"` no HTML                                                                                                                                                                                      |
| CA05 | ✅                | `NotFoundScreen.spec.tsx` ("SALDO DESTA PÁGINA R$ 0,00"); `type-note`/`type-data` são Plex Mono                                                                                                                                                                                              |
| CA06 | ✅                | `NotFoundScreen.spec.tsx`: logotipo com `aria-label="tino, ir para a visão geral"` e rodapé, ambos para `/`                                                                                                                                                                                  |
| CA07 | ⚠️ não verificado | Por construção (`clamp(120px,24vw,260px)`, `flex-wrap` nos botões); falta o dev conferir em 1440px e 390px                                                                                                                                                                                   |
| CA08 | ✅ / ⚠️ cliente   | `not-found.spec.tsx` (404 lança o erro do Next; 500 e rede não; tela de exemplo) e `query-client.spec.ts`. `curl` em páginas temporárias de `(app)` (server e client) que chamavam `notFound()`: 404 sem rail e sem tab bar (apagadas). Falta o dev ver o 404 depois de uma busca no cliente |
| CA09 | ✅ / ⚠️ teclado   | `NotFoundScreen.spec.tsx` (`role="img"` + `aria-label="404"`, filhos e linhas com `aria-hidden`, seta escondida); `focus-ring` em todos os links. Falta o dev navegar por teclado                                                                                                            |
| CA10 | ⚠️ não verificado | Grupo "CoinIcon" em `ComponentsSection.tsx`; o build passa. Falta o dev abrir `/design`                                                                                                                                                                                                      |
| CA11 | ✅                | Ver "Validações"                                                                                                                                                                                                                                                                             |

## Validações

| Data       | Comando             | Resultado                                                        |
| ---------- | ------------------- | ---------------------------------------------------------------- |
| 2026-11-28 | `pnpm lint`         | ok, sem avisos                                                   |
| 2026-11-28 | `pnpm format:check` | ok                                                               |
| 2026-11-28 | `pnpm typecheck`    | ok (web, api, database)                                          |
| 2026-11-28 | `pnpm test:cov`     | ok: web 73 testes (11 arquivos), shared 250, database 18, api 10 |
| 2026-11-28 | `pnpm build`        | ok; rota `/_not-found` gerada                                    |

## Divergências do design

- `NotFound.dc.html` — o artboard aninha um `role="img"` "Moeda com cifrão" dentro do `role="img"` "404". Aqui a moeda fica `aria-hidden`: o `role="img"` de fora já esconde os filhos, e o nome repetido não acrescenta nada ao leitor de tela.
- `NotFound.dc.html` — cinza `#6B6862` virou o Cinza de apoio `#66635D`, como decidido na T03 pelo contraste.
- `NotFound.dc.html` — `min-height: 100vh` virou `min-h-dvh`, que desconta a barra do navegador do celular (mesmo padrão do `AppShell`).

## Como testar

Pré-requisito: `pnpm dev` (a API pode estar fora do ar: a 404 não busca nada).

1. Abra `http://localhost:3000/xyz` em 1440px: a tela bate com `NotFound.dc.html` (cabeçalho com logo e "Erro 404", "404" com a moeda inclinada e as três linhas tracejadas, título, texto, dois botões, "SALDO DESTA PÁGINA | R$ 0,00", rodapé). Sem rail. A aba diz "Página não encontrada · tino".
2. Reduza para 390px (ou o modo celular do DevTools): o "404" encolhe até 120px de fonte, nada transborda na horizontal, os botões quebram de linha se não couberem, e não há tab bar.
3. Navegue só com Tab: logo → "Voltar para a visão geral" → "Ver transações" → "Precisa de ajuda? Volte ao início", todos com contorno de foco visível; Enter leva a `/`, `/`, `/transacoes` e `/`.
4. Abra `/design`: a moeda aparece no grupo "CoinIcon", em três tamanhos.
5. **404 vindo de uma busca no cliente** (só enquanto não há tela de detalhe): com a API no ar (`pnpm db:up`, `pnpm db:seed` e `pnpm dev`), crie `apps/web/src/app/(app)/teste-404/page.tsx` com o conteúdo abaixo e abra `/teste-404`. No servidor a query fica pendente, então a página chega com "carregando…" e o rail; a busca roda no navegador, a API responde 404 (rota que não existe, resposta padrão do Express) e a tela troca pela 404 sem rail e sem tab bar, logo depois da resposta, sem os ~7s de retentativa. Apague a pasta depois.

   ```tsx
   'use client';

   import { useQuery } from '@tanstack/react-query';

   import { api } from '@/shared/lib/api';
   import { notFoundOn404 } from '@/shared/lib/not-found';

   export default function Page() {
     const { error } = useQuery({ queryKey: ['teste-404'], queryFn: () => api.get('/nao-existe') });
     notFoundOn404(error);
     return <p>carregando…</p>;
   }
   ```

## Para os guidelines

- Já subiu para o `frontend.md`: Hachura só para desenho, `CoinIcon` nos componentes base, 404 fora da moldura, `notFoundOn404` nas telas de detalhe e o `retry` sem 404.
