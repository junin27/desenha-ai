# Auditoria de UX/UI — Rodada 2 (02/12/2026)

Segunda passada da skill `ux-ui-audit` depois das correções da rodada 1 (`correcoes-da-auditoria-ux`). Desta vez olhei **tela por tela**, em **20 resoluções**: 18 telas e mais 15 estados rolados, num total de 493 capturas.

- **Celular em pé:** 360×800, 375×667, 390×844, 412×915, 430×932 e 360×640.
- **Celular deitado:** 844×390 e 667×375.
- **Tablet:** 768×1024, 820×1180, 1024×768, 1180×820 e 1024×1366 (iPad Pro).
- **PC:** 1280×600, 1280×720, 1366×768, 1440×900, 1536×864, 1920×1080 e 2560×1440.

As folhas de contato, uma por tela com todas as resoluções lado a lado, estão em [`folhas/`](folhas/). As medidas de sobreposição estão em [`medidas-sobreposicao/`](medidas-sobreposicao/) e os scripts em [`scripts/`](scripts/).

## Resumo

- **Métricas automáticas limpas em todas as resoluções:** nenhuma falha real de contraste, nenhum alvo menor que 24 px e nenhuma rolagem horizontal do documento.
- **Botões da abertura:** visíveis aos 15 s nas 20 resoluções.
- **Onde estão os problemas:** em três faixas que a rodada 1 não cobria.
  - **Celular deitado:** quase tudo quebra.
  - **Tablets com mais de 900 px de largura:** recebem o layout de PC sem caber nele.
  - **Navegação fixa da história** ("‹ Voltar / Próximo ›" e "Jogar agora"): cobre conteúdo em notebooks.

## Achados

### R2-01 · Grave · celular deitado (667×375 e 844×390), quase todas as telas

- **O que acontece:**
  - A abertura corta o título, e o Zé e o balão ficam sob a barra de baixo.
  - Nos capítulos, "‹ Voltar" fica em cima do texto do cartão; a medição pegou 4 ou mais palavras cobertas em 8 capítulos.
  - Na tela de desenho, o quadro fica quase todo fora da tela e não dá para desenhar.
  - "DESENHAR!" (charada) e "JOGAR!" (convite) ficam atrás da barra "Voz / Bastidores".
  - Os cartões do apelido e do placar transbordam.
- **Por quê:** o layout estreito só olha a largura (até 900 px). Deitado, o celular tem largura de "PC" e altura de 375 px.
- **Correção:** criar uma faixa por altura (`max-height: 500px`) com coluna rolável, navegação compacta e o quadro do desenho dimensionado pela altura.
- **Evidência:** todas as folhas, colunas 667×375 e 844×390.

### R2-02 · Grave · tablets largos (1024×768, 1180×820 e 1024×1366) na tela de desenho

- **O que acontece:** a coluna da direita (palpites, balão do Zé, "Mouse / Mão") sai cortada pela borda.
- **No 1024×1366:** a grade e as barras da CNN também cortam, tudo fica miúdo e o layout de PC aparece numa tela alta.
- **Correção:** a grade do desenho precisa encolher as colunas até 1024 px, ou o tablet em pé (altura > largura) deve usar a coluna única.
- **Evidência:** `folhas/14-desenho.jpg` e `folhas/04-cap-cnn.jpg`.

### R2-03 · Grave · crédito do desenho real coberto (licença CC BY 4.0)

- **O que acontece:** no capítulo "desenho", a linha "Desenho real de … · Quick, Draw! · CC BY 4.0" fica sob "‹ Voltar".
- **Onde:** 1024×768, 1180×820, 1024×1366, 1280×600, 1280×720, 1366×768 e 1440×900.
- **Por que é grave:** a atribuição é exigência da licença.
- **Correção:** subir o crédito, ou reservar a faixa da navegação na cena.

### R2-04 · Maior · navegação fixa sobre conteúdo da história em notebooks

