# Desenha Aí, Sô! — registro de decisões do "untangle-codebase" (só listagem)

Escopo: passos 2 (listar problemas) e 3 (redesenho) da skill. Nada foi alterado no repositório. Caminhos relativos a `projeto_final/`. Ignorados: `app/dist`, `app/public` (wasm), `node_modules`, `notebooks/resultados`, `saida/`, `drive/`, `prototipos_visual/` e os arquivos não commitados de `docs/auditoria-ux` e `openspec/changes`.

Método: grafo de imports gerado por script (`scratchpad/untangle/grafo.py`), co-change pelo `git log --name-only` (`scratchpad/untangle/cochange.py`, 475 commits), leitura direta de `app/src/application`, `infrastructure`, `domain/rodada`, `main.ts`, dos contratos e dos testes de contrato. A camada `presentation` e o lado Python (`ml/`, `scripts/`, `notebooks/fontes`) foram varridos por dois subagentes; conferi por amostragem os achados principais (linha do tempo da vitrine, CSS morto da abertura, `palpitesNaTela`, `Json` em `contratos_regras.py`, `metricas_slm.json` montado no notebook, portas/temperatura do llama-server).

## 1. Métricas

| Medida | Valor |
|---|---|
| Módulos `.ts` em `app/src` | 133 (incluindo 3 `index.ts` vazios e `vite-env.d.ts`) |
| Arestas de import internas | 425 |
| Ciclos | **0** |
| Violações de camada | 0. `domain` só importa `domain`; `application` só importa `domain` e `application`. Fluxos: presentation→presentation 141, presentation→domain 46, application→domain 41, presentation→application 33, infrastructure→domain 23, infrastructure→application 16, main.ts→todas 39. |
| Maior fan-in | `application/portas.ts` 34, `presentation/dom.ts` 29, `domain/desenho/desenho.ts` 28, `domain/resultado.ts` 22, `application/estado-da-partida.ts` 17 |
| Maior fan-out | `main.ts` 39, `presentation/interface-do-jogo.ts` 16, `vitrine/tela-vitrine.ts` 14, `telas/tela-desenho.ts` 14, `application/partida.ts` 14 |
| Sem importador | `application/index.ts`, `infrastructure/index.ts` e `presentation/index.ts` (todos `export {}`). `vitrine/animacao-da-vitrine.ts` também não tem importador estático, mas é carregado por `import()` dinâmico em `tela-vitrine.ts:318`, então está em uso. |
| Arquivos acima do limite de 500 linhas | `app/src/estilo.css` (1658), `app/src/presentation/vitrine/vitrine.css` (1000) |

**Arquivos que mais mudam** (código, sem docs/openspec):

| Arquivo | Commits |
|---|---|
| `presentation/layout-estreito.css` | 24 |
| `estilo.css` | 21 |
| `vitrine/vitrine.css` | 21 |
| `main.ts` | 17 |
| notebook 03 (fonte) | 14 |
| `application/portas.ts` | 12 |
| `vitrine/animacao-da-vitrine.ts` | 12 |

**Pares que mais mudam juntos** (commits em comum; fração em relação ao arquivo que muda menos):

| Par | Commits | Fração |
|---|---|---|
| `estilo.css` ↔ `main.ts` | 8 | 0,47 |
| `vitrine/animacao-da-vitrine.ts` ↔ `vitrine/vitrine.css` | 7 | 0,58 |
| `interface-do-jogo.ts` ↔ `telas/tela-inicio.ts` | 6 | 0,86 |
| `main.ts` ↔ `interface-do-jogo.ts` | 6 | 0,86 |
| `vitrine/abertura.css` ↔ `vitrine/cena-abertura.ts` | 5 | 1,00 |
| `vitrine/cenas-da-historia.ts` ↔ `vitrine/tela-vitrine.ts` | 5 | 0,83 |
| `scripts/figuras_do_banner.py` ↔ `scripts/montar_banner.py` | 5 | 0,83 |
| `vitrine/entradas-dos-capitulos.ts` ↔ `vitrine.css` | 4 | 1,00 |
| `vitrine/cenas-tecnicas.ts` ↔ `vitrine.css` | 4 | 1,00 |
| `animacao-da-vitrine.ts` ↔ `entradas-dos-capitulos.ts` | 4 | 1,00 |
| `estilo.css` ↔ `icones.ts` | 4 | 1,00 |
| `telas/tela-charada.ts` e `telas/tela-veredito.ts` ↔ `textos.ts` | 4 | 0,80 |
| `estado-da-partida.ts` ↔ `partida.ts` | 4 | 0,80 |
| `ml/tests/test_notebooks_upload.py` ↔ notebook 03 (nome muda a cada versão v3→v7) | 9 | — |

Entre Python e TypeScript, quase não há co-change direto (no máximo 2 commits por par). O contrato em `contratos/` faz o trabalho dele: os dois lados mudam em commits separados e o teste de "contrato versionado está atualizado" (`ml/tests/test_contratos.py:33,106,124,135`) segura a sincronia.

**Leitura geral:** o núcleo hexagonal está limpo (sem ciclos, sem violação de camada, contratos testados dos dois lados). O emaranhado mora em três lugares:

- **A vitrine** e o **CSS**, que são o que mais muda.
- **Os formatos de arquivo do treino**: JSON escrito pelo Python e lido pelo TypeScript sem contrato.
- **A configuração da demo**, copiada entre Python, scripts e app.

---

## 2. Correções propostas (por alavancagem), com os problemas que cada uma resolve

### C1. A vitrine vira "um capítulo = um módulo", com uma única tabela de roteiro

Cada capítulo exporta `{ id, inicio, montar(dados), entrar(timeline, cena), portal }` e guarda como constantes locais seus nomes de classe e contagens. DOM e animação usam as mesmas constantes. `INICIO_DOS_CAPITULOS`, `PARADAS_DOS_CAPITULOS`, `PORTAIS[].t` e `DURACAO_DA_HISTORIA` passam a ser derivados de uma tabela só. O CSS de cada capítulo fica ao lado do módulo. A coreografia do portal sai de `InterfaceDoJogo` e passa para trás de `TelaVitrine.irParaApelido()/voltar()`.

