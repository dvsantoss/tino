# Spec — #4 Layout do app: rail lateral, topbar e tab bar mobile

> O quê e por quê. Rotas, nomes de componente e como o layout recebe título e ações ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/4
- **Milestone:** M0 · Fundação
- **Status:** Aprovada
- **Design:** `Main.dc.html` e `MobileDashboard.dc.html` (referência da issue). Rail e topbar foram conferidos em todos os artboards desktop; a tab bar, em `MobileDashboard`, `MobileTransacoes` e `MobileOrcamentos`.

## Objetivo

De qualquer tela autenticada, o usuário chega a Visão geral, Transações, Contas, Orçamentos e Categorias com um clique (ou um toque no celular) e sempre sabe em que tela está.

## Contexto

A T03 entregou tokens, fontes e componentes base. Hoje o web tem só uma página inicial sem estilo e a vitrine `/design`. Todas as telas das próximas milestones (M2 a M6) vivem dentro da mesma moldura: rail à esquerda no desktop, topbar com o título e as ações da tela, e tab bar no rodapé do celular. Login e proteção de rotas são da M1 (T07 e T08), então nesta feature as telas ainda abrem sem login.

## Escopo

**Inclui:**

- Rail lateral (desktop): logo, os cinco itens de navegação e, embaixo, o avatar (Dúvida 2).
- Topbar: título da página e uma área de ações à direita, que cada tela preenche.
- Tab bar inferior (celular): Início, Transações, botão + central, Orçamentos e Mais.
- O que o "Mais" abre (Dúvida 3).
- Item ativo destacado conforme a tela aberta, inclusive em subtelas (ex.: Nova transação deixa Transações ativa).
- Uma página vazia para cada destino (as cinco telas e Nova transação), com o título na topbar, para que a navegação funcione (Dúvida 4).
- Navegação por teclado com foco visível.

**Não inclui:**

- Conteúdo das páginas (cada uma vem na sua feature).
- Busca global ⌘K.
- Botão do Assistente no rail, que só aparece em `Main.dc.html` como "em breve" (T33).
- Seletores da topbar (período, conta) e botões "Nova transação", "Importar extrato" etc.: são ações de cada tela e entram com ela.
- Login, logout, sessão e proteção de rotas (T07 e T08).
- Tema escuro (T31).

## Regras de negócio

| RN   | Resumo                              | Como a feature atende                                                                                                              |
| ---- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Mesma moldura em todas as telas** | Rail, topbar e tab bar são montados uma vez para todas as telas autenticadas; nenhuma tela repete a navegação                      |
| RN02 | **O usuário sabe onde está**        | O item da tela aberta fica destacado no rail e na tab bar, e o título dela aparece na topbar                                       |
| RN03 | **Fiel ao design**                  | Medidas, cores, ícones e textos vêm dos artboards; divergência necessária vai para "Divergências do design" no `implementation.md` |
| RN04 | **Acessível sem mouse**             | Todo item é alcançável por Tab, na ordem visual, com foco visível, e tem nome acessível (os do rail não têm texto visível)         |
| RN05 | **O conteúdo nunca fica escondido** | No celular, a tab bar fica presa ao rodapé e o fim da página não fica atrás dela                                                   |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                        | Verificação                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dada uma tela com 768px ou mais de largura, quando ela abre, então o rail de 64px aparece à esquerda com logo, os cinco ícones na ordem Visão geral · Transações · Contas · Orçamentos · Categorias, e a tab bar não aparece | manual · comparar com `Main.dc.html`                |
| CA02 | Dado o rail, quando um leitor de tela passa por ele, então cada link é anunciado pelo nome da tela ("Visão geral", "Transações"…) e o ativo é anunciado como página atual                                                    | teste do componente · manual                        |
| CA03 | Dada qualquer das cinco telas, quando ela abre, então o item dela fica com fundo Superfície ativa e ícone Tinta, e os outros ficam em Cinza de apoio                                                                         | teste do componente · manual                        |
| CA04 | Dada a tela Nova transação, quando ela abre, então Transações fica ativo no rail e na tab bar                                                                                                                                | teste do componente                                 |
| CA05 | Dada qualquer tela, quando ela abre, então a topbar mostra o título em Archivo 800 (26px no desktop, 24px no celular) e, à direita, as ações que a tela definir                                                              | manual · comparar com os artboards                  |
| CA06 | Dada uma tela com menos de 768px, quando ela abre, então o rail some e a tab bar aparece no rodapé com Início, Transações, botão + central, Orçamentos e Mais                                                                | manual · DevTools em 390px                          |
| CA07 | Dada a tab bar, quando o usuário toca no +, então vai para Nova transação                                                                                                                                                    | manual                                              |
| CA08 | Dada a tab bar, quando o usuário toca em Mais, então vê Contas e Categorias e consegue ir para elas; em Contas ou Categorias, o Mais fica ativo (Dúvida 3)                                                                   | manual · teste do componente                        |
| CA09 | Dada uma página mais alta que a tela do celular, quando o usuário rola até o fim, então o último conteúdo fica visível acima da tab bar                                                                                      | manual · DevTools em 390px                          |
| CA10 | Dado só o teclado, quando o usuário aperta Tab a partir do topo, então passa pelos itens do rail (ou da tab bar) e pelas ações da topbar na ordem visual, sempre com o foco visível, e Enter abre a tela                     | manual · teclado                                    |
| CA11 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                           | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