- **LSTM:** "‹ Voltar" e "Próximo ›" sobre os rótulos "(Δx, Δy, ✎)" em 1024×768, 1180×820, 1280×600, 1280×720 e 1366×768. Também em 768×1024 e 820×1180.
- **"Jogar agora":**
  - em cima de "rede · ONNX" (engenharia) em 1280×600, 1280×720, 1366×768 e 1536×864;
  - em cima dos bits da quantização em 1280×600.
- **Em 1280×600:** "Próximo ›" sobre a última barra da CNN ("raio") e sobre "formato certo: 78,3% →" (QLoRA).
- **Correção:** dar às cenas uma margem de baixo igual à altura da navegação, e ao canto de "Jogar agora" uma área livre.

### R2-05 · Maior · formas deformadas na coluna estreita

- **O que acontece:** a folha do capítulo "desenho" vira uma faixa alta e fina no celular e no tablet em pé, e a grade de pesos da QLoRA vira barras finas.
- **Correção:** usar `aspect-ratio` nesses elementos na faixa estreita.

### R2-06 · Maior · bastidores rolam em notebooks e têm texto pequeno

- **Rolagem:** a tela rola em 1280×720 (777 de 638 px), 1366×768 (778 de 684) e 1536×864 (782 de 777). Isso quebra a regra de não rolar em 1366×768.
- **Texto abaixo de 24 px (35 itens):**

| Tamanho | Itens | Onde   |
| ------- | ----- | ------ |
| 18 px   | 17    | tabela |
| 20 px   | 14    |        |
| 22 px   | 4     |        |

- **Correção:** reduzir espaçamentos e subir o texto para 24 px. A tabela pode virar uma lista em duas colunas.

### R2-07 · Nota · ilustrações miúdas no celular

- **O que acontece:** a nuvem e o pote da destilação, o mapa de hexágonos da engenharia e o cartão do arquivo da quantização ficam pequenos.
- **Quantização:** "1,83 GB" quebra a linha.
- **Destilação:** o rótulo "aluno · Qwen3 1,7B" fica cortado em 1024 px de largura.

### R2-08 · Nota · celulares baixos (360×640 e 375×667)

- **O que acontece:**
  - No convite, "‹ Voltar" encosta em "JOGAR!" com a tela no topo; depois de rolar, eles se separam.
  - No apelido, "COMEÇAR PARTIDA" quebra em duas linhas e fica abaixo da dobra em 360×640.
  - No veredito, a seta de "PRÓXIMA RODADA →" vai para a linha de baixo.

### R2-09 · Nota · telas grandes não aproveitam o espaço

- **Onde:** na charada, no placar e nos bastidores em 1024×1366, 820×1180 e 2560×1440.
- **O que acontece:** o cartão fica pequeno, com texto miúdo e muito espaço vazio. O conteúdo não cresce junto com a tela.

## Falsos positivos (conferidos e descartados)

- **Barra "Voz / Bastidores" sobre conteúdo nas telas que rolam no celular:** as capturas `-rolada` mostram que o fim do conteúdo passa por cima da barra e fica alcançável.
  - Exemplos: desenho, apelido, placar e convite em 360×640.
- **Zé dos capítulos "jogo" e "Zé" encostado na barra de baixo em PC:** só os pés da ilustração; nada clicável nem legível.
- **Capturas do desenho e do veredito no celular aparecendo roladas:** o teste de Tab moveu o foco. Isso é artefato da medição.

## O que funciona

- **Medições:** contraste, alvos de 24 px e ausência de rolagem horizontal nas 20 resoluções.
- **PC de 1366×768 para cima:** o jogo (apelido → charada → desenho → veredito → placar) funciona sem cortes.
- **Celular em pé:** os capítulos da história viraram coluna legível. O gesto rola antes de trocar, e a rolagem alcança todo o conteúdo.
- **Rodada 1:** as correções seguem valendo (nomes acessíveis, anúncios, charadas acentuadas).

## Por onde começar (impacto ÷ esforço)

