# Spec — #3 Design tokens, fontes e componentes base

> O quê e por quê. Aqui o "usuário" é quem monta as telas do tino (dev ou agente) e, no fim, quem usa o app. Biblioteca de estilos, nomes de arquivo e API dos componentes ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/3
- **Milestone:** M0 · Fundação
- **Status:** Aprovada
- **Design:** `Main.dc.html` e `Transacoes.dc.html` (referência da issue); `NovaTransacao.dc.html` (formulário: campos, rótulos e botões). Os valores abaixo foram conferidos em todos os artboards.

## Objetivo

Todas as telas do tino seguem o mesmo sistema visual sem copiar estilos do canvas: quem monta uma tela usa cores, fontes e componentes prontos, e uma página de vitrine, só em desenvolvimento, mostra tudo num lugar só.

## Contexto

A T01 entregou o front com uma página inicial sem estilos. O design do canvas define um visual de papel claro e tinta escura, com linhas finas de 1px, sem cards, sem sombra e com cantos retos. O layout (T04) e todas as telas das próximas milestones dependem desse sistema. A biblioteca de estilos ainda está "a definir na M0" (`CLAUDE.md`).

## Escopo

**Inclui:**

- As três famílias de fontes, servidas pelo próprio app, nos pesos da issue.
- Estilo base da página: fundo Papel, texto Tinta, Space Grotesk 14px com entrelinha 1,55.
- Tokens de cor da issue e os tons de superfície que o design repete (Dúvida 2).
- Paleta de categorias como tokens.
- Estilos de texto que se repetem nas telas (título da página, título de seção, rótulo, número).
- Componentes `Button` (primário e secundário), `Input`, `Select`, `Label` e `Money`, com os estados de foco, desabilitado e erro (Dúvida 4).
- Página `/design`, só em desenvolvimento, com todos os tokens e componentes.

**Não inclui:**

- Tema escuro (T31).
- Componentes de gráfico (barras, sparklines, mapa de calor, Sankey) e os tons usados só neles.
- Layout do app: rail, topbar, tab bar, logo e avatar (T04).
- Os helpers de dinheiro e datas (T05): o `Money` usa, não cria (Dúvida 1).
- Outros componentes que aparecem no design, como seletor segmentado, chips, abas, checkbox, botão só de ícone e diálogo (Dúvida 6).
- Escolha de cor da categoria pelo usuário (T13).

## Regras de negócio

| RN   | Resumo                                 | Como a feature atende                                                                                                                                              |
| ---- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RN01 | **Uma fonte da verdade para o visual** | Cores e fontes são definidas num lugar só em `src/shared`; componentes e telas usam o nome do token, nunca o hex                                                   |
| RN02 | **Fiel ao design**                     | Cor, tamanho, espaçamento e espessura de linha vêm dos artboards. Nenhum tom novo; divergência necessária vai para "Divergências do design" no `implementation.md` |
| RN03 | **Visual de linhas finas**             | Sem cards, sem sombra e com cantos retos. A separação entre áreas é uma linha de 1px na cor Linha                                                                  |
| RN04 | **Texto legível**                      | Todo texto tem contraste de pelo menos 4,5:1 com o fundo em que aparece (Dúvida 3)                                                                                 |
| RN05 | **Dinheiro é centavo inteiro**         | O `Money` recebe centavos e só formata na exibição, pelo helper da T05; nunca formata à mão                                                                        |
| RN06 | **Cor de categoria é dado**            | A tela mostra a cor gravada em cada categoria. A paleta é o conjunto de opções e tem as mesmas cores do seed                                                       |
| RN07 | **A vitrine não vai para produção**    | A página `/design` existe só em desenvolvimento; no build de produção ela não é encontrada                                                                         |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                         | Verificação                                          |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| CA01 | Dado o app rodando, quando qualquer página abre, então textos usam Space Grotesk, títulos Archivo e rótulos e números IBM Plex Mono, nos pesos da issue, sem chamar serviço externo de fontes | manual · DevTools (fontes e rede)                    |
| CA02 | Dado o código do web, quando se procura cor em hex fora do lugar dos tokens, então nenhum componente ou tela tem hex solto                                                                    | busca no código                                      |
| CA03 | Dada a página `/design`, quando o dev a abre, então vê cada token de cor com nome e hex, iguais às tabelas de "Comportamento"                                                                 | manual · navegador                                   |
| CA04 | Dada a paleta de categorias, quando comparada com as cores do seed, então as oito cores são as mesmas                                                                                         | teste ou revisão                                     |
| CA05 | Dado um `Button` primário ou secundário, quando aparece na vitrine, então reproduz o design e mostra os estados normal, hover, foco e desabilitado                                            | manual · comparar com `NovaTransacao.dc.html`        |
| CA06 | Dado um `Input` ou `Select` com `Label`, quando o usuário clica no rótulo, então o campo recebe o foco; em erro, o campo destaca a borda e mostra a mensagem                                  | manual · navegador                                   |
| CA07 | Dado um `Label`, quando aparece na tela, então está em IBM Plex Mono 500, 11px, maiúsculo, com espaçamento de +14% e na cor Cinza de apoio                                                    | manual · comparar com o artboard                     |
| CA08 | Dado o valor `123456` em centavos, quando o `Money` o exibe, então mostra `R$ 1.234,56`; com sinal, mostra `+R$ 1.234,56` ou `−R$ 1.234,56` (com o "−" tipográfico do design)                 | teste do componente                                  |
| CA09 | Dados os pares de texto e fundo usados pelos tokens e componentes, quando o contraste é medido, então todos ficam em 4,5:1 ou mais                                                            | teste que calcula o contraste · auditoria na vitrine |
| CA10 | Dada a vitrine, quando o usuário navega só com Tab, então passa por botões e campos na ordem da tela, sempre com o foco visível                                                               | manual · teclado                                     |
| CA11 | Dado o build de produção rodando, quando alguém acessa `/design`, então recebe a página de "não encontrada"                                                                                   | manual · build + navegador                           |
| CA12 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                            | `pnpm lint` · `format:check` · `typecheck` · `test`  |

