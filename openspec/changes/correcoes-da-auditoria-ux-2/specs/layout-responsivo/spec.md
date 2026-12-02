# Spec Delta

## ADDED Requirements

### Requirement: Crédito do desenho real sempre visível
No capítulo "desenho" da história, a linha de crédito "Desenho real de … · Quick, Draw! · CC BY 4.0" SHALL NOT ficar coberta por nenhum controle fixo ("‹ Voltar", "Próximo ›", "Jogar agora", barra do estande) em nenhuma resolução.

#### Scenario: Notebook de 1366×768
- **WHEN** o capítulo "desenho" é exibido em 1366×768
- **THEN** o retângulo do crédito não se sobrepõe ao de "‹ Voltar" nem ao de "Próximo ›"

### Requirement: Navegação fixa sem cobrir a história em tela larga
Em tela larga, nenhuma ilustração ou texto de capítulo SHALL ficar sob "Jogar agora", "‹ Voltar", "Próximo ›" ou a barra do estande. As cenas SHALL reservar a faixa de cima e a de baixo para esses controles.

#### Scenario: LSTM em 1280×600
- **WHEN** o capítulo da LSTM é exibido em 1280×600
- **THEN** os rótulos "(Δx, Δy, ✎)" não se sobrepõem à navegação

#### Scenario: Engenharia em 1366×768
- **WHEN** o capítulo de engenharia é exibido em 1366×768
- **THEN** o mapa de hexágonos não se sobrepõe a "Jogar agora"

### Requirement: Desenho inteiro em tablet deitado
Entre 901 e 1280 px de largura, a tela de desenho SHALL mostrar o painel, o quadro e a coluna lateral (relógio, modo, palpites e Zé) sem nada sair pela borda direita.

#### Scenario: Tablet de 1024×768
- **WHEN** a tela de desenho é exibida em 1024×768
- **THEN** a borda direita dos palpites e de "Mouse / Mão" fica dentro da tela

### Requirement: Tablet em pé em coluna única
Em telas em pé de até 1100 px de largura, o jogo SHALL usar o layout de coluna única da faixa estreita, com o texto base maior quando a altura for de ao menos 900 px.

#### Scenario: iPad Pro em pé
- **WHEN** um capítulo da história é exibido em 1024×1366
- **THEN** o cartão do capítulo ocupa a largura da coluna e nada sai pela borda direita

### Requirement: Celular deitado utilizável
Com altura de até 500 px e a tela deitada, cada tela SHALL deixar o conteúdo principal visível ou alcançável por rolagem, sem ficar atrás dos controles fixos. Isso vale para o título da abertura, o texto dos capítulos, o quadro do desenho, "DESENHAR!", "JOGAR!" e os cartões.

#### Scenario: Desenho deitado
- **WHEN** a tela de desenho é exibida em 844×390
- **THEN** o quadro inteiro fica dentro da tela, ao lado das ferramentas

#### Scenario: Capítulo deitado
- **WHEN** um capítulo da história é exibido em 667×375
- **THEN** "‹ Voltar" e "Próximo ›" não se sobrepõem ao texto do cartão

### Requirement: Formas com proporção na coluna estreita
Na faixa estreita, a folha do capítulo "desenho" e a grade de pesos da QLoRA SHALL manter a proporção (folha quadrada; pesos 10 por 6), em vez de virar faixas finas.

#### Scenario: QLoRA no celular
- **WHEN** o capítulo da QLoRA é exibido em 390×844
- **THEN** a grade de pesos aparece com largura maior que a altura, e o adaptador A fica ao lado dela

### Requirement: Bastidores sem rolagem e legíveis
De 1280×720 para cima, o painel dos bastidores SHALL caber na tela sem rolar, e todo o seu texto SHALL ter ao menos 24 px.

#### Scenario: Notebook de 1366×768
- **WHEN** os bastidores são abertos em 1366×768
- **THEN** a altura de rolagem do painel não passa da altura visível, e nenhum texto mede menos de 24 px

### Requirement: Botões numa linha em celulares baixos
Em 360×640 e 375×667, "Começar partida" e "Próxima rodada →" SHALL caber numa linha, e "‹ Voltar" SHALL NOT encostar em "JOGAR!" no convite.

#### Scenario: Veredito em 360×640
- **WHEN** o veredito é exibido em 360×640
- **THEN** "Próxima rodada →" ocupa uma linha só

### Requirement: Ilustrações legíveis no celular
Na faixa estreita, a nuvem e o pote da destilação, o mapa de hexágonos e o cartão do arquivo SHALL ocupar ao menos 80% da largura da coluna. "1,83 GB" SHALL NOT quebrar linha, e o rótulo do pote SHALL NOT ser cortado.

#### Scenario: Engenharia no celular
- **WHEN** o capítulo de engenharia é exibido em 390×844
- **THEN** o mapa de hexágonos tem ao menos 80% da largura da coluna

### Requirement: Telas grandes aproveitam o espaço
De 2200×1200 para cima, o texto base e o texto grande SHALL crescer além dos limites de 1920×1080, e os cartões SHALL crescer junto.

#### Scenario: Monitor de 2560×1440
- **WHEN** a charada é exibida em 2560×1440
- **THEN** o texto da charada mede mais que em 1920×1080
