# Spec Delta

## Purpose

Permitir que o visitante desenhe com a mão no ar, pela webcam, reconhecendo três gestos (lápis, borracha e limpar), com troca livre entre os modos Mouse e Mão e sem depender de internet.

## ADDED Requirements

### Requirement: Modo de desenho
O jogo SHALL ter dois modos de desenho, "Mouse" (mouse, toque e caneta, como hoje) e "Mão" (webcam), escolhidos por um seletor visível na tela de apelido e na tela de desenho. O modo escolhido SHALL ficar salvo no navegador do estande e valer nas partidas seguintes. O modo inicial, sem escolha salva, SHALL ser "Mouse".

#### Scenario: Escolha antes da partida
- **WHEN** o visitante escolhe "Mão" na tela de apelido e começa a partida
- **THEN** a tela de desenho abre no modo Mão

#### Scenario: Escolha lembrada
- **WHEN** o modo Mão foi escolhido e a página é recarregada
- **THEN** o seletor mostra "Mão"

### Requirement: Troca de modo durante o desenho
Durante o desenho, trocar de modo SHALL valer na hora, sem apagar os traços já feitos, sem reiniciar nem pausar o cronômetro e sem mudar os palpites. Um traço em andamento SHALL terminar no momento da troca.

#### Scenario: Troca no meio da rodada
- **WHEN** faltam 12 s, há 2 traços e o visitante troca de Mouse para Mão
- **THEN** os 2 traços continuam no quadro, o cronômetro segue de 12 s e o próximo traço vem do dedo

### Requirement: Câmera só no modo Mão
A câmera SHALL ser ligada só quando o modo Mão estiver ativo na tela de desenho e SHALL ser desligada ao sair dela ou ao voltar para Mouse. A imagem da câmera SHALL NOT ser gravada nem enviada para fora do navegador.

#### Scenario: Fim do desenho
- **WHEN** a rodada sai da etapa `desenhando` no modo Mão
- **THEN** a câmera é desligada

### Requirement: Sem câmera, o jogo segue no Mouse
Se não houver câmera, se o acesso for negado ou se o modelo da mão não carregar, o jogo SHALL mostrar o aviso "Câmera indisponível: desenhe com o mouse" e voltar para o modo Mouse, sem travar a partida.

#### Scenario: Permissão negada
- **WHEN** o visitante escolhe "Mão" e o navegador nega o acesso à câmera
- **THEN** aparece o aviso, o seletor volta para "Mouse" e o desenho continua com o mouse

### Requirement: Gestos da mão
A cada quadro da câmera, a partir dos 21 pontos da primeira mão detectada, o gesto SHALL ser classificado como: `lapis` (só o indicador esticado), `mao_fechada` (indicador, médio, anelar e mínimo dobrados, polegar sem apontar para cima), `borracha` (indicador, médio, anelar e mínimo esticados: mão aberta), `joinha` (os quatro dedos dobrados e o polegar esticado para cima) ou `nenhum` (outra forma ou nenhuma mão). Um gesto SHALL valer só depois de 3 quadros seguidos.

#### Scenario: Indicador esticado
- **WHEN** os pontos mostram o indicador esticado e os outros dedos dobrados em 3 quadros seguidos
- **THEN** o gesto é `lapis`

#### Scenario: Mão aberta é borracha
- **WHEN** os pontos mostram os cinco dedos esticados em 3 quadros seguidos
- **THEN** o gesto é `borracha`

#### Scenario: Quadro ruidoso
- **WHEN** o gesto é `lapis` e um único quadro é classificado como `borracha`
- **THEN** o gesto continua `lapis`

### Requirement: Dedo esticado sem oscilar
Um dedo SHALL ser considerado esticado pela retidão (distância da base à ponta dividida pelo comprimento das três falanges), com histerese: passa a esticado acima de 0,9 e só volta a dobrado abaixo de 0,75; entre os dois, mantém o estado do quadro anterior. Assim, um dedo na fronteira não troca de gesto a cada quadro.

#### Scenario: Dedo na fronteira
- **WHEN** o indicador estava esticado e a retidão cai para 0,8
- **THEN** o indicador continua esticado

### Requirement: Lápis pelo dedo
Com o gesto `lapis`, a ponta do indicador SHALL desenhar no quadro, com a imagem espelhada (mover o dedo para a direita desenha para a direita). O traço SHALL começar quando o gesto `lapis` passa a valer e SHALL terminar quando outro gesto passa a valer ou a mão some por mais que a tolerância. Os traços SHALL ter o mesmo formato dos feitos com o mouse e seguir para as redes da mesma forma.

