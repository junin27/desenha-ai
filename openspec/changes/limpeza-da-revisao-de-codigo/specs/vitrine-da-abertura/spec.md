# Spec Delta

## Purpose

O texto da vitrine não pode afirmar uma duração fixa que a rodada já não tem (revisão de código de 04/12/2026, achado 13).

## ADDED Requirements

### Requirement: Texto do capítulo do jogo com a duração padrão
O texto do capítulo que apresenta o jogo SHALL usar a duração padrão da rodada (`DURACAO_PADRAO_S`) e SHALL dizer que o visitante pode escolher outra: "Você desenha a resposta em 20 segundos, ou no tempo que escolher." quando a duração padrão for 20 s.

#### Scenario: Duração padrão de 20 s
- **WHEN** a vitrine mostra o capítulo do jogo com `DURACAO_PADRAO_S` igual a 20
- **THEN** o texto contém "Você desenha a resposta em 20 segundos, ou no tempo que escolher."
