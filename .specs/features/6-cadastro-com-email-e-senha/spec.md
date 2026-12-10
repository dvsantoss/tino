# Spec — #6 Cadastro com e-mail e senha

> O quê e por quê. Rotas, campos de banco, componentes, nomes de cookie e formato de erro ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/6
- **Milestone:** M4 · Autenticação
- **Status:** Aprovada
- **Design:** `LoginOdometro.dc.html` ("Login · 3 Odômetro"), escolhido pelo dev em 2026-12-09. Ele desenha o **login**; o cadastro é a adaptação dele (Dúvidas 7 a 9). Não há artboard mobile (Dúvida 7).

## Objetivo

O visitante cria a própria conta com nome, e-mail e senha e sai do cadastro já com a sessão aberta, pronto para organizar as finanças.

## Contexto

Hoje não existe conta: a API responde sempre com o usuário de desenvolvimento do seed. Cada pessoa precisa dos próprios dados, então a M4 traz cadastro (esta task), login (T07) e a proteção das rotas pela sessão (T08).

A autenticação segue o guia baseado no SINAPSE (`docs/auth.md`): a sessão fica num cookie que **só a API grava e o JavaScript da página não consegue ler**, a senha é guardada só como hash, e o token de sessão carrega o mínimo. Onde o `CLAUDE.md` descreve outra coisa (token guardado pelo navegador), vale o guia; o `CLAUDE.md` é corrigido na T08.

O que já existe e esta feature aproveita:

- O banco já tem o usuário com nome, e-mail único e o campo do hash da senha.
- As categorias padrão de um usuário novo já são criadas por uma função pronta (T12), feita para ser chamada no cadastro.
- Os componentes base do formulário (`Input`, `Button`, `Label`) e a marca (`CoinMark`).

## Escopo

**Inclui:**

- Página "Criar conta" (`/criar-conta`), fora da moldura do app (sem rail nem tab bar), no desktop e no celular.
- Formulário com nome, e-mail e senha, validado no navegador e na API com as **mesmas regras**.
- Criar a conta grava o usuário e as categorias padrão dele numa operação só: se uma parte falhar, nada fica gravado.
- Abrir a sessão ao criar a conta (cookie de sessão gravado pela API) e levar o usuário à Visão geral.
- Configuração da sessão (segredo e validade), conferida quando a API sobe.

**Não inclui:**

- Login (T07), sair, e qualquer link para "Entrar" (Dúvida 1).
- Proteger as rotas com a sessão (T08): até lá a API **continua respondendo com o usuário de desenvolvimento**, mesmo com o cookie gravado (Dúvida 3).
- Login social, confirmação de e-mail e recuperação de senha.
- Limite de tentativas de cadastro por IP (Dúvida 6).
- Redirecionar quem já tem sessão para fora de `/criar-conta` (T08).

## Regras de negócio

