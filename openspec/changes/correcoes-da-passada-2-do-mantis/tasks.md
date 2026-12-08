## 1. B1: tokens especiais do Qwen3 na pergunta

- [x] 1.1 Teste e correção em Python (`entrada_pergunta`)
- [x] 1.2 Casos no contrato `contratos/conversa.json`
- [x] 1.3 Teste e correção em TypeScript (`entradaPergunta`)

## 2. B2: placar sem apelido bloqueado gravado

- [x] 2.1 Teste e correção: o placar não mostra partida com apelido que não passa pela regra do apelido

## 3. B3 (ciclo completo do Mantis, achado 358ca0bd): disfarces na lista de bloqueio

- [x] 3.1 Teste e correção: letras separadas e dígitos no lugar de letras são bloqueados

- [ ] 3.2 Teste e correção: caracteres invisíveis, `@` e letras cirílicas/gregas parecidas (2º ciclo do Mantis: 878ec9b3, 7111ba09 e parte de 358ca0bd)

## 4. Conferência

- [ ] 4.1 Ciclo completo do Mantis (todas as skills) sobre o código corrigido, sem achados abertos
