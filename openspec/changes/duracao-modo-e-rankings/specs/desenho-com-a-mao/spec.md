# Spec Delta

## MODIFIED Requirements

### Requirement: Modo de desenho
O jogo SHALL ter dois modos de desenho:
- "Mouse": mouse, toque e caneta;
- "Mão": webcam.

O modo SHALL ser escolhido por um seletor que aparece só na tela do apelido. A tela de desenho SHALL NOT mostrar o seletor, e o modo SHALL ficar fixo do início ao fim da partida.

O modo escolhido SHALL ficar salvo no navegador do estande e valer nas partidas seguintes. Sem escolha salva, o modo inicial SHALL ser "Mouse".

#### Scenario: Escolha antes da partida
- **WHEN** o visitante escolhe "Mão" na tela do apelido e começa a partida
- **THEN** a tela de desenho abre no modo Mão

#### Scenario: Sem seletor durante a rodada
- **WHEN** a tela de desenho está aberta
- **THEN** não há botão "Mouse" nem "Mão" nela

#### Scenario: Escolha lembrada
- **WHEN** o modo Mão foi escolhido e a página é recarregada
- **THEN** o seletor da tela do apelido mostra "Mão"

## REMOVED Requirements

### Requirement: Troca de modo durante o desenho
**Reason**: trocar de modo no meio da rodada deixaria uma partida começar no mouse e entrar no ranking da mão. Com dois rankings, o modo tem de ser fixo na partida.
**Migration**: escolha o modo na tela do apelido, antes de "Começar partida".
