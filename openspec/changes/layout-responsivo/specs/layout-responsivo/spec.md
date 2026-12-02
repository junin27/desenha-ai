# Spec Delta

## ADDED Requirements

### Requirement: Nada fora da tela na faixa estreita
Em qualquer largura de 360 px a 900 px, nenhum botão, campo ou quadro de nenhuma tela do jogo SHALL ficar parcial ou totalmente fora da tela na horizontal, e a página SHALL NOT ter rolagem horizontal.

#### Scenario: Celular, todas as telas
- **WHEN** a janela mede 375×812 e o jogo mostra, uma de cada vez, a abertura, o apelido, a charada, o desenho, o veredito e o placar
- **THEN** em cada tela todo botão, campo e o quadro de desenho têm `left ≥ 0` e `right ≤ 375`, e `scrollWidth` do documento é 375

#### Scenario: Tablet em pé
- **WHEN** a janela mede 768×1024 e o jogo mostra a tela de desenho
- **THEN** o quadro, "Mouse" e "Mão" têm `right ≤ 768`

### Requirement: Abertura em coluna única
Na faixa estreita, a abertura SHALL mostrar o título "DESENHA AÍ, SÔ!" em duas linhas, "Jogar!" e "Ver tutorial" empilhados e centralizados, o Zé menor com o balão sem cobrir título, subtítulo nem botões, e no máximo 2 dos 3 desenhos de exemplo, sem nenhum objeto sobre o crédito "Quick, Draw! · CC BY 4.0", que SHALL continuar visível.

#### Scenario: Título e botões dentro da tela
- **WHEN** a abertura é mostrada a 375×812
- **THEN** o título tem `left ≥ 0` e `right ≤ 375`, "Jogar!" e "Ver tutorial" têm cada um largura ≥ 44 px e altura ≥ 44 px, e o botão "Ver tutorial" começa abaixo do fim de "Jogar!"

#### Scenario: Nada sobre os botões
- **WHEN** a abertura é mostrada a 375×812
- **THEN** o retângulo do balão e o do Zé não se sobrepõem aos retângulos de "Jogar!", "Ver tutorial", do título nem do subtítulo

#### Scenario: Crédito preservado
- **WHEN** a abertura é mostrada a 375×812 e a 768×1024
- **THEN** o texto "Quick, Draw! · CC BY 4.0" está no documento, visível, com fonte ≥ 24 px e sem sobreposição com "Voz do Zé" nem "Bastidores"

### Requirement: Desenho em coluna única
Na faixa estreita, a tela de desenho SHALL empilhar, de cima para baixo, a palavra e a charada, a paleta numa faixa horizontal, o quadro de desenho quadrado com a largura disponível e os botões "Limpar" e "Pronto!" lado a lado abaixo do quadro, sem rolagem.

#### Scenario: Quadro e botões a 375×812
- **WHEN** a tela de desenho é mostrada a 375×812
- **THEN** o quadro é quadrado com largura ≤ 375 e `left ≥ 0`, "Limpar" e "Pronto!" ficam abaixo do quadro com `right ≤ 375`, e `scrollHeight` do documento é ≤ 812

#### Scenario: Seletor de modo alcançável
- **WHEN** a tela de apelido é mostrada a 768×1024
- **THEN** "Mouse" e "Mão" têm `right ≤ 768`

### Requirement: Apelido, veredito e placar em coluna única
Na faixa estreita, as telas de apelido (com o painel "Pergunte ao Zé"), de veredito e de placar SHALL usar uma só coluna; o painel "Pergunte ao Zé" SHALL ficar abaixo do formulário de apelido, e "Próxima rodada →" SHALL ficar alcançável (dentro da tela, com rolagem vertical se preciso).

#### Scenario: Painel do Zé não cobre o formulário
- **WHEN** a tela de apelido é mostrada a 375×812
- **THEN** o retângulo do painel "Pergunte ao Zé" não intersecta o do campo de apelido nem o de "Começar partida"

#### Scenario: Próxima rodada acessível
- **WHEN** o veredito é mostrado a 375×812 e o visitante rola até o fim
- **THEN** "Próxima rodada →" tem `left ≥ 0` e `right ≤ 375` e fica visível dentro da janela

#### Scenario: Placar em uma coluna
- **WHEN** o placar é mostrado a 375×812
- **THEN** o cartão "Top 5", o campo de busca e "Jogar de novo" têm `left ≥ 0` e `right ≤ 375`

### Requirement: Alvos de toque de 44 px
Em telas de toque (`pointer: coarse`) e na faixa estreita, todo botão e campo clicável SHALL ter largura e altura de pelo menos 44 px, incluindo "Voz do Zé", "Bastidores", os de espessura, os de cor e "Som". Em qualquer tela, "Voz do Zé" e "Bastidores" SHALL ter altura ≥ 44 px.

#### Scenario: Botões do canto
- **WHEN** qualquer tela é mostrada em 1366×768, 768×1024 ou 375×812
- **THEN** "Voz do Zé" e "Bastidores" têm altura ≥ 44 px

#### Scenario: Espessura e cor no celular
- **WHEN** a tela de desenho é mostrada a 375×812
- **THEN** cada botão de espessura e de cor tem área clicável de pelo menos 44×44 px (o desenho pode ser menor que a área)

### Requirement: Telas largas não mudam
Em 1366×768, 1920×1080 e 1280×600, o layout SHALL ficar igual ao anterior a esta change: sem rolagem e com todos os botões dentro da tela.

#### Scenario: Regressão em telas largas
- **WHEN** o jogo percorre abertura, apelido, charada, desenho e veredito em 1366×768, 1920×1080 e 1280×600
- **THEN** nenhum botão fica fora da tela, o documento não rola, e a posição do quadro de desenho coincide com a medida anterior (232,220 440×440 em 1366×768; 367,315 595×595 em 1920×1080; 220,163 343×343 em 1280×600)
