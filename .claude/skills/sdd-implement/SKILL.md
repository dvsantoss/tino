---
name: sdd-implement
description: >
  Implementa qualquer alteração de código no tino (API, web, pacotes ou vários) com
  documentação proporcional: uma tarefa ou um trecho de uma feature já planejada em
  .specs/features/, uma feature sem issue, um bug, um ajuste visual, uma refatoração pedida.
  Use sempre que o dev pedir para implementar, corrigir, ajustar, criar ou alterar código, por
  exemplo "implementa a T03 da #12", "faz só a parte de API", "cria o endpoint de...", "corrige
  o saldo da conta", "ajusta esse texto", ou invocar /sdd-implement. Para uma issue inteira,
  use sdd-feature.
argument-hint: '[issue] [tarefa ou trecho] | [descrição do pedido]'
---

# `/sdd-implement`: implementar qualquer coisa

O [`CLAUDE.md`](../../../CLAUDE.md) é a fonte da verdade e prevalece sobre esta skill. Releia-o, com as **Regras do domínio**, antes de começar, mesmo num ajuste de uma linha.

## 1. Entender o pedido

1. **Ache a feature.** Pelo argumento, pela branch (`feat/12-...`) ou pelo assunto, procure uma pasta em `.specs/features/`. Se houver, **leia primeiro o `implementation.md`** (estado atual, decisões, pegadinhas), depois a `spec.md`, o `plan.md` e o `tasks.md`.
2. **Delimite o escopo.** Faça exatamente o que foi pedido: uma tarefa, parte dela ou o pedido avulso. Se o pedido for numa feature planejada e não indicar a tarefa, pegue a próxima `[ ]` sem dependência aberta e diga qual é.
3. **Classifique o tamanho** e anuncie em uma linha:
   - **Ajuste** (correção pequena e óbvia, texto, dependência sem mudança de comportamento, como no README de `.specs/`): sem documento.
   - **Feature:** documentação em `.specs/features/<issue>-<slug>/` (passo 3).
   - **Issue inteira:** use `sdd-feature`.

   Migration, contrato de API, rota pública, dependência nova ou regra de negócio nunca são Ajuste.

4. **Peça autorização antes** de mexer em `schema.prisma`, migration, contrato de API existente, `PUBLIC_ROUTES` ou dependências, a não ser que o plano aprovado já a liste. Não presuma.

## 2. Investigar

- Leia o código afetado e um análogo já existente (`apps/api/src/modules/<dominio>/`, `apps/web/src/domains/<dominio>/`). Siga a estrutura dele, mas aplique a nomenclatura do `CLAUDE.md` mesmo que o vizinho esteja fora do padrão.
- Leia a guideline de cada camada tocada: [`backend.md`](../../../.specs/guidelines/backend.md) para `apps/api` e `packages/`; [`frontend.md`](../../../.specs/guidelines/frontend.md) para `apps/web`. Ponta a ponta: as duas.
- Tela envolvida: leia o artboard no canvas do Claude Design (link no `frontend.md`), **somente leitura**.
- Bug: ache a causa raiz antes de corrigir. Não trate o sintoma quando a causa está ao alcance.

## 3. Documentar e, se for feature nova, parar

**Vai direto ao código, sem pausa:**

- num **Ajuste**;
- numa tarefa de feature já aprovada: spec **Aprovada** e, se houver plano, plano **Aprovado**.

**Para uma vez antes do código:**

- **Feature nova, sem pasta ou sem plano:** escreva uma `spec.md` curta (objetivo, escopo, CAs, dúvidas) com status **Rascunho**. Se houver mais de um passo, escreva também o `tasks.md`. Templates em `.specs/templates/`.
- **Tarefa de feature com spec ou plano em Rascunho:** atualize o que for preciso.
- Nos dois casos, resuma (objetivo, abordagem, arquivos, dúvidas, autorizações) e encerre a resposta sem código. Com a aprovação do dev, mude a spec para **Aprovada** e implemente. Ajustes: atualize e pare de novo.
- Se o dev já disse no pedido "pode seguir" ou "não precisa aprovar", não pare.

**Dúvidas:**

