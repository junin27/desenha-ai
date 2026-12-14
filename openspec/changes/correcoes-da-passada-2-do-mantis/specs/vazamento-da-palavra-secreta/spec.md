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

### Requirement: Charada só com palavras do dicionário
Cada palavra da charada SHALL existir no dicionário do português do jogo (VERO pt_BR, consultado como o Hunspell, sem diferenciar maiúsculas nem acentos) ou na lista de palavras regionais do jogo. Charada com palavra fora dos dois SHALL ser tratada como vazada e trocada pela de reserva (rodada 6 do re-ataque do 14º ciclo do Mantis, 2d632162, D28).

#### Scenario: Palavra secreta escrita errada
- **WHEN** a charada da vaca contém "vaaca", "acav", "v(ca", "v 4 c 4" ou "riavaca"
- **THEN** a charada é considerada vazada

#### Scenario: Palavra sem acento e regional
- **WHEN** a charada é "Nao e peao, mas e bão demais, sô"
- **THEN** nenhuma palavra fica fora do dicionário

#### Scenario: Dicionário que não carregou
- **WHEN** o dicionário não carrega
- **THEN** toda charada ao vivo é tratada como vazada e o jogo usa a de reserva

### Requirement: Flexão da palavra secreta vaza
A charada SHALL ser considerada vazada quando alguma palavra dela tiver, no dicionário, a mesma raiz da palavra secreta, como plural, feminino, diminutivo ou forma verbal (D28).

#### Scenario: Plural da secreta
- **WHEN** a charada da vaca contém "vacas"
- **THEN** a charada é considerada vazada

### Requirement: Letra trocada por pontuação vaza
A charada SHALL ser considerada vazada quando uma palavra, ou palavras seguidas juntadas sem os espaços, tiver o tamanho da secreta, pontuação no lugar de algumas letras e as demais letras iguais às da secreta, nas mesmas posições, com mais letras do que pontuação. Pontuação de fim de frase depois de palavra acentuada não conta (rodada 7, 2d632162, D29).

#### Scenario: Máscara de forca
- **WHEN** a charada da vaca contém "va!a", "(aca" ou "v-ca", ou a do cavalo contém "cava/o"
- **THEN** a charada é considerada vazada

#### Scenario: Fim de frase com acento
- **WHEN** a charada do sol termina com "adivinha quem é, sô?"
- **THEN** a charada não é considerada vazada por esta regra

### Requirement: Palavra secreta de trás para frente vaza
A charada SHALL ser considerada vazada quando uma palavra, ou palavras seguidas juntadas, lida de trás para frente for igual à palavra secreta, sem acento (rodada 7, 2d632162, D29).

#### Scenario: Secreta invertida
- **WHEN** a charada do sol contém "los" ou a do leite contém "e ti el"
- **THEN** a charada é considerada vazada

### Requirement: Composto com a secreta vaza
A charada SHALL ser considerada vazada quando uma palavra terminar com a palavra secreta inteira, sem acento, com pelo menos três letras ("minivaca", "girassol", "hidroavião") (rodada 7, 2d632162, D29).

#### Scenario: Prefixo antes da secreta
- **WHEN** a charada da casa contém "minicasa" ou a do sol contém "girassol"
- **THEN** a charada é considerada vazada

### Requirement: Diminutivo e aumentativo da secreta vazam
A charada SHALL ser considerada vazada quando uma palavra for a secreta, ou o tronco dela sem a vogal final, seguida de sufixo de diminutivo ou aumentativo ("-inho", "-zinho", "-ão", "-ona", "-ito", "-ico", "-ote", "-aço" e flexões) (rodada 7, 2d632162, D29).

#### Scenario: Diminutivo fora do dicionário de raízes
- **WHEN** a charada da lua contém "luinha"
- **THEN** a charada é considerada vazada

### Requirement: Sinônimo e tradução da secreta vazam
Cada categoria SHALL ter uma lista fechada de sinônimos e traduções que dão a resposta ("cão" para cachorro, "luna" para lua, "ananás" para abacaxi). Palavra da charada igual a uma delas, com a mesma raiz no dicionário ou no diminutivo dela SHALL fazer a charada vazar (rodada 7, 2d632162, D29).

#### Scenario: Sinônimo exato
- **WHEN** a charada do cachorro contém "cão" ou "cães"
- **THEN** a charada é considerada vazada

#### Scenario: Palavra só parecida
- **WHEN** a charada da vaca contém "vaga" ou a do cavalo contém "calvo"
- **THEN** a charada não é considerada vazada por esta regra

### Requirement: Pontuação só em posição de texto corrido
A charada SHALL ser considerada vazada quando tiver pontuação fora da posição de texto corrido. Fim de frase, vírgula e fecha aspas vêm colados depois de letra e antes de espaço ou do fim. Abre aspas e parêntese vêm depois de espaço e antes de letra. Pontuação solta entre espaços só pode ser traço ou a barra de verso. Barra entre letras só em "e/ou" (rodada 8, 2d632162, D30).

#### Scenario: Pontuação no meio da palavra ou solta
- **WHEN** a charada da vaca contém "va…a", "va ! a!" ou "(c-valo)", ou a do gato contém "fel/no"
- **THEN** a charada é considerada vazada

#### Scenario: Pontuação de texto normal
- **WHEN** a charada é "Brilha forte lá no alto (bem alto), adivinha quem é, sô?"
- **THEN** a charada não é considerada vazada por esta regra

### Requirement: Palavra com hífen só se existir inteira
Com o dicionário, uma palavra com hífen SHALL existir inteira no dicionário ou ser verbo seguido de pronome oblíquo ("dá-lo", "vê-se"), com cada parte de duas letras ou mais. Caso contrário, a charada SHALL ser considerada vazada (rodada 8, 2d632162, D30).