**Linha do tempo copiada à mão:**
- `vitrine/controle-da-historia.ts:8-20` (`INICIO_DOS_CAPITULOS`), `:37-49` (`PARADAS_DOS_CAPITULOS`) e `vitrine/animacao-da-vitrine.ts:49-89` (`PORTAIS[].t`) são três cópias da mesma linha do tempo. Parada = t do portal − 0,05; início = t + 1,7. Só um teste mantém as três sincronizadas.
- `animacao-da-vitrine.ts:130`: `INICIO.convite + 4.7` resulta em 75, uma cópia escondida de `DURACAO_DA_HISTORIA = 75` (`controle-da-historia.ts:21`).
- `controle-da-historia.ts:66`: `FIM_DAS_ENTRADAS = 3 + ATRASO_DA_CARGA` tem de bater com `DURACAO_DO_DESENHO_AO_VIVO = 2.8` (`desenho-ao-vivo.ts:16`). O "3" só existe num comentário.
- `entrada-da-abertura.ts:6`: o comentário fixa "4,45 s", a primeira parada, sem ligação com `PARADAS_DOS_CAPITULOS[0]`.
- `tela-vitrine.ts:152`: `tempo < this.ultimoTempo - 30` detecta o reinício da história com um 30 s mágico, sem relação com `DURACAO_DA_HISTORIA`.
- `animacao-da-vitrine.ts:110-120`: lista à mão de 9 ids de capítulo. Ela repete `CAPITULOS` (domínio) e o tipo `CapituloComCartao` (`textos-da-vitrine.ts:15`).

**Classes e atributos usados como contrato invisível entre arquivos:**
- `entradas-dos-capitulos.ts:21-126` consulta cerca de 20 classes que nascem em `cenas-da-historia.ts`/`cenas-tecnicas.ts` (`.ze-da-vitrine`, `.barras-vitrine li`, `.token`, `.adaptador.a`, `.bits i`, `.jogar-vitrine`…). Renomear uma delas quebra a animação sem erro nenhum.
- `entradas-dos-capitulos.ts:89`: `grid: [6, 10]` tem de bater com `PESOS_NA_GRADE = 60` (`cenas-tecnicas.ts:42`).
- `entradas-dos-capitulos.ts:93,105`: `nth-child(n+9)`/`(-n+8)` tem de bater com os 16 `BITS_DO_PESO` (`cenas-tecnicas.ts:44`).
- `cenas-tecnicas.ts:106`: `children[24]` é um índice mágico do "peso" usado pelo portal.
- `animacao-da-vitrine.ts:49-89`: `PORTAIS[].objeto` ("janela", "jarro", "peso", "so"…) tem de ser igual aos `data-objeto` criados em `cenas-*.ts`, `cena-abertura.ts:94` e `alvos-dos-portais.ts`. Os seletores `foco` também apontam para classes criadas em outros arquivos.
- `animacao-da-vitrine.ts:282` acha o "ô" com `querySelectorAll("div")` e `textContent === "ô"`. Isso só funciona porque o SplitText de `entrada-da-abertura.ts:84` rodou antes (ordem de chamada implícita).
- `animacao-da-vitrine.ts:290`: `cartao()` divide o `h2` e o `.texto` montados por `criarCartao` (`cenas-da-historia.ts:71`).
- `desenho-ao-vivo.ts:51`: `NAO_NASCEM` fixa 5 classes que pertencem a 4 outros módulos.
- `motor-do-portal.ts:31` depende do `[data-cena]` posto por `criarCena` (`cenas-da-historia.ts:61`).
- `alvos-dos-portais.ts:24-30` codifica o viewBox 200×230 e as coordenadas do rosto do Zé, que pertencem a `ze/personagem.ts:114`/`desenho-do-ze.ts`.

**Portal coreografado de fora:**
- `interface-do-jogo.ts:197-227` comanda o portal da vitrine por dentro: usa `abertura.portal`, `abertura.raiz`, alterna `em-portal` em `inicio.raiz` e chama `focar()`.
- `interface-do-jogo.ts:207-209,224-226`: quem chama precisa chamar `portal.abrir()` e depois olhar `portal.anima` para saber se a promessa é real.
- `interface-do-jogo.ts:219`, `tela-vitrine.ts:272` e `portal-do-apelido.ts:134-140`: o mesmo reset de estilo inline (`transform`/`clipPath`/`opacity`) aparece três vezes.
- `vitrine.css:833` estiliza `.em-portal`, um estado que outro módulo alterna (`interface-do-jogo.ts:200-217`).
- `tela-vitrine.ts:104-106,240`: `personagem` devolve `zes[0]` (o Zé do convite). A ordem do array decide qual Zé fica entediado, seja qual for o capítulo na tela.

**Um capítulo espalhado por 7 ou 8 lugares:** DOM (`cenas-*.ts`), cartão (`textos-da-vitrine.ts`), entrada (`entradas-dos-capitulos.ts`), portal (`animacao-da-vitrine.ts`, `alvos-dos-portais.ts`), tempo (`controle-da-historia.ts`), estilo (`vitrine.css`, `layout-estreito-capitulos.css`, `layout-estreito.css`) e `domain/vitrine/capitulos.ts`. Co-change confirma: os pares da vitrine têm fração de 0,58 a 1,0, e o último commit grande tocou 14 arquivos da vitrine.

**Sobras que a tabela única elimina:**
- `animacao-da-vitrine.ts:35-40,257-261`: o campo `focoNaTela` e o ramo dele estão mortos (nenhum portal define `focoNaTela`).
- `animacao-da-vitrine.ts:269`: o ramo `0.3` de `portal.buraco ? … : 0.3` não pode acontecer (o único portal com `buraco` é o "so").
- `animacao-da-vitrine.ts:270`: `portal.forma ?? "retangulo"` é irrelevante, porque o único portal com `forma: "circulo"` já saiu na linha 269.
- `animacao-da-vitrine.ts:165` vs `:167-172`: `aplicarQuadro` escreve `transform`/`clipPath`/`opacity` e o trecho seguinte sobrescreve tudo quando r < 1.
- `animacao-da-vitrine.ts:100-102`: `inicioDaSaidaDoCartao` só repassa para `saidaDoCapitulo` e existe para um teste. A linha 23 reexporta `opacidadeDaCenaNova` do domínio.
- `cenas-tecnicas.ts:206`: `cenaConvite` devolve `jogar`, que ninguém lê.
- `gb()` duplicado: `textos-da-vitrine.ts:17` e `cenas-tecnicas.ts:209`.
- Fábricas de botão que refazem `dom.botao`/`icones.botaoComIcone`: `navegacao-da-historia.ts:45`, `tela-inicio.ts:157`, `cena-abertura.ts:100,115`, `cenas-tecnicas.ts:186`.

### C2. Cada arquivo gerado pelo treino tem um único dono do formato (Python), um único leitor (infraestrutura TS) e um contrato em `contratos/`