- Dúvida de regra de negócio, ou que muda o que o usuário vê ou o dado gravado: registre na seção Dúvidas da spec e **pergunte antes** de implementar a parte afetada. Nunca assuma.
- Premissa só em detalhe técnico de baixo impacto, ou com o dev autorizando. Registre-a no `implementation.md`.

Se o dev pedir para planejar antes ("planeja primeiro", "me mostra o plano"), escreva os documentos, resuma e pare.

## 4. Implementar

- A menor solução que atende o pedido e a spec, sem refatorar código vizinho nem fazer "melhorias" de passagem.
- Reaproveite antes de criar: componentes de `src/shared/components`, helpers de dinheiro e datas de `@repo/shared`, `authenticate`, `HttpError`, `startTestServer`.
- Comportamento precisou mudar: atualize a `spec.md`. Solução precisou mudar: atualize o `plan.md`. Nos dois casos, registre no `implementation.md`.
- Achou um problema ou trabalho fora do escopo: **não faça e não interrompa a tarefa**. Anote em "Fora do escopo encontrado" no `implementation.md` (num Ajuste, só na resposta) e avise no final.
- Não esconda erro com fallback silencioso.

## 5. Testar e validar

- Crie ou atualize testes para o comportamento novo: `*.spec.ts` ao lado do arquivo testado; teste de rota com `startTestServer()` e `sessionCookie(userId)`; rota com dado do usuário prova o isolamento com a sessão de outro usuário (modelo: `src/isolation.spec.ts`). Testes com banco exigem `pnpm db:up`.
- Durante o trabalho, rode o mínimo relevante: o spec do arquivo, `pnpm -F <app> typecheck`, `pnpm -F <app> lint`.
- Antes de dar uma **Feature** ou tarefa como concluída, rode o quality gate completo: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:cov`, `pnpm build`.
- Separe falhas causadas por você de falhas pré-existentes. Nunca declare executado um comando que não rodou.
- Verificação visual e por teclado é do dev: não abra o navegador. CA que depende dela fica ⚠️ até ele confirmar, com o passo descrito em "Como testar".

## 6. Conferir os padrões

Passe o checklist sobre o diff (`git diff` e arquivos novos), corrija o que falhar e mostre-o na resposta:

- [ ] Código em inglês; só comentários, mensagens de interface e nomes de tabelas e colunas em pt-BR.
- [ ] Comentários raros, de no máximo 2 linhas, sem citar issue, PR ou commit.
- [ ] Toda rota nova começa com `authenticate`; rota pública está em `PUBLIC_ROUTES`.
- [ ] Toda leitura e escrita filtra pelo `userId` da sessão, inclusive ids vindos da URL.
- [ ] Dinheiro em centavos inteiros; formatação só na exibição, com `formatBRL`.
- [ ] Datas `YYYY-MM-DD`, sem `new Date('YYYY-MM-DD')` nem `toLocaleString`; "hoje" é `today()`.
- [ ] Transferência fora de qualquer soma de receitas e despesas.
- [ ] Imports da API com alias e extensão `.js`; imports internos de `@repo/shared` com `.ts`.
- [ ] Schema zod no seu próprio `.schema.ts`.
- [ ] Tela fiel ao artboard; divergência registrada em "Divergências do design".
- [ ] Nenhum arquivo fora do escopo alterado.

Depois, pergunte-se: **alguma parte desta tarefa define ou segue um padrão do sistema?** Se ele ainda não está no `CLAUDE.md` nem em `.specs/guidelines/`, proponha o texto, dizendo como evitar a reincidência e não só o que aconteceu. Só edite com a aprovação do dev.

## 7. Registrar e relatar

Com pasta de feature:

- `tasks.md`: `[x]` na tarefa concluída, `[~]` na parcial.
- `implementation.md` (template em `.specs/templates/`): reescreva o **Estado atual** e acrescente o que foi implementado, as decisões (com o porquê e quem decidiu), o que foi tentado e descartado, as pegadinhas, a evidência dos CAs, as validações e como testar.

Na resposta ao dev, em qualquer tamanho:

1. O que mudou e por quê (a causa raiz, se for bug).
2. Arquivos alterados.
3. Validações executadas e resultado.
4. Checklist de padrões.
5. Como testar manualmente.

Não rode `git add`, commit nem push. Para os commits, sugira `/commit-plan`.
