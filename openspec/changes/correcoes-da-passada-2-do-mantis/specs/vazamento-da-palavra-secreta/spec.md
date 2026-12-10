## ADDED Requirements

### Requirement: Palavra secreta soletrada também vaza
A conferência de vazamento SHALL considerar também o texto com as letras soltas juntadas, separadas por espaço, hífen ou ponto, para pegar a palavra secreta soletrada (14º ciclo do Mantis, 2d632162).

#### Scenario: Palavra soletrada
- **WHEN** a charada da vaca contém "v a c a" ou "v-a-c-a"
- **THEN** a charada é considerada vazada

#### Scenario: Frase comum
- **WHEN** a charada da vaca é "Ela dá leite e vive no pasto, sô"
- **THEN** a charada não é considerada vazada
