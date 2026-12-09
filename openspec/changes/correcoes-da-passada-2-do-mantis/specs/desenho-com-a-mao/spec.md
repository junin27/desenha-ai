## ADDED Requirements

### Requirement: Câmera não fica ligada ao alternar o modo
A câmera SHALL ter no máximo um pedido em andamento, e um pedido que termina depois de desligar SHALL ter as faixas encerradas na hora (13º ciclo do Mantis, a9042073).

#### Scenario: Liga, desliga e liga com o pedido pendente
- **WHEN** o modo Mão liga, desliga e liga de novo antes de o navegador responder
- **THEN** ao fim da partida nenhuma faixa da câmera fica ativa
