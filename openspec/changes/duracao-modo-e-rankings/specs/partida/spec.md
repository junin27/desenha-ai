# Spec Delta

## MODIFIED Requirements

### Requirement: Tempo do desenho e vitória antecipada
A etapa `desenhando` SHALL durar no máximo a duração escolhida (spec `duracao-da-rodada`), contada do primeiro traço; com "Ilimitado", não há máximo.

A rodada SHALL ir para `julgando` imediatamente quando a regra de vitória antecipada da spec `julgamento-do-desenho` for satisfeita. O jogador SHALL poder encerrar antes com o botão "Pronto".

Uma rodada com duração limitada e sem nenhum traço até essa duração depois do início da etapa SHALL ser julgada como `ERROU`.

#### Scenario: Vitória antecipada
- **WHEN** a duração é 20 s e aos 6 s o ensemble dá 85% para a categoria pedida
- **THEN** a rodada vai para `julgando` com 6 s gastos

#### Scenario: Tempo esgotado
- **WHEN** a duração é 30 s e chegam os 30 s sem vitória antecipada
- **THEN** a rodada vai para `julgando` com 30 s gastos e o último palpite das redes

#### Scenario: Espera sem traço
- **WHEN** a duração é 10 s e ninguém desenha por 10 s
- **THEN** a rodada é julgada como `ERROU`

### Requirement: Veredito e pontos pela regra
Em `julgando`, o veredito e os pontos da rodada SHALL vir das regras das specs `julgamento-do-desenho` e `pontuacao-e-placar`, aplicadas ao último palpite do ensemble e aos segundos gastos.

A narração SHALL ser pedida ao narrador com a entrada VEREDITO da spec `conversa-com-o-ze`. Se o narrador falhar, ou se o veredito da fala do Zé discordar da regra, a narração SHALL ser uma narração-modelo coerente com a regra, e a discordância SHALL ser registrada.

#### Scenario: Zé discorda da regra
- **WHEN** a regra dá QUASE e o Zé responde VEREDITO: ACERTOU
- **THEN** a rodada vale os pontos de QUASE, mostra uma narração-modelo de QUASE e registra a discordância

#### Scenario: Pontos de um acerto rápido
- **WHEN** o veredito é ACERTOU com 6 s gastos
- **THEN** a rodada vale 135 pontos

### Requirement: Fim da partida e placar
Ao fim da 3ª rodada, a partida SHALL somar os pontos e gravar no placar:
- o nome;
- o total;
- o horário de término;
- o modo da partida.

O modo SHALL ser "Mão" só se as 3 rodadas terminaram no modo Mão; caso contrário, SHALL ser "Mouse".

#### Scenario: Partida gravada
- **WHEN** as rodadas valem 135, 30 e 0 e foram desenhadas com o mouse
- **THEN** o placar recebe uma partida de 165 pontos, modo "Mouse", com o nome do jogador

#### Scenario: Câmera caiu no meio da partida
- **WHEN** a partida começou no modo Mão e, na 2ª rodada, a câmera falhou e o jogo voltou para o mouse
- **THEN** a partida é gravada com modo "Mouse"
