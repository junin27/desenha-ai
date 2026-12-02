# Design

## Contexto
Os achados e as folhas de contato estão em `docs/auditoria-ux/rodada-2/`. Os rótulos (R2-01…R2-09) são os do relatório.

## Decisões

**D1. Um commit antes e outro depois de cada correção** (pedido do usuário, como na change anterior):
- primeiro o teste que falha (`test`), depois a correção (`fix`);
- o envio ao GitHub só acontece com `verificar.sh` verde, depois do par;
- reverter um achado é reverter o commit dele.

**D2. Prova em duas camadas.**
- O happy-dom não calcula layout. Por isso o vitest prova que as regras existem no CSS, como na change anterior.
- A geometria é medida em Chrome headless nas 20 resoluções, com os scripts de `docs/auditoria-ux/rodada-2/scripts/`. A medida de antes e depois entra no relatório.

**D3. Faixas de reserva da tela larga (R2-03, R2-04).**
- Duas medidas em `vitrine.css`:
  - `--reserva-de-cima`: `3vh` mais a altura de "Jogar agora";
  - `--reserva-de-baixo`: `3vh` mais a altura da navegação.
- As ilustrações que ficam perto das bordas usam `min()`/`max()` com essas medidas. Assim, em tela alta nada muda, e em tela baixa elas sobem ou encolhem:
  - crédito, corrente da LSTM, barras da CNN, legenda e "antes → depois" da QLoRA;
  - bits e CPU da quantização, mapa de hexágonos e selos da engenharia;
  - o Zé.

**D4. Tablet em pé usa a coluna única (R2-02, R2-09).**
- A faixa estreita passa a ser `(max-width: 900px), (max-width: 1100px) and (orientation: portrait)`.
- Com isso, o iPad Pro (1024×1366) deixa de receber o layout de PC numa tela alta.
- Em tela estreita e alta (altura de 900 px ou mais), o texto base cresce com a largura.

**D5. Desenho entre 901 e 1280 px (R2-02).**
- O quadro passa a ter `min(58vh, 600px, 100vw − 600px)`, que é o espaço que sobra depois do painel e da lateral.
- A linha do relógio pode quebrar.

**D6. Celular deitado em arquivo próprio (R2-01).**
- `layout-deitado.css` é importado depois de `layout-estreito.css` e vale para `(max-height: 500px) and (orientation: landscape)`.
- **Controles fixos compactos nos cantos:**
  - "Jogar agora" em cima à direita;
  - "‹ Voltar / Próximo ›" em cima à esquerda;
  - "Voz / Bastidores" embaixo à direita.
- **Cenas:** reservam 60 px em cima e embaixo.
- **Abertura:** duas colunas. À esquerda ficam título e crédito; à direita, botões e Zé. Os desenhos decorativos saem.
- **Desenho:**
  - `.coluna-do-quadro` e `.lateral` viram `contents`;
  - o quadro fica na primeira coluna, com o lado igual à altura livre e `sticky`;
  - o resto rola na segunda coluna.

**D7. Proporção na coluna (R2-05).**
- A folha do desenho real ganha `aspect-ratio: 1`.
- Na faixa estreita, a cena da QLoRA vira uma grade de duas colunas: o adaptador A ao lado dos pesos, e o B em cima dos pesos. A grade de pesos fica com proporção de 10 por 6, porque são 60 pesos.

**D8. Telas grandes (R2-09).** De 2200×1200 para cima, `--texto-base` e `--texto-grande` sobem até 48 e 76 px, e os cartões, até 1400 px.