Proposta: um módulo `desenha_ml.formatos` com TypedDicts e nomes de arquivo, e funções que montam cada JSON (o notebook só chama). `desenha_ml.contratos` passa a emitir exemplos versionados. A infraestrutura TS tem um leitor por arquivo, testado contra esses exemplos sem `skipIf`. A aplicação recebe objetos já tipados, nunca `unknown`. O `main.ts` busca cada arquivo uma vez só.

- `application/resumo-da-vitrine.ts:43-117` lê o JSON cru (`unknown`, `caminho(...)`) de `metricas_redes.json`, `metricas_slm.json` e `ficha_da_vitrine.json`. Isso é conhecimento de formato de arquivo dentro da camada de aplicação, e duplica `infrastructure/arquivos/metricas-do-treino.ts:26-73`, que lê os mesmos arquivos com outras regras: `numero` aceita qualquer número finito, `fracao` exige 0..1.
- `main.ts:233-243` (`lerMetricasDoTreino`) e `main.ts:262-273` (`lerConteudoDaVitrine`) buscam `metricas_redes.json` e `metricas_slm.json` duas vezes cada.
- `main.ts:270`: `desenhos === undefined ? …` só existe porque o `Promise.all` sobre um `.map` gera um array com `noUncheckedIndexedAccess`. Com leitores tipados e uma tupla, o caso some.
- Nomes de rede "CNN"/"LSTM"/"Ensemble" funcionam como chave de contrato invisível: `infrastructure/arquivos/metricas-do-treino.ts:13`, `resumo-da-vitrine.ts:45-47`, `main.ts:174` (`rede.nome === "Ensemble"`), `ml/src/desenha_ml/pipeline.py:177-179`, `avaliacao.py:95`, `etapas_de_avaliacao.py:53`, `ficha_tecnica.py:53`, `scripts/figuras_do_banner.py:273-285`.
- `notebooks/fontes/03_slm_finetuning_zedorabisco_v7.py:356-365` monta `metricas_slm.json` à mão com `vars()` de `ResumoDoModelo` (`avaliacao_do_ze.py:36`) e `LinhaDaTabela` (`quantizacao.py:23`). Renomear um campo Python quebra em silêncio três leitores: `metricas-do-treino.ts:41-73`, `resumo-da-vitrine.ts:81-88` e `scripts/figuras_do_banner.py:298-315`. Isso também é regra de negócio no notebook, contra `.claude/rules/python-ml.md`.
- `resumo-da-vitrine.ts:84-85` procura as linhas `"FP16/BF16"` e `"INT8"` pelo texto. O notebook 03 `:337-338` decide INT4/INT8 pelo nome do GGUF, uma regra que pertence a `quantizacao.py`.
- `ml/src/desenha_ml/artefatos.py:88-100` (`classes.json`) e `:177-189` (`teste_paridade_redes.json`) são lidos por `infrastructure/arquivos/classes-do-jogo.ts` e `casos-de-paridade.ts`. Os únicos testes contra o arquivo real têm `skipIf` na pasta ignorada `saida/ensaio` (`app/tests/infrastructure/classes-do-jogo.test.ts:37`, `casos-de-paridade.test.ts:61`, `metricas-do-treino.test.ts:80`, `classificador-onnx.test.ts:79`). Os demais usam fixtures copiadas à mão (`metricas-do-treino.test.ts:26`).
- `scripts/ficha_da_vitrine.py:24-34` escreve `ficha_da_vitrine.json`, lido por `resumo-da-vitrine.ts:90-94`, sem esquema comum.
- `pesoDaCnn` (`w_cnn`) vem de duas fontes: `classes.json` (`classes-do-jogo.ts:25`, usado pelo jogo) e `metricas_redes.json` (`metricas-do-treino.ts:28`, mostrado no painel em `formato-do-painel.ts:54`). Nada garante que sejam iguais.
- `artefatos.py:93-99` (`classes_json`) e `contratos.py:84-90` montam o mesmo dicionário de 5 parâmetros de pré-processamento.
- `artefatos.PALPITES_POR_REDE = 5` (`artefatos.py:33`, top-5 do dataset) tem de ser igual a `application/julgamento-da-rodada.ts:9`, que só cita isso num comentário. Nenhum contrato confere essa contagem.
- O caminho `notebooks/resultados/modelos_redes/vitrine_tracos.json` se repete em `contratos.py:35-37`, `scripts/gerar_desenhos_da_vitrine.py:27`, `ml/tests/test_contratos.py:146` e `scripts/figuras_do_banner.py:23-24`.
- `exportacao_dataset.py:128-129` monta `zedorabisco_{nome}[_chatml].jsonl`, nome repetido em `scripts/revisar_dataset.py:18-19`, notebook 02 `:173` e notebook 03 `:185`.

### C3. Uma fonte única para tokens visuais e para o ambiente do navegador; CSS com uma entrada e uma ordem explícitas

Proposta:
- Cores, `--torto`, viewBox 1600×900, durações de animação e breakpoints viram custom properties lidas pelo TS, ou constantes TS escritas no CSS, mas num lugar só.
- Um `presentation/ambiente.ts` responde "movimento reduzido?", "tamanho da janela" e "pedir quadro", e é injetado uma vez. Isso substitui as várias costuras injetáveis que só os testes usam.
- Um `estilos.css` de entrada importa todas as folhas na ordem certa (hoje a ordem é efeito colateral dos imports TS).
- `estilo.css` é quebrado por tela, depois de apagar a seção morta da abertura.

**Durações copiadas entre TS e CSS:**
- Pincelada: `main.ts:251` (`ATRASO_DA_TROCA_DE_TELA_MS = 450`), `transicao.ts:4` (`DURACAO_DA_PINCELADA_MS = 1100`, que só um teste usa; o comentário diz "1,2 s") e `estilo.css:1373` (`animation: pincelada 1.1s`). Os 450 ms são um palpite de quando o keyframe de 50% cobre a tela.
- `fundo-de-rabiscos.ts:68-73`: dois `setTimeout` por rabisco, calculados para coincidir com a transição `.sumindo` do CSS.

