# Plano — <#12 Cadastro de contas>

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas. Preencha só o que se aplica.

- **Status:** Rascunho | Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** <feat/12-cadastro-de-contas>

## Abordagem

<A solução escolhida e por quê, em poucas linhas. Alternativas descartadas, se houver.>

## O que já existe e será reaproveitado

-

## Mudanças por camada

### Banco

<Models do Prisma, índices, migration (aditiva ou destrutiva).>

### API

<Módulo; rotas (método, caminho, pública ou autenticada); como garante o filtro por usuário; schemas zod de entrada e saída; erros; services.>

### Web

<Rotas, componentes, hooks, services; artboards implementados e componentes de `shared` reaproveitados.>

## Arquivos

| Ação    | Arquivo | Motivo |
| ------- | ------- | ------ |
| criar   |         |        |
| alterar |         |        |
| remover |         |        |

## Testes

<Specs a criar ou alterar e os cenários que cobrem. Quais CAs ficam só com verificação manual.>

## Riscos e rollback

| Risco | Mitigação |
| ----- | --------- |
|       |           |

<Rollback obrigatório quando houver migration ou mudança de contrato.>

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [ ] Mudança de contrato de API
- [ ] Mudança em autenticação ou sessão
