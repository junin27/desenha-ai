# Prompt para continuar no Codex

Cole o texto abaixo no Codex, aberto na pasta `projeto_final/` do repositório `https://github.com/junin27/desenha-ai` (branch `main`, depois de `git pull`).

---

Você vai continuar o projeto "Desenha Aí, Sô!" de onde o Claude Code parou. Responda e escreva commits em português.

**1. Leia, nesta ordem, antes de mexer em qualquer coisa:**
- `CLAUDE.md`, que traz as regras inegociáveis do projeto;
- `.claude/rules/`;
- a primeira seção de `docs/continuacao.md` ("Estado em 02/12/2026 (fim da tarde)");
- `docs/auditoria-ux/rodada-2/README.md`, com os achados R2-01 a R2-09;
- `openspec/changes/correcoes-da-auditoria-ux-2/` (`proposal.md`, `design.md`, `specs/layout-responsivo/spec.md` e `tasks.md`).

**2. Rode `git log --oneline | head -12` e `bash scripts/verificar.sh`.** Depois confirme comigo, em 2 ou 3 linhas, o que entendeu e qual tarefa vai fazer.

**3. A tarefa** é terminar a change `correcoes-da-auditoria-ux-2`, que eu já aprovei: quero tudo corrigido, do grave à nota.
- As tarefas 1.1 e 1.2 estão feitas.
- Primeiro, remeça a 1.2 (ver `continuacao.md`).
- Depois siga `tasks.md` em ordem: 1.3, 2.1–2.4, 3.1–3.4, 4.1, 4.2 e 5.1. As decisões D1 a D8 do `design.md` dizem como.

**4. Como trabalhar em cada tarefa:**
1. Primeiro, um commit `test(app): reprova … (correcoes-da-auditoria-ux-2, X.Y)` com o teste falhando, em `app/tests/presentation/layout-da-rodada-2.test.ts`. Use o helper `regras-de-css.ts`.
2. Depois, um commit `fix(app): … (correcoes-da-auditoria-ux-2, X.Y)` com a correção. O corpo do commit diz o **porquê** e a medida feita. Termine o corpo com `Co-Authored-By` só se a ferramenta exigir.
3. Meça a geometria de verdade em Chrome headless com `docs/auditoria-ux/rodada-2/scripts/foto.mjs`. O servidor de desenvolvimento roda com `npm --prefix app run dev -- --port 5173`. Olhe as capturas: o happy-dom não calcula layout.
4. Marque a tarefa em `tasks.md`.
5. Rode `bash scripts/verificar.sh`. Só com ela verde, faça `git push origin main`. Nunca use `--force`. Nunca restaure arquivos pelo Git sem me perguntar.

**5. Limites do código:**
- Funções de até ~20 linhas.
- Arquivos abaixo de 300 linhas (avise quando passar) e nunca acima de 500. O celular deitado vai num arquivo novo, `app/src/presentation/layout-deitado.css`, importado em `app/src/main.ts` depois de `layout-estreito.css`.
- Texto de no mínimo 24 px.
- Nada de CDN: tudo offline.
- Sem rolagem em 1366×768 e 1920×1080.

**6. No fim (tarefa 5.1):**
- Remeça as 20 resoluções com `rodar_r2.sh` / `foto.mjs`.
- Registre o antes e o depois em `docs/auditoria-ux/rodada-2/README.md`.
- Reconstrua o `app/dist` com `npm --prefix app run build`, que é versionado, e adicione com `git add -u app/dist && git add -f app/dist`.
- Envie tudo.
- **Não arquive a change**: só arquive quando eu pedir.

**7.** Se algo na spec for ambíguo, pergunte com opções concretas. Não decida em silêncio.
