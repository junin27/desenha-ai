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

### Requirement: Charada só com o alfabeto do português
A charada, depois do NFC, SHALL ser aceita só se cada caractere estiver no alfabeto fechado do português (letras com os acentos do português e ç, espaço, pontuação comum e dígitos). Dígito SHALL ficar separado de letra, e a barra "/" só entre duas letras ou entre dois espaços. Fora disso, a charada SHALL ser tratada como vazada (rodada 5 do re-ataque do 14º ciclo do Mantis, 2d632162, D27).

#### Scenario: Caractere fora do alfabeto
- **WHEN** a charada da vaca contém "ѵaca", "vaȼa", "∨aca" ou "/aca", ou a da girafa contém "gırafa"
- **THEN** a charada é considerada vazada

#### Scenario: Dígito no meio da palavra
- **WHEN** a charada da vaca contém "v4c4" ou a da borboleta contém "bor1bole1ta"
- **THEN** a charada é considerada vazada

#### Scenario: Verso separado por barra
- **WHEN** a charada da aranha é "Tece rede sem tear / Caçadora de padrão"
- **THEN** a charada não é considerada vazada

#### Scenario: Número separado
- **WHEN** a charada da vaca é "Tenho 4 patas e dou leite, sô"
- **THEN** a charada não é considerada vazada

### Requirement: Caracteres do alfabeto fechado
O alfabeto fechado SHALL ter: a a z e A a Z; á à â ã é ê í ó ô õ ú ü ç e as maiúsculas; espaço; . , ! ? ; : - ' " ( ); as aspas tipográficas, os travessões e as reticências; e os dígitos 0 a 9 (D27).

#### Scenario: Pontuação tipográfica
- **WHEN** a charada da vaca é "“Mu”, ela diz — e vai pro pasto…"
- **THEN** a charada não é considerada vazada

### Requirement: Palavra secreta partida em pedaços
A charada SHALL ser considerada vazada quando a junção de duas ou mais palavras seguidas, sem acento e sem separadores, for igual à palavra secreta (rodada 4 do re-ataque do 14º ciclo do Mantis, 2d632162, D26).

#### Scenario: Pedaços longos
- **WHEN** a charada da girafa contém "gir afa" ou "gir-afa", ou a do cavalo contém "cav alo"
- **THEN** a charada é considerada vazada

#### Scenario: Palavras que só encostam
- **WHEN** a charada da vaca contém "nova casa"
- **THEN** a charada não é considerada vazada por esta regra
