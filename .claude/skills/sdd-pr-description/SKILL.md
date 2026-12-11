---
name: sdd-pr-description
description: >
  Gera o título e a descrição de um Pull Request do GitHub para a branch atual do tino, a partir
  do código e do implementation.md da feature em .specs/features/ (resumo, atenção no deploy,
  o que foi implementado, CAs, RNs, divergências do design, testes, como testar, riscos). Use
  quando o dev pedir "título e descrição do PR", "descrição do pull request", "texto pro PR",
  "vou abrir o PR" ou invocar /sdd-pr-description.
argument-hint: '[issue (ex.: 12), opcional]'
---

# `/sdd-pr-description`: título e descrição do PR

Gera o texto que o dev cola no GitHub ao abrir o PR para a `develop`. O público é quem revisa e quem fizer o deploy: o texto precisa dizer o que mudou, o que conferir e o que pode quebrar, sem depender da conversa que gerou o código.

## 1. Descobrir o contexto

1. **Branch e issue:** `git branch --show-current`. O número da issue vem do argumento ou da branch (`feat/12-cadastro-de-contas` → `12`). Branch sem número segue o fluxo **sem issue** (§4).
2. **Issue:** `gh issue view <n>` para o título e a milestone.
3. **Documentação da feature:** `.specs/features/<issue>-*/` (`implementation.md`, `spec.md`, `plan.md`, `tasks.md`).
4. **Estado real do código:** `git fetch -q origin`, depois:
   - `git status --short` (inclui o que ainda não foi commitado);
   - `git diff --stat origin/develop...HEAD` e `git log --oneline origin/develop..HEAD`;
   - `git rev-list --count HEAD..origin/develop` (quantos commits atrás);
   - diff dos arquivos sensíveis: `packages/database/prisma/schema.prisma`, `migrations/`, `package.json`, `pnpm-workspace.yaml`, `.env.example`, `server.ts`, `src/route-coverage.spec.ts`, `next.config.ts`, `src/proxy.ts`.

## 2. Conferir antes de escrever

O `implementation.md` é a **base**, não a verdade: ele envelhece. Confira cada afirmação do PR contra o código atual. Se o código mudou depois do documento (arquivo removido, decisão revista, contagem de testes diferente), **o PR segue o código**.

Rode o quality gate e use os números desta execução, nunca os do documento:

```bash
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:cov           # exige pnpm db:up; anote arquivos e testes
pnpm build
```

Se houver migration nova, confira se ela bate com o schema (`pnpm -F @repo/database exec prisma migrate diff` entre o schema da `develop` e o atual).

Se algum comando falhar, **pare e avise o dev** em vez de escrever um PR com ✅.

## 3. Formato (com issue)

### Título

`<tipo>: <verbo na 3ª pessoa, minúsculo> <o quê>`, no mesmo padrão dos commits. Exemplo: `feat: protege as rotas da API com a sessão e recusa escrita de outra origem`. O `tipo` vem do prefixo da branch: `feat`, `fix`, `docs`, `chore`. Até ~80 caracteres.

### Descrição

Seções nesta ordem; omita a que não tiver conteúdo, exceto **Testes e validações**:

1. **Resumo**: 1 parágrafo + bullets do que a entrega faz para o usuário. Cite a milestone e as issues impactadas.
2. **⚠️ Atenção no deploy**: migration (aditiva ou destrutiva), variável nova no `.env.example`, comando a rodar (`pnpm db:migrate`, `pnpm db:seed`), comportamento que muda para o usuário. Se não houver nada, escreva "Nenhum passo manual."
3. **O que foi implementado**: subseções `Banco`, `API`, `Web` e `Pacotes`, se houver. Nomeie arquivos, rotas e componentes; explique o _porquê_ de decisões não óbvias em uma linha.
4. **Critérios de aceite**: tabela `CA | Situação | Evidência`, com ✅, ⚠️ (não verificado) ou ❌. Evidência = spec de teste que cobre, verificação do dev no navegador ou "por construção", com a justificativa.
5. **Regras de negócio**: atendidas; implementadas com premissa a confirmar; aguardando decisão.
6. **Divergências do design**: só se a entrega tocar tela.
7. **Testes e validações**: tabela com os comandos do §2 e o resultado desta execução; lista de specs novos ou alterados; o que **não** foi verificado.
8. **Como testar**: passos numerados que quem revisa executa localmente, com dados de entrada e resultado esperado.
9. **Riscos e limitações**.

Termine com `Closes #<issue>` para o GitHub fechar a issue no merge.

## 4. Formato (sem issue)

Mesmo padrão de título. Descrição enxuta: **Resumo**, **Causa** (se for bug), **O que mudou**, **⚠️ Atenção no deploy** (se houver), **Testes e validações**, **Como testar**. Avise o dev de que não há issue para ligar.

## 5. Regras de escrita

- Português, frases curtas, voz ativa. Termos de código entre crases.
- **Fora do PR:** histórico da conversa ("o dev apontou…"), estado local ("nada foi commitado"), caminhos que só existem na máquina do dev e dados de teste apagados. Arquivos de `.specs/` são versionados e podem ser linkados.
- Nunca marque ✅ o que não foi verificado; diga como foi verificado.
- Não repita a issue inteira: o link já está no `Closes`.

## 6. Entrega

1. Mostre o **título** num bloco de código e a **descrição** em outro bloco de código em Markdown, prontos para colar. Não salve arquivo no repositório.
2. Avise, fora do texto do PR:
   - quantos commits a branch está atrás de `origin/develop` e se há arquivo em comum (risco de conflito);
   - o que está no `git status` e ainda não foi commitado.
3. Não rode `git add`, commit, push nem `gh pr create`: só quando o dev pedir.
