# Spec — #8 Sessão e proteção de rotas

> O quê e por quê. Rotas, middlewares, nomes de variável e arquivos ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/8
- **Milestone:** M4 · Autenticação
- **Status:** Implementada
- **Design:** nenhum artboard novo. As telas são as que já existem (Entrar, Criar conta e a moldura).

## Objetivo

Cada pessoa vê e altera só os próprios dados: sem sessão válida, nenhuma tela interna abre e nenhuma rota de dados responde. E o repositório deixa de guardar o usuário e a senha de desenvolvimento: quem roda o projeto escolhe os seus no `.env`.

## Contexto

A T06 e a T07 já abrem e encerram a sessão (cookie protegido gravado pela API, lista de sessões encerradas no banco) e deixaram pronta a verificação da sessão. Mas as rotas de dados ainda ignoram o cookie: respondem sempre com o **usuário de desenvolvimento** (o e-mail de uma variável de ambiente, T42). Por isso, hoje, quem se cadastra vê os dados do seed, e quem sai volta às telas pela URL.

Esta task troca o usuário de desenvolvimento pela sessão, protege as telas já no servidor do Next e fecha a M4. Segue o guia de autenticação (`docs/auth.md`), sem a parte de perfis e permissões.

Junto, a pedido do dev, o **seed deixa de ter dados de acesso no código**. Hoje o nome, o e-mail, a senha e o hash da senha do usuário de exemplo estão no repositório (e a senha também no README). Com a sessão valendo de verdade, esse usuário passa a ser só "uma conta com dados de exemplo", criada a partir do `.env` de quem roda o seed. Os dados financeiros de exemplo (contas, categorias, transações, orçamentos tirados do design) continuam no código: são fictícios e não dão acesso a nada.

## Escopo

**Inclui:**

- Telas internas só com sessão: sem o cookie, o servidor do Next manda para o login antes de a página renderizar, e depois de entrar a pessoa volta para onde tentou ir.
- Sessão que expira ou é encerrada durante o uso (a API responde 401): o navegador vai para o login com o retorno preservado. Na própria tela de login, 401 continua sendo "E-mail ou senha incorretos".
- Quem já está logado e abre o login ou o cadastro vai para a Visão geral.
- Toda rota de dados exige sessão válida de um usuário que ainda existe; o usuário é relido no banco a cada requisição.
- Recurso de outro usuário pelo id responde 404 (como se não existisse).
- Escrita vinda de outra origem é recusada com 403 (proteção contra CSRF).
- Testes de isolamento entre dois usuários em contas, categorias e transações, e um teste que falha se alguma rota ficar sem proteção (fora da lista de públicas).
- Fim do usuário de desenvolvimento: sai o middleware, sai a variável do e-mail e sai a trava que impedia a API de subir em produção.
- **Seed a partir do `.env`:** nome, e-mail e senha do usuário de exemplo vêm do `.env` do pacote do banco; o código, os `.env.example` e o README não trazem mais nenhum deles (Dúvidas 1 a 3).
- `CLAUDE.md`, `backend.md`, `frontend.md` e `README.md` descrevendo a sessão nova e o seed novo.

**Não inclui:**