**Valores visuais copiados:**
- ViewBox `0 0 1600 900` em 5 lugares: `cena-abertura.ts:85`, `tinta-despintada.ts:43`, `cenas-da-historia.ts:52`, `transicao.ts:21`, `fundo-de-rabiscos.ts:33`. O centro `800 450` aparece em `cena-abertura.ts:86,162` e `entrada-da-abertura.ts:75`. Há coordenadas fixas `1500`/`820` em `fundo-de-rabiscos.ts:59-60`.
- Paleta (`#b5401f`, `#c98a00`, `#2f7d32`, `#2b1a0a`) copiada para TS em `fundo-de-rabiscos.ts:6`, `confete.ts:6`, `captura-do-desenho.ts:28`, `lapis/quadro-de-desenho.ts:52`, `lapis/lapis-no-quadro.ts:33`, `lapis/painel-de-desenho.ts:7` e `entradas-dos-capitulos.ts:89,106`. Os tokens CSS já existem em `estilo.css:11-16`.
- `--torto` está definido em `estilo.css:31`, mas o mesmo raio literal aparece em `vitrine.css:66,206,417,440,686,788,865` e `abertura.css:79`.

**Breakpoints e ordem do CSS:**
- A media query do layout estreito `(max-width: 900px), (max-width: 1100px) and (orientation: portrait)` aparece em `layout-estreito.css:31`, `layout-estreito-capitulos.css:5` e em três testes (`layout-estreito.test.ts:12`, `layout-da-rodada-2.test.ts:62`, `layout-do-placar.test.ts:8`). Variantes 901/1101/650 px aparecem em `vitrine.css:873,880` e `layout-baixo.css:6,35`.
- `main.ts:8-9` e `:51-59`: a cascata depende da ordem dos imports ES. `vitrine.css`, `abertura.css`, `ze.css` e `painel-tecnico.css` entram como efeito colateral de `interface-do-jogo`/`painel-tecnico`, e os quatro `layout-*.css` têm de vir depois. Só comentários avisam. Esse acoplamento explica o par `estilo.css`↔`main.ts` (8 commits juntos).
- `.voltar-a-historia` é um botão da `tela-inicio` (`tela-inicio.ts:160`), mas é estilizado em `vitrine.css:856,882`, `layout-estreito.css:293` e `layout-baixo.css:36`, cada um com uma condição de mídia diferente.

**Estado global lido em vários lugares:**
- `prefers-reduced-motion` é lido em 5 lugares: `confete.ts:100`, `fundo-de-rabiscos.ts:79`, `transicao.ts:47`, `lapis/quadro-de-desenho.ts:329` (as quatro são cópias da mesma função) e `main.ts:141`. `estilo.css:1533-1536` ainda esconde `.fundo-de-rabiscos`/`.pincelada`, uma guarda dupla.
- Três `keydown` globais sem coordenação: `controle-da-historia.ts:203` (via `tela-vitrine.ts:101`), `painel-tecnico.ts:95` e `atalho-de-zerar.ts:18`.
- `animacao-da-vitrine.ts:182,259` e `portal-do-apelido.ts:80` leem `window.innerWidth/innerHeight` direto.

**Costuras que só os testes usam, atravessando a produção:**
- `esperar` (`ze/personagem.ts:49`) nunca é passado em produção, mas atravessa InterfaceDoJogo → TelaInicio → 4 telas → TelaVitrine → 4 fábricas de cena.
- `OpcoesDaVitrine.agoraMs`, `pedirQuadro` e `criarAnimacao` (`tela-vitrine.ts:47-55`) só aparecem em testes. `agoraMs ?? performance.now` é resolvido três vezes (`tela-vitrine.ts:95,149,260`).
- `portal-do-apelido.ts:60` (`pedirQuadro`), `congelador-de-video.ts:26` (`capturar`) e `motor-do-portal.ts:11` (`opacidadeDeDentro`) também só são sobrescritos em testes.
- `interface-do-jogo.ts:137`: o padrão é `animar: false` (o valor dos testes) e a produção tem de ligar em `main.ts:140`. O padrão está invertido.
- `tela-vitrine.ts:87` (`pedidosDePalpite`) e `:146` (`passo()` público) só existem para testes.

**CSS morto e arquivos grandes:**
- `estilo.css:375-550` é a seção "Abertura" da `tela-abertura` removida. `.tela-abertura`, `.titulo-do-jogo`, `.demo-grade` etc. não aparecem em nenhum `.ts` de `src` nem de `tests`. As regras de movimento reduzido correspondentes (cerca de `:1519-1530`) também estão mortas.
- `estilo.css` (1658) e `vitrine.css` (1000) passam do limite de 500 linhas do CLAUDE.md.

### C4. A configuração da demo (llama-server) mora em um lugar só, lido pelo Python, pelos scripts e pelo app

Proposta: um `contratos/demo.json`, gerado por `desenha_ml.demo` e lido pelo teste TS, ou constantes TS conferidas por contrato. Ele reúne portas, host, `n_predict`, temperatura, penalidade, limite de 25 s, nomes dos GGUF e subpastas. A lógica de checklist que está em `scripts/conferir_demo.py` vai para `desenha_ml.demo`.

- Portas e host em vários lugares:
  - `ml/src/desenha_ml/demo/servidores.py:12-14` (`8080`/`8081`)
  - `app/src/infrastructure/enderecos-do-ze.ts:4-7`
  - `app/src/infrastructure/narrador-llama-server.ts:21` (outro `http://127.0.0.1:8080` dentro do próprio app, em `CONFIGURACAO_PADRAO`)
  - `demo/checklist.py:66,132` (texto "8080 e 8081" literal)
- Geração:
  - Temperatura 0,3 e penalidade 1,0 em `narrador-llama-server.ts:25-26` e em `scripts/conferir_demo.py:64-65` (com comentário "a mesma do jogo").
  - 300 tokens em `servidores.py:16`, `narrador-llama-server.ts:22` e no notebook 03 `:162`.
  - 25 s em `demo/checklist.py:26` e `narrador-llama-server.ts:21` (`limiteMs: 25_000`).
- Nomes dos GGUF e pastas: `scripts/iniciar_demo.py:47-48,99,104` repete `scripts/preparar_demo.py:52-55,174,196,200,237`. Os testes `ml/tests/test_demo_servidores.py:13-14`, `test_demo_manifesto.py:22-23` e `test_demo_checklist.py:19` ainda usam `…Q4_K_M.gguf`, mas a demo distribui Q8_0.
- `scripts/conferir_demo.py:51-57` importa `_entradas` (privado) de `iniciar_demo`. As linhas `:168-201` refazem a sequência de subir e esperar o servidor de `iniciar_demo._subir`, `:218-222` repete a regra do tamanho de slot de `servidores.py:55-56`, e `:244-263` (`item_da_fala_pulada`) decide um item do checklist fora de `demo/checklist.py`.
- Textos repetidos:
  - "Modo ensaio": `manifesto.py:19` (`AVISO_SEM_ZE`), `servidores.py:22` (`MENSAGEM_DO_MODO_ENSAIO`), `scripts/preparar_demo.py:59` (`aviso_do_ze`) e `Manifesto.aviso_de_modo_ensaio` (`manifesto.py:38`, que só os testes usam).
  - "Refazer a preparação": `checklist.py:29`, `conferir_demo.py:66,209`.
  - "Fala real do Zé": `checklist.py:120` e `conferir_demo.py:190,248`.
