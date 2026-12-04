# Spec Delta

## Purpose

Tirar do placar público os apelidos ofensivos e os caracteres invisíveis (revisão de código de 04/12/2026, achado 2).

## MODIFIED Requirements

### Requirement: Nome no placar
O nome do jogador SHALL perder os caracteres invisíveis da categoria Unicode `Cf` (por exemplo U+200B, U+200D, U+202E e U+FEFF), ter os espaços das pontas removidos e os espaços repetidos reduzidos a um. Depois disso, ele SHALL ter de 1 a 16 caracteres; caso contrário, o resultado SHALL ser o erro `nome_invalido`.

#### Scenario: Nome limpo
- **WHEN** o nome digitado é "  Zé   da  Roça "
- **THEN** o nome no placar é "Zé da Roça"

#### Scenario: Nome vazio ou longo demais
- **WHEN** o nome tem só espaços, ou 17 caracteres ou mais depois da limpeza
- **THEN** o resultado é o erro `nome_invalido`

#### Scenario: Caracteres invisíveis removidos
- **WHEN** o nome digitado é "A\u200Bna\u202E"
- **THEN** o nome no placar é "Ana"

#### Scenario: Só caracteres invisíveis
- **WHEN** o nome digitado tem só U+200B e U+FEFF
- **THEN** o resultado é o erro `nome_invalido`

## ADDED Requirements

### Requirement: Apelido sem palavra ofensiva
Um apelido que, depois da limpeza do "Nome no placar", contenha palavra da lista de bloqueio do Pergunte ao Zé, comparada sem acentos e sem diferença entre maiúsculas e minúsculas, SHALL ser recusado com o erro `nome_bloqueado`. A partida SHALL não começar, e a tela do apelido SHALL mostrar "Esse apelido não vale, sô! Escolha outro.". A lista só existe no app, então esta regra não entra no contrato `contratos/regras.json`.

#### Scenario: Apelido ofensivo
- **WHEN** o visitante tenta começar com o apelido "Merda Voadora"
- **THEN** a partida continua na tela do apelido com o erro `nome_bloqueado` e a mensagem "Esse apelido não vale, sô! Escolha outro."

#### Scenario: Palavra inocente parecida
- **WHEN** o visitante começa com o apelido "Cuscuz"
- **THEN** a partida começa normalmente
