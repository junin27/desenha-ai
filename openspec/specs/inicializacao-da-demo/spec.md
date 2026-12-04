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
