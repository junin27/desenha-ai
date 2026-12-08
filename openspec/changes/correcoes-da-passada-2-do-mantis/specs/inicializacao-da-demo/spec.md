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
