# Spec — #1 Setup do monorepo: web (Next.js) + API (Express)

> O quê e por quê. Aqui o "usuário" é o dev que vai clonar e trabalhar no projeto. Ferramentas, versões e arquivos ficam no `plan.md`.

- **Issue:** https://github.com/dvsantoss/tino/issues/1
- **Milestone:** M0 · Fundação
- **Status:** Implementada
- **Design:** — (a página inicial é provisória; identidade visual entra na T03)

## Objetivo

Quem clona o repositório consegue, com poucos comandos, subir o front e a API juntos na própria máquina, e tem lint, formatação e checagem de tipos padronizados desde o primeiro commit.

## Contexto

O repositório hoje só tem documentação (`README.md`, `CLAUDE.md`, `.specs/`). As próximas tarefas (banco na T02, design tokens na T03, layout na T04, utilitários na T05) precisam de uma estrutura onde se encaixar. A arquitetura alvo já está descrita no `CLAUDE.md`; esta feature cria o esqueleto dela.

## Escopo

**Inclui:**

- Monorepo com três áreas: `apps/web` (front), `apps/api` (API) e `packages/` (código compartilhado, ainda vazio).
- Front com uma página inicial simples.
- API com uma rota de saúde que responde que está no ar.
- Checagem de tipos em modo estrito, com uma configuração base única compartilhada pelos apps.
- Lint e formatação configurados uma vez, na raiz, valendo para o repositório inteiro.
- Um comando na raiz que sobe front e API juntos.
- README com o passo a passo para rodar localmente.
- `.env.example` documentando as variáveis que o projeto usa.
- Checagem automática de lint e formatação antes de cada commit (Dúvida 1).
- Runner de testes com um teste da rota de saúde (Dúvida 2).

**Não inclui:**

- Deploy e CI/CD.
- Bibliotecas de UI, estilos e gráficos (T03).
- Banco de dados e `@repo/database` (T02).
- Autenticação, módulos de domínio e telas do design.

## Regras de negócio

| RN   | Resumo                                                 | Como a feature atende                                                                           |
| ---- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| RN01 | A estrutura segue a arquitetura alvo do `CLAUDE.md`    | Pastas e convenções (`apps/*`, `packages/*`, ESM na API, App Router no web) iguais às descritas |
| RN02 | Uma regra de qualidade vale para o repositório inteiro | Lint, formatação e tipos configurados na raiz; os apps só herdam                                |
| RN03 | Nenhum segredo vai para o repositório                  | Só o `.env.example` é versionado, com valores de exemplo; `.env` fica no ignore                 |

## Critérios de aceite

| CA   | Dado / Quando / Então                                                                                                                                                           | Verificação                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| CA01 | Dado o repositório clonado, quando o dev instala as dependências na raiz, então `apps/web`, `apps/api` e `packages/` são reconhecidos como partes do mesmo monorepo             | comando de instalação + listagem dos workspaces      |
| CA02 | Dado o projeto rodando, quando o dev abre o front no navegador, então vê a página inicial do tino                                                                               | manual · navegador                                   |
| CA03 | Dado o projeto rodando, quando alguém chama a rota de saúde da API, então recebe resposta 200                                                                                   | teste da rota de saúde · manual · `curl`             |
| CA04 | Dado um erro de tipo proposital em qualquer app, quando o dev roda a checagem de tipos na raiz, então ela falha apontando o erro                                                | `pnpm typecheck`                                     |
| CA05 | Dado o código do repositório, quando o dev roda `lint`, `format` e `typecheck` na raiz, então os três existem e passam sem erros                                                | `pnpm lint` · `pnpm format:check` · `pnpm typecheck` |
| CA06 | Dado o repositório instalado, quando o dev roda `pnpm dev` na raiz, então front e API sobem juntos no mesmo terminal                                                            | manual                                               |
| CA07 | Dado um dev que nunca viu o projeto, quando segue só o README, então consegue instalar e rodar tudo localmente                                                                  | manual · seguir o README do zero                     |
| CA08 | Dado o `.env.example`, quando o dev o copia para `.env`, então tem todas as variáveis que o projeto lê, cada uma explicada                                                      | revisão do arquivo                                   |
| CA09 | Dado um arquivo com erro de lint ou fora do padrão de formatação, quando o dev tenta commitá-lo, então o commit é barrado (ou o arquivo é corrigido automaticamente quando der) | manual · commit de teste                             |
| CA10 | Dado o repositório instalado, quando o dev roda `pnpm test` na raiz, então os testes rodam e o da rota de saúde passa                                                           | `pnpm test`                                          |

## Comportamento

- **Fluxo:** clonar → instalar dependências na raiz → copiar `.env.example` para `.env` → `pnpm dev` → front e API no ar.
- **O que aparece:** página inicial estática, com o nome do produto e uma frase curta (Dúvida 3); a rota de saúde responde que a API está no ar.
- **Mensagens:** textos visíveis em pt-BR.

## Dúvidas

| #   | Dúvida                                                                                                                                                                                                                                             | Bloqueia? | Resposta (quem, quando)                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------- |
| 1   | **Pré-commit (husky + lint-staged)** entra nesta feature? A issue pede para avaliar. Sugestão: **sim** — é leve e garante "qualidade desde o primeiro commit" rodando lint e formatação só nos arquivos alterados.                                 | não       | Sim, entra (dev, 2026-11-24)                              |
| 2   | **Runner de testes** (Vitest sugerido no `CLAUDE.md`) entra aqui, com um teste da rota de saúde? Não está nos CAs da issue nem em outra task da M0. Sugestão: **sim**, mínimo, para o primeiro módulo já nascer com teste e o `pnpm test` existir. | não       | Sim, entra com o teste do `GET /health` (dev, 2026-11-24) |
| 3   | **Página inicial**: só texto estático (nome + "em desenvolvimento"), ou também mostrar se a API está no ar? Sugestão: **só estático** — buscar dados envolve TanStack Query/axios, que pertencem às próximas tasks.                                | não       | Só estático (dev, 2026-11-24)                             |
