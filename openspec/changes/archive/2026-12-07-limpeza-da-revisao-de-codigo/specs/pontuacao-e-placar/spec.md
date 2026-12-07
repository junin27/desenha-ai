# Spec Delta

## Purpose

Amarrar por contrato as constantes da partida que existem em Python e em TypeScript (revisão de código de 04/12/2026, achado 16).

## ADDED Requirements

### Requirement: Constantes da partida no contrato
`contratos/regras.json` SHALL trazer `rodadas_por_partida` e `palpites_por_rede`, gerados a partir das constantes do Python. Os testes do app SHALL reprovar se `RODADAS_POR_PARTIDA` ou `PALPITES_POR_REDE` do TypeScript forem diferentes do contrato.

#### Scenario: Constantes iguais
- **WHEN** os testes do app leem `contratos/regras.json`
- **THEN** `RODADAS_POR_PARTIDA` e `PALPITES_POR_REDE` do app são iguais a `rodadas_por_partida` e `palpites_por_rede` do contrato
