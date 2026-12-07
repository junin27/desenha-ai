# Spec Delta

## Purpose

Uma única fonte para a configuração do llama-server e dos arquivos da demo, para o app, os scripts e o pacote Python não discordarem (revisão de código de 04/12/2026, achado 8).

## ADDED Requirements

### Requirement: Configuração da demo numa fonte só
A configuração da demo (host, porta do Zé, porta do modelo base, limite de tokens, temperatura, penalidade de repetição, tempo-limite do pedido e nomes dos dois GGUF) SHALL estar em `desenha_ml.demo.configuracao`. `preparar_demo.py`, `iniciar_demo.py` e `conferir_demo.py` SHALL usar essas constantes. O gerador de contratos SHALL gravá-las em `contratos/demo.json`, e os testes do app SHALL conferir que o narrador e os endereços do Zé usam os mesmos valores.

#### Scenario: App e Python com a mesma configuração
- **WHEN** os testes do app rodam sobre `contratos/demo.json`
- **THEN** a URL, o limite de tokens, a temperatura, a penalidade e o tempo-limite do narrador são iguais aos do contrato

#### Scenario: Scripts com os mesmos nomes de GGUF
- **WHEN** `preparar_demo.py` grava os modelos e `iniciar_demo.py` os procura
- **THEN** os dois usam os nomes de `desenha_ml.demo.configuracao`
