# Frontend — `apps/web`

Complementa a seção Arquitetura do [`CLAUDE.md`](../../CLAUDE.md). Em caso de conflito, vale o `CLAUDE.md`.

## Claude design (somente leitura)

O design de referência é o canvas **Finanças Pessoais — Telas**: <https://claude.ai/artifact/AgXNEWuc3Qh6yU537aRQBL>

- **Somente leitura**: leia os artboards para implementar; nunca publique, edite nem comente no canvas. Mudança de design é com o dev.
- Cada artboard é um arquivo `project/<Nome>.dc.html`; o índice é `project/canvas.json`. Cite na spec e no plano o artboard que a feature implementa.
- Replique fielmente espaçamento, tipografia, cores e textos. Divergência necessária vai para "Divergências do design" no `implementation.md`, com o motivo.
- Os dados nos artboards são de exemplo: nunca copie valores, nomes ou cálculos fixos para os componentes. O único lugar onde eles entram é o seed de desenvolvimento.

| Tela           | Desktop                 | Mobile                        |
| -------------- | ----------------------- | ----------------------------- |
| Visão geral    | `Main.dc.html`          | `MobileDashboard.dc.html`     |
| Transações     | `Transacoes.dc.html`    | `MobileTransacoes.dc.html`    |
| Nova transação | `NovaTransacao.dc.html` | `MobileNovaTransacao.dc.html` |
| Orçamentos     | `Orcamentos.dc.html`    | `MobileOrcamentos.dc.html`    |
| Contas         | `Contas.dc.html`        | —                             |
| Categorias     | `Categorias.dc.html`    | —                             |

Tela sem artboard mobile ainda precisa funcionar em largura de celular; siga o padrão das telas mobile existentes.

## Identidade visual

- Fontes: **Archivo** 700/800 (logo e títulos), **Space Grotesk** 400/500 (textos) e **IBM Plex Mono** 400/500 (rótulos e números). Cores e tamanhos vêm do artboard — não invente tons novos.
- Cores e fontes são tokens definidos em um lugar só em `src/shared` (issue T03); componentes usam os tokens, não hex soltos.

## Estrutura

- `src/app/(app)|(auth)` só monta a página: importa do domínio e não tem lógica.
- A lógica vive em `src/domains/<dominio>/{components,hooks,services,schemas,utils}`. O que é usado por mais de um domínio vai para `src/shared`.
- Antes de criar um componente, procure um equivalente em `src/shared` e no domínio.

## Dados

- `services/` chama a API pelo `shared/lib/api.ts`; `hooks/` envolve os services com TanStack Query. Componentes não chamam o axios direto.
- Toda mutação invalida as queries que ela afeta (criar uma transação muda saldo, orçamento e dashboard).
- Formulários validam com zod em `schemas/`, com as mesmas regras da API.

## Formatação

- A API envia valores em centavos (inteiro) e datas como `YYYY-MM-DD`. A conversão para `R$ 1.234,56` e `31/10/2026` acontece só na exibição, pelos helpers de `@repo/shared`: `formatBRL` (sinal, sem centavos, sem símbolo) e `formatDate` (os formatos do design). Nunca use formatação manual, `toLocaleString` nem `new Date('YYYY-MM-DD')`, que converte o fuso.
- Valor digitado vira centavos com `toCents` (aceita `1.234,56`, `R$ 12,30`, `12.30`; devolve `null` para o que não é dinheiro). "Hoje" e o mês atual vêm de `today()`, no fuso `America/Sao_Paulo`.
- Toda tela trata os estados carregando · vazio · erro · sucesso.
