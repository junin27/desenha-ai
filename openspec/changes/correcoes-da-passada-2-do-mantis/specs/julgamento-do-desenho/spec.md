## ADDED Requirements

### Requirement: Fala do Zé na partida passa pela lista de bloqueio

A charada e a narração do veredito geradas pelo Zé SHALL passar pela mesma lista de bloqueio do Pergunte ao Zé. Texto bloqueado SHALL ser trocado pelo texto de reserva. A fala ao vivo da partida SHALL parar de aparecer assim que o que já chegou for bloqueado (8º ciclo do Mantis, dcf346ee).

#### Scenario: Narração com palavrão vira reserva
- **WHEN** o Zé narra o veredito com "que porra de desenho bonito"
- **THEN** a narração mostrada e lida em voz é a da reserva

#### Scenario: Charada com palavrão vira reserva
- **WHEN** o Zé gera uma charada com palavra da lista de bloqueio
- **THEN** a charada mostrada é a da reserva

#### Scenario: Fala ao vivo bloqueada some
- **WHEN** a fala ao vivo da charada ou da narração passa a ter palavra da lista de bloqueio
- **THEN** a fala ao vivo deixa de aparecer até o fim daquela fala

### Requirement: Fala ao vivo conferida aos saltos
A fala ao vivo SHALL rodar a lista de bloqueio a cada trecho novo de pelo menos 8 caracteres, dobrando até 100, e SHALL mostrar só texto já conferido; a conferência completa no fim continua (13º ciclo do Mantis, bfb4153b).

#### Scenario: Resposta longa
- **WHEN** o Zé transmite 300 tokens sem palavrão
- **THEN** a lista roda poucas vezes e a fala aparece inteira

#### Scenario: Palavrão no meio
- **WHEN** um palavrão chega entre duas conferências
- **THEN** ele nunca aparece na tela

### Requirement: Charada de reserva também passa pela lista
A charada de reserva lida do arquivo SHALL passar pela lista de bloqueio e pela conferência de vazamento, como a do Zé. Toda categoria SHALL ter charada de reserva (14º ciclo do Mantis, a8e358e8, d39a88e6).

#### Scenario: Categoria cavalo
- **WHEN** o Zé falha na charada da categoria cavalo
- **THEN** a tela mostra uma charada de reserva, e não o nome da categoria

#### Scenario: Todas as categorias
- **WHEN** os testes conferem o arquivo de charadas de reserva
- **THEN** cada categoria tem ao menos uma charada que não vaza e não é bloqueada

#### Scenario: Toda charada de reserva com o dicionário
- **WHEN** o teste do build confere cada charada de reserva com o dicionário do jogo
- **THEN** nenhuma tem palavra fora do dicionário, vaza ou é bloqueada (rodada 10 do re-ataque)