- Perfis e permissões compartilhadas (RBAC do guia).
- Bloqueio por tentativas de login (T49, #65).
- Reescrever o histórico do git para apagar a senha antiga (Dúvida 4).
- Mudar os dados financeiros de exemplo do seed.

## Regras de negócio

| RN   | Resumo                                        | Como a feature atende                                                                                                                               |
| ---- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário da sessão**            | Toda leitura e escrita usa o usuário da sessão; não existe mais "usuário atual" vindo de configuração                                               |
| RN02 | **Recurso alheio não existe**                 | Id de outro usuário na URL ou no corpo dá 404, nunca 403: a resposta não confirma que o recurso existe                                              |
| RN03 | **Usuário apagado perde o acesso na hora**    | A sessão de um usuário que não existe mais é recusada com 401, mesmo com o token ainda válido                                                       |
| RN04 | **Nenhuma rota fica aberta por esquecimento** | Rota nova sem proteção quebra os testes, a menos que esteja na lista explícita de rotas públicas (saúde, cadastro e login)                          |
| RN05 | **Escrita só da própria origem**              | Criar, editar e excluir vindo de outro site é recusado; leitura de outra origem e pedidos sem origem (ferramentas, testes) seguem as regras normais |
| RN06 | **Voltar só para dentro do app**              | O retorno depois do login aceita só caminhos internos; qualquer outra coisa (outro domínio, `//…`, URL absoluta) vira a Visão geral                 |
| RN07 | **Credenciais fora do repositório**           | Nenhum e-mail, senha ou hash de usuário real ou de exemplo fica no código, nos `.env.example` ou na documentação; cada dev define os seus no `.env` |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                             | Verificação                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dado que não estou logado, quando abro uma rota interna, então sou levado ao login já no servidor (a página não começa a renderizar) e, depois de entrar, volto para a página que tentei abrir                    | teste do proxy · teste do `return-to` · manual      |
| CA02 | Dado que a sessão expira ou é encerrada durante o uso, quando a API responde 401, então vou para o login (uma vez só, mesmo com várias requisições falhando juntas) com o retorno preservado                      | teste do interceptor · manual                       |
| CA03 | Dado que estou na tela de login, quando a API responde 401 por senha errada, então continuo na tela com "E-mail ou senha incorretos"                                                                              | teste do interceptor · teste do componente          |
| CA04 | Dado que já estou logado, quando abro o login ou o cadastro, então vou para a Visão geral                                                                                                                         | teste do componente · manual                        |
| CA05 | Dada uma rota de dados, quando chamo sem cookie, com token inválido, expirado, encerrado ou de usuário apagado, então recebo 401; com sessão válida, recebo os dados do usuário da sessão                         | teste do `authenticate` · teste de rota             |
| CA06 | Dados dois usuários com dados próprios, quando um lista, lê, edita ou exclui contas, categorias e transações (inclusive pelo id do outro, na URL ou no corpo), então só vê e altera os seus, e o id alheio dá 404 | teste de isolamento por módulo                      |
| CA07 | Dada uma rota nova sem proteção e fora da lista de públicas, quando os testes rodam, então o teste de cobertura de rotas falha                                                                                    | `route-coverage.spec.ts`                            |
| CA08 | Dado um `POST`, `PUT`, `PATCH` ou `DELETE` com origem diferente da do web, quando chega à API, então é recusado com 403; `GET` de outra origem e pedido sem origem passam para as regras normais                  | `same-origin.spec.ts`                               |
| CA09 | Dado o código, quando procuro o usuário de desenvolvimento, então o middleware, a variável de e-mail (no `env` e nos `.env.example`) e a trava de produção não existem mais                                       | revisão · teste do `env`                            |
| CA10 | Dado o `.env` do pacote do banco com nome, e-mail e senha do usuário de exemplo, quando rodo o seed, então o usuário é criado com esses dados e consigo entrar com eles                                           | teste do seed · manual                              |
| CA11 | Dado o `.env` sem algum desses valores ou com valor inválido, quando rodo o seed, então ele para sem gravar nada e diz qual variável falta ou está errada                                                         | teste do seed                                       |
| CA12 | Dado o repositório, quando procuro o e-mail, a senha e o hash do usuário de exemplo antigo no código, nos `.env.example` e no README, então não aparecem                                                          | `grep` · revisão                                    |
| CA13 | Dado que a sessão ainda está sendo conferida, quando abro uma tela interna, então a moldura não aparece com dados de outro usuário nem pisca vazia antes de redirecionar                                          | teste do componente · manual (dev)                  |
| CA14 | Dados `CLAUDE.md`, `backend.md`, `frontend.md` e `README.md`, quando um dev lê, então entende a sessão nova, as rotas públicas, como proteger uma rota nova e como configurar o seed                              | revisão                                             |
| CA15 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck`, `test` e `build` na raiz, então tudo passa                                                                                       | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo sem sessão:** abre `/transacoes?…` → vai para `/entrar?returnTo=/transacoes?…` → entra → volta para `/transacoes?…`. Sem `returnTo` (ou com um inválido), vai para a Visão geral.
- **Fluxo da sessão que cai:** qualquer tela → uma requisição volta 401 → o cache é limpo e vai para `/entrar?returnTo=<página atual>`.
- **Fluxo de quem já entrou:** abre `/entrar` ou `/criar-conta` → vai para a Visão geral.
- **Fluxo do seed:** dev preenche o usuário de exemplo no `packages/database/.env` → `pnpm db:seed` → entra no app com esse e-mail e essa senha.
- **Dados de quem:** tudo é do usuário da sessão. As categorias padrão continuam sendo criadas por usuário, no cadastro e no seed.
- **Estados da tela:** conferindo a sessão (sem moldura, Dúvida 5) · logado · redirecionando.
- **Mensagens:**
  - API: "Sessão não encontrada" · "Sessão inválida ou expirada" · "Sessão encerrada" (as da T07) · usuário apagado: "Sessão inválida ou expirada" (Dúvida 6) · outra origem: "Origem não permitida".
  - Seed: "Defina SEED_USER_EMAIL em packages/database/.env (veja o .env.example)" e equivalentes para nome e senha; valor inválido repete a mensagem da regra do cadastro (ex.: a da senha fraca).

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Bloqueia? | Resposta (quem, quando)                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **O que do usuário de exemplo vai para o `.env`.** Sugestão: **nome, e-mail e senha** (`SEED_USER_NAME`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD` no `packages/database/.env`, vazios no `.env.example`), todos obrigatórios para o seed. O hash sai do código e é calculado na hora do seed. Os dados financeiros ficam no código (fictícios). Alternativa: só e-mail e senha no `.env`, nome fixo genérico ("Exemplo").                                                                  | sim       | Sugestão aceita: nome, e-mail e senha no `.env` (dev, 2026-12-09)                                                              |
| 2   | **Como o seed gera o hash.** Hoje o hash está pronto no código justamente para o pacote do banco não depender do bcrypt. Com a senha vindo do `.env`, alguém precisa calcular o hash. Sugestão: **adicionar o `bcrypt` ao `@repo/database`** (mesma versão e 12 rounds da API; já é da stack, então é dependência repetida, não tecnologia nova). Alternativa: o `.env` guarda o hash pronto (`SEED_USER_PASSWORD_HASH`), sem dependência nova, mas o dev precisa gerar o hash na mão.    | sim       | `bcrypt` no `@repo/database`: o `.env` tem só a senha, o seed grava o hash no banco e a API confere no login (dev, 2026-12-09) |
| 3   | **Validar os valores do seed.** Sugestão: o seed valida nome, e-mail e senha com **as mesmas regras do cadastro** (schemas compartilhados de `@repo/shared`) e para com a mensagem da regra quebrada. Assim o usuário do seed é uma conta como qualquer outra, e uma senha fraca no `.env` não passa.                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-12-09)                                                                                              |
| 4   | **A senha antiga no histórico.** `Tino@2026`, seu hash e `davi@tino.local` continuam nos commits antigos e nas specs já entregues (T07, T42). Sugestão: **não reescrever o histórico** (quebra clones e PRs, e a senha só valeu no banco local) e **não editar as specs antigas** (são o registro do que foi decidido); o que importa é que a senha antiga deixa de ser usada: cada dev define uma nova no `.env`. Alternativa: trocar o texto nas specs antigas por "a senha do `.env`". | não       | Sugestão aceita (dev, 2026-12-09)                                                                                              |
| 5   | **Tela enquanto a sessão é conferida.** O proxy já barra quem não tem cookie; o que sobra é o instante em que o navegador confirma a sessão com a API. Sugestão: **tela vazia no fundo do app** (sem moldura nem spinner), porque dura uma requisição e um spinner piscando incomoda mais que ajuda. Alternativa: um esqueleto da moldura.                                                                                                                                                | não       | Sugestão aceita (dev, 2026-12-09)                                                                                              |
| 6   | **Mensagem para usuário apagado.** Sugestão: **"Sessão inválida ou expirada"**, a mesma do token inválido: não há por que contar que a conta deixou de existir, e para a tela o efeito é o mesmo (ir para o login).                                                                                                                                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-12-09)                                                                                              |
| 7   | **Seed em produção.** Com a trava da API saindo, nada impede alguém de rodar o seed contra um banco de produção (ele apaga e recria o usuário do e-mail informado). Sugestão: **o seed se recusa a rodar com `NODE_ENV=production`**. Custa uma linha e evita um acidente.                                                                                                                                                                                                                | não       | Sugestão aceita (dev, 2026-12-09)                                                                                              |