## Comportamento

### Cores

| Token            | Hex       | Onde aparece no design                                                       |
| ---------------- | --------- | ---------------------------------------------------------------------------- |
| Tinta            | `#16181D` | Texto principal, botão primário, sublinhado do campo de valor                |
| Papel            | `#F2F1EE` | Fundo da página, dos campos e do botão secundário                            |
| Névoa            | `#C8C4BA` | Borda tracejada ("+ subcategoria", "+ filtro")                               |
| Cinza de apoio   | `#66635D` | Rótulos, textos secundários, ícones inativos (Dúvida 3; design: `#6B6862`)   |
| Texto corrido    | `#45433E` | Subitens de lista e textos de apoio mais longos                              |
| Linha            | `#D6D2C8` | Bordas e divisórias de 1px                                                   |
| Positivo         | `#17794A` | Receitas e variações boas                                                    |
| Alerta           | `#B4411A` | Orçamento estourado, saldo negativo, variações ruins                         |
| Superfície       | `#E8E6E0` | Rodapé do diálogo, linha selecionada, cabeçalho do dia no extrato (Dúvida 2) |
| Superfície ativa | `#E2DFD7` | Item ativo do menu, filtro ativo, trilho das barras de progresso (Dúvida 2)  |
| Atenção          | `#9A5B0B` | Orçamento perto do limite (Dúvida 2)                                         |

### Paleta de categorias

As cores aparecem como amostras (quadrados de 8 a 12px) ao lado do nome da categoria, nunca como cor de texto.

| Categoria   | Hex       |
| ----------- | --------- |
| Moradia     | `#6E7FD9` |
| Alimentação | `#E0A44A` |
| Transporte  | `#4FA3C7` |
| Lazer       | `#D9779C` |
| Saúde       | `#9B85D6` |
| Assinaturas | `#4FB3A2` |
| Outros      | `#A3A39E` |
| Receita     | `#17794A` |

### Estilos de texto

| Estilo             | Fonte e medidas                                                                  |
| ------------------ | -------------------------------------------------------------------------------- |
| Título da página   | Archivo 800, 26px, espaçamento −0,03em, entrelinha 1,05                          |
| Título de seção    | Archivo 700, 17px, espaçamento −0,02em, entrelinha 1,1                           |
| Número em destaque | Archivo 800, espaçamento −0,03em, algarismos tabulares; o tamanho varia por tela |
| Texto              | Space Grotesk 400, 14px, entrelinha 1,55                                         |
| Rótulo (`Label`)   | IBM Plex Mono 500, 11px, maiúsculo, espaçamento +0,14em, Cinza de apoio          |
| Dado               | IBM Plex Mono 400, 13px (12px em notas), algarismos tabulares                    |

### Componentes

