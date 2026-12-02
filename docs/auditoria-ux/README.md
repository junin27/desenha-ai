# Desenha Aí, Sô! — Auditoria de UX/UI

Método: skill **ux-ui-audit** (uxbyissa, MIT; instalada em `~/.claude/skills/ux-ui-audit`), com as sondas oficiais `probe-core`, `probe-heuristics`, `probe-perception`, `probe-focus` (depois de um Tab real) e `probe-ltr`, mais passagem por capturas e passagem de leitura.
Telas: abertura, os 11 capítulos da história, apelido, charada, desenho, veredito, placar.
Tamanhos: 375×812 (celular), 768×1024 (tablet), 1280×600, 1366×768, 1920×1080.
Data: 02/12/2026 · build de `main` em `4205f5a`, servido em `localhost:4173` · Chrome headless (roteiro: `auditar_ux.mjs`, nesta pasta).
Padrão do projeto, que vale por cima da ferramenta: texto ≥ 24 px, sem rolagem em 1366×768 e 1920×1080, alvos de toque ≥ 44 px (spec `layout-responsivo`).

## Resumo

| Grave (Major) | Acessibilidade | Nota | Funciona bem |
|---|---|---|---|
| 2 | 3 | 3 | 7 |

Nenhum achado **crítico**: o fluxo principal (abertura → apelido → charada → desenho → veredito → placar) funciona do começo ao fim nos cinco tamanhos, sem rolagem horizontal em nenhuma tela.

## Achados

### 01 · Grave · charada de reserva (tela da charada e do desenho)
**62 das 161 charadas de reserva estão sem acento nenhum, e o público lê isso na tela.**
Sempre que o Zé falha ou a charada dele vaza a palavra, o jogo usa uma charada de reserva. Sem acento, o texto parece descuidado justamente na tela que mais se lê.
```
"Segura, peao, essa vai direto pro curral! Desenha logo a bichona malhada que vive
 pastando no cerrado e e mae do bezerro mais nervoso da fazenda"        (vaca)
"O que e, o que e, tem quatro pernas, duas antenas na cabeca que nao pegam sinal…"
"…e chora mUGidos grossos la na porteira"                                (vaca)
"Segura peao que la vem o laço sem corda, o bicho que nao tem perna…"   (cobra)
```
Contagem: 62 textos com mais de 40 caracteres sem nenhum acento; 65 com pelo menos uma palavra típica sem acento (`nao`, `e`, `mae`, `peao`, `cabeca`, `la`…). Fonte: `app/public/modelos/charadas_reserva.json`, que vem do dataset do Zé.
**Correção:** acentuar o arquivo (revisão humana, ou um script com lista de palavras e conferência manual), corrigir o "mUGidos" e acrescentar um teste que reprove charada de reserva sem acento.

### 02 · Grave · capítulos 2 a 11 da história, em 375×812
**No celular, os capítulos da história quebram: o cartão de texto fica com 158 px de largura, corta palavras no meio e passa da altura da tela.**
A vitrine é a porta de entrada do portfólio. Quem abre o link pelo celular vê títulos picados ("FILTR / OS / QUE / ENX / ER6 / AM") e o texto some atrás dos botões "‹ VOLTAR" e "PRÓXIMO ›", que não rolam.
```
cartão do capítulo da CNN    : x=15  largura=158  altura=974 (tela de 812, sem rolagem)
cartão do capítulo da LSTM   : altura 1150 · destilação: 1095 · engenharia: 1022
grade 28×28 (CNN)            : 188 → 529 (passa da borda direita, 375)
fichas "(Δx, Δy, ✎)" (LSTM)  : −14 e 381 (saem pelos dois lados)
hexágonos "Zé · llama.cpp"   : até x=421
título "SUA VEZ, SÔ!"        : −21 → 397
```
Captura: `375x812-04-cap-cnn.png`. A abertura e as telas do jogo já viram coluna única (change `layout-responsivo`), mas os capítulos não.
**Correção:** levar a coluna única para os capítulos abaixo de 900 px, com o cartão em cima (largura total) e a ilustração embaixo, menor; ou, na faixa estreita, deixar a cena do capítulo rolar na vertical.

