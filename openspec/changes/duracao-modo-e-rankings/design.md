## Context

Hoje a duração da rodada é a constante `SEGUNDOS_DA_RODADA = 20`:
- está em `domain/rodada/pontuacao.ts` e em `ml/src/desenha_ml/pontuacao.py`;
- é usada pelo cronômetro (`application/cronometro.ts`), pelo estado da partida e pela regra de bônus.

O modo de desenho (`ModoDeDesenhoAtual`) é um estado observável compartilhado entre a tela do apelido e a de desenho. As duas mostram um `SeletorDeModo`.

O placar (`PlacarLocalStorage`, chave `desenha-ai-so:placar:v1`) guarda `{ nome, pontos, terminadaEmMs }`. A tela do placar lista só o top 10 geral.

## Goals / Non-Goals

**Goals**
- Duração escolhida na tela do apelido, de 5 a 300 s ou ilimitada, valendo para a partida inteira.
- Bônus que não premia quem escolhe mais tempo.
- Modo fixo do início ao fim da partida.
- Rankings separados por modo.
- Manter as regras de layout: texto ≥ 24 px e sem rolagem em 1366×768 e 1920×1080.

**Non-Goals**
- Ranking por duração.
- Duração por rodada.
- Mexer nas redes e no Zé.

## Decisions

### D1. Duração como valor do domínio
`DuracaoDaRodada = { tipo: "limitada"; segundos: number } | { tipo: "ilimitada" }` mora em `domain/rodada/duracao.ts`, com:
- `criarDuracao(segundos)`, que devolve `Resultado` com o erro `duracao_invalida` e o valor recebido;
- as constantes `DURACAO_PADRAO_S = 20`, `DURACAO_MINIMA_S = 5`, `DURACAO_MAXIMA_S = 300` e `ATALHOS_DE_DURACAO = [10, 20, 30, 60]`.

O cronômetro recebe a duração como parâmetro, em vez de ler a constante. "Ilimitada" é um caso explícito, sem `Infinity`, que quebraria a serialização e o `Math.floor`.

**Descartadas:**
- `number | null`: o caso ilimitado ficaria implícito, e cada `if (null)` espalhado viraria bug.
- `Infinity`: `JSON.stringify(Infinity)` dá `null`.

### D2. Bônus pelos segundos gastos, com referência fixa de 20 s
`pontosDaRodada(veredito, segundosGastos)` aplica `⌊50 × (20 − gastos) ÷ 20⌋`, com os gastos limitados a [0, 20].
- A referência de 20 s vira a constante `SEGUNDOS_DE_REFERENCIA_DO_BONUS`, separada da duração.
- Com duração de 20 s, os pontos são idênticos aos de hoje, porque gastos = 20 − restantes.
- Em Python, `pontos_da_rodada(veredito, segundos_gastos)` segue a mesma regra.
- `contratos/regras.json` é regenerado com o campo `segundos_gastos` no lugar de `segundos_restantes`.

**Descartadas:**
- **Fração do tempo escolhido:** quem escolhe 300 s ganha bônus alto sem esforço, e o ilimitado não tem fração.
- **Sem bônus fora de 20 s:** pune quem escolhe 10 s, que é o desafio maior.
- **Manter a assinatura antiga e converter no chamador:** o nome `segundos_restantes` passaria a mentir.

### D3. A rodada ilimitada termina por "Pronto!" ou vitória antecipada
`esperaEsgotada` e o tempo esgotado devolvem sempre `false` na duração ilimitada, e o relógio em anel mostra os segundos decorridos.
- A barra do anel fica cheia e parada, porque não há fração do tempo.
- O Zé continua recebendo os segundos para narrar. No ilimitado, ele recebe os gastos, e o texto do prompt não muda.

**Descartada:** um teto oculto, por exemplo 10 min. Seria um limite que a pessoa não escolheu. Se o estande precisar destravar uma partida esquecida, o "Pronto!" resolve.

### D4. Seletor de modo só na tela do apelido
`TelaDesenho` deixa de criar `SeletorDeModo`, mas continua ouvindo `ModoDeDesenhoAtual`.
- Ouvir o modo é necessário porque o fallback "Câmera indisponível" ainda muda o modo para Mouse no meio da rodada.
- O fallback não foi removido: travar a partida sem câmera seria pior.

