# Spec — #12 Categorias padrão do usuário

> O quê e por quê. Onde a função mora, assinatura e arquivos ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/12
- **Milestone:** M2 · Categorias
- **Status:** Aprovada
- **Design:** sem tela nova (as categorias aparecem nas telas da T13)

## Objetivo

Um usuário novo já começa com um conjunto de categorias prontas (despesas e receitas), com as cores do design, para lançar as primeiras transações sem cadastrar nada.

## Contexto

Hoje as categorias só existem no seed, com listas próprias (`EXPENSE_CATEGORIES`, `INCOME_CATEGORIES`) que incluem subcategorias e itens a mais (Reembolso, Outras receitas) usados pelas transações de exemplo. Não há cadastro de usuário até a M4 (T06), então esta feature entrega só a função que cria o conjunto padrão; quem a chama no cadastro é a T06.

## Escopo

**Inclui:**

- Uma função que cria as categorias padrão para um usuário dado.
- Despesas: Moradia, Alimentação, Transporte, Lazer, Saúde, Assinaturas e Outros.
- Receitas: Salário e Freelas.
- Cor de cada categoria vinda da paleta do design system.
- O seed passar a usar essa função para o usuário de desenvolvimento.
- Rodar a função mais de uma vez para o mesmo usuário sem duplicar.

**Não inclui:**

- Chamar a função no cadastro (T06, M4).
- Subcategorias padrão.
- Tela, rota ou CRUD de categorias (T13).

## Regras de negócio

| RN   | Resumo                    | Como a feature atende                                                                            |
| ---- | ------------------------- | ------------------------------------------------------------------------------------------------ |
| RN01 | **Conjunto padrão fixo**  | 7 categorias de despesa e 2 de receita, com os nomes da issue                                    |
| RN02 | **Cor vem da paleta**     | Cada categoria usa uma cor de `CATEGORY_COLORS`; receitas usam a cor de receita                  |
| RN03 | **São categorias comuns** | Nada as distingue das criadas pelo usuário: podem ser editadas e removidas                       |
| RN04 | **Idempotente**           | Chamar de novo não duplica nenhuma categoria que o usuário já tenha (mesmo nome e tipo, sem pai) |
| RN05 | **Dados do usuário**      | Só cria categorias do usuário recebido; não toca nas de outros                                   |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                      | Verificação                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| CA01 | Dado um usuário sem categorias, quando a função roda, então ele passa a ter as 7 de despesa da issue                                                       | teste `spec`                                        |
| CA02 | Dado o mesmo usuário, quando a função roda, então ele também tem Salário e Freelas como receita                                                            | teste `spec`                                        |
| CA03 | Dadas as categorias criadas, quando conferidas, então cada cor pertence à paleta `CATEGORY_COLORS`                                                         | teste `spec`                                        |
| CA04 | Dadas as categorias criadas, quando o usuário edita ou remove uma, então não há tratamento especial além do das demais (Dúvida 2)                          | teste `spec` · T13                                  |
| CA05 | Dado o seed rodado, quando o banco é consultado, então as categorias padrão do usuário de dev vieram da função e as telas do seed seguem iguais (Dúvida 1) | teste `seed.spec.ts`                                |
| CA06 | Dado um usuário que já tem as categorias, quando a função roda de novo, então nenhuma é duplicada (Dúvida 3)                                               | teste `spec`                                        |
| CA07 | Dados dois usuários, quando a função roda para um, então o outro não ganha nem perde categorias                                                            | teste `spec`                                        |
| CA08 | Dado o código da feature, quando o dev roda `lint`, `format:check`, `typecheck` e `test` na raiz, então tudo passa                                         | `pnpm lint` · `format:check` · `typecheck` · `test` |

## Comportamento

- **Fluxo:** a função recebe o id do usuário → cria as que faltam → devolve (Dúvida 4).
- **Dados de quem:** tudo do usuário recebido; não existe categoria global.
- **O que aparece:** nada novo na tela; as categorias surgem nas telas da T13.
- **Mensagens:** não se aplica (função interna, sem interface).

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                                                                                                                                                                 | Bloqueia? | Resposta (quem, quando)                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------- |
| 1   | **O seed tem mais do que o padrão.** As transações de exemplo usam subcategorias (Mercado, Restaurantes, Delivery, Shows e eventos) e receitas extras (Reembolso, Outras receitas). Sugestão: o seed chama a função para o conjunto padrão e **cria só o extra por cima**, mantendo os dados e as telas de exemplo iguais.                                                             | sim       | Sugestão aceita (dev, 2026-11-30)                       |
| 2   | **Remover uma categoria padrão.** A regra de remoção (categoria com transações, subcategorias, orçamento) é da T13. Sugestão: esta feature **não** cria regra nenhuma; só garante que as padrão não têm marca especial no banco.                                                                                                                                                       | não       | Sugestão aceita (dev, 2026-11-30); a edição fica na T13 |
| 3   | **O que é "já existe".** Sugestão: mesmo **nome e tipo**, sem categoria-pai, para o mesmo usuário. Consequência: se o usuário **removeu** uma padrão e a função rodar de novo, ela volta. Como a T06 só chama no cadastro, isso não acontece no uso normal. Alternativa: criar só quando o usuário não tem **nenhuma** categoria (mais simples, mas não completa um conjunto parcial). | sim       | Sugestão aceita (dev, 2026-11-30)                       |
| 4   | **O que a função devolve.** Sugestão: nada (`void`); quem precisa dos ids consulta o banco. Alternativa: devolver as categorias criadas, útil se a T06 ou o seed quiserem os ids.                                                                                                                                                                                                      | não       | Sugestão aceita (dev, 2026-11-30)                       |
| 5   | **Dependência da T13.** A issue lista a T13 (CRUD), ainda aberta, mas a função só precisa da tabela, que já existe. Sugestão: **seguir sem esperar a T13**.                                                                                                                                                                                                                            | não       | Sugestão aceita (dev, 2026-11-30)                       |
