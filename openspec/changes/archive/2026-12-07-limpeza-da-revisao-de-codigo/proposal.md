## Why

A revisão de 04/12/2026 (`docs/revisao-de-codigo-2026-12-04/README.md`) listou 16 achados. A change `correcoes-da-revisao-de-codigo` resolveu os quatro urgentes (1 a 4). Esta change resolve os outros doze (5 a 16):

- Dois afetam o visitante no estande: a charada que cai na reserva quando ele começa a partida com o Zé ainda respondendo (5), e a câmera que fica ligada (6).
- Os outros pesam na manutenção:
  - Regras copiadas entre arquivos e linguagens sem nada que as amarre (7, 8, 10, 11, 16).
  - CSS acima do limite de 500 linhas do projeto (9).
  - Testes que passam sem rodar (12).
  - Sobras de código (13, 14, 15).

O evento já passou (30/11). O código continua como portfólio e como base para a próxima edição, e cada cópia sem amarra é um erro que só aparece no estande.

## What Changes

- **Começar partida espera o Zé (5):** o botão fica desabilitado enquanto o "Pergunte ao Zé" ainda responde, com uma frase que explica a espera.
- **Câmera fecha sempre (6):** se o jogo desligar a câmera enquanto ela ainda abre, ela é fechada assim que abrir.
- **Métricas do treino com um leitor só (7):** cada JSON do treino é baixado uma vez e lido por um único leitor na infraestrutura. A vitrine recebe objetos já tipados; `resumo-da-vitrine.ts` deixa de conhecer o formato dos arquivos.
- **Configuração da demo num lugar só (8):** portas, host, tokens, temperatura, penalidade, tempo-limite e nomes dos GGUF passam a vir de `desenha_ml.demo.configuracao`. Ela gera `contratos/demo.json`, conferido pelo app.
- **CSS dentro do limite (9):**
  - `estilo.css` (1664 linhas) e `vitrine.css` (1000) são divididos por tela e por capítulo, todos abaixo de 500 linhas.
  - A seção morta da abertura antiga sai.
  - Um arquivo de entrada fixa a ordem da cascata, e um teste reprova CSS acima de 500 linhas.
- **Linha do tempo da vitrine numa tabela (10):** início, parada e portal de cada capítulo saem de uma tabela só. As classes que a animação procura passam a ser constantes compartilhadas com quem cria o DOM.
- **Notebooks sem cópia (11):** `baixar_com_menu` e o botão de download vão para `desenha_ml.colab`. `exigir_arquivos` continua nos notebooks, porque roda antes da instalação, e o teste passa a cobrir os três.
- **Testes que sempre rodam (12):**
  - Os testes de distribuição ganham um alvo próprio, que faz o build antes.
  - Os testes que liam `saida/ensaio` passam a ler exemplos gerados em `contratos/`.
- **Enxugar (13 a 15):**
  - Sai `SEGUNDOS_DA_RODADA`; o texto da vitrine usa a duração padrão.
  - Saem os três `index.ts` vazios.
  - Saem o código morto e os reexportes que só os testes usavam.
- **Apelido nasce no lugar final (pedido do usuário em 07/12):** durante o portal do "Jogar", a tela de apelido fica no mesmo lugar e tamanho em que termina. Hoje ela fica presa no canto da tela e pula para o centro no último quadro (em 1920×1080, o campo anda 122 px).
- **Constantes no contrato (16):** `RODADAS_POR_PARTIDA` e `PALPITES_POR_REDE` entram em `contratos/regras.json`.

**Fora desta change:**
- Os outros redesenhos do untangle (C5 a C7, C9, o resto de C3), que não estão entre os 16 achados.
- Mudar a aparência de qualquer tela: a divisão do CSS não pode mudar nenhum pixel.
- Retreinar modelos ou mudar o formato dos JSON do treino.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `interface-do-jogo`: Começar partida fica desabilitado enquanto o Zé responde.
- `desenho-com-a-mao`: a câmera fecha mesmo quando o desligamento chega durante a abertura.
- `vitrine-da-abertura`: o texto do capítulo do jogo usa a duração padrão da rodada, e a tela de apelido não muda de lugar no fim do portal.
- `inicializacao-da-demo`: a configuração da demo tem uma fonte só, conferida por contrato.
- `pontuacao-e-placar`: rodadas por partida e palpites por rede entram no contrato de regras.

## Impact

- **App:**
  - Código: `tela-inicio.ts`, `modo-mao.ts`, `main.ts`, `resumo-da-vitrine.ts`, `metricas-do-treino.ts`, a vitrine (`controle-da-historia.ts`, `animacao-da-vitrine.ts`, `entradas-dos-capitulos.ts`, `cenas-*.ts`), `narrador-llama-server.ts`, `enderecos-do-ze.ts`.
  - CSS: `estilo.css`, `vitrine.css` e os `layout-*.css`.
- **Python:** `desenha_ml/demo/` (novo `configuracao.py`), novo `desenha_ml/colab.py`, `contratos.py`, `scripts/preparar_demo.py`, `scripts/iniciar_demo.py`, `scripts/conferir_demo.py`, as fontes dos notebooks e os `.ipynb` gerados.
- **Contratos:** novo `contratos/demo.json`; `regras.json` com as constantes; exemplos dos arquivos do treino.
- **Verificação:** `scripts/verificar.sh` e `app/package.json` (novo `test:dist`).
