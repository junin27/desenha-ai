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

### Requirement: Câmera com tempo limite para ligar
O pedido da câmera e o início do vídeo SHALL ter, juntos, um tempo limite. Passado o limite, o modo Mão SHALL informar a falha e voltar ao mouse, e o pedido que terminar depois SHALL ter as faixas encerradas na hora (re-ataque do 14º ciclo do Mantis, D25, D26).

#### Scenario: Vídeo que não começa
- **WHEN** a câmera responde, mas o vídeo não começa a tocar dentro do tempo limite
- **THEN** o modo Mão volta ao mouse e as faixas da câmera são encerradas

#### Scenario: Pedido da câmera que não responde
- **WHEN** o navegador não responde ao pedido da câmera dentro do tempo limite
- **THEN** o modo Mão volta ao mouse e a câmera que chegar depois é desligada
