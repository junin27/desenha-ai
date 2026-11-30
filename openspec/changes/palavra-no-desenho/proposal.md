# Proposal

## Why

No estande (30/11/2026), quem não adivinha a charada fica parado diante do quadro sem saber o que desenhar, e a rodada vira tempo perdido. O usuário pediu que, ao passar para a tela de desenho, a palavra certa já apareça: a charada continua sendo o desafio da tela anterior, e o desenho sempre acontece.

## What Changes

- A tela de desenho mostra a palavra da rodada em destaque ("Desenhe: vaca"), acima da charada.
- A tela da charada continua sem a palavra: ela só aparece depois do clique que leva ao desenho.

## Capabilities

### Modified Capabilities
- `interface-do-jogo`: nova regra da palavra a desenhar na tela de desenho (a spec ainda vive na change `jogo-web`, não arquivada; por isso o delta é ADDED).

## Fora do escopo

- Esconder ou revelar a palavra aos poucos, ou dar pontos diferentes a quem adivinhou.
- Qualquer mudança no veredito, na pontuação ou no filtro de vazamento da charada.
