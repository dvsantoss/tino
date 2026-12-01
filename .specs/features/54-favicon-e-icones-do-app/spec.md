# Spec — #54 Favicon e ícones do app (Moeda t)

> O quê e por quê. Arquivos e geração dos ícones ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/54 (T47)
- **Milestone:** M1 · Contas
- **Status:** Aprovada
- **Design:** [Favicon · Opção A](https://claude.ai/artifact/AgXNEWuc3Qh6yU537aRQBL#artboard-Favicon)

## Objetivo

O tino mostra a própria identidade (a moeda com "t" recortado) na aba do navegador, na tela inicial do iOS e na instalação do app, em vez do favicon padrão do Next.

## Escopo

**Inclui:** duas versões da moeda em SVG (detalhada e simplificada), `favicon.ico` (16 e 32px), `icon.svg`, `apple-icon.png` (180×180), ícones 192 e 512px no manifest e o título da aba no formato `tino · <página>`.

**Não inclui:** ícone animado ou por tema; splash screen do PWA; service worker ou instalação offline.

## Regras de negócio

| RN   | Resumo                             | Como a feature atende                                                               |
| ---- | ---------------------------------- | ----------------------------------------------------------------------------------- |
| RN01 | **Uma identidade só**              | Todos os ícones vêm das duas versões SVG; nenhum é desenhado à parte                |
| RN02 | **Tamanho pequeno é simplificado** | Até 32px usa a versão sem hachura e sem tracejado; a detalhada só de 48px para cima |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                  | Verificação                    |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| CA01 | Dados os SVGs, então existem a versão detalhada (borda, anel tracejado, hachura, "t" recortado, −12°) e a simplificada | arquivos · manual              |
| CA02 | Dado o `favicon.ico`, então tem as imagens de 16 e 32px, geradas da versão simplificada                                | script de verificação          |
| CA03 | Dado o `icon.svg`, então é a versão simplificada e o HTML o referencia como ícone                                      | `curl` no HTML                 |
| CA04 | Dado o `apple-icon.png`, então tem 180×180, fundo Papel `#F2F1EE` e margem de segurança, a partir da versão detalhada  | script de verificação · manual |
| CA05 | Dado o manifest, então lista ícones de 192 e 512px que existem e carregam                                              | `curl` no manifest e nos PNGs  |
| CA06 | Dada qualquer página, então o título da aba é `tino · <página>` (ex.: "tino · Visão geral"); sem página, só "tino"     | teste · `curl` no HTML         |
| CA07 | Dadas uma aba clara e uma escura (Chrome e Safari), então o ícone aparece nítido                                       | manual (dev)                   |
| CA08 | Dado o código, quando rodo `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa             | comandos                       |

## Comportamento

- O Next detecta `favicon.ico`, `icon.svg` e `apple-icon.png` em `src/app/` e injeta as tags no `<head>`.
- Título: `metadata.title.template` passa de `%s · tino` para `tino · %s`; a Visão geral, que não tinha título próprio, ganha "Visão geral".

## Dúvidas

Nenhuma. O desenho vem pronto na issue; o "t" difere do cifrão do `CoinIcon` (T43), então os SVGs ficam como arquivos estáticos e o `CoinIcon` não muda.
