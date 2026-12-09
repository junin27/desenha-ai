## ADDED Requirements

### Requirement: Redes conferidas antes de abrir

O jogo SHALL conferir o SHA-256 de `cnn.onnx` e `lstm.onnx` contra os valores gravados no build antes de abrir as redes. Arquivo diferente SHALL deixar o classificador indisponível, com o nome do arquivo e o SHA esperado na mensagem (9º ciclo do Mantis, 1e5147ca).

#### Scenario: Rede adulterada
- **WHEN** o `cnn.onnx` servido tem SHA-256 diferente do gravado no build
- **THEN** o classificador fica indisponível e a mensagem cita `cnn.onnx` e o SHA esperado

#### Scenario: Rede íntegra
- **WHEN** os dois arquivos têm o SHA-256 gravado no build
- **THEN** as redes abrem

### Requirement: Preparação da demo confere o que instala

O `preparar_demo.py` SHALL recusar membro do zip do llama.cpp cujo caminho sai da pasta de destino, sem extrair nada. Ele SHALL conferir o GGUF do Zé contra o arquivo `.sha256` ao lado dele, gerado pelo notebook 3, e recusar a cópia quando o `.sha256` falta ou difere (9º ciclo do Mantis, b8c82dff).

#### Scenario: Zip com caminho para fora
- **WHEN** o zip tem um membro `../fora.txt`
- **THEN** a extração é recusada e nada é extraído

#### Scenario: GGUF sem SHA ou diferente
- **WHEN** o GGUF não tem `.sha256` ao lado ou o SHA difere
- **THEN** a cópia é recusada com o SHA esperado e o recebido

### Requirement: Notebooks compilam e .sha256 vazio é erro

As fontes dos notebooks SHALL compilar como Python. Um `.sha256` vazio ou só com espaços ao lado do GGUF SHALL ser recusado com erro `arquivo_adulterado`, sem exceção (10º ciclo do Mantis: 01474f8c, 1d55ee5b).

#### Scenario: Fonte do notebook compila
- **WHEN** os testes compilam cada `notebooks/fontes/*.py`
- **THEN** nenhuma dá erro de sintaxe

#### Scenario: .sha256 vazio
- **WHEN** o `.sha256` ao lado do GGUF está vazio
- **THEN** a cópia é recusada com `arquivo_adulterado`

### Requirement: Menu de contexto bloqueado no quiosque
A página SHALL cancelar o menu de contexto desde antes de carregar os módulos, num script clássico do head permitido pela CSP, e o botão direito SHALL não desenhar (13º ciclo do Mantis, 1ba239fc).

#### Scenario: Botão direito na tela de carregamento
- **WHEN** o visitante clica com o botão direito em "Carregando as redes"
- **THEN** o menu de contexto não abre

### Requirement: Lançador só abre o quiosque no próprio servidor
O lançador SHALL recusar porta já ocupada, SHALL conferir que o processo dono da porta é o `llama-server` que ele iniciou e que `/props` informa o GGUF pedido, e SHALL encerrar o navegador em qualquer saída com erro (13º ciclo do Mantis, a1bd5767).

#### Scenario: Outro programa na porta
- **WHEN** outro processo responde `/health` e `/props` na porta 8080
- **THEN** o navegador não abre e o lançador sai com erro

#### Scenario: Servidor cai depois
- **WHEN** o servidor cai com o quiosque aberto
- **THEN** o lançador encerra o navegador

### Requirement: Servidor opcional não derruba o jogo
A queda do servidor base da porta 8081 SHALL só desligar as respostas livres, sem encerrar o servidor do jogo na porta 8080 (0d49cd42).

#### Scenario: Servidor base cai
- **WHEN** o servidor da porta 8081 sai
- **THEN** o servidor da porta 8080 continua servindo o jogo
