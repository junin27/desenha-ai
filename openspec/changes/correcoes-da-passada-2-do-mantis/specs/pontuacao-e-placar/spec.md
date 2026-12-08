## ADDED Requirements

### Requirement: Placar sem apelido bloqueado gravado
Ao ler as partidas gravadas no navegador, o placar SHALL deixar de fora as partidas cujo nome não passa pela regra do "Apelido sem palavra ofensiva" (limpeza do "Nome no placar" e lista de bloqueio). O que está gravado SHALL ficar como estava.

#### Scenario: Apelido ofensivo gravado antes da regra
- **WHEN** o navegador tem gravada uma partida de "Merda Voadora" e outra de "Ana"
- **THEN** o placar mostra só a partida de "Ana"

#### Scenario: Apelido válido gravado
- **WHEN** o navegador tem gravada uma partida de "Cuscuz"
- **THEN** o placar mostra a partida de "Cuscuz"
