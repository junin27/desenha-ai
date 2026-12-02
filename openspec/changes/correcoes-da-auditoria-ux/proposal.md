# Proposal

## Why

A auditoria de UX/UI de 02/12/2026 (`docs/auditoria-ux/README.md`, feita com a skill ux-ui-audit em 5 tamanhos de tela) achou 8 problemas:
- 2 graves: charadas de reserva sem acento, e os capítulos da história quebrados no celular;
- 3 de acessibilidade (WCAG 4.1.2, 3.3.2 e 4.1.3);
- 3 notas de usabilidade e do padrão do projeto.

O usuário pediu para corrigir todos, com um commit antes e outro depois de cada correção, para ter histórico e poder reverter qualquer uma.

## What Changes

- **03:** a cena visível da vitrine deixa de ter `aria-hidden`; só as cenas escondidas continuam marcadas.
- **04:** os campos do apelido, da pergunta ao Zé e da busca do placar ganham nome acessível.
- **05:** palpites ao vivo, cronômetro e veredito passam a ser anunciados ao leitor de tela por regiões vivas.
- **06:** "Começar partida" desabilitado passa a dizer o que falta.
- **07:** na faixa estreita, o texto dos botões do desenho sobe de 22 px para 24 px.
- **01:** as charadas de reserva do jogo são acentuadas, com um teste que reprova charada sem acento.
- **02:** na faixa estreita (abaixo de 900 px), os capítulos da história ficam em coluna única, com o cartão inteiro legível e nada saindo pela lateral.
- **08:** na abertura em tablet em pé, o espaço de baixo deixa de ficar vazio.

## Capabilities

### Modified Capabilities
- `interface-do-jogo`: nomes acessíveis, anúncios, explicação do botão de começar e charadas acentuadas (spec ainda dentro da change `jogo-web`; delta ADDED).
- `vitrine-da-abertura`: cena visível acessível ao leitor de tela (spec dentro de `vitrine-viva`; delta ADDED).
- `layout-responsivo`: capítulos em coluna única, botões de 24 px e abertura no tablet (spec dentro de `layout-responsivo`; delta ADDED).

## Fora do escopo

- Corrigir o dataset de treino do Zé (`notebooks/resultados/dataset_slm`): só o arquivo de reserva que o jogo usa.
- Leitor de tela de ponta a ponta, zoom de 200%/400% e alto contraste: a auditoria não os cobriu.