1. **R2-03:** crédito CC BY coberto. É uma regra de CSS e é exigência da licença.
2. **R2-04:** margem para a navegação fixa. Resolve vários capítulos de uma vez.
3. **R2-02:** desenho em tablets largos, porque o jogo fica inutilizável ali.
4. **R2-01:** faixa para celular deitado. É o maior esforço e afeta todas as telas.
5. **R2-06**, depois **R2-05**, depois as notas.

## Método e limites

- **Ferramenta:** Chrome headless via CDP (`scripts/auditar_v2.mjs`). O fluxo completo é:
  - abertura amostrada de 0,6 s a 15 s;
  - os 10 capítulos;
  - apelido e 3 rodadas com desenho;
  - placar final, recarga, placar e bastidores.
- **Rolagem:** cada tela rolável também é capturada no fim da rolagem.
- **Probes da skill:** core, heurísticas, percepção, foco (após Tab real) e LTR.
- **Sobreposição:** `scripts/sobreposicao.mjs` mede retângulos dos controles fixos contra o conteúdo visível.
- **Limites:**
  - As capturas são estáticas, então as animações foram vistas por amostragem.
  - Nenhum leitor de tela real foi usado.
  - O celular deitado foi emulado (`mobile: true`), sem barra do navegador real.
  - As execuções em paralelo atrasam animações. A conclusão "botões somem" foi refeita em 4 tentativas seguidas e descartada.

## Depois das correções (03/12/2026, change `correcoes-da-auditoria-ux-2`)

Cada achado tem um commit com o teste que falha e outro com a correção. As tarefas estão em `openspec/changes/correcoes-da-auditoria-ux-2/tasks.md`.

A remedição usou `scripts/foto.mjs` nas mesmas 20 resoluções, uma por vez, com o servidor de desenvolvimento. As folhas de contato do depois estão em [`folhas-depois/`](folhas-depois/).

| Achado | Antes | Depois |
|---|---|---|
| R2-01 celular deitado | título cortado, navegação sobre o texto, quadro fora da tela, "DESENHAR!" e "JOGAR!" atrás da barra | `layout-deitado.css`: controles compactos nos cantos (24 px), abertura em duas colunas, quadro do tamanho da altura ao lado das ferramentas, charada rolando e convite inteiro sem rolar. 0 sobreposições nas telas que não rolam, em 667×375 e 844×390 |
| R2-02 tablets largos | coluna do desenho cortada em 1024×768, 1180×820 e 1024×1366 | quadro `min(58vh, 600px, 100vw − 600px)` entre 901 e 1280 px; tablet em pé de até 1100 px na coluna única. Nada fora da tela |
| R2-03 crédito CC BY | sob "‹ Voltar" de 1024 a 1440 px | acima da faixa da navegação em todas as resoluções; na abertura de celular baixo, acima da barra |
| R2-04 navegação fixa | rótulos da LSTM, barras da CNN, mapa e bits sob os controles | faixas `--reserva-de-cima` e `--reserva-de-baixo`; até 1400 px a navegação vai para a esquerda; os bits quebram linha. 0 sobreposições de 1024×768 a 2560×1440 |
| R2-05 formas deformadas | folha fina e pesos em barras | folha quadrada; QLoRA em grade (A ao lado dos pesos, B em cima) |
| R2-06 bastidores | rolavam em 1280×720, 1366×768 e 1536×864; 35 textos abaixo de 24 px | sem rolagem e 0 textos abaixo de 24 px nas três resoluções (medido no painel) |
| R2-07 ilustrações miúdas | nuvem, pote, mapa e cartão pequenos; "1,83 GB" quebrando | ocupam a coluna; o rótulo do pote fica com 24 px e quebra em duas linhas, em vez de encolher até 16 px |
| R2-08 celulares baixos | botões quebrando e "‹ Voltar" sobre "JOGAR!" | botões numa linha, Zé do convite menor, cartões das redes empilhados até 420 px |
| R2-09 telas grandes | conteúdo do tamanho de 1920 | `tela-grande.css` a partir de 2200×1200: texto até 48/76 px, cartão de 1400 px e quadro de 840 px |

