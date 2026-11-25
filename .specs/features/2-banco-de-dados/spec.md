# Spec — #2 Banco de dados: PostgreSQL + Prisma

> O quê e por quê. Ferramentas, versões, tabelas e arquivos ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/2
- **Milestone:** M0 · Fundação
- **Status:** Implementada
- **Design (fonte do seed):** `Main.dc.html`, `Contas.dc.html`, `Categorias.dc.html`, `Transacoes.dc.html`, `Orcamentos.dc.html` e `NovaTransacao.dc.html`

## Objetivo

O tino passa a ter onde guardar os dados financeiros, com uma estrutura inicial versionada. Um dev consegue, com poucos comandos, subir o banco local, criar as tabelas e preenchê-las com os mesmos dados de exemplo das telas do design.

## Contexto

A T01 entregou o monorepo, com a API respondendo só `/health` e nenhuma persistência. Os módulos das próximas milestones (contas, categorias, transações, orçamentos, dashboard) precisam de um banco e de um formato de dados comum. O `CLAUDE.md` já prevê o pacote `@repo/database` em `packages/`.

## Escopo

**Inclui:**

- Banco PostgreSQL local, subindo com um comando.
- Pacote compartilhado de acesso ao banco, usado pela API.
- Estrutura inicial com cinco entidades e os campos mínimos de cada uma (ver "Comportamento").
- Primeira versão da estrutura registrada como migration, aplicável com um comando.
- Seed de desenvolvimento: um usuário de exemplo com contas, categorias, transações e orçamentos que reproduzem os números das telas.

**Não inclui:**

- Regras de negócio das entidades (validações, cálculos e telas de cada módulo).
- Funcionalidades que aparecem no design mas têm issue ou backlog próprios:
  - limite, fechamento e fatura do cartão;
  - compras parceladas;
  - transações recorrentes;
  - tags;
  - regras automáticas de categorização;
  - ordenação manual das contas.
- Cadastro e login de usuários (M1).
- Deploy e banco fora da máquina do dev.

## Regras de negócio

| RN   | Resumo                                                                   | Como a feature atende                                                                                                                                       |
| ---- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN01 | **Dados são do usuário**: todo registro financeiro pertence a um usuário | Contas, categorias, transações e orçamentos ficam ligados ao seu dono                                                                                       |
| RN02 | **Dinheiro é centavo inteiro**                                           | Todo valor monetário é guardado como número inteiro de centavos (`123456` = R$ 1.234,56), nunca com casas decimais                                          |
| RN03 | **Data de transação é data, não instante**                               | A data é guardada como dia (`2026-11-22`), sem hora e sem fuso: uma despesa de 22/11 é de 22/11 em qualquer lugar                                           |
| RN04 | **Transferência são duas transações ligadas**                            | Uma saída na conta de origem e uma entrada na de destino, com o mesmo identificador de transferência. Não contam como receita nem despesa                   |
| RN05 | **Nenhum segredo no repositório**                                        | Endereço e senha do banco vêm do `.env`; só o `.env.example` é versionado                                                                                   |
| RN06 | **Saldo é calculado, nunca guardado**                                    | A conta guarda só o saldo inicial. O saldo atual, ou o de qualquer data passada, é o saldo inicial mais as transações até aquela data                       |
| RN07 | **Orçamento vale a partir de um mês até ser substituído**                | Cada orçamento tem um mês de início. O orçamento de um mês é o mais recente iniciado até ele, e mudar o valor cria um registro novo, sem apagar o histórico |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                              | Verificação                           |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| CA01 | Dado o Docker instalado, quando o dev roda o comando de subir o banco, então um PostgreSQL local fica acessível                                    | manual · comando + conexão            |
| CA02 | Dado o banco no ar, quando o dev roda o comando de migration num banco vazio, então as cinco entidades são criadas                                 | manual · comando em banco zerado      |
| CA03 | Dado o pacote de banco, quando a API o importa, então ela lê dados do banco usando o endereço do `.env`                                            | teste ou script na API                |
| CA04 | Dado qualquer valor monetário, quando ele é gravado, então fica como inteiro de centavos; um valor com casas decimais é recusado                   | por construção (tipo inteiro) + teste |
| CA05 | Dada uma transação de 22/11, quando ela é lida com a máquina em fusos diferentes, então continua sendo 22/11                                       | teste rodando com fusos diferentes    |
| CA06 | Dado o banco migrado, quando o dev roda o seed, então os números-chave das telas aparecem nos dados (tabela em "Seed")                             | teste ou script que confere os totais |
| CA07 | Dado o seed já rodado, quando o dev o roda de novo, então os dados de exemplo são recriados sem duplicar                                           | manual · rodar duas vezes e contar    |
| CA08 | Dada a transferência do seed, quando se somam receitas e despesas do mês, então ela não entra na conta, e as duas pontas têm o mesmo identificador | teste ou script do seed               |
| CA09 | Dado o `.env.example`, quando o dev o copia, então tem as variáveis do banco, cada uma explicada, e o README ensina a subir, migrar e semear       | revisão + seguir o README             |

