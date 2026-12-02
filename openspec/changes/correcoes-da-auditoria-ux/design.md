# Design

## Contexto
Achados e medidas em `docs/auditoria-ux/README.md`. Ponto de volta: etiqueta `antes-das-correcoes-de-ux`.

## Decisões

**D1. Um commit antes e outro depois de cada correção** (pedido do usuário): primeiro o teste que falha (`test`), depois a correção (`fix`/`feat`), cada um enviado com a verificação verde. Reverter um achado é reverter o commit dele.

**D2. aria-hidden por cena visível (03).** `criarCena` deixa de marcar `aria-hidden` fixo; a vitrine marca, a cada quadro, `aria-hidden="true"` só nas cenas fora do capítulo em que o tempo da história está.

**D3. Nomes acessíveis (04)** por `aria-labelledby` para o título visível do cartão quando ele existe (apelido); `aria-label` com o texto do que se pede quando não há título ligado (conversa, placar).

**D4. Regiões vivas (05).** Lista de palpites com `aria-live="polite"`; cronômetro com `role="timer"` (que não anuncia cada segundo); resultado do veredito num `role="status"`.

**D5. Charadas (01).** Correção do JSON do jogo com substituição das palavras sem ambiguidade (`nao`→`não`, `cabeca`→`cabeça`…) e revisão humana dos casos ambíguos ("e" que é "é"). O teste usa uma lista de palavras que nunca aparecem sem acento em português correto. O dataset de treino fica como está.

**D6. Capítulos na faixa estreita (02).** Abaixo de 900 px, cada cena de capítulo vira uma coluna: cartão no topo com largura total, ilustração embaixo, reduzida para caber; a cena rola na vertical e deixa espaço embaixo para a navegação fixa. Portais e zoom continuam; só o layout muda.

**D7. Abertura no tablet (08).** Na faixa estreita com altura ≥ 900 px, o Zé cresce e os blocos da coluna ganham mais espaço entre si, para ocupar a altura.
