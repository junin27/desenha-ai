# Spec Delta

## ADDED Requirements

### Requirement: Campos com nome acessível
Os campos do apelido, da pergunta ao Zé e da busca do placar SHALL ter nome acessível ligado ao texto que os descreve (WCAG 4.1.2 e 3.3.2); o texto de exemplo não SHALL ser o único rótulo.

#### Scenario: Campo do apelido
- **WHEN** um leitor de tela chega ao campo do apelido
- **THEN** o nome acessível do campo é "Qual é o seu apelido?"

#### Scenario: Campos da conversa e do placar
- **WHEN** um leitor de tela chega ao campo da pergunta ao Zé ou à busca do placar
- **THEN** cada campo tem nome acessível não vazio

### Requirement: Anúncios para leitor de tela
Os palpites das redes e o resultado da rodada SHALL ficar em regiões vivas, e o cronômetro SHALL ter `role="timer"`, para quem não vê a tela saber o que acontece (WCAG 4.1.3).

#### Scenario: Palpites ao vivo
- **WHEN** a tela de desenho está visível
- **THEN** a lista de palpites tem `aria-live="polite"`

#### Scenario: Resultado da rodada
- **WHEN** a tela do veredito mostra o resultado
- **THEN** o resultado está numa região com `role="status"`

### Requirement: Começar partida explica o que falta
Enquanto o apelido estiver vazio, a tela do apelido SHALL mostrar, junto do botão "Começar partida", uma frase dizendo que é preciso escolher um apelido (Nielsen 1 e 5).

#### Scenario: Apelido vazio
- **WHEN** a tela do apelido está aberta e o campo está vazio
- **THEN** aparece "Escolha um apelido para começar" e o botão está ligado a essa frase por `aria-describedby`

#### Scenario: Apelido preenchido
- **WHEN** o visitante escolhe um apelido
- **THEN** a frase some

### Requirement: Charadas de reserva acentuadas
Toda charada de reserva do jogo SHALL estar escrita com acentuação correta: nenhuma palavra da lista de conferência (ex.: "nao", "mae", "peao", "cabeca", "voce") pode aparecer sem acento.

#### Scenario: Arquivo de reserva conferido
- **WHEN** os testes leem `app/public/modelos/charadas_reserva.json`
- **THEN** nenhuma charada contém palavra da lista de conferência sem acento
