## Context

`docs/revisao-de-codigo-2026-12-04/` tem os relatórios completos: Ponytail 4 a 12 e untangle C1, C2, C3, C4, C8, C10, C11 e C12. A change `correcoes-da-revisao-de-codigo` já resolveu os achados 1 a 4. Os achados desta change, na numeração do README:

| # | Achado | Onde |
|---|---|---|
| 5 | Começar ativo com o Zé respondendo | `tela-inicio.ts` (`liberarComecar`, `mostrarConversa`) |
| 6 | Câmera ligada depois de sair | `modo-mao.ts:46` |
| 7 | Métricas lidas duas vezes | `main.ts`, `resumo-da-vitrine.ts`, `metricas-do-treino.ts` |
| 8 | Configuração da demo espalhada | `servidores.py`, `narrador-llama-server.ts`, `enderecos-do-ze.ts`, scripts da demo |
| 9 | CSS acima de 500 linhas | `estilo.css` (1664), `vitrine.css` (1000) |
| 10 | Linha do tempo da vitrine em três cópias | `controle-da-historia.ts`, `animacao-da-vitrine.ts`, `entradas-dos-capitulos.ts` |
| 11 | Bloco copiado nos notebooks | as três fontes em `notebooks/fontes/` |
| 12 | Testes que nunca rodam | `skipIf` em `saida/ensaio` e no `dist` |
| 13 | Três constantes de 20 s | `pontuacao.ts`, `duracao.ts`, `textos-da-vitrine.ts` |
| 14 | `index.ts` vazios | `application/`, `infrastructure/`, `presentation/` |
| 15 | Código morto e reexportes de teste | `palpitesNaTela`, `__all__` de `iniciar_demo.py`, `portas.ts:107`, `animacao-da-vitrine.ts:23,100` |
| 16 | Constantes sem contrato | `RODADAS_POR_PARTIDA`, `PALPITES_POR_REDE` |

## Goals / Non-Goals

**Goals:**
- Corrigir com teste os dois defeitos que o visitante vê (5 e 6).
- Dar a cada regra copiada entre arquivos ou linguagens um dono só, ou amarrá-la por contrato.
- Deixar todos os arquivos do app abaixo de 500 linhas, CSS incluído, com um teste que mantém isso.
- Fazer todo teste rodar no `verificar.sh`, sem `skipIf` que dependa de pasta ignorada pelo Git.

**Non-Goals:**
- Mudar a aparência. A divisão do CSS só troca regras de arquivo, e as medidas de layout antes e depois têm de ser iguais.
- Os redesenhos do untangle que não estão entre os 16 achados: C5 a C7, C9, as costuras de teste e o `ambiente.ts` de C3.
- Mudar o formato dos JSON do treino ou retreinar modelos.

## Decisions

### D1. Começar espera o Zé (achado 5)

`TelaInicio` já recebe o estado da conversa em `mostrarConversa`. Ela passa a guardar `respondendo`, e `liberarComecar` inclui essa condição.

A frase ligada ao botão (requisito "Começar partida explica o que falta") ganha o caso "Espere o Zé terminar de responder.". Esse caso tem prioridade sobre os outros, porque é o único que o visitante não resolve digitando.

Alternativa descartada: **uma fila no narrador**, para a charada passar na frente. O `llama-server` com `--parallel 1` não interrompe um pedido em andamento, então a charada esperaria do mesmo jeito.

### D2. Câmera fechada depois de abrir (achado 6)

Em `ModoMao.ligar`, depois do `await` da câmera: se `this.ligado` virou falso nesse meio-tempo e a câmera abriu, `camera.desligar()` é chamado antes do `return`. O teste usa uma câmera falsa cuja promessa só resolve depois do `desligar()`.

### D3. Um leitor por arquivo do treino (achados 7 e 12)

- **Leitor único:** `infrastructure/arquivos/metricas-do-treino.ts` passa a ler tudo o que a vitrine usa: `curva_antecipada`, `lora`, `dados` e as linhas de quantização. Valem as regras dele, como `fracao` em 0..1 onde a métrica é fração.
- **Resumo da vitrine:** `application/resumo-da-vitrine.ts` recebe `MetricasDoTreino` e a ficha já tipadas. `caminho`, `fracao` e `positivo` saem de lá.
- **Um download por arquivo:** `main.ts` baixa cada JSON uma vez e passa o resultado para o painel, para a abertura e para a vitrine.
- **Arquivos que o jogo distribui (decidido na implementação):** os testes que tinham `skipIf(!existsSync("saida/ensaio/…"))` passam a ler os arquivos versionados em `app/public/modelos/`: `classes.json`, `metricas_redes.json`, `teste_paridade_redes.json`, `cnn.onnx` e `lstm.onnx`. Esses arquivos sempre existem e são os que o estande serve, então o teste roda sempre, sem precisar de exemplos gerados em `contratos/treino/`. A paridade ONNX leva cerca de 200 ms e fica nos testes normais.

### D4. `desenha_ml.demo.configuracao` e `contratos/demo.json` (achado 8)