#### Scenario: Secreta soletrada com hífen
- **WHEN** a charada do sol contém "l-o-s", a da vaca contém "mu-ca" ou a do cavalo contém "cor-el"
- **THEN** a charada é considerada vazada

#### Scenario: Composto do dicionário
- **WHEN** a charada contém "guarda-chuva" ou "beija-flor"
- **THEN** esta regra não considera a charada vazada

### Requirement: Máscara com corrida de pontuação e nos sinônimos
Na regra "Letra trocada por pontuação vaza", uma corrida de pontuação seguida ("...", "!?", "…") SHALL contar como uma posição só. A máscara SHALL valer também para os sinônimos e traduções da categoria com três letras ou mais (rodada 8, 2d632162, D30).

#### Scenario: Reticências e pontuação dupla
- **WHEN** a charada da vaca contém "va...a", ou a do sol contém "so!?"
- **THEN** a charada é considerada vazada

#### Scenario: Sinônimo mascarado
- **WHEN** a charada do cachorro contém "pe?ro" ou a do passarinho contém "a/e"
- **THEN** a charada é considerada vazada

### Requirement: Composto flexionado e inversão de derivado vazam
A charada SHALL ser considerada vazada quando uma palavra, sem uma terminação de plural ou diminutivo, terminar com a secreta depois de um prefixo ("minicasas", "minivacas"), ou quando, sem essa terminação, for a secreta de trás para frente ("losinho") (rodada 8, 2d632162, D30).

#### Scenario: Composto no plural
- **WHEN** a charada da casa contém "minicasas"
- **THEN** a charada é considerada vazada

### Requirement: Sinônimos regionais, tipos do objeto e sufixos novos
A lista de sinônimos SHALL incluir os regionais e os tipos que nomeiam o próprio objeto ("cusco", "guaipeca", "rafeiro", "rocim", "naja", "sucuri", "tarântula", "pardal", "cartola", "astro-rei", "morada"). Os sufixos de diminutivo SHALL incluir "-eco" e "-ucho" ("lareco", "larucho") (rodada 8, 2d632162, D30).

#### Scenario: Regional e tipo
- **WHEN** a charada do cachorro contém "cusco" ou a da cobra contém "naja"
- **THEN** a charada é considerada vazada

#### Scenario: Objeto diferente da mesma área
- **WHEN** a charada do chapéu contém "boné", ou a dos óculos contém "binóculo"
- **THEN** a charada não é considerada vazada por esta regra

### Requirement: Charada da rodada vem do banco revisado
Na etapa `charada`, a partida SHALL sortear a charada do banco de charadas do Zé, filtrando pela categoria e pelo nível da rodada, sem pedir charada ao vivo ao modelo. Uma charada do banco que vaze (com o dicionário) ou esteja bloqueada SHALL dar lugar à de reserva, assim como a falta de charada para a categoria e o nível. A origem é `ze`, e o modelo é o registrado no banco (D31).

#### Scenario: Charada do banco
- **WHEN** o banco tem charadas da vaca no nível fácil e a rodada é a primeira, com a vaca
- **THEN** a rodada mostra uma delas, com origem `ze`, e o narrador não é chamado para a charada

#### Scenario: Banco sem a categoria
- **WHEN** o banco não tem charada do gato no nível da rodada
- **THEN** a rodada mostra uma charada de reserva do gato, com origem `reserva`

### Requirement: Banco gerado pelo Zé e revisado
O banco SHALL ser gerado antes do evento pelo modelo destilado do Zé, com o mesmo prompt de inferência do jogo. Cada candidata SHALL ser descartada se sair do formato ou vazar a palavra (com o dicionário). O banco publicado SHALL conter só candidatas com revisão "aprovada" registrada, e cada revisão "recusada" SHALL ter o motivo registrado (D31).

#### Scenario: Candidata que vaza
- **WHEN** o Zé gera "Charada: Quem é a vaquinha do pasto?" para a vaca
- **THEN** a candidata é descartada antes da revisão

#### Scenario: Candidata sem aprovação
- **WHEN** uma candidata não tem revisão registrada
- **THEN** ela não entra no banco publicado

#### Scenario: Célula sem aprovada é completada
- **WHEN** a vaca no nível difícil não tem candidata aprovada e nenhuma esperando revisão
- **THEN** o gerador pede ao Zé candidatas novas só para essa célula, com sementes ainda não usadas

#### Scenario: Revisão de candidata que não existe
- **WHEN** a revisão cita uma candidata que não está no arquivo
- **THEN** nada é gravado e o erro diz qual candidata faltou

### Requirement: Banco conferido no build
Um teste SHALL conferir que toda charada do banco publicado passa pela regra de vazamento com o dicionário e pela lista de bloqueio. Toda categoria do jogo SHALL ter ao menos uma charada em cada nível, ou a célula SHALL estar listada em `na_reserva` do banco e ter charada na reserva (D31).

#### Scenario: Charada vazada no banco
- **WHEN** alguém acrescenta ao banco da vaca a charada "Quem é a vaca?"
- **THEN** o teste do banco reprova

#### Scenario: Célula vazia fora da lista
- **WHEN** o banco não tem charada da banana no nível fácil e `na_reserva` não lista essa célula
- **THEN** o teste do banco reprova

#### Scenario: Célula sem aprovada vai para a reserva
- **WHEN** a revisão não aprovou nenhuma charada da banana no nível fácil
- **THEN** o banco publicado lista essa célula em `na_reserva` e a rodada usa a charada da reserva
