# Spec Delta

## MODIFIED Requirements

### Requirement: Persistência no navegador
Cada partida terminada SHALL ser gravada no `localStorage` do jogo com o seu modo, e os dois rankings exibidos SHALL ser lidos de lá, ordenados pela spec `pontuacao-e-placar`.

Partidas do formato anterior, sem modo, SHALL ser lidas como modo "Mão".

Dados corrompidos ou de formato desconhecido SHALL ser ignorados, começando um placar vazio, sem travar o jogo.

#### Scenario: Recarregar a página
- **WHEN** há 3 partidas de mouse e 2 de mão gravadas e a página é recarregada
- **THEN** o ranking do mouse mostra as mesmas 3 e o da mão as mesmas 2

#### Scenario: Placar do formato anterior
- **WHEN** o navegador tem 4 partidas gravadas no formato anterior, sem modo
- **THEN** as 4 aparecem no ranking da mão e o ranking do mouse começa vazio

#### Scenario: Dados corrompidos
- **WHEN** o valor guardado não é um JSON válido
- **THEN** os dois rankings começam vazios e o jogo continua
