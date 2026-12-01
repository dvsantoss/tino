# Tarefas — #54 Favicon e ícones do app (Moeda t)

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

## [x] T01 [Front] SVGs e ícones gerados

- **Cobre:** RN01, RN02, CA01, CA02, CA03, CA04, CA05 (arquivos)
- **Depende de:** —
- **Arquivos:** `assets/brand/*`, `icon.svg`, `favicon.ico`, `apple-icon.png`, `public/icons/*`
- **Pronto quando:** os arquivos existem e o script de verificação confirma tamanhos e fundo.

## [x] T02 [Front] Manifest e título da aba

- **Cobre:** CA05, CA06
- **Depende de:** T01
- **Arquivos:** `manifest.ts`, `manifest.spec.ts`, `layout.tsx`, `(app)/page.tsx`
- **Pronto quando:** o spec passa e, com o build no ar, o HTML e o manifest trazem os ícones e o título `tino · Visão geral`.

## [x] T03 [Docs] Validação final

- **Cobre:** CA07 (⚠️ manual), CA08
- **Depende de:** T01, T02
- **Arquivos:** `implementation.md`
- **Pronto quando:** `lint`, `format:check`, `typecheck`, `test:cov` e `build` passam; `implementation.md` registra evidências e o "Como testar".