## Comportamento

### Entidades e campos mínimos

| Entidade      | Campos mínimos                                                                                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Usuário**   | nome, e-mail (único), senha (guardada como hash; ver Dúvida 8)                                                                                                          |
| **Conta**     | dono, nome, tipo (corrente, poupança, dinheiro, cartão de crédito; Dúvida 4), saldo inicial (RN06)                                                                      |
| **Categoria** | dono (Dúvida 1), nome, tipo (receita ou despesa), cor, categoria-pai opcional (Dúvida 2: um nível por enquanto)                                                         |
| **Transação** | dono, conta, tipo (receita, despesa ou transferência), valor, data, descrição, observação opcional, categoria (exceto em transferência), identificador de transferência |
| **Orçamento** | dono, categoria, mês de início da vigência, valor (RN07)                                                                                                                |

Todas guardam quando foram criadas e atualizadas.

### Seed

- **Fluxo:** subir o banco → aplicar a migration → rodar o seed → a API e, mais tarde, as telas já têm dados de exemplo.
- **Usuário de exemplo:** "Davi", o nome que aparece no avatar das telas.
- **Números-chave que o seed precisa reproduzir:**

  | Tela        | Número                                                                                                                                                      |
  | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Contas      | Conta corrente R$ 6.240,30 · Conta digital R$ 1.000,00 · Reserva de emergência R$ 10.850,00 · Carteira R$ 340,25 · Cartão principal −R$ 1.284,90            |
  | Contas      | Patrimônio líquido R$ 17.145,65 (ativos R$ 18.430,55 − passivos R$ 1.284,90)                                                                                |
  | Visão geral | Novembro: receitas R$ 6.850,00 · despesas R$ 4.312,40                                                                                                       |
  | Categorias  | Moradia 1.650,00 (3) · Alimentação 1.020,40 (19) · Transporte 486,00 (9) · Lazer 412,00 (4) · Saúde 298,00 (3) · Outros 260,00 (4) · Assinaturas 186,00 (3) |
  | Categorias  | Alimentação › Mercado 612,30 (6) · Restaurantes 238,70 (5) · Delivery 169,40 (8)                                                                            |
  | Orçamentos  | Alimentação 900 · Moradia 1.700 · Assinaturas 200 · Lazer 500 · Transporte 600 · Saúde 400                                                                  |
  | Transações  | As transações listadas de 14 a 22/11, com descrição, conta e valor, incluindo a transferência de R$ 1.500,00 para a reserva                                 |
  | Visão geral | Gasto diário de 1 a 22/11 (o mapa de calor), que soma R$ 4.312,40                                                                                           |
  | Históricos  | 12 meses de receitas × despesas, patrimônio e Alimentação; 6 meses dos demais orçamentos (Dúvida 6)                                                         |

