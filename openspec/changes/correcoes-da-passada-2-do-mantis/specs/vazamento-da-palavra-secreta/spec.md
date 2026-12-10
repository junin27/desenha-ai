## ADDED Requirements

### Requirement: Palavra secreta soletrada também vaza
A conferência de vazamento SHALL considerar também o texto normalizado (sem acentos, letras de largura total e letras cirílicas ou gregas de mesmo desenho trocadas pelas latinas) com os pedaços curtos juntados: palavras de até duas letras seguidas, mais a palavra vizinha de cada lado, viram uma palavra só, e a palavra secreta dentro dela vaza (14º ciclo do Mantis, 2d632162, D24, D25).

#### Scenario: Disfarces de escrita
- **WHEN** a charada da vaca contém "v aca", "ｖａｃａ" ou "vaca" escrita com letras cirílicas
- **THEN** a charada é considerada vazada

#### Scenario: Soletrada em pedaços
- **WHEN** a charada da vaca contém "a v a c a", "v a ca", "va c a" ou "vá c a"
- **THEN** a charada é considerada vazada

#### Scenario: Palavra soletrada
- **WHEN** a charada da vaca contém "v a c a" ou "v-a-c-a"
- **THEN** a charada é considerada vazada

#### Scenario: Frase comum
- **WHEN** a charada da vaca é "Ela dá leite e vive no pasto, sô"
- **THEN** a charada não é considerada vazada

### Requirement: Charada só com letras do alfabeto latino
A charada que tiver qualquer letra fora do alfabeto latino (depois do NFKC), como cirílica, grega ou de outro alfabeto, SHALL ser tratada como vazada, sem depender de uma tabela de letras parecidas (rodada 4 do re-ataque do 14º ciclo do Mantis, 2d632162, D26).

#### Scenario: Letra de outro alfabeto
- **WHEN** a charada da vaca contém "ѵaca" ou qualquer outra palavra com uma letra cirílica ou grega
- **THEN** a charada é considerada vazada

### Requirement: Palavra secreta partida em pedaços
A charada SHALL ser considerada vazada quando a junção de duas ou mais palavras seguidas, sem acento e sem separadores, for igual à palavra secreta (rodada 4 do re-ataque do 14º ciclo do Mantis, 2d632162, D26).

#### Scenario: Pedaços longos
- **WHEN** a charada da girafa contém "gir afa" ou "gir-afa", ou a do cavalo contém "cav alo"
- **THEN** a charada é considerada vazada

#### Scenario: Palavras que só encostam
- **WHEN** a charada da vaca contém "nova casa"
- **THEN** a charada não é considerada vazada por esta regra
