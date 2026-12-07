# inicializacao-da-demo Specification

## Purpose

Manter o visitante dentro do jogo no estande: a tela cheia do navegador não se desfaz pelo teclado (revisão de código de 04/12/2026, achado 4).

## Requirements

### Requirement: Navegador em modo quiosque
Os argumentos do navegador da demo SHALL incluir `--kiosk`, além do modo aplicativo (`--app`), da tela cheia e do perfil próprio do estande. Isso vale para o Chrome e para o Edge. Com `--kiosk`, F11 e Esc SHALL não tirar o jogo da tela cheia.

#### Scenario: Argumentos com quiosque
- **WHEN** a demo monta os argumentos para `http://127.0.0.1:8080/` com a pasta de perfil "perfil"
- **THEN** a lista contém `--kiosk`, `--app=http://127.0.0.1:8080/`, `--start-fullscreen` e `--user-data-dir=perfil`

#### Scenario: Edge também em quiosque
- **WHEN** o Chrome não está instalado e a demo abre o Edge
- **THEN** o Edge recebe os mesmos argumentos, com `--kiosk`

### Requirement: Configuração da demo numa fonte só
A configuração da demo (host, porta do Zé, porta do modelo base, limite de tokens, temperatura, penalidade de repetição, tempo-limite do pedido e nomes dos dois GGUF) SHALL estar em `desenha_ml.demo.configuracao`. `preparar_demo.py`, `iniciar_demo.py` e `conferir_demo.py` SHALL usar essas constantes. O gerador de contratos SHALL gravá-las em `contratos/demo.json`, e os testes do app SHALL conferir que o narrador e os endereços do Zé usam os mesmos valores.

#### Scenario: App e Python com a mesma configuração
- **WHEN** os testes do app rodam sobre `contratos/demo.json`
- **THEN** a URL, o limite de tokens, a temperatura, a penalidade e o tempo-limite do narrador são iguais aos do contrato

#### Scenario: Scripts com os mesmos nomes de GGUF
- **WHEN** `preparar_demo.py` grava os modelos e `iniciar_demo.py` os procura
- **THEN** os dois usam os nomes de `desenha_ml.demo.configuracao`