- **Rodar de novo:** apaga e recria os dados do usuário de exemplo. Não mexe em outros usuários.
- **O que fica de fora do seed:** parcelas, recorrência e tags. Quando a tela mostra "Parcela 1 de 2", isso vira só o texto da observação.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                           | Bloqueia? | Resposta (quem, quando)                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------- |
| 1   | **Categorias são de cada usuário ou comuns a todos?** Sugestão: **de cada usuário**. A tela tem "Nova categoria" e "Editar", e uma lista padrão comum impediria um usuário de renomear ou apagar sem afetar os outros. A lista inicial seria copiada para cada usuário no cadastro (M1/M3)       | sim       | De cada usuário (dev, 2026-11-24)                                                                   |
| 2   | **Subcategorias entram já?** A tela de categorias e o formulário mostram "Alimentação › Mercado". Sugestão: **sim, com um nível só** (categoria → subcategoria). É barato agora, e as transações do seed já precisam dela para bater os números de Mercado, Restaurantes e Delivery              | sim       | Sim. Começa com um nível, mas a estrutura não deve impedir mais níveis depois (dev, 2026-11-24)     |
| 3   | **Como o saldo da conta é obtido?** (a) saldo inicial + soma das transações, sempre calculado; ou (b) saldo guardado na conta e atualizado a cada transação. Sugestão: **(a)**. O saldo nunca diverge das transações, e os históricos (patrimônio de 12 meses, sparklines) saem do mesmo cálculo | sim       | (a): saldo inicial + transações, sempre calculado (dev, 2026-11-24)                                 |
| 4   | **Quais tipos de conta?** As telas agrupam em Contas bancárias, Reservas, Dinheiro e Cartões de crédito. Sugestão: **corrente, poupança, dinheiro e cartão de crédito**. O cartão entra só como tipo (saldo negativo pelas compras); limite e fatura ficam para o backlog, como diz a issue      | não       | Sugestão aceita: corrente, poupança, dinheiro e cartão de crédito (dev, 2026-11-24)                 |
| 5   | **Orçamento é por mês ou um valor fixo que vale até mudar?** Sugestão: **por categoria e por mês**. Guarda o histórico (a tela de orçamentos mostra 6 meses), e repetir o valor no mês seguinte vira uma facilidade da M5                                                                        | sim       | (c): orçamento com vigência, que vale a partir de um mês até ser substituído (dev, 2026-11-24)      |
| 6   | **Quanto histórico o seed gera?** (a) só novembro, e os gráficos de 12 meses ficam com uma barra; ou (b) 12 meses, com os meses anteriores gerados para bater os totais mensais das telas. Sugestão: **(b)**, já que os gráficos da visão geral, de contas e de categorias dependem do histórico | não       | Opção (b): 12 meses (dev, 2026-11-24)                                                               |
| 7   | **As datas do seed são fixas (nov/2026, como nas telas) ou relativas ao mês atual?** Sugestão: **relativas**: "mês atual" faz o papel de novembro, mantendo os dias. Com datas fixas, o dashboard fica vazio a partir de dezembro                                                                | não       | Relativas ao mês atual (dev, 2026-11-24)                                                            |
| 8   | **Senha do usuário de exemplo.** A biblioteca de hash está "a definir na M0" e só é usada no login (M1). Sugestão: **decidir na M1**. Até lá, o seed grava um valor que não permite login, e a M1 atualiza o seed                                                                                | não       | Fica para a M1 (dev, 2026-11-24)                                                                    |
| 9   | **Quantas categorias de receita?** A aba de Categorias mostra "Receitas · 2", mas o formulário lista Salário, Freelas, Reembolso e Outras receitas. Sugestão: **as 4 do formulário**. O "2" parece contar só as usadas no mês (salário e freela)                                                 | não       | As 4 do formulário. Editar categorias fica na M3, já que cada usuário tem as suas (dev, 2026-11-24) |