- `ml/src/desenha_ml/resultado.py:15-31`: o `CodigoDeErro` do núcleo inclui códigos da demo (`servidor_sem_resposta`, `navegador_ausente`, `download_incompleto`, `arquivo_ausente`), então o núcleo muda junto com a demo.

### C5. O modo de desenho, a duração e o apelido viram conceitos completos do domínio; a apresentação só consome

Proposta:
- `domain/rodada/modo-de-desenho.ts` exporta `MODOS_DE_DESENHO`, `MODO_PADRAO` e `ehModoDeDesenho`.
- Uma única tabela de apresentação dá `{ rotulo, icone }` por modo.
- `duracao.ts` é a única fonte dos "20 s".
- A tela do apelido importa `TAMANHO_MAXIMO_DO_NOME` e os pontos do domínio.
- As duas preferências do estande viram um adaptador só, com uma chave versionada e um `gravar` com o mesmo `try/catch`.

**Modo de desenho:**
- O padrão `"mouse"` aparece em `application/estado-da-partida.ts:75`, `application/partida.ts:98`, `infrastructure/preferencias-do-desenho.ts:19`, `presentation/interface-do-jogo.ts:80`, `telas/tela-inicio.ts:45` e `telas/tela-desenho.ts:85`.
- A lista de modos válidos está em `infrastructure/placar-local-storage.ts:11`, `infrastructure/preferencias-do-desenho.ts:83` e `presentation/mao/seletor-de-modo.ts:38`.
- Rótulo e ícone por modo estão em `mao/seletor-de-modo.ts:40,43` e em `telas/ranking-do-placar.ts:35` (mais `NOME_DO_MODO`).
- `application/portas.ts:107-108` reexporta `ModoDeDesenho` "para quem já importava daqui". Só `preferencias-do-desenho.ts:1` e `mao/seletor-de-modo.ts:1` ainda usam esse caminho.
- `application/partida.ts:149-152` (`registrarModo`) recebe um modo, mas só age com `"mouse"`. O único chamador (`telas/tela-desenho.ts:204-205`) passa `"mouse"`. É um parâmetro geral para um único caso (câmera falhou); melhor um `rebaixarParaMouse()`.

**Duração e pontos:**
- O número 20 aparece três vezes no domínio: `pontuacao.ts:7` (`SEGUNDOS_DA_RODADA`), `pontuacao.ts:9` (`SEGUNDOS_DE_REFERENCIA_DO_BONUS`) e `duracao.ts:12` (`DURACAO_PADRAO_S`). `SEGUNDOS_DA_RODADA` ficou velho depois da duração configurável e só alimenta o texto `vitrine/textos-da-vitrine.ts:33`.
- `telas/tela-inicio.ts:13-14` copia `TAMANHO_MAXIMO_DO_NOME = 16` (`domain/rodada/pontuacao.ts:15`), inclusive no texto "1 a 16 letras". A dica "quase … vale 30" copia `PONTOS_QUASE` (`pontuacao.ts:12`).

**Comparação de texto:**
- `domain/rodada/listagem-do-placar.ts:74-80` (`comparavel`) e `domain/rodada/vazamento.ts:21-22` repetem a remoção de acentos (`NFD` + `\p{Mn}`). A primeira ainda usa `trim()`, que `domain/texto.ts:1-3` avisa não bater com o Python. Aqui não há contrato (a busca no placar só existe em TS), mas a regra de "forma sem acento" deveria ter uma casa só.

**Preferências do estande:**
- `infrastructure/preferencias-local-storage.ts` (voz, `desenha-ai-so:voz:v1`) e `infrastructure/preferencias-do-desenho.ts` (som, modo, duração, `desenha-ai-so:desenho:v1`) são dois adaptadores e duas portas (`PreferenciasDoEstande` em `portas.ts:97-102` e `PreferenciasDoDesenho` em `:111-118`) para o mesmo conceito.
- O `try { setItem } catch { console.warn }` é copiado também em `placar-local-storage.ts:60-65`. `ArmazenamentoDoNavegador` mora no arquivo do placar (`placar-local-storage.ts:14`) e os outros dois adaptadores importam o placar só para pegar esse tipo.

### C6. "Pedir ao Zé" é um único caminho na aplicação, com um único tipo de "fala com origem"; o padrão observável vira uma peça só

Proposta: uma função `falaDoZe(narrador, entrada, leitor, aoLer)` que devolve `Resultado<{ texto, modelo }, motivo>`. Ela cobre falar, `lerFala`, aplicar o parser da tarefa e conferir a resposta. Cada caso de uso só decide o que fazer com a reserva. Um tipo `FalaDoZe { texto; origem; modelo? }` serve a charada, a narração e a resposta. Um pequeno `Observavel<T>` (com `mudar` e `aoMudar`) substitui as cópias.

- O mesmo pipeline (`narrador.falar` → `lerFala` → parser → reserva) existe em três arquivos:
  - `application/charada-da-rodada.ts:30-45`
  - `application/julgamento-da-rodada.ts:66-82`
  - `application/conversa-com-o-ze.ts:84-91`
- O tipo "texto + origem + modelo" está definido três vezes: `CharadaDaRodada` (`estado-da-partida.ts:14-19`), `Narracao` (`julgamento-da-rodada.ts:23-28`, que usa o literal `"ze" | "reserva"` em vez de `OrigemDaFala`) e `RespostaDoZe` (`conversa-com-o-ze.ts:7-11`).
- O padrão "Set de ouvintes + `mudar` + `aoMudar`" está copiado em:
  - `application/partida.ts:66,84-87,288-291`
  - `application/conversa-com-o-ze.ts:41,54-57,93-96`
  - `application/medicoes-da-sessao.ts:63`
  - `application/leitor-em-voz.ts:17`
  - `infrastructure/voz-do-navegador.ts:31`
  - `presentation/mao/seletor-de-modo.ts:10`
- "Só na etapa inicio" está decidido em três lugares: `main.ts:86` (`podeAbrir`), `main.ts:104` (`podeZerar`) e `presentation/interface-do-jogo.ts:146`. Isso é regra de domínio da partida (ex.: `Partida.estaNoInicio()`), não da raiz de composição.

### C7. O tempo da rodada vira um objeto do domínio, em vez de `primeiroTracoMs: number | undefined` checado em cinco lugares

