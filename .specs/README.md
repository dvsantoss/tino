# Specs — desenvolvimento guiado por especificação

Cada feature nasce de uma issue do GitHub e ganha uma pasta própria aqui. Nada vai para o código sem uma spec e um plano aprovados pelo dev.

## Estrutura

```
.specs/
├── README.md              ← este arquivo (o processo)
├── guidelines/            ← como escrevemos código, por camada
│   ├── backend.md
│   └── frontend.md
├── templates/             ← modelos copiados para cada feature
│   ├── spec.md  plan.md  tasks.md  implementation.md
└── features/
    └── <issue>-<slug>/    ← ex.: 12-cadastro-de-contas
        ├── spec.md
        ├── plan.md
        ├── tasks.md
        └── implementation.md
```

## Fluxo

```
issue ──► spec.md ──► plan.md ──► tasks.md ──► código ──► implementation.md
          o quê e     como        passos       uma task    memória da
          por quê     (técnico)   revisáveis   por vez     feature
            │            │
       dev aprova    dev aprova
```

1. **Spec** (`spec.md`) — o quê e por quê, em linguagem de produto. Sem rota, model ou biblioteca. Termina com status `Aprovada` dado pelo dev.
2. **Plano** (`plan.md`) — como: decisões técnicas, mudanças por camada, arquivos, testes e riscos. Só começa com a spec aprovada e só vira código depois de `Aprovado`.
3. **Tarefas** (`tasks.md`) — o plano quebrado em passos que cabem numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.
4. **Implementação** — uma tarefa por vez, marcando o progresso em `tasks.md` e registrando em `implementation.md` o que foi feito, as decisões e as pegadinhas.

## Regras para quem implementa (dev ou agente)

- **Leia antes de escrever**: `CLAUDE.md`, o guideline da camada e, se a feature já começou, o "Estado atual" do `implementation.md`.
- **Não invente regra**: o que não está decidido vai para **Dúvidas** na spec. Dúvida que bloqueia para o trabalho até o dev responder.
- **Não pule etapa**: sem spec aprovada não há plano; sem plano aprovado não há código.
- **Fora do plano é fora do escopo**: problema encontrado no caminho vai para "Fora do escopo encontrado" no `implementation.md`, não é corrigido junto.
- **Nada vira ✅ sem evidência**: teste, comando executado ou verificação no navegador.
- **Aprendizado duradouro sobe**: regra que vale para além da feature vai para o guideline da camada ou para o `CLAUDE.md`.

## Quando não precisa de spec

Correção pequena e óbvia, ajuste de texto, atualização de dependência sem mudança de comportamento. Na dúvida, escreva a spec — ela pode ser curta.

## Como começar uma feature

1. **Crie a branch da feature antes de criar a spec**: `git checkout -b feat/<issue>-<slug>` (mesmo `<issue>-<slug>` da pasta, ex.: `feat/11-tela-de-contas`), a partir da `develop`. Spec, plano e código ficam todos nela.
2. Crie `.specs/features/<issue>-<slug>/` e copie `templates/spec.md`.
3. Preencha a spec a partir da issue e das telas do design; leve as dúvidas ao dev.
4. Com a spec aprovada, copie e preencha `plan.md`; depois `tasks.md`.
5. Ao implementar, copie `implementation.md` e atualize-o a cada sessão.
