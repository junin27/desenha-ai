# Spec Delta

## ADDED Requirements

### Requirement: Dois rankings na tela do placar
A tela do placar SHALL mostrar dois rankings com título:
- "Mouse";
- "Mão".

Cada ranking SHALL ter o seu pódio e a sua lista (spec `placar-com-busca`). A pesquisa e a ordenação ficam acima dos dois e valem para ambos. Um ranking sem partidas SHALL mostrar "Ninguém jogou neste modo ainda".

#### Scenario: Ranking vazio
- **WHEN** não há nenhuma partida de mão
- **THEN** o ranking "Mão" mostra "Ninguém jogou neste modo ainda"

#### Scenario: Partida destacada no seu ranking
- **WHEN** a partida que acabou foi de mouse e ficou em 2º lugar
- **THEN** a linha destacada está no ranking "Mouse", na 2ª posição

### Requirement: Rankings lado a lado ou empilhados
Em telas com mais de 900 px de largura, os dois rankings SHALL ficar lado a lado. Em telas mais estreitas, SHALL ficar empilhados, com o ranking do modo da partida que acabou em primeiro. O texto SHALL ter ao menos 24 px, e a tela SHALL NOT rolar em 1366×768 nem em 1920×1080.

#### Scenario: Lado a lado no notebook
- **WHEN** a tela do placar abre em 1366×768
- **THEN** os rankings "Mouse" e "Mão" aparecem lado a lado, sem rolagem

#### Scenario: Celular
- **WHEN** a partida terminou no modo Mão e a tela do placar abre em 390×844
- **THEN** o ranking "Mão" aparece acima do ranking "Mouse"
