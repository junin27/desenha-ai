## ADDED Requirements

### Requirement: Placar sem apelido bloqueado gravado
Ao ler as partidas gravadas no navegador, o placar SHALL deixar de fora as partidas cujo nome não passa pela regra do "Apelido sem palavra ofensiva" (limpeza do "Nome no placar" e lista de bloqueio). O que está gravado SHALL ficar como estava.

#### Scenario: Apelido ofensivo gravado antes da regra
- **WHEN** o navegador tem gravada uma partida de "Merda Voadora" e outra de "Ana"
- **THEN** o placar mostra só a partida de "Ana"

#### Scenario: Apelido válido gravado
- **WHEN** o navegador tem gravada uma partida de "Cuscuz"
- **THEN** o placar mostra a partida de "Cuscuz"

### Requirement: Apelido com caractere visível
Um apelido que, depois da limpeza do "Nome no placar", só tenha espaços e preenchedores invisíveis que não são da categoria Cf (U+115F, U+1160, U+2800, U+3164, U+FFA0) SHALL ser recusado com o erro `nome_invalido`, porque apareceria em branco no placar. Essa regra é só do app, como a lista de bloqueio.

#### Scenario: Apelido só de preenchedores
- **WHEN** o visitante tenta começar com um apelido feito de três U+3164
- **THEN** a partida continua na tela do apelido com o erro `nome_invalido`

#### Scenario: Apelido comum
- **WHEN** o visitante começa com o apelido "Ana" ou "123"
- **THEN** a partida começa normalmente