Proposta: um `RelogioDaRodada` imutável com dois estados explícitos, "esperando o primeiro traço" e "contando". Ele dá restantes, decorridos, fração e esgotou, e expõe `restantes: number | undefined` em vez do sentinela 0.

- `application/partida.ts:202,214,228,265` mais `cronometro.ts:20` checam `primeiroTracoMs === undefined`, cada um à sua maneira. `cronometro.segundosRestantes` devolve o limite quando ainda não há traço. `partida.tempoDaRodada` devolve 0 antes de chegar lá, então o ramo `undefined` de `cronometro.ts:20` nunca roda em produção (o único chamador é `partida.ts:216`).
- `partida.ts:221-225`: `limiteEmSegundos()` devolve 0 na rodada ilimitada, "sem ser usado pela tela". Ao lado disso, `estado-da-partida.ts:57-58,77` documenta que `segundosRestantes` só faz sentido na limitada. É um valor sentinela.
- `partida.ts:20`: `const DESENHO_COMPLETO = 1` está declarado no meio dos imports.

### C8. O contrato de regras também confere as constantes e os parâmetros, e o que só existe de um lado sai do contrato

O contrato já gera as seções `constantes` e `parametros`, mas o TS nunca as lê. Proposta: o teste TS passa a compará-las com as constantes exportadas. O que não existe no Python sai da seção, ou ganha um caso.

- `ml/src/desenha_ml/contratos_regras.py:62-73` gera `constantes` e `contratos.py:84-90` gera `parametros`, mas `app/tests/contrato-regras.test.ts:18-33` (interface `ContratoDeRegras`) e `contrato-pre-processamento.test.ts` não leem nenhuma das duas.
- Por isso, duplicações sem cobertura:
  - `RODADAS_POR_PARTIDA` (`pontuacao.py:18` e `pontuacao.ts:10`): nenhum caso de contrato exercita o valor, e no Python ele só é usado para gerar o contrato.
  - `PROBABILIDADE_DE_VITORIA_ANTECIPADA`, `SEGUNDOS_MINIMOS_PARA_VITORIA` e `TAMANHO_DO_PLACAR` têm cobertura só indireta, pelos casos.
  - `PALPITES_POR_REDE` (veja C2) não tem nenhuma.
- `ml/src/desenha_ml/pontuacao.py:47` (`pontos_da_partida`) só é usado em testes; quem a partida usa é a cópia TS (`pontuacao.ts:40`). Deixa de ser duplicação se sair do Python ou entrar no contrato.
- `contrato-regras.test.ts:83` precisa inventar `modo: "mouse"` porque o `PartidaNoPlacar` TS ganhou `modo` e o Python não. É aceitável, mas sinaliza que o placar TS já é outro conceito (ranking por modo).

### C9. O núcleo Python fica puro e com um vocabulário só

Proposta: `Json`, tarefas, vereditos e nomes de rede ficam num módulo de vocabulário (ou `desenha_ml.formatos`, veja C2). Um único parser da entrada VEREDITO fica em `conversa.py`. O I/O sai do núcleo para os scripts, ou fica atrás de funções injetadas.

- `contratos_regras.py:20` define o alias `Json`, e 7 módulos do núcleo importam o gerador de contrato só para usá-lo (verificado: 7 ocorrências de `from desenha_ml.contratos_regras import Json`): `teacher.py:18`, `geracao_dataset.py:13`, `exportacao_dataset.py:16`, `pipeline_dataset.py:13`, `revisao_do_treino.py:16`, `contratos_conversa.py:14`, `contratos_prompt.py:8`. A dependência aponta para algo mais volátil.
- `teacher_de_ensaio.py:17-22,37-48` e `revisao_do_treino.py:23,53-63` relêem o texto de `conversa.entrada_veredito` (`conversa.py:77-84`) com regexes próprias. Se o layout mudar, as duas quebram sem aviso.
- Tarefas "CHARADA"/"VEREDITO"/"PERGUNTA": `exportacao_dataset.py:21` define `TAREFAS`, mas os literais se repetem em `curadoria.py:137,139`, `avaliacao_do_ze.py:22,77`, `geracao_dataset.py:79,158,217`, `revisao_do_treino.py:85,87` e nos notebooks 02 `:174` e 03 `:314,325`.
- A lista de vereditos aparece em `veredito.py:14`, `geracao_dataset.py:36`, `revisao_do_treino.py:21` e `conversa.py:42,46`. A regra em prosa está em `prompts_do_teacher.py:107`, `ficha_tecnica.py:32-33` e `revisao_do_treino.py:22`, sem derivar de `POSICOES_DO_QUASE`.
- `ficha_tecnica.py:11` e `curadoria.py:34` têm a mesma regex `_NUMERO` (que precisa bater para a checagem de número inventado funcionar). `ficha_tecnica.py:68` e `avaliacao_do_ze.py:88` repetem `_porcento`. `ficha_tecnica.py:18-20,32` fixa "30 categorias", "28 por 28" e "3 primeiros".
- `redes.py:19` e `dados.py:32` calculam o mesmo `NIVEIS_DE_COBERTURA`. Há 28 literal em `dados.py:142` e `exportacao_onnx.py:54`, ignorando `LADO_DA_IMAGEM`.
- Helpers que convertem `Resultado` em `Json` são idênticos em `contratos_conversa.py:57,121,131` e `contratos_regras.py:48`. `contratos_prompt.py:27` é a mesma função que `geracao_dataset.py:82`.
- I/O dentro de `desenha_ml`, contra `.claude/rules/python-ml.md`: `teacher.py:108-142` (checkpoint JSONL), `pipeline_dataset.py:97-106` (cache), `exportacao_dataset.py:121-154`, `pipeline.py:185,235-237`, `contratos.py:127-147` (CLI com `print`).
- `exportacao_onnx.py:10-17` importa `torch` no nível do módulo, então `scripts/gerar_desenhos_da_vitrine.py:17`, que só precisa da inferência ONNX, puxa `torch` junto.

### C10. Os notebooks e os scripts compartilham código, e o nome do notebook não carrega a versão

Proposta: `exigir_arquivos` e `baixar_com_menu` ficam num módulo testado (`desenha_ml.colab`), ou são injetados por `gerar_notebooks.py` a partir de uma fonte só. Um `scripts/cdp.mjs` comum serve os três scripts de navegador. O notebook 03 passa a se chamar sem `_v7`. As regras que hoje estão nos notebooks vão para `desenha_ml`.

