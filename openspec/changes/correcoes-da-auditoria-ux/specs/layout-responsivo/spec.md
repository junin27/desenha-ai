# Spec Delta

## ADDED Requirements

### Requirement: Capítulos da história em coluna única
Na faixa estreita (largura até 900 px), cada capítulo da história SHALL mostrar o cartão de texto na largura da tela, sem quebrar palavras no meio, e nenhum elemento do capítulo SHALL sair pela lateral; se o conteúdo passar da altura da tela, a cena SHALL rolar na vertical em vez de esconder o texto.

#### Scenario: Capítulo da CNN no celular
- **WHEN** o capítulo da CNN é exibido em 375×812
- **THEN** o cartão ocupa ao menos 300 px de largura e nada do capítulo passa da borda direita

#### Scenario: Regras no CSS da faixa estreita
- **WHEN** os testes leem `layout-estreito.css`
- **THEN** há regras para o cartão dos capítulos e para a cena rolar na vertical

### Requirement: Gesto rola o capítulo antes de trocar
Quando a cena do capítulo puder rolar na direção do gesto (rodinha ou dedo), o gesto SHALL rolar a cena e SHALL NOT trocar de capítulo; só quando a cena já está no fim (gesto para avançar) ou no começo (gesto para voltar) o gesto troca de capítulo, como antes.

#### Scenario: Texto ainda não acabou
- **WHEN** a cena do capítulo pode rolar para baixo e o visitante arrasta o dedo para cima
- **THEN** a história continua no mesmo capítulo

#### Scenario: Texto já acabou
- **WHEN** a cena do capítulo já está no fim e o visitante arrasta o dedo para cima
- **THEN** a história avança para o capítulo seguinte

### Requirement: Voltar à história sem cobrir o título em tela baixa
Em telas largas e baixas (altura até 650 px), o botão "Voltar à história" da tela do apelido SHALL NOT cobrir o título "Qual é o seu apelido?".

#### Scenario: Notebook de 1280×600
- **WHEN** a tela do apelido é exibida em 1280×600
- **THEN** o retângulo do botão "Voltar à história" não se sobrepõe ao do título

### Requirement: Botões do desenho com 24 px na faixa estreita
Na faixa estreita, o texto de "Limpar", "Pronto!", "Mouse" e "Mão" SHALL ter ao menos 24 px, o mínimo do projeto.

#### Scenario: Desenho no celular
- **WHEN** a tela de desenho é exibida em 375×812
- **THEN** o texto desses quatro botões mede ao menos 24 px

### Requirement: Abertura no tablet sem faixa vazia
Na faixa estreita com altura de ao menos 900 px (tablet em pé), a abertura SHALL distribuir o conteúdo na altura, sem deixar entre o crédito e os botões do rodapé uma faixa vazia maior que 15% da altura da tela.

#### Scenario: Tablet em pé
- **WHEN** a abertura termina a entrada em 768×1024
- **THEN** a distância entre o fim do crédito e o topo dos botões do rodapé é de no máximo 154 px
