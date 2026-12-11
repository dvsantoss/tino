---
name: sdd-feature
description: >
  Conduz uma issue do tino de ponta a ponta com Spec-Driven Development: lê a issue e o código,
  escreve spec.md e para para o dev aprovar; com a spec aprovada, escreve plan.md e tasks.md
  em .specs/features/<issue>-<slug>/ e para de novo; com o plano aprovado, implementa as
  tarefas e fecha a feature. Use quando o dev citar uma issue (#12, issue 12), colar o texto de
  uma issue, pedir "vamos fazer a issue...", "planeja a feature...", "começa a #12" ou invocar
  /sdd-feature. Para uma tarefa ou trecho de uma feature já planejada, use sdd-implement.
argument-hint: '<issue> [slug ou texto da issue]'
---

# `/sdd-feature`: da issue à entrega

Spec → aprovação → plano e tarefas → aprovação → implementação. O [`CLAUDE.md`](../../../CLAUDE.md) é a fonte da verdade e prevalece sobre esta skill. Processo e pastas: [`.specs/README.md`](../../../.specs/README.md). Templates: [`.specs/templates/`](../../../.specs/templates/).

## 1. Localizar e ler

1. Identifique a issue pelo argumento ou pela branch (`feat/12-cadastro-de-contas` → `12`).
2. **Branch:** se ainda estiver na `develop`, sugira `git checkout -b <tipo>/<issue>-<slug>` antes de criar a spec (o README manda spec, plano e código na branch da feature). Não crie a branch sem o dev pedir.
3. Pasta: `.specs/features/<issue>-<slug>/`, com o mesmo `<issue>-<slug>` da branch. Se já existir, **leia tudo, a começar pelo `implementation.md`**, e continue de onde parou:
   - spec **Rascunho**: passo 2;
   - spec **Aprovada** e plano ausente ou **Rascunho**: passo 3;
   - plano **Aprovado**: passo 4.
4. Leia a issue **inteira**, com os comentários e a milestone: `gh issue view <n> --comments`. Sem acesso, peça o texto ao dev: não escreva spec só a partir do título.
5. Leia o código das áreas afetadas e um módulo análogo em `apps/api/src/modules/` e `apps/web/src/domains/`, além das guidelines de cada camada: [`backend.md`](../../../.specs/guidelines/backend.md) e [`frontend.md`](../../../.specs/guidelines/frontend.md).
6. Se houver tela, leia o artboard correspondente no canvas do Claude Design citado no `frontend.md`. **Somente leitura**: nunca edite, publique nem comente no canvas.

## 2. Spec e primeira aprovação

Copie `templates/spec.md` e preencha com status **Rascunho**:

- O quê e por quê, em linguagem de produto. Nada de rota, schema, model ou biblioteca: isso é do plano.
- RNs e CAs nascem da issue e das conversas com o dev. CA vago vira Dado/Quando/Então.
- Cite o artboard do design que a feature implementa.
- Contradições, regras que faltam e `[a confirmar]` vão para **Dúvidas**, marcando se bloqueiam. Não escolha uma interpretação sozinho.
- Apague as seções que não se aplicam.

**Pare sem escrever o plano:** resuma o objetivo e o escopo, liste as dúvidas numeradas e diga que o dev pode responder, pedir ajustes ou aprovar. Ajustes ou respostas: atualize a spec (respostas na tabela de Dúvidas, com a data) e pare de novo. Com a aprovação, mude a spec para **Aprovada** e siga para o passo 3.

Feature pequena: se o dev pedir "faz spec e plano juntos", escreva os três documentos e pare uma vez só, no passo 3.

## 3. Plano, tarefas e segunda aprovação

Com a spec aprovada, copie e preencha o `plan.md` (status **Rascunho**) e o `tasks.md`:

- **Plano:** reaproveita o que já existe antes de criar algo novo (componentes de `src/shared/components`, helpers de `@repo/shared`, `authenticate`, `HttpError`). Traz as decisões técnicas (rotas, schemas zod, models do Prisma, componentes, query keys), arquivos, testes, riscos e rollback. Em **Autorizações necessárias**, liste cada item que exige o "sim" do dev: migration ou mudança no `schema.prisma`, dependência nova (com a necessidade justificada, se for uma das "candidatas para o futuro" do `CLAUDE.md`), contrato de API existente, rota pública nova.
- **Tarefas:** pequenas, prefixadas `[Back]`, `[Front]` ou `[Banco]`, cada uma com o que cobre, as dependências, os arquivos e um "pronto quando" verificável. Cada tarefa precisa poder ser pedida sozinha depois.
- **Confira a cobertura:** todo CA aparece em pelo menos uma tarefa, e toda tarefa cita o RN ou o CA que a justifica. Tarefa que depende de dúvida bloqueante aberta fica marcada `Bloqueada por: dúvida <n>`.

**Pare sem escrever código:** resuma a abordagem, as tarefas (ID, camada, título), as autorizações pedidas e os CAs que vão depender de verificação manual. Ajustes: atualize e pare de novo. Com a aprovação, mude o plano para **Aprovado**. As autorizações listadas nele ficam aprovadas junto; qualquer outra que surgir depois precisa ser pedida.

Depois da aprovação, **recomende abrir uma sessão nova**, com o contexto limpo, e rodar `/sdd-implement <issue>` (uma tarefa por vez) ou `/sdd-feature <issue>` (todas). O `implementation.md` e os documentos da pasta levam o contexto. É só uma recomendação: se o dev preferir seguir nesta sessão, siga.

## 4. Implementar

Siga a skill [`sdd-implement`](../sdd-implement/SKILL.md) em cada tarefa `[ ]` ou `[~]`, na ordem das dependências e sem pedir aprovação entre uma e outra. Se o dev pediu só parte ("faz a T01"), faça só essa parte.

Pare apenas para:

- pedir uma autorização que não estava no plano aprovado;
- registrar uma dúvida bloqueante que impede uma tarefa. Nesse caso, pule a tarefa, registre o motivo no `implementation.md` e siga com as outras.

## 5. Fechar a feature

Quando não houver mais tarefa executável:

- Releia a spec e a issue: algum CA ou RN ficou sem cobertura? Alguma tarefa entrou em conflito com outra?
- Rode o quality gate completo (ver `sdd-implement`, passo 5) e registre o resultado no `implementation.md`.
- **CLAUDE.md:** o parágrafo de abertura descreve o que já existe no sistema. Se a feature acrescentou rota, tela ou pacote, proponha o texto da atualização.
- **Padrões:** a feature define ou segue algum padrão do sistema? Se ele ainda não está no `CLAUDE.md` nem em `.specs/guidelines/`, proponha o texto, dizendo como evitar a reincidência e não só o que aconteceu. Só edite com a aprovação do dev.
- Mude a spec para **Implementada**, ou deixe **Aprovada** se sobrou tarefa bloqueada, e atualize o "Estado atual".
- Não feche issues, não mexa em labels nem em milestones: diga ao dev o que pode ser fechado.
- Sugira `/commit-plan` para os commits e `/sdd-pr-description` para o PR.