### 03 · Acessibilidade · abertura · WCAG 4.1.2
**A cena da abertura tem `aria-hidden="true"`, mas contém os botões "JOGAR" e "VER TUTORIAL", que recebem foco.**
Quem usa leitor de tela chega aos dois botões pelo Tab, mas o leitor não os anuncia, porque estão dentro de uma região escondida. É a regra "aria-hidden-focus".
```
[data-cena="abertura"] aria-hidden="true"
foco por Tab real: 1º JOGAR, 2º VER TUTORIAL
```
`criarCena` (`cenas-da-historia.ts:65`) marca todas as cenas como `aria-hidden`.
**Correção:** tirar o `aria-hidden` da cena visível (ou só da abertura) e deixá-lo nas cenas escondidas; os enfeites já têm `aria-hidden` próprio.

### 04 · Acessibilidade · apelido e placar · WCAG 4.1.2 e 3.3.2
**Três campos não têm nome acessível: o apelido, a pergunta ao Zé e a busca do placar. O texto de exemplo é o único rótulo.**
O título "Qual é o seu apelido?" está visualmente perto, mas não ligado ao campo. O leitor de tela lê só "campo de edição", e o exemplo some quando a pessoa começa a digitar.
```
input.campo        accessibleName: ""  placeholder: "Ex.: Peão Veloz"
textarea           accessibleName: ""  placeholder: "Pergunte qualquer coisa ao Zé…"
input.campo (placar) accessibleName: ""
```
**Correção:** `aria-labelledby` apontando para o título do cartão, ou um `<label>` (pode ser só para leitor de tela).

### 05 · Acessibilidade · palpites, cronômetro e veredito · WCAG 4.1.3
**Nenhuma região viva na página: os palpites ao vivo, o cronômetro e o resultado da rodada não são anunciados.**
Quem não enxerga a tela não sabe o que as redes estão achando nem se acertou.
```
[aria-live] / [role=status] / [role=alert] na página: 0
```
**Correção:** `aria-live="polite"` na lista "O que as redes acham" (anunciando só o líder quando ele muda) e no carimbo do veredito; `role="timer"` no cronômetro, com anúncio nos últimos 5 s.

### 06 · Nota · apelido (Nielsen 1 e 5)
**"COMEÇAR PARTIDA" fica cinza, desabilitado, sem dizer por quê.**
Com o campo vazio, o botão principal da tela parece quebrado. A sonda de microcopy marca isso como "submit bloqueado sem explicação".
**Correção:** uma linha curta embaixo do campo ("Escolha um apelido para começar") ou deixar o botão ativo e, ao clicar, focar o campo com a mensagem.

### 07 · Nota · tela de desenho em 375×812 e 768×1024 (padrão do projeto)
**Na faixa estreita, LIMPAR, PRONTO!, MOUSE e MÃO ficam com 22 px, abaixo dos 24 px do projeto.**
```
LIMPAR 22px · PRONTO! 22px · MOUSE 22px · MÃO 22px   (375×812 e 768×1024)
```
**Correção:** subir para 24 px no `layout-estreito.css`.

### 08 · Nota · abertura em 768×1024 (passagem por capturas)
**No tablet em pé, a abertura mostra só 2 desenhos, o Zé pequeno e uma faixa larga de mancha vazia embaixo (do crédito, em y≈800, até os botões do rodapé, em y≈965).**
O conteúdo se concentra no meio e a metade de baixo fica sem nada (`768x1024-abertura-final.png`). Não quebra nada, mas parece inacabado.
**Correção:** usar o espaço de baixo para o terceiro desenho ou para o Zé maior.

## Falsos positivos (descartados depois de conferir)

- **Contraste da paleta de cores (2,19:1 a 2,6:1):** a sonda mediu o texto `COR #6A3D9A` da classe `.so-leitor`, que tem 1 px e `clip-path: inset(50%)`. É texto só para leitor de tela e não aparece.
- **"aluno · Qwen3 1,7B" com 1,08:1 (destilação):** a sonda comparou com a parte clara do pote; na tela o texto creme fica sobre o líquido escuro e se lê bem (captura `1366x768-07`).
- **Botões da abertura sumindo:** em quatro carregamentos seguidos (1366×768, um Chrome por vez), "JOGAR" e "VER TUTORIAL" ficam visíveis e por cima de tudo de ~5 s até 15 s, nas 4 tentativas. Com cinco Chromes ao mesmo tempo, a entrada ainda estava no começo aos 11 s: era só lentidão, não sumiço.
- **Tab pulando "JOGAR":** aconteceu só com a entrada atrasada pela sobrecarga; no navegador normal o Tab vai para JOGAR e depois VER TUTORIAL.

## O que funciona

