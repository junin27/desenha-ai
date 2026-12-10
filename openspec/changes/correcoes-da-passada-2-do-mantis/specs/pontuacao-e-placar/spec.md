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

### Requirement: Apelido sem marca, controle ou caractere de substituição
Um apelido feito só de marcas combinantes, seletores de variação, caracteres de controle (Cc) ou caracteres de substituição (U+FFF9 a U+FFFD), com três ou mais marcas empilhadas, ou com ligaduras largas U+FDFA a U+FDFD SHALL ser recusado com `nome_invalido` (13º ciclo do Mantis, 54fcd906).

#### Scenario: Apelido invisível
- **WHEN** o apelido é três U+034F, quatro U+FE0F, U+0085 ou U+FFFC
- **THEN** a partida continua na tela do apelido com o erro `nome_invalido`

#### Scenario: Apelido com acento
- **WHEN** o apelido é "José" ou "Ñandu"
- **THEN** a partida começa normalmente

### Requirement: Placar lido sem refazer o filtro a cada tecla
O placar SHALL filtrar as partidas gravadas uma vez por leitura do armazenamento e a busca SHALL usar esse resultado (6b811910).

#### Scenario: Busca no placar com muitas partidas
- **WHEN** há 600 partidas gravadas e o visitante digita na busca
- **THEN** cada tecla não roda a lista de bloqueio de novo

### Requirement: Apelido escolhido da lista
A tela do apelido SHALL oferecer apelidos montados de duas listas fechadas do app (um bicho ou coisa da roça e um qualificativo que concorda com ele), sem campo de texto livre. Um botão SHALL sortear outras opções, e a partida SHALL começar com o apelido escolhido. Todo apelido possível SHALL passar pela regra do "Nome no placar" e pela lista de bloqueio (13º ciclo do Mantis, D22).

#### Scenario: Visitante escolhe um apelido
- **WHEN** o visitante toca num dos apelidos oferecidos e começa a partida
- **THEN** a partida começa com esse apelido

#### Scenario: Sem texto livre
- **WHEN** a tela do apelido é mostrada
- **THEN** não há campo onde o visitante digite o apelido

#### Scenario: Todas as combinações valem
- **WHEN** os testes montam todas as combinações das duas listas
- **THEN** cada uma tem de 1 a 16 caracteres e não é bloqueada

### Requirement: Placar só com apelidos da lista
O placar SHALL mostrar só as partidas cujo nome é uma combinação das listas de apelidos. O que foi gravado antes com texto livre SHALL ficar de fora, e nada SHALL ser apagado do navegador (13º ciclo do Mantis, D22).

#### Scenario: Partida antiga com texto livre
- **WHEN** o navegador tem gravada uma partida de "Ana" e outra de um apelido da lista
- **THEN** o placar mostra só a partida do apelido da lista
