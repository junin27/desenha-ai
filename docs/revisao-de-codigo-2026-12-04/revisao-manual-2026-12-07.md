# Revisão manual de segurança (07/12/2026), inspirada no Mantis

Código analisado: `main` em `7e6b582` (passada 2) e em `dc4c936` (passada 3, depois das correções). **Não é uma passada do Mantis:** nenhuma skill do Mantis foi rodada. Foi uma revisão manual (leitura das correções e busca por padrões de risco no código novo). Desta vez **houve reprodução local**: um `llama-server` (b12651, `demo/modelos/zedorabisco-1.7b.gguf`) em `127.0.0.1:8099`, só para o `/tokenize`, desligado no fim.

## Achados da passada 1: confirmados corrigidos

| # | Situação em `7e6b582` |
|---|---|
| A1 | `entradaPergunta` tira `<|`, `|>`, `<think>` e `</think>` antes do prompt; a saída do Zé passa por `textoBloqueado`. Corrigido, com o resíduo B1 abaixo. |
| A2 | `apelidoAceito` recusa nome bloqueado na digitação. Corrigido, com o resíduo B2 abaixo. |
| A3 | `navegador.py` abre com `--kiosk`. Corrigido. |

## Achados novos

### B1 · LOW · tags de ferramenta do Qwen3 entravam pela pergunta (validado)
- **Onde:** `app/src/domain/ze/conversa.ts` e `ml/src/desenha_ml/conversa.py` (`MARCADORES_DO_MODELO`).
- **Prova:** `/tokenize` com `parse_special` (o padrão do `/completion`) devolveu um token só para `<tool_call>` (151657) e `<tool_response>` (151665), como `<|im_start|>` (151644) e `<think>` (151667). Já `oi` virou um token comum (6728).
- **Impacto:** baixo. O jogo não usa ferramentas, mas o visitante ainda injetava tokens de controle no prompt, o mesmo tipo de falha do A1.
- **Correção:** as quatro tags entraram na lista, nas duas linguagens, com casos no contrato `conversa.json` (commit `4885f29`).

### B2 · LOW · apelido gravado antes da lista de bloqueio aparecia no placar (validado por teste)
- **Onde:** `main.ts` (`lerPlacar`) lia `placar.ler()` sem filtro; `placar-local-storage.ts` só confere os tipos.
- **Prova:** com "Merda Voadora" e "Ana" gravados, o placar mostrava os dois (`tests/application/placar-exibido.test.ts` falhou antes da correção).
- **Correção:** `partidasExibiveis` aplica `apelidoAceito` na leitura (commit `dc4c936`). Nada é apagado do navegador.

### Verificado sem achado
- Código novo desde `fa5a79b` (durações, modos, rankings, limpeza): sem `innerHTML`, `eval`, URL externa ou `subprocess` novos. As preferências e o placar v2 validam o JSON lido; a duração só aceita dígitos e passa por `criarDuracao`.
- Downloads da demo: sem mudança desde a passada 1 (tamanho e SHA-256 fixos).

## Conferência das correções (sobre `dc4c936`)

**Nenhum achado aberto.**
- **Tokens especiais:** o vocabulário do Qwen3 só tem seis tags especiais fora do formato `<|…|>`: `<think>`, `</think>`, `<tool_call>`, `</tool_call>`, `<tool_response>` e `</tool_response>`. As seis estão na lista.
- **Texto livre do visitante:** só a pergunta e o apelido, e os dois passam pelos filtros.
- `bash scripts/verificar.sh` passou.

## Limites
- Não houve ataque real ponta a ponta ao Zé, só a tokenização. Não houve leitor de tela nem teste no notebook do estande.
- As notas continuam LOW pelo mesmo motivo da passada 1: o impacto é reputacional ou local, num quiosque offline.