| RN   | Resumo                                 | Como a feature atende                                                                                                                                    |
| ---- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **E-mail único**                       | Um e-mail só pode ter uma conta. O e-mail é comparado sem espaços nas pontas e sem diferença de maiúsculas: `Ana@X.com ` e `ana@x.com` são o mesmo       |
| RN02 | **Senha forte**                        | De 8 a 64 caracteres, com letra maiúscula, minúscula, número e ao menos um caractere especial. A senha é usada exatamente como digitada (espaços contam) |
| RN03 | **Senha nunca legível**                | A senha é guardada só como hash bcrypt de 12 rounds; nunca em texto puro, nunca na resposta da API e nunca nos logs                                      |
| RN04 | **Conta nasce pronta**                 | Toda conta nova já tem as categorias padrão. Usuário e categorias são gravados juntos: se um falhar, nada é gravado                                      |
| RN05 | **Sessão só no cookie protegido**      | O comprovante da sessão vai só num cookie que o JavaScript da página não lê, com validade igual à da sessão; nunca no corpo da resposta                  |
| RN06 | **Sessão bem configurada ou não sobe** | A API não sobe sem um segredo de sessão longo o bastante (32+ caracteres) e uma validade de sessão válida (inteiro positivo, em segundos)                |
| RN07 | **Mesmas regras nos dois lados**       | O navegador e a API validam nome, e-mail e senha com as mesmas regras, vindas de um lugar só                                                             |
| RN08 | **Nome**                               | Obrigatório, sem espaços nas pontas, com o tamanho da Dúvida 2                                                                                           |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                                                 | Verificação                                            |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| CA01 | Dado que preencho nome, e-mail válido e senha válida, quando envio, então a conta é criada, a sessão é aberta e sou levado à Visão geral                                                              | teste de rota · teste do componente · manual           |
| CA02 | Dada uma senha fora da regra (curta, longa, sem maiúscula, minúscula, número ou caractere especial), quando envio, então vejo a mensagem no campo e nada é gravado; espaços na senha não são cortados | teste do schema · teste de rota · teste do componente  |
| CA03 | Dado um e-mail já cadastrado (mesmo com outras maiúsculas ou espaços nas pontas), quando envio, então vejo "Este e-mail já está em uso" e nada é gravado                                              | teste do service · teste de rota · teste do componente |
| CA04 | Dada uma conta criada, quando olho o banco, então a senha está só como hash bcrypt de 12 rounds, e nem a resposta da API nem os logs trazem a senha ou o hash                                         | teste do service · teste de rota                       |
| CA05 | Dada uma conta criada, quando abro Categorias com ela, então as categorias padrão estão lá; e se gravar as categorias falhar, o usuário também não é gravado                                          | teste do service                                       |
| CA06 | Dado o cadastro com sucesso, quando olho a resposta, então o token **não** está no corpo, só no cookie, que o JavaScript não lê, vale só para o próprio site e expira junto com a sessão              | teste de rota                                          |
| CA07 | Dado um segredo de sessão com menos de 32 caracteres, ausente, ou uma validade ausente ou que não seja inteiro positivo, quando a API sobe, então ela para com a mensagem do problema                 | teste da configuração                                  |
| CA08 | Dado o token de sessão, quando verificado, então um token válido passa e um assinado com outro segredo, de outro emissor, sem algoritmo ou expirado é recusado                                        | teste do token                                         |
| CA09 | Dados nome vazio ou e-mail inválido, quando envio, então vejo a mensagem no campo, sem ir à API                                                                                                       | teste do schema · teste do componente                  |
| CA10 | Dado o envio, quando a API demora ou falha por outro motivo, então o botão mostra que está enviando, não aceita duplo envio, e um erro inesperado aparece no formulário sem perder o que digitei      | teste do componente                                    |
| CA11 | Dado o teclado, quando preencho e envio o formulário, então faço tudo sem mouse, com foco visível e os erros anunciados ao leitor de tela                                                             | teste do componente · manual (dev)                     |
| CA12 | Dada a tela no desktop e no celular, quando comparada ao design system, então fontes, cores, campos e botão seguem os componentes existentes (Dúvida 1)                                               | manual (dev)                                           |
| CA13 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                                                                    | `pnpm lint` · `format:check` · `typecheck` · `test`    |

## Comportamento

