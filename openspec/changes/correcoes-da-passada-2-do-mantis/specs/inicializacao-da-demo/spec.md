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

### Requirement: Arrastar para a página não navega
A página SHALL cancelar arrastar e soltar de arquivos e links em todo o documento, desde o script clássico do head, para o quiosque não sair do jogo (14º ciclo do Mantis, 0cebfcf8).

#### Scenario: Arquivo solto na página
- **WHEN** o visitante arrasta um arquivo ou link e solta na página
- **THEN** o navegador continua no jogo

### Requirement: Políticas do navegador do quiosque
O projeto SHALL ter um script que grava, para o usuário do Windows, as políticas do Chrome e do Edge do quiosque: ferramentas do desenvolvedor desligadas, só o endereço do jogo permitido, downloads e impressão bloqueados. O mesmo script SHALL remover essas políticas. A conferência antes do evento SHALL avisar se elas faltam, e o lançador SHALL recusar abrir o quiosque sem elas (14º ciclo do Mantis, 0cebfcf8, D23, D24).

#### Scenario: Lançador sem políticas
- **WHEN** o operador abre o lançador sem ter gravado as políticas do navegador encontrado
- **THEN** o lançador não abre os servidores nem o navegador e diz qual script rodar

#### Scenario: Políticas aplicadas
- **WHEN** o operador roda o script de políticas e depois a conferência da demo
- **THEN** a conferência informa que as políticas do quiosque estão presentes

#### Scenario: Políticas removidas
- **WHEN** o operador roda o script com a opção de remover
- **THEN** as políticas gravadas por ele somem e as outras chaves não mudam

### Requirement: Navegador do quiosque encerrado com o lançador
O navegador SHALL rodar no mesmo grupo de processos do Windows que os servidores, para fechar junto com o lançador mesmo quando a janela é fechada pelo X. Navegador que encerra logo depois de aberto SHALL ser erro, e navegador que encerra a qualquer momento depois SHALL encerrar a demo. Se o navegador não entrar no grupo de processos, o lançador SHALL encerrá-lo antes de sair com erro (14º ciclo do Mantis, 8daad04f, D24, D25).

#### Scenario: Navegador fora do grupo
- **WHEN** o Windows recusa pôr o navegador já aberto no grupo de processos
- **THEN** o lançador encerra o navegador e os servidores e sai com erro

#### Scenario: Navegador fechado durante a demo
- **WHEN** o navegador encerra minutos depois de aberto, com os servidores no ar
- **THEN** o lançador encerra os servidores e sai

#### Scenario: Janela do lançador fechada
- **WHEN** a janela do lançador é fechada com o quiosque aberto
- **THEN** o navegador encerra junto com os servidores

#### Scenario: Navegador não sobe
- **WHEN** o processo do navegador encerra logo depois de aberto
- **THEN** o lançador sai com erro e encerra os servidores

### Requirement: Conferência da demo confere o dono da porta
A conferência antes do evento SHALL considerar uma porta como da demo só quando o executável do processo dono da porta for o `llama-server` da pasta da demo, comparando o caminho inteiro (14º ciclo do Mantis, 58459efb, D24).

#### Scenario: llama-server de outra pasta
- **WHEN** um `llama-server.exe` de outra pasta responde `/health` e `/props` na porta 8080
- **THEN** a conferência informa a porta como ocupada por outro programa

#### Scenario: Outro programa imita a demo
- **WHEN** um processo que não é `llama-server` responde `/health` e `/props` na porta 8080
- **THEN** a conferência informa a porta como ocupada por outro programa

### Requirement: Endereço do Zé só local
Os parâmetros `?ze=` e `?zebase=` SHALL aceitar só `http://127.0.0.1:<porta>` ou `http://localhost:<porta>`, com a porta entre 1 e 65535; outro valor SHALL ser ignorado e o endereço padrão usado (14º ciclo do Mantis, e383a77f).

#### Scenario: Porta fora da faixa
- **WHEN** a página abre com `?ze=http://127.0.0.1:99999`
- **THEN** o jogo usa o endereço padrão do Zé

#### Scenario: Endereço externo
- **WHEN** a página abre com `?ze=https://exemplo.com`
- **THEN** o jogo usa o endereço padrão do Zé

### Requirement: Servidor que não sobe encerra a demo como erro
Se um servidor não puder ser aberto, o lançador SHALL encerrar os servidores já abertos e sair com erro que diga qual servidor falhou, sem exceção crua (rodada 3 do re-ataque do 14º ciclo do Mantis, D25).

#### Scenario: Servidor base não abre
- **WHEN** o servidor do Zé abre e o servidor base falha ao abrir
- **THEN** o lançador encerra o servidor do Zé, não abre o navegador e sai com erro citando a porta 8081

### Requirement: Teclas de saída presas no quiosque
Enquanto o quiosque estiver aberto, o lançador SHALL prender no Windows as teclas que a página não consegue bloquear: Win, qualquer tecla com Alt, qualquer tecla com Ctrl (menos Ctrl+Shift+Z, que zera o placar) e as teclas F1 a F12 (menos F2, o painel técnico). A trava SHALL sair quando a demo encerra. Ctrl+Alt+Del segue livre para o operador (resíduo de 0cebfcf8, D32).

#### Scenario: Alt+F4 no quiosque
- **WHEN** o visitante aperta Alt+F4, Alt+Tab, Ctrl+W ou a tecla Win com o jogo aberto
- **THEN** a tecla não chega ao Windows nem ao navegador, e o jogo continua na tela

#### Scenario: Teclas do jogo passam
- **WHEN** o visitante aperta as setas, Enter, Esc, F2 ou Ctrl+Shift+Z
- **THEN** a tecla chega ao jogo como antes

#### Scenario: Demo encerrada solta o teclado
- **WHEN** a demo encerra, por erro ou pelo operador
- **THEN** a trava sai e o teclado volta ao normal

#### Scenario: Alt perdida não prende o jogo
- **WHEN** o operador aperta Ctrl+Alt+Del e volta, e a trava não vê a Alt subir
- **THEN** sem a Alt se repetir por mais de 1,5 s, as setas e o Enter voltam a chegar ao jogo
