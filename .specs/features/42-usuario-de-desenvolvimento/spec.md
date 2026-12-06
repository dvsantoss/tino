# Spec — #42 Usuário de desenvolvimento no lugar da sessão

> O quê e por quê. Nome do middleware, formato do erro, biblioteca de dados do web e arquivos ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/42
- **Milestone:** M1 · Contas
- **Status:** Aprovada
- **Design:** avatar do rail em todos os artboards desktop (já implementado na T04, à espera do nome)

## Objetivo

A API passa a saber quem é o "usuário atual" sem login, e a moldura do web mostra o nome dele no avatar. Com isso, Contas (T09), Categorias e Transações já nascem filtrando pelo usuário, como vai ser com a sessão real.

## Contexto

A autenticação foi para a M4, depois das primeiras telas. A regra "dados são do usuário" vale desde já: todo service recebe o id do usuário e filtra por ele. Hoje a API só tem `GET /health`, e o seed cria um usuário de exemplo (Davi, `davi@tino.local`) com contas, categorias e transações. Esta feature faz a API adotar esse usuário em um único ponto, que a T08 vai trocar pela sessão sem mexer nos módulos.

O seed **apaga e recria** o usuário a cada `pnpm db:seed`, então o id dele muda a cada execução; só o e-mail é estável.

## Escopo

**Inclui:**

- Um ponto único na API que descobre o usuário atual pelo e-mail configurado e o entrega às rotas de dados.
- A configuração desse e-mail, validada na subida da API, com o do seed como padrão do exemplo.
- Erro claro quando o usuário não existe no banco, pedindo para rodar o seed.
- Recusa em subir em produção usando o usuário de desenvolvimento.
- Uma rota que devolve id, nome e e-mail do usuário atual.
- O nome dele no avatar da moldura (Dúvida 1).
- `CLAUDE.md` e README explicando o usuário de desenvolvimento e que ele sai na T08.

**Não inclui:**

- Login, JWT, sessão e guarda de rota (T06, T07, T08).
- Trocar de usuário pela interface.
- Qualquer rota de dados de domínio (contas, categorias…): entram com as features delas.
- Avatar no topo mobile da Visão geral (fica com a T21, como decidido na T04).

## Regras de negócio

