# vitrine-da-abertura Specification

## Purpose

Contar, na primeira tela do jogo, como o "Desenha Aí, Sô!" funciona por dentro — redes neurais, SLM, destilação, QLoRA, quantização e engenharia — numa história em capítulos com as redes reais rodando, e levar o visitante à tela de apelido.

## Requirements

### Requirement: Texto do capítulo do jogo com a duração padrão
O texto do capítulo que apresenta o jogo SHALL usar a duração padrão da rodada (`DURACAO_PADRAO_S`) e SHALL dizer que o visitante pode escolher outra: "Você desenha a resposta em 20 segundos, ou no tempo que escolher." quando a duração padrão for 20 s.

#### Scenario: Duração padrão de 20 s
- **WHEN** a vitrine mostra o capítulo do jogo com `DURACAO_PADRAO_S` igual a 20
- **THEN** o texto contém "Você desenha a resposta em 20 segundos, ou no tempo que escolher."

### Requirement: Tela de apelido no lugar final durante o portal
Durante o portal que leva da vitrine à tela de apelido, a tela de apelido SHALL ocupar o mesmo lugar e o mesmo tamanho em que fica depois do portal. O fim do portal SHALL NOT mover nem redimensionar nenhum elemento dela.

#### Scenario: Fim do portal sem pulo
- **WHEN** o visitante aperta "Jogar" na abertura e o portal termina
- **THEN** o campo de apelido está na mesma posição e no mesmo tamanho do último quadro do portal
