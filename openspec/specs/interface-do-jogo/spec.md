# interface-do-jogo Specification

## Purpose

Apresentar o jogo no estande de forma legível e direta para o público, com captura de desenho por mouse, toque ou caneta, funcionando inteiramente offline.

## Requirements

### Requirement: Começar partida espera o Zé responder
Enquanto o "Pergunte ao Zé" estiver respondendo, o botão "Começar partida" SHALL ficar desabilitado, e a frase ligada ao botão SHALL dizer "Espere o Zé terminar de responder.". Quando a resposta terminar, com o Zé ou com a reserva, o botão SHALL voltar a seguir as outras regras de habilitação (apelido e duração).

#### Scenario: Zé respondendo
- **WHEN** o apelido é válido e o Zé ainda responde a uma pergunta
- **THEN** "Começar partida" está desabilitado e a frase diz "Espere o Zé terminar de responder."

#### Scenario: Zé terminou
- **WHEN** a resposta do Zé termina e o apelido é válido
- **THEN** "Começar partida" volta a ficar habilitado e a frase some
