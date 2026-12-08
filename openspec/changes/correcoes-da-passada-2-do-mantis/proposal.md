## Why

A passada 2 do Mantis (07/12/2026, commit `7e6b582`) confirmou que A1, A2 e A3 da passada 1 continuam corrigidos e achou dois resíduos, validados:

- **B1:** o Qwen3 tem outros tokens especiais além de `<|…|>` e `<think>`: `<tool_call>`, `</tool_call>`, `<tool_response>` e `</tool_response>`. No `llama-server` local (b12651, `zedorabisco-1.7b.gguf`), `/tokenize` com `parse_special` (o padrão do `/completion`) transforma cada um num token só (151657 e 151665). A pergunta do visitante ainda injeta esses tokens no prompt.
- **B2:** a lista de bloqueio só é conferida quando o apelido é digitado. Apelidos já gravados no navegador (placar v1 migrado, ou partidas anteriores à change `correcoes-da-revisao-de-codigo`) aparecem no placar público sem passar por ela.

## What Changes

- A pergunta perde também `<tool_call>`, `</tool_call>`, `<tool_response>` e `</tool_response>`, em Python e TypeScript, com casos no contrato `contratos/conversa.json`.
- O placar, ao ler o que está gravado, descarta partidas cujo nome não passa pela regra do apelido (limpeza e lista de bloqueio).

## Não entra

- Outros modelos ou outra lista de tokens: só o vocabulário do Qwen3 usado no evento.
- Apagar o que está gravado no navegador: a partida descartada só não aparece.

## Impact

- `ml/src/desenha_ml/conversa.py`, `app/src/domain/ze/conversa.ts`, `contratos/conversa.json`.
- `app/src/infrastructure/placar-local-storage.ts` (ou a leitura do placar na aplicação).
- Specs `pergunte-ao-ze` e `pontuacao-e-placar`.