- `exigir_arquivos`, `MODELO_DO_BOTAO` e `baixar_com_menu` estão copiados em três notebooks: 01 `:44-98`, 02 `:46-100` (idêntico ao 01) e 03 `:63-120`. O teste só executa a cópia do 01 (`ml/tests/test_notebooks_upload.py:61,163`).
- O lançador CDP (caminho do Edge, porta aleatória, `alvo()` com `catch {}`) está copiado em `scripts/capturar_telas.mjs:11-56`, `conferir_politica_de_conteudo.mjs:17-50` e `medir_layout.mjs:14-36`.
- `ml/tests/test_notebooks_upload.py:16-19` fixa `03_slm_finetuning_zedorabisco_v7`. São 9 co-changes entre v3 e v7: cada rodada de treino renomeia o arquivo e obriga a editar o teste.
- Regras nos notebooks:
  - Notebook 03 `:178` decide se o dataset está velho (`"charada_sem_repeticao"`) e `:188` subamostra o teste por tarefa.
  - Notebook 01 `:134` (`POR_CATEGORIA = 9_000`) repete `sum(TamanhosDosConjuntos())` (`dados.py:37-40`).
  - Notebook 01 `:176` e notebook 02 `:160` (`axhline(60)`) repetem os limiares de `avaliacao.py:18-19` e `exportacao_dataset.py:25`.
  - Notebook 02 `:121-125` repete o provedor e modelo de `scripts/ensaio_dataset_local.py:21` e o `intervalo=4.5` de `teacher.py:34`.
  - Notebook 03 `:266` fixa `"<|im_start|>user\n"`, que mora em `prompt_qwen.py:22` sem ser exportado.

### C11. A verificação deixa de depender de ordem implícita

Proposta: os testes de distribuição viram um script/alvo próprio (`npm run test:dist`, que faz o build antes). A ficha é gerada antes do build e entra só em `public/`.

- `scripts/verificar.sh:19-22`: "o build vem antes dos testes". Quem roda só `npm --prefix app test` (o comando que o CLAUDE.md lista) pula em silêncio os testes de distribuição por causa de `skipIf`:
  - `app/tests/distribuicao/fontes-no-build.test.ts:10`
  - `modo-mao-no-build.test.ts:13`
  - `politica-de-conteudo.test.ts:9`
  - `sem-enderecos-externos.test.ts:66,70`
- `scripts/verificar.sh:23` escreve a ficha em `app/public/…` e também em `app/dist/…` depois do build. Duas cópias, e a ordem importa: a ficha precisa das saídas dos testes, e o teste "sem endereços externos" precisa do `dist`.

### C12. Remover sobras (sem redesenho; caem sozinhas)

- `app/src/application/index.ts`, `infrastructure/index.ts`, `presentation/index.ts`: barris vazios (`export {}`) sem nenhum importador. É generalidade especulativa.
- `application/portas.ts:107-108`: reexportação de compatibilidade de `ModoDeDesenho` (veja C5).
- `presentation/textos.ts:40` (`palpitesNaTela`): zero referências em `src` e `tests`.
- `estilo.css:375-550` e as regras de movimento reduzido da abertura antiga (veja C3).
- Sobras do Python que só os testes usam:
  - `vitrine.escolher_desenhos_da_vitrine` (`vitrine.py:55`), um segundo caminho de seleção. A checagem de 2 a 8 traços está repetida em `:79` e `:133`.
  - `manifesto.arquivos_a_refazer` (`manifesto.py:107`)
  - `pipeline.ARQUIVOS_GERADOS` (`pipeline.py:55`), com a lista repetida em `:203-208`
  - parâmetro `instrucao` em `prompt_qwen.py:19,27`, que ninguém passa
  - `ficha=None` em `geracao_dataset.py:165,168`
  - `tamanhos=` em `vitrine.montar_arquivo_da_vitrine` (`vitrine.py:95`)
  - `geracao_dataset.veredito_esperado` (`:89`), que só repassa para `veredito_por_posicoes`
- `tela-vitrine.ts:278-280` e `animacao-da-vitrine.ts:273-274`: JSDoc empilhado e desatualizado (a documentação de `mostrarSo` está em cima de `marcarCenaVisivel`).

---

## 3. Casos especiais encontrados (e se continuam necessários)

