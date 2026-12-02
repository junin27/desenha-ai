## Why

Quem abre o jogo pelo LinkedIn abre no celular, e hoje o jogo não é jogável lá. A auditoria de 02/12/2026 (medida no navegador a 375×812 e 768×1024) achou: no celular, o título começa em x=-37 e "Jogar!" em x=-24; o quadro de desenho (466 px) começa em x=212 e passa da tela; "Limpar" (x=266), "Pronto!" (x=441), "Mouse" (x=855), "Mão" (x=1011) e "Próxima rodada →" (x=481) ficam fora da tela; o placar e o apelido com "Pergunte ao Zé" saem pelos dois lados. No tablet, o quadro termina em x=809 (tela de 768) e "Mouse", "Mão" e "Próxima rodada →" ficam fora. A causa é uma só: `estilo.css`, `vitrine.css` e `ze.css` não têm nenhuma `@media` de largura (a única é `prefers-reduced-motion`), então o layout só encolhe e nunca se reorganiza. Também, em todos os tamanhos, "Voz do Zé" e "Bastidores" têm 40 px de altura e os botões de espessura 34 px e de cor 26 px, abaixo dos 44 px do critério 2.5.8 do WCAG 2.2.

Contribui para ambas as disciplinas só como apresentação: é o que um avaliador do portfólio vê primeiro.

## What Changes

- **Faixa estreita (largura ≤ 900 px):** as telas passam a se reorganizar em uma coluna: abertura (título em duas linhas, botões empilhados, Zé menor, balão fora de cima dos botões, só 2 desenhos de exemplo), apelido + modo + "Pergunte ao Zé" (o painel do Zé vai para baixo do formulário), desenho (paleta numa faixa acima, quadro com a largura da tela, "Limpar"/"Pronto!" abaixo dele), veredito e placar.
- **Alvos de toque ≥ 44 px** em telas de toque (`pointer: coarse`) e na faixa estreita: "Voz do Zé", "Bastidores", espessuras, cores, "Som". Em desktop com mouse, só "Voz do Zé" e "Bastidores" sobem para 44 px de altura.
- **Rolagem vertical permitida só na faixa estreita** e só nas telas de apelido, veredito e placar, onde a coluna única não cabe em 812 px (ver `design.md`, D2). A abertura e o desenho continuam sem rolagem.
- Teste automático que mede, em 375×812 e 768×1024, que nenhum botão sai da tela horizontalmente.

## Capabilities

### New Capabilities
- `layout-responsivo`: como as telas do jogo se reorganizam em tela estreita e o tamanho mínimo dos alvos de toque.

### Modified Capabilities
<!-- Nenhuma: as specs vivas em openspec/specs/ não tratam de layout. As changes jogo-web e vitrine-viva ainda não foram arquivadas; esta change só acrescenta requisitos, sem alterar os deles. -->

## Impact

- Código: `app/src/estilo.css`, `app/src/presentation/vitrine/vitrine.css` e `abertura.css`, `app/src/presentation/ze/ze.css`; possivelmente um atributo de classe em `interface-do-jogo.ts` e nas telas de `presentation/telas/` para esconder o 3º desenho. Sem mudança em `domain`, `application` ou `infrastructure`.
- Testes: vitest com medidas de geometria (happy-dom não calcula layout; ver `design.md`, D4) e conferência no navegador.
- `app/dist` regenerado (`scripts/copiar_modelos.sh`, build, `git add -f -A app/dist`).

## Fora do escopo (NÃO entra)

- Mudar o layout em 1366×768, 1920×1080 e 1280×600 (têm de ficar idênticos; tarefa de regressão).
- Mudar o crédito "Quick, Draw! · CC BY 4.0" (a licença exige que apareça; só pode mudar de posição e ficar visível, nunca sob outro botão).
- Redesenhar a vitrine de 11 capítulos e seus portais em tela estreita (a história continua com o layout atual; só a abertura é tratada). Fica como follow-up se o usuário quiser.
- Modo mão em celular (a câmera frontal e o gesto exigem outra decisão de UX; no celular o modo "Mão" continua oferecido como hoje).
- Orientação paisagem de celular (ex.: 812×375) e telas menores que 360 px.
- Novas cores, fontes ou animações; contraste (não auditado ainda).
- Treino, dataset, avaliação e o Zé.