- **Fluxo:** visitante abre `/criar-conta` → preenche Nome, E-mail e Senha → "Criar conta" → a conta é criada, a sessão abre e ele vai para a Visão geral. Alternativos: campo inválido → mensagem no campo; e-mail em uso → mensagem no campo de e-mail; erro inesperado → mensagem no formulário, campos preservados.
- **Dados de quem:** a conta e as categorias padrão são do usuário recém-criado. Até a T08, as demais telas continuam mostrando os dados do usuário de desenvolvimento (Dúvida 3).
- **O que aparece (sugestão, Dúvida 1):** cartão centralizado com a marca do tino; título "Criar conta"; subtítulo curto; campos Nome, E-mail e Senha; abaixo da senha, a regra dela; botão "Criar conta" na largura do cartão.
- **Estados da tela:** preenchendo · enviando (botão desabilitado com "Criando conta…") · erro de campo · erro inesperado · sucesso (redireciona).
- **Mensagens (rascunho; os textos finais ficam no `plan.md`):**
  - "Informe seu nome." · "Informe um e-mail válido."
  - Senha: "A senha deve conter no mínimo 8 caracteres" · "A senha deve conter no máximo 64 caracteres" · "A senha deve conter letras maiúsculas, minúsculas, números e ao menos um caractere especial" (as do guia).
  - "Este e-mail já está em uso"
  - Erro inesperado: "Não foi possível criar a conta. Tente de novo."

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Bloqueia? | Resposta (quem, quando)                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Tela sem artboard.** Sugestão: **cartão centralizado** (no celular, na largura toda com margem), com o `CoinMark` + "tino" no topo, título "Criar conta" em Archivo, subtítulo "Organize suas finanças em um só lugar.", campos Nome, E-mail e Senha com os `Input` atuais, a regra da senha em texto pequeno abaixo do campo, e o botão primário "Criar conta" na largura do cartão. **Sem link "Entrar"** até a T07 (apontaria para uma página que ainda não existe). Alternativa: você desenha antes do plano. | sim       | Sugestão aceita; o dev está desenhando a tela de login no Claude Design e o cadastro segue esse artboard quando ele sair (dev, 2026-12-09) |
| 2   | **Limites de nome e e-mail.** A issue não define. Sugestão: **nome** obrigatório, sem espaços nas pontas, de 2 a 60 caracteres; **e-mail** até 254 caracteres (o máximo que um e-mail válido pode ter). O banco hoje não limita nenhum dos dois.                                                                                                                                                                                                                                                                    | sim       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 3   | **Visão geral depois do cadastro.** Até a T08 a API continua respondendo com o usuário de desenvolvimento, então quem acaba de se cadastrar cai numa Visão geral (e rail) com o nome e os dados do usuário do seed, não os seus. Sugestão: **aceitar** (está fora de escopo na issue) e registrar no `implementation.md` para a T08 fechar. Alternativa: segurar esta task até a T08.                                                                                                                               | não       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 4   | **Mostrar/ocultar senha.** Sugestão: **botão de olho no campo Senha** (alterna entre texto e oculto, com nome acessível "Mostrar senha"/"Ocultar senha"), no lugar de um campo "Confirmar senha", que a issue não pede. Alternativa: nenhum dos dois.                                                                                                                                                                                                                                                               | não       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 5   | **Quando validar.** Sugestão: **validar no envio** e, depois do primeiro envio, revalidar o campo ao editar (como os formulários de Contas e Categorias). Sem checklist "ao vivo" da senha.                                                                                                                                                                                                                                                                                                                         | não       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 5b  | **Correção da Dúvida 5.** A sugestão dizia que Contas e Categorias revalidam o campo ao editar; na verdade, o formulário de Contas valida **só no envio**, e o erro fica até o próximo envio. Sugestão: **seguir o que o código faz** (validar só no envio).                                                                                                                                                                                                                                                        | não       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 6   | **Abuso do cadastro.** Sem limite de tentativas, dá para testar em massa quais e-mails têm conta pela mensagem "Este e-mail já está em uso" (a issue aceita a mensagem). Sugestão: **fora desta task**; o limite por IP entra junto com o do login na T07, se lá houver.                                                                                                                                                                                                                                            | não       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 7   | **Celular sem artboard.** O artboard quebra a linha (`flex-wrap`): no celular, o painel do odômetro (alto) fica **em cima** e o formulário vai para baixo da dobra. Sugestão: **abaixo de `lg`, mostrar só o formulário**, sem o painel (e sem a animação rodando). Alternativa: o formulário primeiro e o painel embaixo dele.                                                                                                                                                                                     | sim       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 8   | **Textos do cadastro no layout do login.** Sugestão: título "Criar conta"; subtítulo "Organize suas finanças em um só lugar." (o da Dúvida 1); campos Nome (placeholder "Seu nome"), E-mail ("voce@email.com") e Senha ("••••••••", com o olho e a regra embaixo); botão "Criar conta"; no rodapé, só "Seus dados ficam só com você." O "Já tem conta? Entrar" entra na T07, quando `/entrar` existir (Dúvida 1). O painel do odômetro fica igual ao do login.                                                      | sim       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
| 9   | **Alturas do artboard.** Os campos têm 46 px e o botão 48 px; o `Input` e o `Button lg` atuais têm 42 px, e o `className` não sobrescreve a altura com segurança (o `cn` não resolve conflito de classes do Tailwind). Sugestão: **criar as variantes** `Button size="xl"` (48 px) e um campo alto (46 px) no `Input`, que o login da T07 também usa. Alternativa: manter os 42 px atuais e registrar a divergência.                                                                                                | sim       | Sugestão aceita (dev, 2026-12-09)                                                                                                          |
