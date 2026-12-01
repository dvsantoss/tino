# Implementação — #54 Favicon e ícones do app (Moeda t)

> Memória da feature para o próximo dev ou agente. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-01 · **Branch:** `feat/54-favicon-e-icones-do-app`
- **Feito:** T01 a T03: SVGs, ícones gerados, manifest e título `tino · <página>`.
- **Falta:** só a conferência visual do dev em abas clara e escura (CA07).
- **Próximo passo:** o dev roda o "Como testar" e faz o commit.

## O que foi implementado

### Banco / API

Nenhuma mudança.

### Web

- `apps/web/assets/brand/`: `coin-detailed.svg`, `coin-simple.svg` e `generate-icons.mjs` (gera `favicon.ico`, `icon.svg`, `apple-icon.png`, `icon-192.png` e `icon-512.png`).
- `src/app/`: `favicon.ico` (16 e 32px) e `icon.svg`, ambos na versão detalhada, `apple-icon.png` (180px, moeda a 70% sobre Papel), `manifest.ts` e `manifest.spec.ts`.
- `public/icons/icon-192.png` e `icon-512.png` (detalhada, fundo transparente).
- `shared/components/CoinMark.tsx` (+ spec): moeda detalhada em componente (40px), usada no `NavRail` no lugar do quadrado com "t" (pedido do dev, fora do plano; a simplificada ficou sem os detalhes do design).
- 404: a moeda gira em Y (`animate-coin-spin`, 4s, uma volta e pausa) e para com `prefers-reduced-motion` (pedido do dev, fora do plano).
- `layout.tsx`: template `tino · %s`; `(app)/page.tsx`: título "Visão geral".
- `theme.spec.ts`: o guard de hex solto ignora `app/manifest.ts` (o manifest não enxerga variáveis CSS).

## Decisões

| Data       | Decisão                                            | Por quê                                       | Quem decidiu |
| ---------- | -------------------------------------------------- | --------------------------------------------- | ------------ |
| 2026-12-01 | SVGs estáticos; `CoinIcon` (cifrão) não foi tocado | O "t" difere do cifrão; evita refatorar a T43 | Claude       |
| 2026-12-01 | Sem dependência nova: script usa o `sharp` do Next | Geração pontual, saídas versionadas           | Claude       |

## Pegadinhas

- Divergência da issue (RN02/CA02/CA03): a pedido do dev, favicon e `icon.svg` usam a versão **detalhada**, não a simplificada. Em 16px a hachura fica borrada; para voltar, troque `detailed` por `simple` em `generate-icons.mjs` e rode de novo.

- Para regerar: `node apps/web/assets/brand/generate-icons.mjs "$(realpath node_modules/.pnpm/sharp@*/node_modules/sharp)"` (a partir da raiz, ajustando o glob se a versão do sharp mudar).
- A 404 agora tem a aba "tino · Página não encontrada" (a T43 usava "… · tino"), por causa do novo template.

## Fora do escopo encontrado

Nenhum.

## Critérios de aceite

| CA   | Situação | Evidência                                                                         |
| ---- | -------- | --------------------------------------------------------------------------------- |
| CA01 | ✅       | `assets/brand/*.svg` conforme a issue; apple-icon conferido visualmente na imagem |
| CA02 | ✅       | `file favicon.ico`: 2 ícones, 16x16 e 32x32 PNG                                   |
| CA03 | ✅       | `curl` no HTML: `<link rel="icon" href="/icon.svg…" type="image/svg+xml">`        |
| CA04 | ✅       | `file`: PNG 180x180; imagem com fundo Papel e moeda com margem                    |
| CA05 | ✅       | `manifest.spec.ts`; `curl` no manifest e nos PNGs devolve 200                     |
| CA06 | ✅       | `curl`: "tino · Visão geral", "tino · Contas", "tino · Página não encontrada"     |
| CA07 | ⚠️       | Não verificado: depende de abas clara/escura no Chrome e Safari                   |
| CA08 | ✅       | Validações abaixo                                                                 |

## Validações

| Data       | Comando             | Resultado                |
| ---------- | ------------------- | ------------------------ |
| 2026-12-01 | `pnpm lint`         | passou                   |
| 2026-12-01 | `pnpm format:check` | passou                   |
| 2026-12-01 | `pnpm typecheck`    | passou                   |
| 2026-12-01 | `pnpm test:cov`     | passou (web: 233 testes) |
| 2026-12-01 | `pnpm build`        | passou                   |

## Divergências do design

Nenhuma conhecida; o artboard não foi aberto (SVGs vieram da issue).

## Como testar

1. `pnpm dev`, abrir `http://localhost:3000` em Chrome e Safari, com tema claro e escuro: o ícone da aba é a moeda "t", nítida, e a aba diz "tino · Visão geral".
2. Chrome → DevTools → Application → Manifest: ícones 192 e 512 carregam.

## Para os guidelines

- Título de aba sempre `tino · <página>`: toda página nova define `metadata.title` só com o nome da página.
