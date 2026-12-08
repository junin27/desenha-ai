## ADDED Requirements

### Requirement: Desenhos do Quick Draw conferidos por SHA

O download do Quick Draw SHALL calcular o SHA-256 das linhas lidas de cada categoria e compará-lo ao manifesto versionado no repositório, para a mesma quantidade de desenhos. Categoria fora do manifesto, quantidade diferente ou SHA diferente SHALL ser recusado com o valor recebido e o esperado (9º ciclo do Mantis, 4baa90cf).

#### Scenario: Desenhos adulterados
- **WHEN** as linhas baixadas de uma categoria têm SHA-256 diferente do manifesto
- **THEN** o download é recusado com os dois SHA na mensagem

#### Scenario: Desenhos íntegros
- **WHEN** as linhas baixadas têm o SHA-256 do manifesto
- **THEN** os desenhos são devolvidos
