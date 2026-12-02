# Proposal

## Why

A segunda rodada da auditoria de UX/UI (`docs/auditoria-ux/rodada-2/README.md`, 02/12/2026) olhou as 18 telas do jogo em 20 resoluções e achou 9 problemas:
- 3 graves:
  - celular deitado quebrado em quase todas as telas;
  - desenho cortado em tablets largos;
  - crédito CC BY 4.0 coberto pela navegação.
- 3 maiores:
  - navegação fixa sobre o conteúdo da história em notebooks;
  - formas deformadas na coluna estreita;
  - bastidores rolando em notebook, com texto menor que 24 px.
- 3 notas:
  - ilustrações miúdas no celular;
  - botões quebrando linha em celulares baixos;
  - telas grandes sem aproveitar o espaço.

O usuário pediu para corrigir tudo, do grave à nota, com um commit antes e outro depois de cada correção.

## What Changes

- **R2-03:** o crédito do desenho real sobe para fora da faixa da navegação.
- **R2-04:** as cenas da história em tela larga reservam a faixa de cima ("Jogar agora") e a de baixo ("‹ Voltar / Próximo ›" e a barra do estande). Nenhuma ilustração entra nelas.
- **R2-02:**
  - Em tablet deitado e notebook estreito, de 901 a 1280 px, o quadro do desenho encolhe para a coluna lateral caber.
  - Em tablet em pé até 1100 px de largura, como o iPad Pro de 1024×1366, o jogo usa a coluna única.
- **R2-01:** o celular deitado (altura até 500 px) ganha layout próprio:
  - controles fixos compactos nos cantos;
  - abertura em duas colunas;
  - desenho com o quadro do tamanho da altura ao lado das ferramentas;
  - charada, apelido, placar e veredito rolando sem nada atrás da barra.
- **R2-05:** a folha do capítulo "desenho" e a grade de pesos da QLoRA mantêm a proporção na coluna estreita.
- **R2-06:** os bastidores cabem sem rolar de 1280×720 para cima, com texto de ao menos 24 px.
- **R2-07:**
  - a nuvem e o pote da destilação, o mapa da engenharia e o cartão da quantização crescem no celular;
  - "1,83 GB" não quebra;
  - o rótulo do pote não é cortado.
- **R2-08:** em celulares baixos:
  - "Começar partida" e "Próxima rodada →" não quebram linha;
  - "‹ Voltar" não encosta em "JOGAR!" no convite.
- **R2-09:** em tablets em pé e telas grandes (a partir de 2200×1200), o texto e os cartões crescem com a tela.

## Capabilities

### Modified Capabilities
- `layout-responsivo`: os requisitos acima (delta ADDED).

## Fora do escopo

- Zoom do navegador de 200% e 400%, e leitor de tela de ponta a ponta: a auditoria não os cobriu.
- Mudar o conteúdo ou a ordem dos capítulos: só muda o layout.