| RN   | Resumo                                | Como a feature atende                                                                                      |
| ---- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| RN01 | **Um só ponto sabe quem é o usuário** | Só o middleware descobre o usuário; controllers recebem o id pronto e services recebem o id como parâmetro |
| RN02 | **Troca pela sessão sem retrabalho**  | A T08 substitui só esse ponto (e remove a configuração do e-mail); nenhum módulo precisa mudar             |
| RN03 | **Usuário de dev nunca em produção**  | Com ambiente de produção, a API não sobe enquanto estiver configurada para o usuário de desenvolvimento    |
| RN04 | **Erro de configuração é explicado**  | Sem o usuário no banco, a resposta diz qual e-mail faltou e qual comando resolve, sem detalhe interno      |
| RN05 | **O id vem sempre do servidor**       | Nenhuma rota aceita o id do usuário no corpo, na query ou em cabeçalho                                     |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                   | Verificação                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dado o seed rodado e o e-mail dele configurado, quando o web ou um cliente chama a rota do usuário atual, então recebe `{ id, name, email }` do Davi                    | teste de rota                                       |
| CA02 | Dado o e-mail configurado, quando uma rota de dados é chamada, então ela recebe o id do usuário atual sem buscá-lo por conta própria                                    | teste do middleware · revisão                       |
| CA03 | Dado o seed rodado de novo com a API no ar, quando a próxima requisição chega, então a API encontra o usuário recriado (id novo) sem precisar reiniciar                 | teste do middleware (Dúvida 2)                      |
| CA04 | Dado um e-mail que não existe no banco, quando uma rota de dados é chamada, então a resposta é um erro com a mensagem da Dúvida 3, e `GET /health` continua respondendo | teste de rota                                       |
| CA05 | Dado o e-mail ausente ou inválido na configuração, quando a API sobe, então ela para com a mensagem de variável inválida, como as outras do `env`                       | teste do `env` · manual                             |
| CA06 | Dado ambiente de produção com o usuário de desenvolvimento configurado, quando a API sobe, então ela se recusa, com a mensagem da Dúvida 4                              | teste do `env`                                      |
| CA07 | Dada qualquer tela do app com a API no ar, quando ela abre, então o avatar do rail mostra a inicial do usuário atual, e o nome dele é o nome acessível do avatar        | teste do componente · manual                        |
| CA08 | Dada a API fora do ar ou respondendo erro, quando uma tela abre, então a moldura aparece normalmente, sem avatar e sem mensagem de erro (Dúvida 5)                      | teste do componente · manual                        |
| CA09 | Dado o `CLAUDE.md` e o README, quando um dev lê, então entende o que é o usuário de desenvolvimento, como configurá-lo e que ele sai na T08                             | revisão                                             |
| CA10 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                      | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo:** a requisição chega → se for uma rota de dados, a API procura o usuário pelo e-mail configurado → encontrou: a rota segue com o id dele → não encontrou: responde o erro da Dúvida 3. `GET /health` fica fora desse fluxo.
- **Dados de quem:** o usuário atual é sempre o do e-mail configurado. Nada é gravado nesta feature.
- **O que aparece:** no web, só a inicial no avatar do rail (o nome completo fica no nome acessível, como já faz o `Avatar` da T04).
- **Estados da tela:** carregando e erro não aparecem para o usuário: o avatar só surge quando o nome chega (Dúvida 5). Vazio não se aplica.
- **Mensagens:** as das Dúvidas 3 e 4, em pt-BR.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Bloqueia? | Resposta (quem, quando)           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------- |
| 1   | **Nome no shell traz a camada de dados do web.** Mostrar o nome exige o web chamar a API pela primeira vez, o que traz o cliente HTTP (axios), o TanStack Query e a forma de o web alcançar a API (outra porta). Opções: (a) entra **nesta feature**, mínima: cliente, provider e um hook do usuário atual, que a T09 reaproveita; (b) a T42 entrega só a rota, e o nome no shell vai para a T09, junto com a camada de dados. Sugestão: **(a)**: é CA da issue e deixa a T09 focada em contas. | sim       | Sugestão aceita (dev, 2026-11-28) |
| 2   | **Quando procurar o usuário.** Como o seed recria o usuário com id novo, guardar o id na subida da API quebraria depois de um `db:seed`. Sugestão: **procurar pelo e-mail a cada requisição de dados** (uma consulta simples por índice único); a T08 troca isso pela leitura do token.                                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-11-28) |
| 3   | **Erro sem usuário no banco.** Sugestão: erro de servidor (o problema é de configuração, não do cliente) com a mensagem **"Usuário de desenvolvimento davi@tino.local não encontrado. Rode pnpm db:seed."**, com o e-mail configurado no lugar, e a mesma linha no console da API.                                                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-11-28) |
| 4   | **Recusa em produção.** Sugestão: em produção, a API não sobe se o e-mail do usuário de desenvolvimento estiver definido, com a mensagem **"O usuário de desenvolvimento não pode ser usado em produção. Remova DEV_USER_EMAIL."**. Até a T08, isso quer dizer que a API não roda em produção, o que é o esperado.                                                                                                                                                                              | não       | Sugestão aceita (dev, 2026-11-28) |
| 5   | **Avatar enquanto carrega ou com erro.** Sugestão: **não aparece** até o nome chegar, e não aparece se a chamada falhar, sem aviso na tela (a moldura é igual para todas as telas e não deve travar por isso). É o mesmo comportamento "sem usuário, sem avatar" decidido na T04.                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-11-28) |
| 6   | **Quais rotas passam pelo usuário atual.** Sugestão: **todas, menos `GET /health`**, que precisa responder mesmo sem banco ou sem seed.                                                                                                                                                                                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-11-28) |