- **Módulo novo:** junta host, portas (8080 e 8081), `n_predict` (300), temperatura (0,3), penalidade (1,0), tempo-limite (25 s) e os nomes dos GGUF na demo.
- **Quem importa:** `servidores.py`, `checklist.py`, `preparar_demo.py`, `iniciar_demo.py` e `conferir_demo.py`. Os scripts deixam de ter constantes próprias.
- **Contrato:** `desenha_ml.contratos` grava `contratos/demo.json`, e os testes do app conferem `CONFIGURACAO_PADRAO` do narrador e `enderecos-do-ze.ts` contra ele.
- **Constantes no app:** continuam no código, porque o navegador não lê arquivos do projeto em tempo de execução. O contrato é o que impede a divergência.
- **Testes Python:** os que ainda usam `…Q4_K_M.gguf` passam a usar os nomes do módulo.

### D5. CSS por tela, com uma entrada só e um limite testado (achados 9 e 15)

- **Apagar antes de dividir:** sai a seção "Abertura" morta de `estilo.css` (das linhas 375 a 550, aproximadamente), junto com as regras de movimento reduzido dela. Antes de apagar, um `grep` confirma que nenhuma dessas classes aparece em `src` nem em `tests`.
- **Dividir `estilo.css`:**
  - `base.css`: tokens, tipografia, botões e componentes comuns.
  - Um arquivo por tela: `tela-inicio.css`, `tela-charada.css`, `tela-desenho.css`, `tela-veredito.css`, `tela-placar.css`, `tela-pergunta.css` e `transicao.css`.
  - Todos abaixo de 500 linhas.
- **Dividir `vitrine.css`:** por grupo de capítulos, com o mesmo limite.
- **Entrada única:** `app/src/estilos.css` importa todas as folhas na ordem da cascata atual (base, telas, vitrine, layouts por mídia). Os `import "…css"` espalhados pelo TS saem, e `main.ts` importa só a entrada. A ordem passa a estar num arquivo, e não nos efeitos colaterais dos imports.
- **Mesma cascata:** as regras mudam de arquivo em blocos, sem reescrever seletores. Duas provas:
  - os testes de CSS existentes continuam verdes;
  - `scripts/medir_layout.mjs`, rodado antes e depois nas 20 resoluções da auditoria, dá as mesmas medidas.
- **Limite testado:** um teste em `app/tests/presentation` lista os `.css` de `src` e reprova qualquer um acima de 500 linhas. O ESLint só mede `.ts`, e foi por isso que o CSS escapou.

**Como ficou (07/12):**

- Os cortes seguem a ordem da cascata, em blocos contínuos: `estilos/base.css`, `tela-inicio.css`, `tela-charada.css`, `tela-desenho.css`, `tela-veredito.css`, `tela-placar.css`, `fundo-e-bastidores.css` e `modo-mao-e-duracao.css`.
  - Não há `tela-pergunta.css` nem `transicao.css`: essas regras estão no meio de outras seções, e tirá-las de lá mudaria a ordem.
  - O "Modo Mão" e a "Duração" ficam num arquivo próprio no fim, porque vinham depois do placar.
- A `vitrine.css` virou `vitrine.css` (palco, abertura, jogo e desenho), `vitrine-redes.css`, `vitrine-slm.css` e `vitrine-controles-e-fundos.css`.
- **Prova mais forte que a medição:** o CSS do build saiu idêntico byte a byte ao de antes da divisão (mesmo hash no nome do arquivo).
- Os testes de CSS leem os pedaços concatenados na ordem da entrada (`regras-de-css.ts`), ou seja, o mesmo texto de antes.
- **Medição (9.1 e 9.5):**
  - O `medir_layout.mjs` foi rodado nas 20 resoluções contra o `dist` de antes da 9.3 e contra o novo.
  - O topo do quadro de desenho e o crédito variam de uma execução para outra no mesmo build. O primeiro depende da charada sorteada, que muda a altura do texto acima do quadro; o segundo, do momento da animação.
  - Com o `Math.random` fixo nos dois builds, os 20 JSONs saíram idênticos byte a byte.
- **Capturas:**
  - As 9 telas da partida e os 10 capítulos da história foram capturados em 1366×768, nos dois builds.
  - As diferenças ficam só no vídeo de fundo da roça e no Zé, que se mexe.
  - O `capturar_telas.mjs` parou na troca de modo no meio da rodada, que a `duracao-modo-e-rankings` tirou do jogo. A conferência usou uma cópia sem esse passo.

Alternativa descartada: **CSS Modules ou CSS-in-TS.** Mudaria todos os seletores e os testes de CSS, sem ganho para o achado.

### D6. Roteiro da vitrine numa tabela (achado 10)