| # | Onde | Caso especial | Ainda necessário? |
|---|---|---|---|
| 1 | `application/partida.ts:151` | `if (modo === "mouse")`: `if` para um valor só | **Não**, depois de C5 (`rebaixarParaMouse()`). |
| 2 | `application/partida.ts:202,214,228,265`; `cronometro.ts:20` | `primeiroTracoMs === undefined` em 5 lugares; o ramo de `cronometro.ts:20` nunca roda | **Não**, depois de C7. |
| 3 | `application/partida.ts:224` | `limiteEmSegundos()` devolve 0 (sentinela) na ilimitada | **Não**, depois de C7 (`restantes` opcional). |
| 4 | `application/partida.ts:275,279-280`; `charada-da-rodada.ts:8`; `julgamento-da-rodada.ts:117` | `?? 0`, `?? ""`, `?? "fácil"`, `` ?? `categoria ${i}` `` para índices que não podem faltar | Em parte. São exigência do `noUncheckedIndexedAccess`; somem se a rodada guardar `{ indice, nome }` já resolvidos no início da partida. |
| 5 | `application/palpites-da-vitrine.ts:38` | `if (fracao === 1) return desenho` pula o `prefixo` (que renormaliza) no desenho completo | **Sim**: a vitrine usa os desenhos já normalizados do Quick, Draw!, como o script que os escolheu (comentário `:21-23`). Vale virar constante nomeada ou uma opção do `prefixo`. |
| 6 | `application/julgamento-da-rodada.ts:45-47,61` | Sem palpite: ERROU sem perguntar ao Zé | **Sim**: é regra da spec, não remendo. |
| 7 | `main.ts:270` | `desenhos === undefined ? …` depois de `Promise.all(map)` | **Não**, depois de C2 (leitores tipados, tupla). |
| 8 | `main.ts:290` | `sortear: () => Math.random()` passa por fora da porta `Sorteador` | **Não**: deveria usar o `SorteadorAleatorio` já criado (testabilidade igual à da partida). |
| 9 | `infrastructure/mao/camera-do-navegador.ts:55` | `video.play().catch(() => undefined)`, "alguns navegadores só tocam depois de visível" | **Sim**, mas deveria engolir só o `NotAllowedError`/autoplay e registrar o resto (hoje engole tudo). |
| 10 | `presentation/vitrine/tela-vitrine.ts:128` | `video.play().catch(() => undefined)` | Mesma resposta do item 9; idealmente o mesmo helper. |
| 11 | `infrastructure/placar-local-storage.ts:62`; `preferencias-do-desenho.ts:69`; `preferencias-local-storage.ts:32` | `setItem` em `try/catch` com `console.warn` | **Sim** (modo privado ou cota), mas um único helper (C5). |
| 12 | `placar-local-storage.ts:85`; `preferencias-do-desenho.ts:86` | `catch {}` do `JSON.parse`, que volta ao padrão | **Sim**: é a spec "dados corrompidos". |
| 13 | `placar-local-storage.ts:8,50-56` | Migração v1 → v2 com o modo fixo `"mao"` | **Sim**, enquanto houver estandes com placar v1 (decisão do usuário em 04/12/2026); dá para remover depois do evento. |
| 14 | `infrastructure/arquivos/buscar-json.ts:20`; `narrador-llama-server.ts:54`; `onnx/classificador-onnx.ts:41`; `onnx/redes-no-navegador.ts:24`; `mao/detector-mediapipe.ts:37`; `camera-do-navegador.ts:51` | `catch` que transforma exceção de I/O em `Resultado` | **Sim**: é a fronteira dos adaptadores, conforme a regra "erro esperado é valor". |
| 15 | `presentation/fundo-de-rabiscos.ts:68-73` | Dois `setTimeout` calculados para coincidir com a transição CSS | **Não**, depois de C3 (`animationend`/`transitionend` ou duração lida de token). |
| 16 | `main.ts:251` (`ATRASO_DA_TROCA_DE_TELA_MS = 450`); `transicao.ts:41` | Espera chutada para quando a pincelada cobre a tela | **Não**, depois de C3: derivar da duração única e do keyframe, ou trocar no `animationiteration`/evento do meio. |
| 17 | `presentation/ze/vigia-do-tedio.ts:50` | `setTimeout` do tédio do Zé | **Sim**: é comportamento (tempo ocioso), não espera por prontidão. |
| 18 | `presentation/ze/personagem.ts:49` | `esperar` injetável, nunca usado em produção | **Não**, depois de C3 (um relógio ou agendador injetado só na raiz). |
| 19 | `lapis/quadro-de-desenho.ts:260`; `mao/modo-mao.ts:72`; as 4 cópias de `movimentoReduzido` | `typeof requestAnimationFrame/matchMedia === "undefined"/"function"` só para o jsdom | **Não**, depois de C3 (`ambiente.ts` injetado). |
| 20 | `vitrine/portal-do-apelido.ts:82` | `getComputedStyle(...).backgroundColor \|\| "var(--terracota)"`, um fallback que só dispara no jsdom | **Não**. |
| 21 | `tela-vitrine.ts:258`; `controle-da-historia.ts:117,168,180` | `PARADAS_DOS_CAPITULOS[0] ?? 0` sobre um array constante | **Não**, depois de C1 (tabela tipada como tupla não vazia). |
| 22 | `animacao-da-vitrine.ts:93` | `?? INICIO[id] + 6` inalcançável | **Não**, depois de C1. |
| 23 | `animacao-da-vitrine.ts:179,269` | `if (portal.objeto === "so")` duas vezes (tinta e geometria do círculo) | **Não**, depois de C1: vira dado do portal. |
| 24 | `animacao-da-vitrine.ts:286` | `r.altura * 0.62`, constante de métrica da fonte para o buraco do "ô" | **Sim** enquanto a fonte for Gochi Hand; deveria ser constante nomeada ao lado da fonte. |
| 25 | `tela-vitrine.ts:152` | `tempo < ultimoTempo - 30` para detectar reinício | **Não**, depois de C1 (evento de "volta ao início" da própria timeline). |
| 26 | `app/tests/infrastructure/classes-do-jogo.test.ts:37`; `casos-de-paridade.test.ts:61`; `metricas-do-treino.test.ts:80`; `classificador-onnx.test.ts:79` | `skipIf` sobre `saida/ensaio` (ignorado pelo Git): na prática não rodam | O teste de paridade ONNX (`classificador-onnx`) **sim**, porque precisa dos modelos reais. Os demais **não**, depois de C2 (exemplos em `contratos/`). |
| 27 | `app/tests/distribuicao/*.test.ts` (5 arquivos) | `skipIf` sem `dist/` | **Sim**, mas como alvo próprio que faz o build antes (C11), para não sumirem em silêncio. |
| 28 | `ml/tests/test_script_iniciar_demo.py:16` | `skipif` fora do Windows | **Sim** (o estande é Windows). |
| 29 | `ml/src/desenha_ml/teacher.py:37,50,54` | `except Exception` dentro de retry com `time.sleep` e backoff exponencial, no núcleo | A retentativa **sim** (APIs do Teacher com limite de taxa). O `except Exception` amplo e o `sleep` no núcleo **não**: devem ir para a casca e capturar só os erros transitórios. |
| 30 | `ml/src/desenha_ml/exportacao_onnx.py:40` | `except Exception` cai no exportador dynamo e perde o erro original | **Em parte**: o fallback é útil entre versões do torch, mas o erro deveria ser registrado e o `except` estreitado. |
| 31 | `scripts/conferir_demo.py:144`; `catch {}` nos três `.mjs` | Engolem `OSError`/`ValueError` e "ainda subindo" | O de "ainda subindo" **sim** (polling de servidor), mas num único helper (C10). O de `conferir_demo.py:144` deveria dizer qual arquivo falhou. |
| 32 | `ml/src/desenha_ml/avaliacao.py:95` | `if nome == "Ensemble"` escolhe o limiar | **Não**, depois de C2/C9 (limiar por rede como dado). |
| 33 | `treino.py:201`; `demo_comum.py:72`; `job_do_windows.py:53,67-68`; `montar_banner.py:184,291` | `# type: ignore` | Não auditado item a item; os de `job_do_windows.py` (API do Windows) provavelmente continuam. |
| 34 | `artefatos.py:112`; `pipeline_dataset.py:40,64,109` | `noqa PLR0913` (assinaturas largas) | **Não**: sintoma de parâmetros que deveriam ser um objeto de configuração. |
| 35 | `app/tests/contrato-regras.test.ts:83` | `modo: "mouse"` inventado para o caso do Python | **Sim**, enquanto o Python não tiver modo; aceitável (comentado). |

**Resumo:** dos 35 casos especiais, 12 seguem necessários como estão ou com pequenos ajustes (6, 11-14, 17, 24, 27, 28, 35 e as metades "sim" de 29 e 31). Os demais somem com C1, C2, C3, C5, C7, C10 e C11.
