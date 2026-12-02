# Spec Delta

## ADDED Requirements

### Requirement: Cena visível acessível ao leitor de tela
A cena visível da vitrine SHALL NOT ter `aria-hidden="true"`, porque contém botões que recebem foco (WCAG 4.1.2); as cenas escondidas SHALL continuar com `aria-hidden="true"`.

#### Scenario: Abertura visível
- **WHEN** a vitrine mostra a abertura
- **THEN** a cena da abertura não tem `aria-hidden` e as outras cenas têm `aria-hidden="true"`

#### Scenario: Troca de capítulo
- **WHEN** a história passa da abertura para o capítulo do jogo
- **THEN** só a cena do jogo fica sem `aria-hidden`