### Rail (desktop, a partir de 768px)

| Parte        | Como aparece no design                                                                                                                          |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Coluna       | 64px de largura, respiro de 18px em cima e embaixo e 12px dos lados, linha de 1px na cor Linha à direita, itens centralizados a 6px um do outro |
| Logo         | Quadrado de 32px Tinta com a inicial em Papel, Archivo 800 22px; 18px de espaço até o primeiro item. Não é link (Dúvida 1)                      |
| Item         | Área de 44×44px com ícone de traço de 18px; o nome da tela aparece como dica ao parar o mouse                                                   |
| Item ativo   | Fundo Superfície ativa, ícone Tinta                                                                                                             |
| Item inativo | Sem fundo, ícone Cinza de apoio (hover: Dúvida 6)                                                                                               |
| Rodapé       | Avatar redondo de 32px, fundo Superfície ativa, borda Linha, inicial do nome em 13px, colado ao fim do rail (Dúvida 2)                          |

### Topbar

| Parte  | Desktop                                                                  | Celular                                                        |
| ------ | ------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Barra  | Respiro de 14px em cima e embaixo e 32px dos lados, linha de 1px embaixo | Respiro de 16px e 20px, linha de 1px embaixo                   |
| Título | Estilo "Título da página" (Archivo 800, 26px)                            | O mesmo estilo em 24px; no Início, a marca no lugar (Dúvida 5) |
| Ações  | À direita, a 8px uma da outra; quebram de linha se faltar espaço         | À direita, a 6px uma da outra, com 44px de altura              |

### Tab bar (celular, abaixo de 768px)

| Parte        | Como aparece no design                                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| Barra        | Cinco colunas iguais, fundo Papel, linha de 1px em cima, respiro de 8px e 22px embaixo (área do gesto do iPhone) |
| Item         | 52px de altura, ícone de 20px sobre o nome em 11px, a 3px dele (fonte: Dúvida 7)                                 |
| Item ativo   | Ícone e nome em Tinta                                                                                            |
| Item inativo | Ícone e nome em Cinza de apoio                                                                                   |
| Botão +      | Quadrado de 52px Tinta com "+" de 22px em Papel, no centro; nome acessível "Nova transação"                      |

### Itens de navegação

| Tela        | No rail     | Na tab bar     | Ícone              |
| ----------- | ----------- | -------------- | ------------------ |
| Visão geral | Visão geral | Início         | barras             |
| Transações  | Transações  | Transações     | linhas             |
| Contas      | Contas      | dentro de Mais | prédio com colunas |
| Orçamentos  | Orçamentos  | Orçamentos     | relógio de pizza   |
| Categorias  | Categorias  | dentro de Mais | quatro quadrados   |

### Geral

