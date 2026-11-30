# Spec Delta

## ADDED Requirements

### Requirement: Palavra a desenhar
A tela de desenho SHALL mostrar a palavra da rodada em destaque, no formato "Desenhe: <palavra>", com o mesmo nome de categoria usado no veredito, para que quem não adivinhou a charada saiba o que desenhar. A tela da charada SHALL continuar sem mostrar a palavra.

#### Scenario: Palavra visível ao desenhar
- **WHEN** a partida entra na etapa desenhando com a categoria "vaca"
- **THEN** a tela de desenho mostra "Desenhe: vaca"

#### Scenario: Nova rodada troca a palavra
- **WHEN** a rodada seguinte começa com a categoria "sol"
- **THEN** a tela de desenho mostra "Desenhe: sol" e não mostra mais "vaca"

#### Scenario: Charada não entrega a palavra
- **WHEN** a partida está na etapa charada
- **THEN** a tela da charada não mostra a palavra da rodada
