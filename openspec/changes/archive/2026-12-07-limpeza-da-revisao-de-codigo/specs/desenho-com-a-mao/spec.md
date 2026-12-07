# Spec Delta

## Purpose

Não deixar a câmera ligada quando o jogo sai do modo Mão enquanto ela ainda abre (revisão de código de 04/12/2026, achado 6).

## ADDED Requirements

### Requirement: Câmera fecha mesmo durante a abertura
Se o jogo desligar a câmera enquanto o pedido de câmera ainda não terminou, a câmera SHALL ser fechada assim que o pedido terminar, e o rastreamento da mão SHALL NOT começar.

#### Scenario: Desligar enquanto a câmera abre
- **WHEN** o modo Mão pede a câmera e o jogo desliga a câmera antes de o pedido terminar
- **THEN** quando a câmera abre, ela é fechada na hora, e nenhum quadro é lido