#### Scenario: Traço com o dedo
- **WHEN** o gesto `lapis` vale e a ponta do indicador anda da esquerda para a direita da câmera espelhada
- **THEN** um traço da esquerda para a direita aparece no quadro e as redes recebem o desenho com esse traço

#### Scenario: Levantar o lápis
- **WHEN** o visitante fecha a mão no meio do traço
- **THEN** o traço termina e as redes reclassificam o desenho como depois de um traço terminado

### Requirement: Mão fechada levanta o lápis
Com o gesto `mao_fechada`, nada SHALL ser desenhado nem apagado: o lápis SHALL continuar visível e acompanhar a ponta do indicador dobrado, para o visitante levar a mão a outro ponto. Esticar o indicador de novo (gesto `lapis`) SHALL começar um traço novo dali.

#### Scenario: Mover sem desenhar
- **WHEN** o gesto `mao_fechada` vale e a mão anda de um lado ao outro do quadro
- **THEN** nenhum traço novo aparece e o lápis acompanha a mão

#### Scenario: Voltar a desenhar
- **WHEN** depois de mover com a mão fechada o visitante estica o indicador
- **THEN** um traço novo começa no ponto onde está o dedo

### Requirement: Tolerância a falhas da detecção
Se, durante um traço ou uma passada de borracha, a mão sumir ou o gesto ficar `nenhum` por até 300 ms, a ação em andamento SHALL continuar no último ponto conhecido, sem terminar o traço; passados 300 ms, SHALL terminar. A ponta do dedo SHALL ser suavizada por um filtro que reduz o tremor com a mão parada e acompanha sem atraso visível com a mão rápida.

#### Scenario: Mão perdida por um instante
- **WHEN** o gesto `lapis` vale, a mão some por 200 ms e volta com o indicador esticado
- **THEN** o traço continua o mesmo, sem dividir em dois

#### Scenario: Mão saiu de vez
- **WHEN** o gesto `lapis` vale e a mão some por 400 ms
- **THEN** o traço termina

### Requirement: Borracha pela mão aberta
Com o gesto `borracha`, a regra da spec `ferramentas-de-desenho` ("Borracha apaga traços inteiros") SHALL valer no ponto do centro da palma, com os palpites recalculados depois de cada traço removido.

#### Scenario: Mão aberta sobre um traço
- **WHEN** o gesto `borracha` vale e o centro da palma passa sobre um traço
- **THEN** esse traço inteiro sai do quadro

### Requirement: Limpar com o polegar para cima
Com o gesto `joinha` e a mão movendo menos de 4% da largura do quadro, o jogo SHALL contar 3 s, mostrando um anel que se completa; ao completar, SHALL limpar o desenho como o botão "Limpar". Mexer a mão além do limite ou trocar de gesto SHALL zerar a contagem.

#### Scenario: Três segundos de joinha
- **WHEN** o polegar fica para cima, com a mão parada, por 3 s
- **THEN** o quadro fica vazio, os palpites voltam ao estado vazio e o cronômetro segue

#### Scenario: Mão mexeu
- **WHEN** o joinha fica parado 2 s e depois anda 10% da largura do quadro
- **THEN** a contagem recomeça do zero e nada é apagado

### Requirement: Miniatura da câmera
No modo Mão, a tela de desenho SHALL mostrar a imagem da câmera espelhada numa miniatura, com os pontos da mão desenhados por cima e o nome do gesto atual ("LÁPIS", "MOVER", "BORRACHA", "LIMPAR?" ou "MOSTRE A MÃO"), sem cobrir o quadro, o cronômetro nem os palpites.

#### Scenario: Gesto na miniatura
- **WHEN** o gesto `mao_fechada` vale
- **THEN** a miniatura mostra "MOVER"

### Requirement: Rastreamento offline e fluido
A biblioteca e o modelo da mão SHALL estar dentro do build, sem pedido para fora de `localhost`. No notebook do evento, o rastreamento SHALL processar ao menos 10 quadros por segundo durante o desenho, com as redes do jogo ligadas.

#### Scenario: Build offline com o modelo da mão
- **WHEN** o build é inspecionado
- **THEN** o modelo da mão e os arquivos wasm estão dentro dele e nenhum é carregado de fora
