# Spec Delta

## MODIFIED Requirements

### Requirement: Pódio das 5 melhores
A tela de placar SHALL mostrar dois pódios, um para cada ranking ("Mouse" e "Mão"). Cada pódio SHALL ter as até 5 primeiras partidas daquele modo na ordem oficial (spec `pontuacao-e-placar`), com:
- a posição;
- o apelido;
- os pontos.

O 1º lugar SHALL ficar no degrau mais alto, ao centro. Com menos de 5 partidas no modo, o pódio SHALL mostrar só os degraus existentes.

#### Scenario: Pódio com 3 partidas
- **WHEN** o ranking do mouse tem 3 partidas
- **THEN** o pódio "Mouse" mostra 3 degraus, com a 1ª colocada no mais alto

#### Scenario: Um pódio por modo
- **WHEN** Ana é a 1ª com a mão e Bia é a 1ª com o mouse
- **THEN** Ana está no degrau mais alto do pódio "Mão" e Bia no do pódio "Mouse"

### Requirement: Pesquisa por apelido
O campo de pesquisa SHALL filtrar as listas dos dois rankings ao mesmo tempo, mostrando as partidas cujo apelido contém o texto digitado, sem diferenciar maiúsculas, minúsculas nem acentos. Um ranking sem resultado SHALL mostrar "Ninguém com "<texto>" neste modo.".

#### Scenario: Sem acento
- **WHEN** o ranking da mão tem "Peão Veloz" e o visitante pesquisa "peao"
- **THEN** "Peão Veloz" aparece na lista do ranking "Mão"

#### Scenario: Pesquisa sem resultado
- **WHEN** o visitante pesquisa "xyz"
- **THEN** as duas listas mostram "Ninguém com "xyz" neste modo."

### Requirement: Partida recém-jogada em destaque
Ao abrir o placar depois de uma partida, a linha dessa partida SHALL aparecer destacada, no ranking do modo da partida, e visível sem o visitante precisar rolar a tela. Se ela estiver fora das 10 primeiras do seu ranking, SHALL aparecer logo abaixo da 10ª, com a sua posição oficial naquele ranking.

#### Scenario: Dentro do top 10
- **WHEN** a partida de Juninho, com o mouse, termina em 4º lugar no ranking do mouse
- **THEN** o placar abre com a linha "4º Juninho" destacada na lista "Mouse"

#### Scenario: Fora do top 10
- **WHEN** a partida de Juninho, com a mão, termina em 12º lugar no ranking da mão
- **THEN** a lista "Mão" mostra as 10 primeiras e, abaixo delas, a linha "12º Juninho" destacada
