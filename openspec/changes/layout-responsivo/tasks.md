## 1. Base de teste

- [x] 1.1 Teste que falha: o arquivo `layout-estreito.css` existe, é importado por último e contém `@media (max-width: 900px)` (cenário "Nada fora da tela na faixa estreita")
- [x] 1.2 Estender `scripts/capturar_telas.mjs` (ou script novo `scripts/medir_layout.mjs`) para medir, em 375×812, 768×1024, 1366×768, 1920×1080 e 1280×600, os retângulos de botões, campos e quadro em cada tela e listar o que sai da tela; rodar e guardar a linha de base (ver os números do proposal.md)

## 2. Alvos de toque

- [x] 2.1 Teste que falha: "Voz do Zé" e "Bastidores" com `min-height: 44px`; espessura e cor com área ≥ 44 px na faixa estreita (cenários "Botões do canto" e "Espessura e cor no celular")
- [x] 2.2 Implementar (D5) e conferir com a medição da tarefa 1.2

## 3. Abertura

- [x] 3.1 Teste que falha: regras da faixa estreita para título em duas linhas, `.acoes-da-abertura` em coluna, `.posicao-3` oculto e crédito no fluxo (cenários de "Abertura em coluna única")
- [x] 3.2 Implementar D3 (título, botões, Zé menor com balão em linha própria, 2 desenhos, crédito por último)
- [x] 3.3 Conferir em 375×812 e 768×1024: nada fora da tela, balão e Zé sem cobrir botões, crédito visível (captura em `docs/capturas/`)
- [x] 3.4 Conferir que `entrada-da-abertura.ts` não fixa `left/top`; se fixar, adaptar só na faixa estreita

## 4. Desenho

- [x] 4.1 Teste que falha: `.tela-desenho`, `.coluna-do-quadro` e a paleta em coluna única na faixa estreita (cenários de "Desenho em coluna única")
- [x] 4.2 Implementar: paleta em faixa, quadro quadrado com a largura disponível, "Limpar"/"Pronto!" abaixo, seletor "Mouse"/"Mão" dentro da tela
- [x] 4.3 Conferir em 375×812 (sem rolagem) e 768×1024, com o desenho de uma linha ainda funcionando (coordenadas do ponteiro no quadro menor)

## 5. Apelido, veredito e placar

- [x] 5.1 Teste que falha: `.tela-inicio`, `.resultado` e `.tela-placar` em coluna única e `overflow-y: auto` só nelas (D2)
- [x] 5.2 Implementar: painel "Pergunte ao Zé" abaixo do formulário; "Próxima rodada →" alcançável; "Top 5", busca e "Jogar de novo" dentro da tela
- [x] 5.3 Conferir a rolagem vertical nessas 3 telas e que abertura e desenho continuam sem rolagem

## 6. Regressão e entrega

- [x] 6.1 Rodar a medição da tarefa 1.2 nas 3 telas largas e confirmar que o quadro mantém o tamanho (439, 594 e 342 px, tolerância de 2 px; a posição varia com a charada) e que nenhum botão sai da tela (cenário "Regressão em telas largas")
- [ ] 6.2 Pedir ao usuário que veja no Chrome as transições da abertura e do portal do apelido no celular emulado (o navegador do agente não mostra animação)
- [x] 6.3 Atualizar `docs/decisoes.md` (ponto de quebra, rolagem na faixa estreita) e registrar em `docs/continuacao.md` o que ficou fora (vitrine em celular, modo mão, contraste)
- [ ] 6.4 Verificação completa: `bash scripts/verificar.sh` (pytest, mypy, ruff, vitest, lint, typecheck, `openspec validate --all --strict`); regenerar `app/dist` (`bash scripts/copiar_modelos.sh`, `npm --prefix app run build`, `git add -f -A app/dist`); commits pequenos em Conventional Commits e `git push origin main` depois de cada um verde (nunca `--force`)
