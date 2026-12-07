# desenho-com-a-mao Specification

## Purpose

Permitir que o visitante desenhe com a mão no ar, pela webcam, reconhecendo três gestos (lápis, borracha e limpar), com troca livre entre os modos Mouse e Mão e sem depender de internet.

## Requirements

### Requirement: Câmera fecha mesmo durante a abertura
Se o jogo desligar a câmera enquanto o pedido de câmera ainda não terminou, a câmera SHALL ser fechada assim que o pedido terminar, e o rastreamento da mão SHALL NOT começar.

#### Scenario: Desligar enquanto a câmera abre
- **WHEN** o modo Mão pede a câmera e o jogo desliga a câmera antes de o pedido terminar
- **THEN** quando a câmera abre, ela é fechada na hora, e nenhum quadro é lido
