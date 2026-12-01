# Plano — #54 Favicon e ícones do app (Moeda t)

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/54-favicon-e-icones-do-app`

## Abordagem

- **SVGs como fonte da verdade** em `apps/web/assets/brand/` (`coin-detailed.svg`, `coin-simple.svg`), copiados da issue. Ficam fora de `src` e `public` porque são só matéria-prima.
- **Geração pontual, sem dependência nova.** Um script em `apps/web/assets/brand/generate-icons.mjs` usa o `sharp` que o Next já traz no `node_modules` (resolvido por caminho) para rasterizar os PNGs; o `.ico` é montado à mão (cabeçalho ICO + dois PNGs embutidos, formato aceito por todos os navegadores atuais). Os arquivos gerados vão para o git; o script não roda no build.
- **File conventions do Next** em `src/app/`: `favicon.ico`, `icon.svg` (cópia da simplificada), `apple-icon.png` (detalhada a ~70% do lado, centralizada sobre Papel `#F2F1EE`, para o recorte arredondado do iOS não cortar a borda).
- **Manifest** em `src/app/manifest.ts` (convenção do Next) apontando para `public/icons/icon-192.png` e `icon-512.png` (detalhada, fundo transparente), com `name`/`short_name` "tino", `start_url` `/`, `display` `standalone`, cores Papel.
- **Título:** `layout.tsx` raiz troca o template para `tino · %s`; `(app)/page.tsx` ganha `metadata.title = 'Visão geral'`.

## Mudanças por camada

Banco e API: nenhuma. Web: só o que está em Arquivos.

## Arquivos

| Ação    | Arquivo                                               | Motivo                                     |
| ------- | ----------------------------------------------------- | ------------------------------------------ |
| criar   | `apps/web/assets/brand/coin-detailed.svg`             | Versão detalhada (≥ 48px)                  |
| criar   | `apps/web/assets/brand/coin-simple.svg`               | Versão simplificada (≤ 32px)               |
| criar   | `apps/web/assets/brand/generate-icons.mjs`            | Gera ico e PNGs a partir dos SVGs          |
| criar   | `apps/web/src/app/icon.svg`                           | Favicon SVG                                |
| criar   | `apps/web/src/app/favicon.ico`                        | 16 e 32px                                  |
| criar   | `apps/web/src/app/apple-icon.png`                     | 180×180                                    |
| criar   | `apps/web/public/icons/icon-192.png` e `icon-512.png` | Ícones do manifest                         |
| criar   | `apps/web/src/app/manifest.ts`                        | Manifest do app                            |
| criar   | `apps/web/src/app/manifest.spec.ts`                   | Ícones 192/512 listados e arquivos existem |
| alterar | `apps/web/src/app/layout.tsx`                         | Template `tino · %s`                       |
| alterar | `apps/web/src/app/(app)/page.tsx`                     | Título "Visão geral"                       |

## Testes

- `manifest.spec.ts`: o manifest lista 192 e 512px e os arquivos existem em `public/`.
- Script de verificação (descartável): `.ico` com 2 imagens (16 e 32), `apple-icon.png` 180×180 com canto `#F2F1EE`.
- Build + `next start` + `curl`: tags de ícone e manifest no HTML, títulos `tino · …`.

## Riscos e rollback

| Risco                                                | Mitigação                                         |
| ---------------------------------------------------- | ------------------------------------------------- |
| Aparência em abas clara/escura só se vê no navegador | Fica ⚠️ no `implementation.md` até o dev conferir |

Sem migration nem contrato: rollback é reverter o commit.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão
