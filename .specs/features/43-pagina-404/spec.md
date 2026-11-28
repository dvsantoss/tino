# Spec — #43 Página 404

> O quê e por quê. Arquivos do Next, nomes de componente e como a página detecta o 404 da API ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/43
- **Milestone:** M1 · Contas
- **Status:** Aprovada
- **Design:** `NotFound.dc.html` (desktop, 1440×900) e `MobileNotFound.dc.html` (o mesmo artboard em 390×844)

## Objetivo

Quem abre um endereço que não existe, ou um recurso que não é dele, vê uma tela do tino que explica o que houve e leva de volta ao app com um clique, em vez do erro padrão do Next.

## Contexto

Hoje o web tem a moldura (T04), as páginas vazias de cada seção e o usuário de desenvolvimento (T42). Um endereço digitado errado cai na página 404 padrão do Next, sem a identidade do tino e sem caminho de volta. Quando as telas de detalhe chegarem, a API vai responder 404 para ids que não existem ou que são de outro usuário (regra "dados são do usuário"), e esse caso precisa cair na mesma tela, sem revelar se o recurso existe para outra pessoa.

A 404 é uma tela à parte: não tem rail nem tab bar, só o logotipo no topo.

## Escopo

**Inclui:**

- A tela 404 do artboard: cabeçalho (logotipo com link para o início e o rótulo "Erro 404"), o "404" com a moeda no lugar do "0", título, texto de apoio, os dois botões, o detalhe "Saldo desta página" e o rodapé (Dúvida 4).
- O "404" que escala com a largura da tela, do celular ao desktop, com as linhas tracejadas atrás.
- A moeda como componente reaproveitável (útil em estados vazios), mostrada na vitrine `/design`.
- Título da aba "Página não encontrada · tino".
- Um jeito único de uma tela que recebe 404 da API mostrar esta tela (Dúvida 1).

**Não inclui:**

- Variação para usuário deslogado, com "Ir para o login" (M4 · Autenticação).
- Página de erro 500 ou de API fora do ar.
- Busca ou sugestão de páginas parecidas.
- Aplicar o 404 da API em telas de detalhe específicas: elas ainda não existem (Dúvida 1).

## Regras de negócio

| RN   | Resumo                                | Como a feature atende                                                                                                        |
| ---- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Não revelar dado de outro usuário** | Recurso inexistente e recurso de outro usuário mostram a mesma tela, com o mesmo texto                                       |
| RN02 | **Sempre há caminho de volta**        | Logotipo, botão principal e link do rodapé levam à Visão geral; o secundário leva a Transações                               |
| RN03 | **Só 404 vira 404**                   | Outros erros da API (500, rede fora) não mostram esta tela: cada tela trata o próprio estado de erro, como manda o guideline |
| RN04 | **A 404 não é uma tela da moldura**   | Sem rail e sem tab bar, inclusive quando o 404 vem de uma tela de dentro do app                                              |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                                                          | Verificação                                                   |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| CA01 | Dado um endereço inexistente (ex.: `/xyz`, `/contas/abc/def`), quando acesso, então vejo a tela 404 do tino, sem rail e sem tab bar, a aba diz "Página não encontrada · tino" e a resposta HTTP é 404                                                          | teste do componente · `curl` · manual                         |
| CA02 | Dada a tela 404, quando olho o "404", então o "0" é a moeda com cifrão: borda em tinta, anel tracejado, miolo com hachura e cifrão recortado, levemente inclinada (Dúvida 2)                                                                                   | teste do componente · manual                                  |
| CA03 | Dada a tela 404, então vejo o título "Essa página não está no extrato" (Archivo 800) e o texto de apoio "O endereço que você abriu não existe ou mudou de lugar. Fica tranquilo: seu dinheiro continua exatamente onde estava." (Space Grotesk, Texto corrido) | teste do componente · manual                                  |
| CA04 | Dada a tela 404, quando clico em "Voltar para a visão geral" ou em "Ver transações", então vou para a Visão geral ou para Transações, respectivamente (Dúvida 3)                                                                                               | teste do componente · manual                                  |
| CA05 | Dada a tela 404, então vejo o detalhe "SALDO DESTA PÁGINA · R$ 0,00" em IBM Plex Mono, como no artboard (Dúvida 5)                                                                                                                                             | teste do componente · manual                                  |
| CA06 | Dada a tela 404, quando clico no logotipo "tino" ou em "Precisa de ajuda? Volte ao início →", então vou para a Visão geral; o leitor de tela anuncia o logotipo como "tino, ir para a visão geral"                                                             | teste do componente · manual                                  |
| CA07 | Dada a tela em 1440px e em 390px de largura, quando abro, então o "404" escala com a largura (de 120px a 260px de altura de fonte), nada transborda na horizontal e os botões quebram de linha se não couberem                                                 | manual (desktop e mobile)                                     |
| CA08 | Dada uma tela que busca um recurso na API, quando a API responde 404, então aparece esta tela no lugar da tela inteira (sem moldura); quando responde outro erro, a tela mostra o próprio estado de erro (Dúvida 1)                                            | teste do mecanismo                                            |
| CA09 | Dado um leitor de tela, quando passa pelo "404", então ele é lido como "404" uma vez, sem anunciar a moeda nem as linhas decorativas; todos os links têm foco visível e funcionam por teclado                                                                  | teste do componente · manual (teclado)                        |
| CA10 | Dada a vitrine `/design`, quando abro, então vejo a moeda entre os componentes base                                                                                                                                                                            | manual                                                        |
| CA11 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa                                                                                                                                    | `pnpm lint` · `format:check` · `typecheck` · `test` · `build` |

## Comportamento

- **Fluxo:** endereço inexistente → tela 404. Tela de detalhe → pede o recurso à API → 404 → tela 404; outro erro → estado de erro da própria tela. Na 404, logotipo, botão principal e link do rodapé → Visão geral; botão secundário → Transações.
- **Dados de quem:** a tela não busca nem mostra dado nenhum. Para o usuário, um id de outra pessoa é indistinguível de um id inexistente (RN01).
- **O que aparece:** cabeçalho com logotipo e "Erro 404"; o "404" com a moeda e três linhas tracejadas atrás; título; texto de apoio; "Voltar para a visão geral" (principal) e "Ver transações" (secundário); "SALDO DESTA PÁGINA | R$ 0,00"; rodapé "tino · código 404" e "Precisa de ajuda? Volte ao início →". Os textos em cinza usam o Cinza de apoio do app (`#66635D`), não o `#6B6862` do artboard, como decidido na T03 pelo contraste.
- **Estados da tela:** a tela é estática: não há carregando, vazio nem erro.
- **Mensagens:** só os textos acima, exatamente como no artboard.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Bloqueia? | Resposta (quem, quando)           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Ainda não há tela de detalhe.** O CA da issue fala de "conta de outro usuário", mas hoje nenhuma tela busca um recurso por id (a T09 cria as contas, e o detalhe da transação da T17 é um painel). Sugestão: esta feature entrega **o mecanismo único** ("se a busca deu 404, mostre a tela 404"), testado com uma tela de exemplo só no teste, e a regra entra no `frontend.md`; cada tela de detalhe adota o mecanismo quando nascer, e o CA da conta de outro usuário é verificado de ponta a ponta na feature dela. | sim       | Sugestão aceita (dev, 2026-11-28) |
| 2   | **Cor da hachura.** O miolo da moeda usa listras `#A39E92`, que não está na paleta (o guideline proíbe tons novos fora do `globals.css`). Opções: (a) **novo token "Hachura" `#A39E92`**, só para desenho, nunca para texto (fica abaixo de 4,5:1 sobre Papel); (b) usar a Névoa `#C8C4BA`, que já existe, com a hachura mais clara que no design. Sugestão: **(a)**, por fidelidade ao artboard.                                                                                                                         | não       | Sugestão aceita (dev, 2026-11-28) |
| 3   | **Altura dos botões.** No artboard, os dois botões têm 44px de altura e 18px de respiro lateral; os componentes base têm 36px (`md`) e 42px (`lg`). Sugestão: **seguir os 44px do design** só nesta tela, sem criar um tamanho novo no `Button` (o plano decide como). Alternativa: usar o `lg` (42px) e registrar a divergência.                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-11-28) |
| 4   | **Rodapé e rótulo "Erro 404".** A issue não lista o rodapé ("tino · código 404" e "Precisa de ajuda? Volte ao início →") nem o "Erro 404" do cabeçalho, mas eles estão no artboard. Sugestão: **entram**, porque o guideline manda replicar o artboard fielmente.                                                                                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-11-28) |
| 5   | **Formato do "R$ 0,00".** No app, valores aparecem sem centavos e sem símbolo (`formatBRL`), mas o detalhe mostra "R$ 0,00". Sugestão: **texto fixo, como no artboard**: é uma piada visual, não um saldo calculado, então não passa pelo `Money` nem pelo `formatBRL`.                                                                                                                                                                                                                                                   | não       | Sugestão aceita (dev, 2026-11-28) |