| Componente          | Como aparece no design                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Button` primário   | Fundo e borda Tinta, texto Papel, altura 36px (42px no formulário), ícone opcional à esquerda (Dúvida 5)              |
| `Button` secundário | Fundo Papel, borda Linha, texto Tinta, mesmas alturas do primário                                                     |
| `Input`             | Altura 42px, borda Linha, fundo Papel, texto Tinta na fonte do texto                                                  |
| `Select`            | Igual ao `Input`, com a lista nativa do navegador                                                                     |
| `Label`             | Rótulo acima do campo, a 6px dele; clicar nele foca o campo                                                           |
| `Money`             | Recebe centavos e exibe em reais, com sinal opcional e tom escolhido pela tela; herda a fonte de onde está (Dúvida 7) |

### Vitrine

- **Fluxo:** o dev roda `pnpm dev`, abre `/design` e encontra, em seções, Cores · Paleta de categorias · Estilos de texto · Componentes.
- **O que aparece:** cada cor com nome e hex; cada componente em todos os estados. Os valores de exemplo do `Money` são fixos da própria vitrine, sem chamar a API.
- **Dados de quem:** não se aplica; nada é lido nem gravado.
- **Estados:** os da vitrine são dos componentes (normal · hover · foco · desabilitado · erro), não de carregamento.
- **Mensagens:** textos em pt-BR.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Bloqueia? | Resposta (quem, quando)                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | **O `Money` depende da T05.** O guideline proíbe formatar dinheiro à mão, mas o helper `formatBRL` só nasce na T05, e as duas tasks dependem só da T01. Opções: (a) fazer a T05 antes da T03; (b) tirar o `Money` daqui e levá-lo para a T05; (c) a T03 cria uma formatação provisória. Sugestão: **(a)**. A T05 é pequena e não tem tela; (c) criaria duas formas de formatar.                                                                                                                                                                                                                                                                                                                 | sim       | Davi, 26/11/2026: (a). A T05 é feita antes da T03.                                                             |
| 2   | **Tons que o design usa e a issue não lista.** Superfície `#E8E6E0`, Superfície ativa `#E2DFD7` e Atenção `#9A5B0B` aparecem em várias telas. Sugestão: **entram como tokens agora**, com esses nomes provisórios; sem eles, os componentes repetiriam hex. Os tons usados só em gráficos (`#A39E92`, `#D9A08A`) e o véu escuro atrás do diálogo entram com as features que os usam.                                                                                                                                                                                                                                                                                                            | não       | Davi, 26/11/2026: aceita a sugestão; entram como tokens agora.                                                 |
| 3   | **O design não passa no contraste de 4,5:1 em três lugares.** Cinza de apoio sobre Superfície dá **4,45:1**: "Livre para gastar" (Visão geral), total do dia (Transações) e "Divide o valor nas próximas faturas" (Nova transação). Sobre Superfície ativa, dá 4,17:1. Opções: (a) escurecer o Cinza de apoio para `#66635D` em todo o app (4,80 na Superfície, 4,50 na ativa, 5,30 no Papel), diferença quase invisível; (b) manter `#6B6862` e criar um segundo cinza para superfícies; (c) aceitar a exceção. Sugestão: **(a)**, que mantém um cinza só, registrado em "Divergências do design". Positivo e Alerta passam no Papel (4,80 e 5,01) e não aparecem como texto sobre Superfície. | sim       | Davi, 26/11/2026: (a). Cinza de apoio passa a `#66635D` em todo o app, registrado em "Divergências do design". |
| 4   | **Estados que o design não desenha.** O canvas não mostra foco, desabilitado nem erro de campo. Sugestão: foco com contorno de 2px Tinta, afastado 2px; desabilitado com texto Cinza de apoio e cursor bloqueado; erro com borda Alerta e mensagem abaixo do campo em Alerta, IBM Plex Mono 12px; hover do secundário com fundo Superfície, e o primário sem mudança.                                                                                                                                                                                                                                                                                                                           | não       | Davi, 26/11/2026: aceita a sugestão.                                                                           |
| 5   | **Tamanhos do `Button`.** O design usa 36px nas ações do topo e 42px no formulário; 30px e 32px aparecem em um ou dois lugares. Sugestão: **dois tamanhos**, padrão (36px) e grande (42px). Os outros ficam como ajuste da própria tela.                                                                                                                                                                                                                                                                                                                                                                                                                                                        | não       | Davi, 26/11/2026: aceita a sugestão; dois tamanhos (36px e 42px).                                              |
| 6   | **Outros componentes recorrentes.** Seletor segmentado (Despesa/Receita/Transferência), chips de categoria e de filtro, abas, checkbox, botão só de ícone e diálogo aparecem em várias telas. Sugestão: **ficam fora**; cada um entra na primeira feature que o usar (ex.: diálogo, seletor e chips na T14; abas na T13), já sobre os tokens desta.                                                                                                                                                                                                                                                                                                                                             | não       | Davi, 26/11/2026: aceita a sugestão; ficam fora.                                                               |
| 7   | **Sinal e cor do `Money`.** O design pinta receita de Positivo no extrato e saldo negativo de Alerta em Contas, mas despesa fica em Tinta. Sugestão: o `Money` aceita **sinal** (nenhum, automático, + ou −) e **tom** (neutro, positivo, alerta), escolhidos por quem usa, sem uma regra fixa como "negativo é sempre vermelho".                                                                                                                                                                                                                                                                                                                                                               | não       | Davi, 26/11/2026: aceita a sugestão; sinal e tom escolhidos por quem usa.                                      |
| 8   | **Biblioteca de estilos** (Tailwind, CSS Modules…), "a definir na M0". É decisão do plano, mas ela precisa: manter os tokens num lugar só, impedir hex solto e permitir o tema escuro (T31) trocando só os valores dos tokens. Sugestão: **decidir no `plan.md`**, com esses três critérios.                                                                                                                                                                                                                                                                                                                                                                                                    | não       | Davi, 26/11/2026: aceita a sugestão; decisão no `plan.md`.                                                     |