- **Fluxo:** o usuário abre qualquer tela autenticada → vê a moldura com o item da tela destacado → clica (ou toca) em outro item → a tela troca sem recarregar a página, e o destaque e o título acompanham.
- **Dados de quem:** o único dado do usuário é o nome no avatar (Dúvida 2). Nada é gravado.
- **O que aparece:** só a moldura; as páginas desta feature ficam vazias abaixo da topbar.
- **Estados da tela:** a moldura não carrega dados, então não tem carregando · vazio · erro. Os estados das telas ficam com cada feature.
- **Mensagens:** nomes das telas em pt-BR, como na tabela acima.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Bloqueia? | Resposta (quem, quando)           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Nome da marca.** O design usa "fluxo": letra "f" no logo do rail, e "fluxo" com "finanças" embaixo no topo do Início mobile. O app se chama tino. Sugestão: **"t" e "tino"** com o mesmo desenho, registrado em "Divergências do design". O logo continua sem ser link, como no design.                                                                                                                                                                                       | sim       | Sugestão aceita (dev, 2026-11-28) |
| 2   | **Avatar sem usuário.** O avatar mostra a inicial de quem está logado, mas login e sessão só chegam na T07/T08. Opções: (a) o avatar entra agora, recebendo o nome, e a T08 liga ao usuário da sessão; até lá, não aparece; (b) o avatar fica todo para a T08; (c) mostra a inicial do usuário do seed. Sugestão: **(a)**: a moldura fica pronta e nenhum dado de exemplo entra no componente. O canto redondo é exceção aceita ao visual de cantos retos (já prevista na T03). | sim       | Sugestão aceita (dev, 2026-11-28) |
| 3   | **O que o "Mais" abre.** O design não desenha: o link volta para o Início. Contas e Categorias não estão na tab bar, então precisam morar no Mais. Sugestão: **um painel que sobe acima da tab bar** com Contas e Categorias (ícone e nome, linhas de 52px, separadas por linha de 1px), que fecha com Esc, com toque fora ou ao escolher um item, e devolve o foco ao Mais. Logout e outros itens entram aqui na feature deles.                                                | sim       | Sugestão aceita (dev, 2026-11-28) |
| 4   | **Páginas vazias.** Para a navegação funcionar, as cinco telas e Nova transação precisam existir. Sugestão: **cada uma é uma página com só o título na topbar**, que a feature dela vai preencher. A página inicial atual ("Em desenvolvimento") vira a Visão geral. A vitrine `/design` fica fora da moldura.                                                                                                                                                                  | não       | Sugestão aceita (dev, 2026-11-28) |
| 5   | **Topo do Início no celular.** `MobileDashboard` troca o título pela marca (logo e "finanças"), com o seletor de mês e o avatar; as outras telas mobile mostram o título. Sugestão: a topbar **aceita a marca no lugar do título**, e a Visão geral usa isso no celular; o seletor de mês é ação da T21 e o avatar mobile segue a Dúvida 2.                                                                                                                                     | não       | Sugestão aceita (dev, 2026-11-28) |
| 6   | **Hover no rail e na tab bar.** O design não desenha. Sugestão: item inativo fica com ícone Tinta ao passar o mouse, sem fundo; o ativo não muda. O foco usa o `focus-ring` da T03.                                                                                                                                                                                                                                                                                             | não       | Sugestão aceita (dev, 2026-11-28) |
| 7   | **Fonte dos nomes na tab bar.** `MobileDashboard` usa IBM Plex Mono; `MobileTransacoes` e `MobileOrcamentos` usam Space Grotesk. Sugestão: **Space Grotesk 11px**, a maioria dos artboards.                                                                                                                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-11-28) |
| 8   | **Rail e tab bar presos à tela.** Nos artboards, o rail cresce com a página (o avatar fica lá no fim) e a tab bar está no fim de uma página longa. Sugestão: **o rail ocupa a altura da tela e fica parado** enquanto o conteúdo rola; a tab bar fica **presa ao rodapé**, respeitando a área do gesto do iPhone.                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-11-28) |
| 9   | **Atalho para pular a navegação.** Quem usa teclado passa pelos cinco itens do rail antes de chegar à tela. Sugestão: **um link "Pular para o conteúdo"**, invisível até receber o foco, como primeiro item da página.                                                                                                                                                                                                                                                          | não       | Sugestão aceita (dev, 2026-11-28) |
| 10  | **Título da aba do navegador.** Sugestão: cada página define o próprio, no formato **"Transações · tino"**, e a Visão geral fica só "tino".                                                                                                                                                                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-11-28) |
