# Spec — #7 Login e logout

> O quê e por quê. Rotas, tabelas, componentes, nomes de cookie e formato de log ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/7
- **Milestone:** M4 · Autenticação
- **Status:** Aprovada
- **Design:** `LoginOdometro.dc.html` ("Login · 3 Odômetro"), o mesmo que a T06 adaptou para o cadastro. Não há artboard mobile (vale a Dúvida 7 da T06: abaixo de `lg`, só o formulário). Nenhum artboard desenha o "Sair" (Dúvida 1). O "Esqueci a senha" do artboard fica fora (Dúvida 2, T50 #67).

## Objetivo

Quem já tem conta entra com e-mail e senha e cai na Visão geral; e sai quando quiser, com a sessão encerrada de verdade na API, não só esquecida pelo navegador.

## Contexto

A T06 entregou o cadastro: a API já sabe criar o token de sessão e gravá-lo no cookie protegido (que o JavaScript da página não lê), e a tela dividida do odômetro já existe. Falta o caminho de volta de quem já tem conta (entrar) e o de saída (sair).

Sair exige uma peça nova: o token de sessão vale até expirar, sozinho. Para que "sair" o invalide **antes** disso, a API precisa lembrar quais sessões foram encerradas, até o momento em que elas expirariam de qualquer jeito. A issue e o guia de autenticação (`docs/auth.md`) guardam essa lista no Redis; o dev decidiu **não usar Redis por enquanto** (Dúvida 8), então ela fica no banco que já existe.

O que já existe e esta feature aproveita:

- Token e cookie de sessão, a tela dividida (`AuthSplitScreen`), os campos altos, o campo de senha com olho e o botão `xl` (T06).
- As regras de e-mail compartilhadas entre navegador e API (T06): o e-mail é comparado sem espaços nas pontas e sem diferença de maiúsculas.
- O avatar no rail (T04) e o menu "Mais" da tab bar no celular.

Até a T08, as rotas de dados **continuam respondendo com o usuário de desenvolvimento**, com ou sem sessão (como na Dúvida 3 da T06): entrar leva à Visão geral do usuário do seed, e sair não impede de abrir as telas de novo pela URL.

## Escopo

**Inclui:**

- Página "Entrar" (`/entrar`), fora da moldura, no desktop e no celular, seguindo o artboard.
- Entrar com e-mail e senha: a sessão é aberta (cookie gravado pela API) e o usuário vai para a Visão geral.
- Mensagem genérica em qualquer falha de credencial, com a mesma resposta e o mesmo tempo para e-mail inexistente e senha errada.
- Sair: encerra a sessão na API (o mesmo token passa a ser recusado), apaga o cookie, limpa os dados em cache no navegador e volta para o login, mesmo se a API falhar.
- A verificação da sessão (com cookie, válida e não encerrada), pronta para a T08 aplicar nas rotas; nesta task, só o "sair" a usa.
- Registro (log) de cada entrada e saída, sem senha nem token.
- Links entre as telas: "Criar conta" no login e "Já tem conta? Entrar" no cadastro.
- Senha conhecida para o usuário do seed, para dar para entrar no ambiente de desenvolvimento (Dúvida 3).

**Não inclui:**

- Proteger as rotas de dados com a sessão, voltar para a página que se tentou abrir e tirar quem já está logado das telas de entrada (T08).
- Bloqueio por tentativas de login (T49).
- Redis (Dúvida 8).
- "Esqueci a senha" (Dúvida 2; T50, #67), lembrar dispositivo, dois fatores e sair de todos os dispositivos.
- Descobrir o IP real de quem acessa por trás do proxy do Next (T08 e T49): até lá, o IP do log pode ser o do próprio servidor do web.

## Regras de negócio

| RN   | Resumo                                | Como a feature atende                                                                                                                                                              |
| ---- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Falha de login não revela nada**    | E-mail inexistente e senha errada dão a mesma resposta ("E-mail ou senha incorretos"), com o mesmo status e tempo equivalente: a senha é comparada mesmo quando não há usuário     |
| RN02 | **E-mail do login como no cadastro**  | O e-mail é comparado sem espaços nas pontas e sem diferença de maiúsculas, com a mesma regra do cadastro                                                                           |
| RN03 | **Senha do login sem regra de força** | No login, a senha só precisa ser informada (Dúvida 4); a senha é usada exatamente como digitada                                                                                    |
| RN04 | **Sessão só no cookie protegido**     | Como no cadastro: o comprovante vai só no cookie que o JavaScript não lê, com validade igual à da sessão; nunca no corpo da resposta                                               |
| RN05 | **Sair encerra de verdade**           | A sessão encerrada passa a ser recusada mesmo antes de expirar. O registro do encerramento dura só até o momento em que ela expiraria; depois disso, o próprio token já é recusado |
| RN06 | **Sair nunca prende o usuário**       | Mesmo com a API fora do ar ou a sessão já inválida, o navegador esquece os dados do usuário e vai para o login                                                                     |
| RN07 | **Log de acesso sem segredo**         | Cada entrada (com resultado e motivo da falha) e cada saída gera um registro, que nunca traz senha, hash nem token                                                                 |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                                                                                       | Verificação                                          |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| CA01 | Dado e-mail (com quaisquer maiúsculas ou espaços nas pontas) e senha corretos, quando entro, então a sessão é aberta (cookie gravado pela API, token fora do corpo) e sou levado à Visão geral                                                                              | teste de rota · teste do componente · manual         |
| CA02 | Dada a senha errada ou um e-mail sem conta, quando entro, então vejo "E-mail ou senha incorretos", sem dizer qual dos dois errou, e o que digitei no e-mail continua no campo                                                                                               | teste do service · teste do componente               |
| CA03 | Dados um e-mail inexistente e uma senha errada, quando comparo as duas respostas, então têm o mesmo status (401) e a mesma mensagem, e a senha é comparada com um hash mesmo sem usuário                                                                                    | teste do service · teste de rota                     |
| CA04 | Dado e-mail inválido ou senha vazia, quando envio, então vejo a mensagem no campo, sem ir à API                                                                                                                                                                             | teste do schema · teste do componente                |
| CA05 | Dada uma sessão aberta, quando saio, então a API registra o encerramento até a hora em que o token expiraria, apaga o cookie, e o mesmo token passa a ser recusado como "Sessão encerrada"                                                                                  | teste da revogação · teste da guarda · teste de rota |
| CA06 | Dado um token que já expirou, quando a sessão é encerrada, então nada é guardado                                                                                                                                                                                            | teste da revogação                                   |
| CA07 | Dada a verificação da sessão, quando não há cookie, o token é inválido ou expirado, ou a sessão foi encerrada, então a resposta é 401 com "Sessão não encontrada", "Sessão inválida ou expirada" ou "Sessão encerrada"; com sessão válida, ela segue com os dados da sessão | teste da guarda                                      |
| CA08 | Dado que clico em Sair, quando a API responde (com sucesso ou erro, ou não responde), então o cache do navegador é limpo e vou para o login                                                                                                                                 | teste do hook · teste do componente                  |
| CA09 | Dadas uma entrada com sucesso, uma com falha e uma saída, quando olho os logs, então há `access:login` com IP, alvo, resultado e motivo e `access:logout`, sem senha, hash nem token                                                                                        | teste do service                                     |
| CA10 | Dados encerramentos de sessões cujos tokens já expiraram, quando outra sessão é encerrada, então os vencidos são apagados (a lista não cresce para sempre)                                                                                                                  | teste da revogação                                   |
| CA11 | Dado o envio do login, quando a API demora ou falha por outro motivo, então o botão mostra que está entrando, não aceita duplo envio, e um erro inesperado aparece no formulário sem perder o que digitei                                                                   | teste do componente                                  |
| CA12 | Dado o teclado, quando preencho e envio o login e quando uso o Sair, então faço tudo sem mouse, com foco visível e os erros anunciados ao leitor de tela                                                                                                                    | teste do componente · manual (dev)                   |
| CA13 | Dadas as telas de login e cadastro, quando estou numa, então há o link para a outra                                                                                                                                                                                         | teste do componente                                  |
| CA14 | Dada a tela de login no desktop e no celular, quando comparada ao artboard, então logo ("tino" em Archivo 800, −5%), textos, campos e botão seguem o design system                                                                                                          | manual (dev)                                         |
| CA15 | Dado o seed rodado, quando entro com o e-mail e a senha do usuário de desenvolvimento documentados no README, então a sessão abre                                                                                                                                           | teste do seed · manual                               |
| CA16 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                                                                                          | `pnpm lint` · `format:check` · `typecheck` · `test`  |

## Comportamento

- **Fluxo do login:** visitante abre `/entrar` → preenche E-mail e Senha → "Entrar" → a sessão abre e ele vai para a Visão geral. Alternativos: campo inválido → mensagem no campo; credenciais erradas → "E-mail ou senha incorretos" no formulário; erro inesperado → mensagem no formulário, campos preservados.
- **Fluxo do sair:** usuário clica em "Sair" (Dúvida 1) → a API encerra a sessão e apaga o cookie → o navegador limpa os dados em cache → tela de login. Se a API falhar, os dois últimos passos acontecem do mesmo jeito.
- **Dados de quem:** a sessão é de quem entrou. Até a T08, as telas continuam mostrando os dados do usuário de desenvolvimento.
- **O que aparece (artboard):** marca "tino" + "finanças"; título "Entrar"; subtítulo "Bom te ver de novo. Seu mês está esperando."; campos E-mail ("voce@email.com") e Senha ("••••••••", com o olho); botão "Entrar"; rodapé "Ainda não tem conta? Criar conta" e "Seus dados ficam só com você."
- **Estados da tela:** preenchendo · enviando (botão desabilitado com "Entrando…") · erro de campo · credenciais erradas · erro inesperado · sucesso (redireciona).
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - "Informe um e-mail válido." · "Informe a senha." (as do cadastro)
  - "E-mail ou senha incorretos"
  - Erro inesperado: "Não foi possível entrar. Tente de novo."
  - Sessão: "Sessão não encontrada" · "Sessão inválida ou expirada" · "Sessão encerrada" (respostas da API, não aparecem na tela nesta task)

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Bloqueia? | Resposta (quem, quando)                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| 1   | **Onde fica o "Sair".** Nenhum artboard tem. Sugestão: **desktop**: o avatar do rail vira um botão que abre um menu pequeno (popover nativo, como o "Mais") com o nome e o e-mail do usuário e o item "Sair"; **celular**: "Sair" como último item do menu "Mais" da tab bar, separado das seções. Sem confirmação ("Deseja sair?"): sair não perde dado e se desfaz entrando de novo. Alternativa: você desenha no Claude Design antes do plano.                                                                   | sim       | Sugestão aceita (dev, 2026-12-09)                                                                   |
| 2   | **"Esqueci a senha" do artboard.** A recuperação de senha não existe e não está em nenhuma issue. Sugestão: **não mostrar o link** (apontaria para lugar nenhum) e registrar a divergência. Alternativa: mostrar o link desabilitado ou com "Em breve".                                                                                                                                                                                                                                                             | sim       | Sugestão aceita; a recuperação de senha virou a T50 (#67), na milestone Futuro (dev, 2026-12-09)    |
| 3   | **Senha do usuário do seed.** Hoje o hash do seed é `!seed-sem-senha`, que não é bcrypt: ninguém entra com ele. Sugestão: o seed grava o hash de uma **senha fixa de desenvolvimento** (ex.: `Tino@2026`), documentada no README ao lado do e-mail `davi@tino.local`. Ela só vale no banco local. Alternativa: a senha vem de uma variável de ambiente do seed.                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-12-09)                                                                   |
| 4   | **Regra da senha no login.** Sugestão: no login, a senha só precisa estar **preenchida** (sem a regra de força do cadastro): se a regra mudar um dia, quem tem senha antiga continua entrando, e uma senha "fraca" digitada só leva ao 401 genérico. Mantém o teto de 64 caracteres do cadastro para não gastar o bcrypt com textos enormes.                                                                                                                                                                        | não       | Sugestão aceita (dev, 2026-12-09)                                                                   |
| 5   | **Cookie quando a sessão já é inválida.** O cookie é `HttpOnly`: só a API consegue apagá-lo. Pela issue, o "sair" passa pela verificação da sessão, então com token expirado ou já encerrado a API responde 401 **sem apagar o cookie**, e ele fica no navegador (inútil, mas lá). Sugestão: **o "sair" sempre apaga o cookie**, inclusive na resposta 401 e quando o Redis falhar; só o encerramento no Redis depende da sessão ser válida. Isso importa na T08, cujo redirecionamento olha só se o cookie existe. | não       | Sugestão aceita; vale também quando o banco falhar ao gravar o encerramento (dev, 2026-12-09)       |
| 6   | **Redis fora do ar.** Entrar não usa o Redis nesta task (o bloqueio por tentativas é da T49), mas sair usa. Sugestão: com o Redis fora, entrar funciona; sair responde erro na API (com o cookie apagado, Dúvida 5) e o navegador vai para o login mesmo assim (RN06). O `GET /health` continua sem olhar o Redis.                                                                                                                                                                                                  | não       | Superada: sem Redis (Dúvida 8). Sair que falha no banco segue a Dúvida 5 e a RN06 (dev, 2026-12-09) |
| 7   | **O que o log guarda como "alvo".** Sugestão (a do guia): o **id** do usuário quando ele existe, e nada quando o e-mail não tem conta, sem gravar o e-mail digitado (é dado pessoal e, num erro de digitação, pode ser a senha). Motivo da falha: "usuário não encontrado" ou "senha incorreta" (só no log, nunca na resposta).                                                                                                                                                                                     | não       | Sugestão aceita (dev, 2026-12-09)                                                                   |
| 8   | **Redis.** A issue e o guia guardam as sessões encerradas no Redis (peça nova de infraestrutura). O dev não quer Redis agora. Para "sair" continuar recusando o mesmo token antes de expirar (CA da issue), a lista de sessões encerradas fica no **banco que já existe**; como, é decisão do `plan.md`.                                                                                                                                                                                                            | sim       | Sem Redis por enquanto (dev, 2026-12-09)                                                            |