**Números por resolução** (antes = rodada 2; depois = remedição de 03/12). "Sobreposições em tela fixa" conta só as telas que não rolam, porque nas que rolam o conteúdo passa sob a barra fixa de propósito (falso positivo conhecido). "Todas" inclui essas telas; subir em alguns celulares vem de telas que ficaram mais altas e passaram a rolar, não de controle novo sobre texto.

| Resolução | Sobreposições em tela fixa (antes → depois) | Todas | Fora pela lateral | Texto < 24 px | Rola em tela larga |
|---|---|---|---|---|---|
| 360x800 | 4 → 0 | 58 → 57 | 0 → 0 | 0 → 0 | - → - |
| 375x667 | 6 → 0 | 54 → 65 | 0 → 0 | 0 → 0 | - → - |
| 390x844 | 4 → 0 | 57 → 58 | 0 → 0 | 0 → 0 | - → - |
| 412x915 | 2 → 0 | 45 → 47 | 0 → 0 | 0 → 0 | - → - |
| 430x932 | 0 → 0 | 41 → 35 | 0 → 0 | 0 → 0 | - → - |
| 360x640 | 6 → 0 | 59 → 60 | 0 → 0 | 0 → 0 | - → - |
| 844x390 | 8 → 0 | 72 → 25 | 0 → 0 | 0 → 0 | - → - |
| 667x375 | 6 → 0 | 94 → 29 | 0 → 0 | 0 → 0 | - → - |
| 768x1024 | 0 → 0 | 45 → 48 | 0 → 0 | 0 → 0 | - → - |
| 820x1180 | 1 → 0 | 52 → 32 | 0 → 0 | 0 → 0 | - → - |
| 1024x768 | 11 → 0 | 11 → 0 | 4 → 0 | 0 → 0 | - → - |
| 1180x820 | 10 → 0 | 10 → 0 | 3 → 0 | 0 → 0 | - → - |
| 1024x1366 | 11 → 0 | 11 → 27 | 6 → 0 | 0 → 0 | - → - |
| 1280x600 | 14 → 0 | 14 → 0 | 0 → 0 | 0 → 0 | - → - |
| 1280x720 | 10 → 0 | 10 → 0 | 0 → 0 | 0 → 0 | - → - |
| 1366x768 | 10 → 0 | 10 → 0 | 0 → 0 | 0 → 0 | - → - |
| 1440x900 | 6 → 0 | 6 → 0 | 0 → 0 | 0 → 0 | - → - |
| 1536x864 | 6 → 0 | 6 → 0 | 0 → 0 | 0 → 0 | - → - |
| 1920x1080 | 4 → 0 | 4 → 0 | 0 → 0 | 0 → 0 | - → - |
| 2560x1440 | 3 → 0 | 3 → 0 | 0 → 0 | 0 → 0 | - → - |

**Achados novos na remedição, já corrigidos:**
- Textos de 18 px nos controles do celular deitado.
- O rótulo do pote a 16 px.
- O "JOGAR!" do convite deitado começava atrás da barra.
- O crédito da abertura ficava sob a barra em 360×640 e 375×667.
- "Jogar agora" cobria o título do convite em tablet em pé.
- Os bits da quantização passavam da borda em 1024×768.
- O "Início" do placar ficava sob a barra em 1280×600.
- O balão do Zé, na tela de desenho, ficava sob a barra em 1280×600 (relógio de 96 px nessa faixa).
- 3 charadas de reserva traziam "O que e o que é" sem acento.

**O que continua aparecendo e é esperado:** nas telas que rolam no celular, o conteúdo passa por baixo da barra fixa durante a rolagem. As capturas `-rolada` mostram que o fim de cada uma fica alcançável e livre.

As 35 folhas de contato da remedição têm [somas SHA-256](folhas-depois/SHA256SUMS). O teste de integridade confere os arquivos das 18 telas e dos estados rolados, além dos totais de sobreposições da coluna «antes» nas 20 resoluções.