### D5. Modo da partida = "Mão" só se todas as rodadas foram com a mão
`Partida` registra o modo vigente ao fim de cada rodada e grava "Mão" só se as 3 rodadas foram "mao".
- Assim, quem perdeu a câmera e terminou no mouse não entra no ranking mais difícil com ajuda do mouse.
- A porta `RepositorioDePlacar` passa a receber `PartidaNoPlacar` com `modo: ModoDeDesenho`.
- `ModoDeDesenho` sobe de `presentation/mao` para `domain/rodada`, porque agora é dado do domínio, e a apresentação passa a importá-lo de lá.

### D6. Placar v2 com migração da v1
A nova chave é `desenha-ai-so:placar:v2`.
- Na primeira leitura sem v2, a v1 válida é convertida para v2 com `modo: "mao"`, por decisão do usuário em 04/12/2026, e gravada.
- A v1 não é apagada, para ser possível voltar a versão do jogo sem perder dados.
- Zerar o placar (Ctrl+Shift+Z) apaga as duas chaves; senão a v1 voltaria a ser migrada na próxima leitura.

**Descartada:** manter a v1 e só acrescentar `modo` opcional. O formato ficaria ambíguo para sempre, e cada leitura teria de lembrar do padrão.

### D7. Duração lembrada junto das preferências
A duração vai em `preferencias-local-storage.ts`, como o modo: `"20"`, `"45"` ou `"ilimitada"`. Valor inválido vira 20 s, e o adaptador tem teste próprio.

### D8. Interface
**Tela do apelido:**
- a linha "Duração:" fica abaixo de "Desenhar com:";
- os atalhos são chips de 44 px de alvo, como os de sugestão de apelido;
- o campo numérico (`inputmode="numeric"`) fica com `aria-labelledby` no título da linha;
- o erro "Escolha de 5 a 300 segundos" vai no mesmo lugar do "falta apelido";
- a dica "3 rodadas · acertou rápido vale mais…" continua.

**Tela do placar:**
- `.rankings` em grid de 2 colunas acima de 900 px e de 1 coluna abaixo;
- cada coluna tem título com ícone (mouse / mão) e a sua lista;
- a linha destacada fica no ranking do modo da partida.

Rodar `foto.mjs` nas 20 resoluções da rodada 2 para as telas 15 (apelido) e 17 (placar).

### D9. Um pódio por ranking
Cada coluna da tela do placar ("Mouse" e "Mão") tem o seu pódio Top 5 e a sua lista, por decisão do usuário em 04/12/2026.
- A pesquisa e os botões de ordem ficam numa faixa só, acima das duas colunas, e valem para as duas.
- `listarPlacar` continua igual, mas recebe só as partidas do modo (`partidasDoModo`). A posição oficial passa a ser a do ranking do modo.
- Para caber sem rolar a tela em 1366×768, cada lista tem altura máxima e rola por dentro, como hoje, e o pódio fica mais baixo.

**Descartadas:**
- **Tirar o pódio:** perde o destaque visual que o público vê de longe.
- **Pódio só do modo da partida:** a tela muda conforme quem jogou por último e confunde quem só passa para ver.

## Risks / Trade-offs

- **Regra de pontos muda em duas linguagens.** Mitigação: o contrato regenerado e os testes dos dois lados. Os casos antigos com 20 s dão os mesmos números.
- **A tela do apelido ganha uma linha e pode rolar em 1280×600.** Mitigação: medir; se rolar, a dica de rodadas vai para a mesma linha do seletor nessa faixa (`layout-baixo.css`).
- **O `localStorage` tem placar v1 em produção, na máquina do estande.** Mitigação: a migração D6 tem teste com um JSON v1 real.
- **Dependência de arquivamento.** `partida`, `placar-local`, `interface-do-jogo` e `desenho-com-a-mao` só existem em changes não arquivadas (`jogo-web`, `desenho-com-a-mao`). Esta change só pode ser arquivada depois delas.

## Migration Plan

1. A primeira abertura do jogo novo migra o placar v1 para v2, com tudo como "Mão".
2. Para desfazer, é só voltar o build anterior: ele lê a v1, que ficou intacta.
