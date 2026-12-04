# Spec Delta

## MODIFIED Requirements

### Requirement: Pontos da rodada
A rodada SHALL valer:
- 100 pontos mais um bônus de tempo, quando o veredito for `ACERTOU`;
- 30 pontos, quando for `QUASE`;
- 0 pontos, quando for `ERROU`.

O bônus SHALL ser ⌊50 × (20 − segundos gastos) ÷ 20⌋, arredondado para baixo. Os segundos gastos são contados do primeiro traço e limitados ao intervalo [0, 20]. A regra SHALL ser a mesma para qualquer duração da rodada, inclusive "Ilimitado". A pontuação vem desta regra, e não da fala do Zé (decisão D-08).

#### Scenario: Acertou com 10 segundos sobrando
- **WHEN** o veredito é `ACERTOU`, a duração é 20 s e foram gastos 10,0 segundos
- **THEN** a rodada vale 125 pontos

#### Scenario: Bônus arredondado para baixo
- **WHEN** o veredito é `ACERTOU` e foram gastos 19,3 segundos
- **THEN** a rodada vale 101 pontos (⌊1,75⌋ = 1)

#### Scenario: Quase vale 30 sem bônus
- **WHEN** o veredito é `QUASE` e foram gastos 5 segundos
- **THEN** a rodada vale 30 pontos

#### Scenario: Errou vale zero
- **WHEN** o veredito é `ERROU` e foram gastos 5 segundos
- **THEN** a rodada vale 0 pontos

#### Scenario: Tempo restante negativo
- **WHEN** o veredito é `ACERTOU`, a duração é 60 s e foram gastos 45 segundos (passou dos 20 s de referência)
- **THEN** a rodada vale 100 pontos

#### Scenario: Tempo restante acima do limite
- **WHEN** o veredito é `ACERTOU` e os segundos gastos são −3 (sobraria mais que 20 s)
- **THEN** a rodada vale 150 pontos

#### Scenario: Duração não muda os pontos
- **WHEN** dois acertos gastam 8 segundos, um numa rodada de 20 s e outro numa de 60 s
- **THEN** as duas rodadas valem 130 pontos

### Requirement: Ordem do placar
Cada ranking por modo SHALL ordenar as partidas daquele modo por pontos (decrescente) e, em empate, pela partida terminada primeiro (horário crescente). Essa ordem oficial SHALL numerar, a partir de 1º, todas as partidas gravadas do modo.

Sem pesquisa, cada ranking SHALL mostrar no máximo as 10 primeiras. A pesquisa SHALL alcançar todas as partidas do modo, cada uma com a sua posição na ordem do ranking.

#### Scenario: Empate decidido por quem jogou antes
- **WHEN** no ranking do mouse Ana fez 200 pontos às 10h05, Bia fez 200 às 10h01 e Caio fez 250 às 10h10
- **THEN** a ordem é Caio, Bia, Ana

#### Scenario: Só as 10 melhores
- **WHEN** existem 12 partidas de mouse e 3 de mão
- **THEN** o ranking do mouse mostra 10 e o da mão mostra 3

#### Scenario: Pesquisa alcança além das 10
- **WHEN** existem 12 partidas de mouse e o visitante pesquisa o apelido da 12ª colocada
- **THEN** a lista "Mouse" mostra essa partida como 12º

#### Scenario: Modos não se misturam
- **WHEN** Ana fez 300 pontos com a mão e Bia fez 100 com o mouse
- **THEN** Ana aparece só no ranking da mão e Bia só no do mouse

### Requirement: Contrato de pontuação
`contratos/regras.json` SHALL conter os casos de:
- pontos da rodada, com os segundos gastos;
- limpeza de nome;
- ordem do placar.

O TypeScript SHALL reproduzir exatamente as mesmas saídas.

#### Scenario: TypeScript reproduz o contrato de pontuação
- **WHEN** os testes do app rodam sobre `contratos/regras.json`
- **THEN** todos os casos de pontuação e placar dão o mesmo resultado nas duas linguagens
