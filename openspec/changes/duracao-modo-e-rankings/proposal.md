## Why

A rodada tem 20 s fixos, o que é pouco para quem desenha com a mão na webcam ou para crianças, e muito para quem quer um desafio. Além disso, o placar mistura partidas de mouse e de mão, que não são comparáveis: desenhar no ar é bem mais difícil. E trocar de modo no meio da rodada permite começar no mouse e "fingir" uma partida de mão.

## What Changes

- **Duração da rodada:** a tela do apelido ganha a escolha da duração:
  - atalhos 10 s, 20 s, 30 s, 60 s e "Ilimitado";
  - um campo livre de 5 a 300 s;
  - padrão de 20 s, e a última escolha fica salva no navegador do estande.
- **Rodada ilimitada:** não tem tempo esgotado. Ela termina pelo "Pronto!" ou pela vitória antecipada, e o relógio mostra o tempo decorrido.
- **BREAKING (regra de pontos):** o bônus de velocidade passa a contar pelos segundos gastos, contados do primeiro traço: `⌊50 × (20 − gastos) ÷ 20⌋`, com os gastos limitados a [0, 20]. A mesma regra vale para qualquer duração, então escolher mais tempo não dá vantagem no ranking. Com 20 s o resultado é idêntico ao de hoje. Python, TypeScript e `contratos/regras.json` mudam juntos.
- **BREAKING (modo de desenho):** o seletor Mouse/Mão sai da tela de desenho e fica só na tela do apelido. A troca durante a rodada deixa de existir.
- **Modo gravado:** cada partida no placar guarda o modo. A partida só conta como "Mão" se todas as rodadas foram desenhadas com a mão; se a câmera cair e o jogo voltar para o mouse, ela conta como "Mouse".
- **Dois rankings:** a tela do placar mostra dois rankings lado a lado, "Mouse" e "Mão", cada um com o seu pódio Top 5 e a sua lista de 10 posições; no celular ficam um embaixo do outro. A pesquisa e a ordenação ficam acima dos dois. As partidas já gravadas, que não têm modo, contam como "Mão" (decisão do usuário em 04/12/2026).

**Disciplinas:** é sobretudo interface e regra de jogo. Contribui para **Redes Neurais** porque separa a avaliação do reconhecimento por fonte do traço: o traço do mouse e o traço da mão chegam diferentes às mesmas CNN/LSTM.

## Capabilities

### New Capabilities
- `duracao-da-rodada`: a escolha, a validação, a memória e o efeito da duração da rodada (inclusive "Ilimitado").

### Modified Capabilities
- `pontuacao-e-placar`: o bônus muda de segundos restantes para segundos gastos; a ordem passa a valer dentro de cada ranking por modo.
- `partida`: o tempo do desenho usa a duração escolhida; a partida gravada leva o modo.
- `desenho-com-a-mao`: o seletor fica só na tela do apelido; o requisito "Troca de modo durante o desenho" é removido.
- `placar-local`: o formato gravado leva o modo; as partidas antigas sem modo são lidas como "Mão".
- `interface-do-jogo`: a tela do placar mostra os dois rankings.
- `placar-com-busca`: um pódio por modo; a pesquisa filtra os dois rankings; o destaque fica no ranking do modo da partida.

## Fora do escopo

- Ranking separado por duração: a regra de bônus já iguala as durações.
- Duração diferente por rodada dentro da mesma partida.
- Mudar o número de rodadas (continua 3).
- Trocar de modo no meio da partida, por qualquer caminho.
- Ranking online ou compartilhado entre máquinas.
- Mudanças no treino das redes ou no Zé. O Zé continua recebendo os segundos como hoje, só para narrar.

## Impact

- **Domínio:**
  - `domain/rodada/pontuacao.ts`: `pontosDaRodada(veredito, segundosGastos)`;
  - `PartidaNoPlacar` ganha `modo`;
  - `listagem-do-placar.ts`: filtro por modo.
- **Python:**
  - `ml/src/desenha_ml/pontuacao.py`;
  - `contratos_regras.py`, que regenera `contratos/regras.json`.
- **Aplicação:**
  - `application/cronometro.ts` e `partida.ts`: duração como parâmetro, com o caso ilimitado;
  - `estado-da-partida.ts`.
- **Infraestrutura:**
  - `placar-local-storage.ts`: a chave nova `placar:v2` migra a v1 como "Mão";
  - `preferencias-local-storage.ts`: a duração.
- **Apresentação:**
  - `tela-inicio.ts`: o novo seletor de duração;
  - `tela-desenho.ts`: sem `SeletorDeModo`, relógio crescente no ilimitado;
  - `tela-placar.ts`: dois rankings;
  - CSS das faixas de layout, mantendo 24 px e sem rolagem em 1366×768 e 1920×1080.
- **Dependência de arquivamento:** as capabilities `partida`, `placar-local`, `interface-do-jogo`, `desenho-com-a-mao` e `placar-com-busca` ainda vivem nas changes `jogo-web`, `desenho-com-a-mao` e `visual-tinta-cinetica`, não arquivadas. Esta change só pode ser arquivada depois delas.
