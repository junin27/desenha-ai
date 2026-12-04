# Revisão de qualidade e segurança — 04/12/2026

Três ferramentas, rodadas como skills no Claude Code e só em leitura. Nada no código foi alterado.

| Ferramenta | Foco | Relatório completo |
|---|---|---|
| Mantis (Google) | Segurança. Etapas history → architecture → threat-model → plan → researcher → dedupe → review → critic → calibrate → report, sem executar exploits | [mantis-report.md](mantis-report.md) |
| Ponytail (`ponytail-audit`) | Qualidade geral: bugs, riscos, testes que faltam, o que enxugar | [ponytail-audit.md](ponytail-audit.md) |
| untangle-codebase (só listar) | Coesão e acoplamento: acoplamentos escondidos, acoplamentos desnecessários, sobra e casos especiais | [untangle.md](untangle.md) |

O que foi rodado junto com a revisão:
- vitest: 997 testes verdes.
- pytest: verde.
- eslint: limpo.
- `npm audit --omit=dev`: 0 vulnerabilidades no que vai para o estande.

## Saúde geral

- **Arquitetura hexagonal:** íntegra. São 133 módulos e 425 arestas de import em `app/src`, sem ciclos nem violação de camada.
- **Python e TypeScript:** quase nunca mudam juntos, porque os contratos em `contratos/` seguram a paridade.
- **XSS:** não há. Todo texto do visitante e do SLM vai por `textContent`, e a CSP do build bloqueia script inline.
- **Rede:** os `llama-server` escutam só em `127.0.0.1`.
- **Downloads da demo:** conferidos por SHA-256.
- **Segredos:** nenhum nos arquivos nem nos 475 commits.

## Achados priorizados (já conferidos no código)

### Corrigir antes do evento

1. **Pergunte ao Zé sem filtro na saída e com injeção no template.** A pergunta entra crua no ChatML (`app/src/domain/ze/prompt.ts:18`, `conversa.ts:76-84`), então `<|im_end|><|im_start|>system` injeta instruções. A lista de palavrões olha só a pergunta (`conversa-com-o-ze.ts:73`), e a resposta vai para a tela e para a voz.
   - Correção: tirar `<|`, `|>` e `<think>` da pergunta e passar a resposta também por `perguntaBloqueada`.
   - Fontes: Mantis A1 e Ponytail 1.
2. **Apelido ofensivo fica o dia todo no ranking.** `limparNome` só confere o tamanho (`pontuacao.ts`), e a única forma de tirar o apelido é zerar o placar.
   - Correção: aplicar a lista de bloqueio em `Partida.comecar` e remover caracteres invisíveis.
   - Fontes: Mantis A2 e Ponytail 2.
3. **`.gitignore` ignora pasta de código.** `demo/` e `modelos/` sem `/` na frente pegam `ml/src/desenha_ml/demo/`; `git check-ignore` confirma.
   - Correção: `/demo/` e `/modelos/`.
   - Fonte: Ponytail 3.
4. **Navegador do estande sem `--kiosk` e com DevTools** (`ml/src/desenha_ml/demo/navegador.py:47`). Pelo teclado dá para mexer no placar ou chegar à área de trabalho do notebook.
   - Correção: `--kiosk` e travar a tela (Win+L) ao sair do estande.
   - Fonte: Mantis A3.

### Corrigir (qualidade e manutenção)

5. **"Começar partida" fica ativo enquanto o Zé responde** (`tela-inicio.ts`). O `llama-server` atende um pedido por vez (`--parallel 1`), então a charada pode esgotar o tempo e cair na reserva.
6. **Câmera pode ficar ligada.** Se o jogo desligar a câmera enquanto `getUserMedia` ainda abre, `ligar()` retorna sem fechar o stream (`modo-mao.ts:46`). Nenhum teste cobre esse caso.
7. **Métricas do treino lidas duas vezes, por dois leitores com regras diferentes.** São `resumo-da-vitrine.ts`, na camada application, e `metricas-do-treino.ts`. O `main.ts` baixa cada JSON duas vezes.
   - Fontes: Ponytail 5 e untangle C2.
8. **Configurações da demo espalhadas por Python, TS e notebook:** portas, temperatura, limite de tokens, tempo-limite e nomes dos GGUF.
   - Fontes: Ponytail 6 e untangle C4.
9. **CSS acima do limite de 500 linhas:** `estilo.css` com 1658 e `vitrine.css` com 1000. O ESLint só mede `.ts`, então o CSS escapou da regra. A ordem dos imports em `main.ts` decide a cascata, e `estilo.css:375-550` é código morto de uma tela que já saiu.
   - Fontes: Ponytail 8 e untangle C3.
10. **Linha do tempo da vitrine copiada em três arquivos,** com cerca de 20 nomes de classe compartilhados sem ligação explícita (untangle C1).
11. **Bloco de cerca de 75 linhas copiado nos três notebooks;** o teste cobre só o primeiro (Ponytail 7 e untangle C10).
12. **Testes que nunca rodam:** os que leem `saida/ensaio`, que o Git ignora, e os de distribuição sem build feito antes (untangle C2 e C11).

### Enxugar

13. **Três constantes de 20 s**, sendo que `SEGUNDOS_DA_RODADA` está desatualizada no texto da vitrine.
14. **Três `index.ts` vazios**, que nada importa.
15. **Código morto:** `palpitesNaTela` e reexportes só para testes.
16. **Regras sem contrato:** `RODADAS_POR_PARTIDA` e `PALPITES_POR_REDE` estão duplicadas em Python e TS sem contrato (untangle C8).

## Não verificado

- Se o `llama-server` (tag b12651) trata `<|im_start|>` digitado como token especial. É o comportamento conhecido do llama.cpp, mas não foi testado aqui.
- Nada foi executado no navegador nem medido ao longo de um dia inteiro de uso.
- Partes da apresentação e dos notebooks foram lidas por amostragem.