- **Sem rolagem horizontal** em nenhuma das 16 telas, nos 5 tamanhos; sem rolagem vertical em 1280×600, 1366×768 e 1920×1080.
- **Alvos de toque:** 0 controles abaixo de 24 px (WCAG 2.5.8) em todas as telas e tamanhos.
- **Foco visível:** contorno `dashed 4px rgb(181, 64, 31)`, 4,82:1 a 5,55:1 contra o fundo (WCAG 1.4.11 pede 3:1) e mais que os 2 px de 2.4.13, em todas as telas testadas; o foco nunca fica fora da tela.
- **Contraste do texto visível:** nenhuma falha real em nenhuma tela (as únicas falhas da sonda eram os falsos positivos acima).
- **Consistência:** na tela de desenho, 5 tamanhos de fonte, 2 pesos e 2 famílias (Patrick Hand e Gochi Hand); a sonda classifica como "consistente".
- **Página:** `lang="pt-BR"`, título "Desenha Aí, Sô!", estados `:hover`, `:focus-visible`, `:active` e `:disabled` definidos, e 4 blocos de `prefers-reduced-motion`.
- **Carga de escolha baixa onde importa:** abertura com 2 ações (índice de Hick 1,58), charada com 3 (2,0), veredito com 3 (2,0).

## Por onde começar (impacto ÷ esforço)

1. **03** — tirar o `aria-hidden` da cena visível: uma linha, desbloqueia a primeira tela para leitor de tela.
2. **04** — nome acessível nos 3 campos: três atributos.
3. **07** — 22 px → 24 px na faixa estreita: uma regra de CSS.
4. **06** — frase explicando o "Começar partida" desabilitado.
5. **01** — acentuar as 62 charadas de reserva: trabalho de revisão, mas é o que o público mais lê.
6. **05** — regiões vivas nos palpites e no veredito.
7. **02** — capítulos da história em coluna única no celular: o maior trabalho, só importa se o link for aberto no celular.
8. **08** — preencher a parte de baixo da abertura no tablet.

## Método e limites

Medido no DOM real (estilos calculados, `getBoundingClientRect`, Tab de verdade), em Chrome headless, com as sondas da skill; cada achado foi conferido em captura. Não coberto: leitor de tela do começo ao fim, zoom de 200%/400%, alto contraste do Windows, modo Mão com webcam, o Zé ao vivo (o llama.cpp não estava rodando, então as falas vieram da reserva).

## Depois das correções (02/12/2026, change `correcoes-da-auditoria-ux`)

Todos os achados foram corrigidos, cada um com um commit de teste (antes) e outro de correção (depois). Ponto de volta: etiqueta `antes-das-correcoes-de-ux`. A auditoria foi rodada de novo nos 5 tamanhos, um de cada vez, com o roteiro `auditar_ux.mjs` desta pasta.

| Medida (16 telas, 5 tamanhos) | Antes | Depois |
|---|---|---|
| Elementos saindo pela lateral (375×812) | 10, em 6 telas | 0 |
| Cartão do capítulo da CNN em 375 px | 158 px de largura, palavras quebradas | 343 px, rola na vertical |
| Campos sem nome acessível (apelido + placar) | 3 | 0 |
| Regiões vivas na tela de desenho / veredito | 0 / 0 | 2 / 2 |
| Botão de começar desabilitado sem explicação | 1 | 0 |
| Texto abaixo de 24 px (desenho, faixa estreita) | 4 botões com 22 px | 0 |
| Charadas de reserva com palavra sem acento | 65 | 0 |
| Faixa vazia na abertura em 768×1024 | ~165 px | 44 px |
| Cena visível com `aria-hidden` | sim | não |
| Contraste real abaixo do mínimo · alvos < 24 px · rolagem horizontal | 0 · 0 · 0 | 0 · 0 · 0 |

Achados novos tratados no caminho:
- **Gesto rola o capítulo antes de trocar:** consequência do 02. Com os capítulos rolando no celular, o mesmo gesto rolaria o texto e trocaria de capítulo.
- **09:** em 1280×600, o "Voltar à história" cobria o título do apelido. Agora fica no canto de cima à direita.
- **Desempenho:** sem animação, a vitrine refazia todas as cenas a cada quadro. Agora só refaz na troca de capítulo.

Capturas do depois: `depois-375x812-04-cap-cnn.png`, `depois-375x812-05-cap-lstm.png`, `depois-768x1024-abertura.png`, `depois-1280x600-12-apelido.png`.

Ainda fora do padrão do projeto, sem relação com a auditoria: `app/src/presentation/vitrine/tela-vitrine.ts` tem 316 linhas (o limite é 300).

## Rodada 2 (02/12/2026)

Passada tela por tela em 20 resoluções de celular, tablet e PC: [rodada-2/README.md](rodada-2/README.md).
