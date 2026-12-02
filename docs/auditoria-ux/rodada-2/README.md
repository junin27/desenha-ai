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