- **Tabela:** `presentation/vitrine/roteiro.ts` exporta, por capítulo, o tempo do portal (`t`), o objeto do portal e a duração da entrada.
- **Constantes derivadas:** `INICIO_DOS_CAPITULOS` (t + 1,7), `PARADAS_DOS_CAPITULOS` (t − 0,05), `PORTAIS[].t` e `DURACAO_DA_HISTORIA` passam a sair dessa tabela. Elas continuam exportadas com os mesmos nomes, então quem as usa não muda.
- **Classes como constantes:** as cerca de 20 classes que `entradas-dos-capitulos.ts` procura viram constantes em `presentation/vitrine/classes-da-vitrine.ts`. Usam essas constantes quem cria o DOM (`cenas-*.ts`) e quem anima. Renomear uma classe passa a ser erro de compilação.
- **Seletores derivados:** `grid: [6, 10]` e `nth-child(n+9)` passam a ser derivados de `PESOS_NA_GRADE` e `BITS_DO_PESO`.
- **Teste:** o teste que hoje mantém as três cópias sincronizadas vira um teste da derivação.

Alternativa descartada: **"um capítulo = um módulo" completo (untangle C1).** É o redesenho certo a longo prazo, mas mexe em cerca de 14 arquivos e na coreografia do portal. A tabela e as constantes resolvem o achado (cópias sem amarra) com risco menor.

### D7. Testes de distribuição num alvo próprio (achado 12)

- `app/package.json` ganha `test:dist`, que faz o build e roda `tests/distribuicao`.
- `npm test` exclui `tests/distribuicao`, e os `skipIf(!existsSync(dist))` saem: sem `dist`, o teste falha.
- `verificar.sh` roda `test` e depois `test:dist`. A ficha da vitrine é gravada só em `public/`, antes do build, que a copia para o `dist`. A ordem fica explícita no script.

### D8. Notebooks com o código de download no pacote (achado 11)

- `desenha_ml/colab.py` recebe `MODELO_DO_BOTAO` e `baixar_com_menu`, com o import de `google.colab` dentro da função. O pacote continua sem depender do Colab, e o teste injeta um dublê.
- `exigir_arquivos` continua nos três notebooks, porque roda antes do `pip install` do pacote. O teste passa a cobrir os três com `pytest.mark.parametrize`.
- `notebooks/gerar_notebooks.py` regenera os `.ipynb`.

### D9. Constantes no contrato e sobras (achados 13 a 16)

- **Constantes da partida:**
  - `contratos.py` grava `rodadas_por_partida` e `palpites_por_rede`, vindos de `pontuacao.py` e de `artefatos.PALPITES_POR_REDE`.
  - `julgamento-da-rodada.ts` exporta `PALPITES_POR_REDE` para o teste de contrato.
  - O `PALPITES_POR_REDE = 3` de `palpites-da-vitrine.ts` é outra regra (quantos palpites a vitrine mostra) e passa a se chamar `PALPITES_NA_VITRINE`.
- **Duração:** `SEGUNDOS_DA_RODADA` sai, e o texto da vitrine usa `DURACAO_PADRAO_S`. `SEGUNDOS_DE_REFERENCIA_DO_BONUS` fica, porque é a referência do bônus (contrato `regras.json`), não a duração da rodada.
- **Sobras que saem:**
  - os três `index.ts` vazios;
  - `palpitesNaTela`, sem uso em `src`;
  - o `__all__` de `iniciar_demo.py` (o teste passa a importar `job_do_windows`);
  - o reexporte de `ModoDeDesenho` em `portas.ts`;
  - `inicioDaSaidaDoCartao` e o reexporte de `opacidadeDaCenaNova` em `animacao-da-vitrine.ts` (os testes passam a usar a origem).

  Antes de apagar, um `grep` em `src`, `tests` e nas configs confirma que não há outro uso.

## Risks / Trade-offs

- **A divisão do CSS pode mudar a cascata sem nenhum teste falhar,** porque o happy-dom não calcula layout. Mitigação:
  - mover as regras em blocos, sem reescrever seletores;
  - comparar `medir_layout.mjs` antes e depois;
  - tirar capturas das 18 telas para conferir no olho.
- **Os exemplos em `contratos/treino/` podem envelhecer** se o notebook mudar o formato sem passar pelo pacote. O risco é o mesmo de hoje, mas agora o teste roda sempre e falha.
- **`test:dist` faz o build de novo,** o que deixa o `verificar.sh` alguns segundos mais lento.
- **O texto novo da vitrine muda o que o visitante lê.** A frase nova é mais fiel à regra atual.

### D10. Apelido no lugar final durante o portal (pedido do usuário em 07/12)

- **Causa:** `.em-portal` punha a tela de apelido em `position: fixed; inset: 0`, com `padding: inherit`. Ela ficava presa no canto, com a largura e o padding errados, e voltava ao lugar normal no último quadro. Em 1920×1080 o campo andava 122 px para a direita e crescia 46 px; em 350 px de largura andava 12 px.
- **Correção:** a tela fica no lugar normal dela (a vitrine já é `position: fixed`, então não disputa espaço no `#jogo`). Só o fundo de papel cobre a vitrine, num `::before` fixo atrás do conteúdo.
- **Teste:** o happy-dom não calcula layout. O teste confere a regra no CSS, e a medição no navegador confere as posições antes e depois.

## Migration Plan

Nenhuma migração de dados. Os `.ipynb` regenerados entram no mesmo commit das fontes, e o `app/dist` é refeito no fim.
