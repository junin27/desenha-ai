## ADDED Requirements

### Requirement: Câmera não fica ligada ao alternar o modo
A câmera SHALL ter no máximo um pedido em andamento, e um pedido que termina depois de desligar SHALL ter as faixas encerradas na hora (13º ciclo do Mantis, a9042073).

#### Scenario: Liga, desliga e liga com o pedido pendente
- **WHEN** o modo Mão liga, desliga e liga de novo antes de o navegador responder
- **THEN** ao fim da partida nenhuma faixa da câmera fica ativa

### Requirement: Detector da mão tenta de novo depois de falhar
Se o detector da mão falhar ao carregar, lançar erro ou passar do tempo limite de carga, ligar o modo Mão de novo SHALL tentar carregar outra vez, em vez de repetir a falha guardada (14º ciclo do Mantis, 402528b2, D24).

#### Scenario: Carga que não termina
- **WHEN** o detector não termina de carregar dentro do tempo limite
- **THEN** o modo Mão informa a falha e volta ao mouse, e a próxima tentativa carrega de novo

#### Scenario: Falha passageira
- **WHEN** o detector falha na primeira vez e carrega na segunda
- **THEN** o modo Mão funciona na segunda tentativa
