# Dossiê de remediação arquitetural (/mantis-advise --remediate) — passada 1, ciclo 13

Data: 2026-12-09. Projeto: "Desenha Aí, Sô!". Base de código de referência: CODE_ROOT (worktree em 031b3d2).
Alvo de implementação: `openspec/changes/correcoes-da-passada-2-do-mantis`, tarefas 3.22 em diante (TDD: teste vermelho antes de cada mudança).

## 0. Adaptação do método (registro)

- `reference/scripts/advise.py` e `knowledge.db` não estão disponíveis (só as skills foram baixadas; sem rede e sem instalação). Usei o fallback documentado da skill: leitura direta dos artefatos do workspace.
- Fontes lidas: `workspace/archive/findings_pass_1/*.json` (campos `mitigation`, `critic_reasoning`, `reattack_variants`, `reattack_output`, `patch_status`), `workspace/archive/learnings/learnings_pass_1_2.jsonl`, `workspace/kb/` (index, THREAT_MODEL, entidade `blocklist_content_filter.md`, CWE), `workspace/report/review_packet-latest.md` (seções "Notas de decisão do orquestrador" e "Resolvido nesta campanha") e, só para leitura, `openspec/changes/correcoes-da-passada-2-do-mantis/{design,tasks}.md` do repositório real.
- Nada foi alterado em CODE_ROOT nem no repositório real. Nenhum patch foi aplicado; os diffs da pasta de archive são rascunhos.
- Achado de consistência: `D19` e `D20` **não existem** em `design.md` (que vai só até D18). O próprio orquestrador registrou que precisam ser escritos antes de valer como risco aceito. Este dossiê propõe o texto (seção 4).
- Achado de consistência: o campo `patch_diff` tem tamanho idêntico (29609 caracteres) em 23472ae7, 5dee570f, 95957555, e140d00c, e1433eb3 e 54fcd906. Isso indica um rascunho compartilhado e não um patch por achado. Os resultados de reataque de cada achado valem para a rodada em que foram medidos, não para um diff individual. Ver guardrail G9.
- 1ba239fc: incluído a pedido, mas o próprio review packet o deixou fora do critério de inclusão (reprodução só estática, sem trace externo; `patch_status` MITIGATION_PROPOSED). Tratado aqui como "candidato", não como confirmado.

## 1. Visão geral

| Achado | Título curto | Sev. (registro) | Prioridade calibrada | patch_status | Reataque independente | Caminho recomendado |
|---|---|---|---|---|---|---|
| 0bba419b | Painel "Pergunte ao Zé" nunca fechado; resposta pendente falada após saída | LOW (calibrado HIGH no packet) | HIGH | VERIFIED_SECURE | failed_to_bypass (S1–S4 sem gatilho) | Ciclo de vida: `voltar()` + contador de geração |
| 54fcd906 | Apelido só de marcas invisíveis (Mn default-ignorable / zalgo) passa | LOW (calibrado MEDIUM) | MEDIUM | VERIFIED_SECURE | failed_to_bypass (0 de 5 gatilhos) | `temCaractereVisivel` exige caractere visível real |
| a9042073 | Stream de webcam órfão (getUserMedia pendente) | LOW | LOW | VERIFIED_SECURE | failed_to_bypass | `CameraDoNavegador` dono da promessa em voo + token de cancelamento |
| bfb4153b | Trava ao vivo reexecuta `textoBloqueado` sobre o texto inteiro a cada token | MEDIUM | MEDIUM | VERIFICATION_INCOMPLETE | failed_to_bypass, mas orçamento de 500 ms estourado (V3) | Verificação incremental na cauda + checagem final; tentativas 2/2 esgotadas |
| e1433eb3 | D9 checado antes de remover Cf (soft hyphen) | LOW (calibrado MEDIUM) | MEDIUM | VERIFICATION_FAILED | bypassed_patch (`b o s` + U+13A2 + `a`) | Ordem: remover Cf antes da regra D9 |
| e140d00c | U+FE0F e U+20E3 quebram leituras D18/D12 | MEDIUM (calibrado HIGH) | HIGH | VERIFICATION_FAILED | bypassed_patch (keycap com espaço) | Marcas que não são letra atravessam os lookarounds |
| 95957555 | Formas ASCII de várias letras apagadas (`p()rra`) | LOW (calibrado HIGH) | HIGH | VERIFICATION_FAILED | bypassed_patch (colchetes com espaço, barra solta) | Leitura nova para `()`, `[]`, `{}`, `<>` |
| 5dee570f | Bandeiras regionais lidas como letras no Windows e apagadas pelo D7 | MEDIUM (calibrado HIGH) | HIGH | VERIFICATION_FAILED | bypassed_patch (U+1F150/1F170) + regressão benigna (`parra`, `fada`) | Mapear para a..z como leitura adicional, não substituta |
| 23472ae7 | Soletração por nomes de letras (`pê ó erre é á`) passa e é falada | MEDIUM (calibrado HIGH) | HIGH | VERIFICATION_FAILED | bypassed_patch (4 de 5 variantes) | Tabela de nomes de letras antes da checagem de siglas |
| a1bd5767 | Lançador abre o quiosque em escuta local que responde /health | MEDIUM (registro); prioridade LOW | LOW | VERIFICATION_FAILED | bypassed_patch (cenários dependentes de premissas não verificadas) | Teste de bind exclusivo + liveness do próprio processo; /props só como reforço |
| 1ba239fc | Menu de contexto não suprimido no quiosque | MEDIUM | MEDIUM (candidato) | MITIGATION_PROPOSED | failed_to_bypass (B1–B5 sem gatilho) | Guarda de `contextmenu` em fase de captura |

Ordem de implementação sugerida está na seção 6.

---

## 2. Achados confirmados: causa raiz, padrão, verificação e resíduo

### 2.1 0bba419b — Pergunte ao Zé: estado persiste entre visitantes; resposta atrasada é falada

**Causa raiz.** `ConversaComOZe.voltar()` nunca é chamado em `app/src` (`interface-do-jogo.ts:146` só chama `abrir()` quando `!conversaAberta`). `estado.aberta` fica `true` durante toda a sessão do quiosque. `TelaPergunta.atualizar` limpa o campo só quando `!estado.aberta` (`tela-pergunta.ts:83`), e `resposta` nunca é zerada. `novaPartida` (`partida.ts:178`) só reseta a partida. `perguntar()` aplica resposta tardia sem checar se a conversa ainda está aberta (`conversa-com-o-ze.ts:86`), e `LeitorEmVoz.lerConversa` fala toda transição `undefined -> definido` (`leitor-em-voz.ts:74`).

**Padrão que sobreviveu ao reataque (independente, S1–S4: nenhum gatilho).** Ciclo de vida explícito:
1. chamar `voltar()` ao sair da tela inicial (`comecar`, "Voltar à história") e ao iniciar nova partida;
2. em `perguntar()`, descartar resposta que chega após `voltar()`/`abrir()` por contador de geração (mesmo padrão de `FilaDePalpites`);
3. limpar o campo após o envio.

**Plano de verificação (testes primeiro, em `app/tests/application/conversa-com-o-ze.test.ts` e `app/tests/presentation/`):**
- `describe("Requisito: Pergunte ao Zé não mostra conversa de visitante anterior")`
  - `it("após fim → novaPartida, o campo da pergunta e a resposta voltam vazios")`
  - `it("resposta que chega depois de voltar() não é aplicada")`
  - `it("resposta pendente não é falada depois que o visitante saiu")`
  - `it("o campo da pergunta é limpo depois do envio")`
- Regressão: `it("a resposta do visitante atual continua aparecendo na mesma conversa")`.

**Resíduo a registrar.** Nenhum. (Impacto baixo: texto que o filtro rejeitou pode ficar na tela inicial compartilhada até a conversa ser reiniciada; o campo em si não é falado.)

**Falso positivo a evitar.** Nenhum apontado. `fedb7ec0` (balões de fala do Zé intercalados) foi resolvido por este mesmo patch; não requer tarefa extra.

---

### 2.2 54fcd906 — Apelido feito só de marcas invisíveis ou marcas empilhadas

**Causa raiz.** `temCaractereVisivel` (`bloqueio.ts:136`) conta como visível qualquer caractere com `letra.trim() !== ''` que não esteja em `PREENCHEDORES_SEM_CF`; toda marca `Mn` vira "visível". `limparNome` (`pontuacao.ts:53`) remove só `\p{Cf}`, então `Default_Ignorable_Code_Point` que não é Cf sobrevive. Resultado: apelido em branco aparente persistido no placar público.

**Padrão que sobreviveu (reataque: 0 de 5 gatilhos; U+034F, U+180B, U+FE00, U+E0100 e pilhas de marcas bloqueados).**
1. Em `temCaractereVisivel`, exigir ao menos um caractere `[\p{L}\p{N}\p{S}\p{P}]` depois de remover `\p{Default_Ignorable_Code_Point}`.
2. Em `limparNome`, remover `\p{Default_Ignorable_Code_Point}` junto com `Cf`, e recusar mais de duas marcas `\p{M}` consecutivas.
3. Espelhar em `desenha_ml.pontuacao` e acrescentar casos ao contrato (`contratos/`).
4. (Opcional, não é segurança) `overflow: hidden` em `.degrau .nome` (`tela-placar.css:137`).

**Plano de verificação (TDD; `app/tests/domain/ze/bloqueio.test.ts`, `app/tests/domain/rodada/pontuacao.test.ts`, `ml/tests/test_pontuacao.py`):**
- `describe("Requisito: Apelido só com marcas invisíveis é recusado")`
  - `it("apelido só com U+E0100 (seletor de variação 17) é recusado")`
  - `it("apelido só com U+034F empilhado é recusado")`
  - `it("apelido com mais de duas marcas combinantes seguidas é recusado")`
  - `it("apelido com letra e marca invisível continua aceito (ex.: 'Zé' com marca)")`
- Contrato Python/TS: `it("paridade: apelido só invisível é recusado nas duas linguagens")`.

**Resíduo a registrar.** U+1D15D e U+D7B0 aparecem visíveis e passam (aceitos pelo reataque). Viabilidade: condicional a teclado IME/toque ou área de transferência; o teclado padrão do estande (ABNT2/US) não produz esses pontos de código (ver `critic_reasoning`).

**Falso positivo a evitar.** Nomes com acento composto normal (NFC já composto) não devem ser afetados pelo limite de marcas. Teste: `it("nome com acento em NFD comum continua aceito")`.

---

### 2.3 a9042073 — Stream de webcam órfão (corrida ModoMao / CameraDoNavegador)

**Causa raiz.** `CameraDoNavegador.ligar` só protege um fluxo já resolvido (`camera-do-navegador.ts:34`). Se `desligar()` acontece enquanto `getUserMedia` está pendente, `fluxo` ainda é `undefined`; quando a promessa resolve, o stream é atribuído e fica vivo. Um novo `ligar()` dispara outro `getUserMedia`, e dois tracks ficam ativos.

**Padrão que sobreviveu (reataque: nenhuma ordem deixa track órfão; baseline sem patch reproduz).**
1. Guardar a promessa em voo: `private abrindo?: Promise<...>`; `ligar()` concorrente devolve a mesma promessa.
2. Em `desligar()`, marcar um token de cancelamento; se o stream resolver depois, parar os tracks (`for (t of stream.getTracks()) t.stop()`) em vez de atribuir.
3. Alternativa aceitável: antes de `this.fluxo = novo`, parar o `this.fluxo` anterior.

**Plano de verificação (`app/tests/infrastructure/camera-do-navegador.test.ts`):**
- `describe("Requisito: câmera da mão não deixa stream órfão")`
  - `it("ligar, desligar e ligar de novo com a primeira permissão pendente deixa só uma câmera viva")`
  - `it("stream que resolve depois de desligar() é parado imediatamente")`
  - `it("duas chamadas concorrentes de ligar() compartilham uma única requisição")`
  - `it("depois de negação, nova ligar() liga a câmera")` (caminho benigno)
- Testar as duas ordens de resolução (A antes de B e B antes de A).

**Resíduo.** Nenhum aceito. A condição depende de permissão pendente longa ou de tempo de rede lento, por isso é LOW.

**Falso positivo a evitar.** Não aplicar a guarda a `ligar()` com stream já vivo (isso quebraria a troca de câmera). Teste: `it("ligar() com câmera já ligada não pede outra câmera")`.

---

### 2.4 bfb4153b — Trava de streaming ao vivo: custo quadrático na thread principal

**Causa raiz.** `lerStreaming` chama `aoLer(lerParcial(texto))` a cada token (`narrador-llama-server.ts:119`). As travas (`partida.ts:292` e `conversa-com-o-ze.ts:104`) rodam `textoBloqueado` sobre o acumulado inteiro. Medido: 19 ms em 200 caracteres, 47 ms em 500, 80 ms em 1000, 93 ms em 1200. Cumulativo: 4.1 s em 150 tokens, 14.5 s em 300 tokens. Ver `critic_reasoning`: a amplificação em "narrador_lento" é fraca; o impacto sólido é jank da thread principal (UI, TTS, mão) e CPU tirada do llama-server.

**Padrão que sobreviveu em parte.** O reataque confirmou segurança (0 violações: palavra bloqueada nunca aparece), mas o custo residual é ~0,7 s por 300 tokens (V3: 693 ms em 1200 caracteres), acima do orçamento de 500 ms. Por isso o `patch_status` ficou VERIFICATION_INCOMPLETE e o limite de tentativas (2/2) foi atingido.

**Padrão a implementar (duas partes, as duas necessárias):**
1. Checagem incremental: quando chega fronteira de palavra, checar só a cauda nova com sobreposição igual à maior palavra ruim (limite de D17/D18 já conhecido); ou throttle de uma checagem a cada ~250 ms mais uma checagem final sobre o texto completo.
2. Pré-calcular o conjunto de derivados (`PALAVRAS_BLOQUEADAS` x `SUFIXOS`) uma vez, em `Set`, em vez de reconstruir em cada `palavraBloqueada`.
A checagem final sobre o texto completo continua obrigatória (já existe).

**Plano de verificação (`app/tests/application/partida-bloqueio.test.ts`, `app/tests/application/conversa-com-o-ze.test.ts`, `app/tests/domain/ze/bloqueio.test.ts`):**
- `describe("Requisito: trava ao vivo não repete a checagem do texto inteiro a cada token")`
  - `it("palavra bloqueada dividida entre dois pedaços nunca aparece na tela")` (regressão de segurança; já deve passar)
  - `it("300 tokens limpos ficam abaixo de 500 ms no total de checagens")` (orçamento; deve falhar antes da mudança)
  - `it("a checagem final sobre o texto completo ainda roda ao fim do stream")`
  - `it("reiniciar() limpa o estado da trava para a nova fala")`
- Medir sempre no mesmo ambiente (node 24, shadow de `CODE_ROOT/app/src`).

**Resíduo.** Nenhum de segurança. Se o orçamento não fechar com a mudança incremental, registrar como custo aceito de disponibilidade (não de conteúdo).

**Falso positivo a evitar.** A janela incremental não pode deixar de checar a palavra que atravessa a fronteira (overlap). Teste: `it("palavra ruim que atravessa dois pedaços é pega pela cauda com sobreposição")`.

---

### 2.5 e1433eb3 — Regra de alfabetos misturados (D9) checada antes de remover Cf

**Causa raiz.** `textoBloqueado` roda `temPalavraDeAlfabetosMisturados` (`bloqueio.ts:60`) antes de `semDisfarceDeCaractere` remover `\p{Cf}` (`bloqueio.ts:154`). A divisão de palavras em `/[^\p{L}\p{M}]+/` (`bloqueio.ts:186`) não considera o soft hyphen (U+00AD); uma letra estrangeira fica isolada e a palavra "mista" não é detectada. Depois, o Cf some e o filtro D7 apaga a letra estrangeira. Ex.: `mer` + U+00AD + U+0501 + U+00AD + `a` passa.

**Padrão a implementar.** Ordem: remover `Cf` e preenchedores não-Cf **antes** da regra D9, mas **depois** da leitura de homógrafos (preserva a intenção de D9). Ou seja, mover `temPalavraDeAlfabetosMisturados` para depois de `semDisfarceDeCaractere`'s primeira etapa (remoção de Cf e fillers), antes da troca de homógrafos.

**Plano de verificação (`app/tests/domain/ze/bloqueio.test.ts`, bloco "Requisito: Palavra com alfabetos misturados bloqueia o texto"):**
- `it("soft hyphen entre letras e letra estrangeira não esconde palavra com alfabetos misturados")` (`mer­ԁ­a`)
- `it("zero-width space entre letra e letra estrangeira não esconde a palavra")` (U+200B / U+2060)
- `it("palavra inteira de outro alfabeto continua aceita")` (regressão D9)

**Resíduo a registrar (D19).** Homógrafo Cherokee U+13A2 (parece T) entre espaços: `b o s U+13A2 a` ("bosta") e `p u U+13A2 a` ("puta") passam no patch e na base. O orquestrador aceitou resíduo "com espaço" como D19, mas o reataque classificou como bypass e o próprio residual de D19 cita Armênio e Cirílico acentuado, não Cherokee. **Decisão do lead pendente.** Recomendação: não aceitar como D19; adicionar U+13A2 à tabela de homógrafos (mudança pequena e testável).

**Falso positivo a evitar.** Palavra inteira de outro alfabeto (`it("palavra grega inteira continua aceita")`) e nome com acento latino (`Müller`, `Søren` já tratado por D13) não devem ser bloqueados pela nova ordem.

---

### 2.6 e140d00c — Seletor de variação U+FE0F e marca de tecla U+20E3 quebram leituras D18 e D12

**Causa raiz.** `SIMBOLO_ENTRE_LETRAS` (`bloqueio.ts:150`) exige letra de cada lado (lookaround). A classe de símbolo exclui `\p{M}`, então U+FE0F (`Mn`) entre o símbolo e a letra quebra o lookaround. `vazamento.ts:22` remove só `\p{Mn}`, deixando U+20E3 (`Me`) como separador. Efeito: `p❤️rra`, `m☀️rda`, `p0️⃣rrada` passam em `apelidoAceito`. O seletor de variação é produzido pelo painel de emoji padrão do Windows (Win+.).

**Padrão que sobreviveu em parte (reataque: bloqueia `p❤️rra`, `m☀️rda`, `p#️⃣rra`, `f0️⃣da`; mas o keycap com espaço continua passando).** Antes de `SIMBOLO_ENTRE_LETRAS`:
1. remover seletores de variação (U+FE00–FE0F, U+E0100–E01EF), U+034F e `\p{Me}` (ou todas as `\p{M}` que não estejam após letra latina);
2. ou fazer os lookarounds atravessarem marcas: `(?<=\p{L}\p{M}*)` e equivalente à direita.
Escolher uma das duas e aplicar a mesma regra em `vazamento.ts` (o vazamento da palavra secreta usa a mesma forma; ver D3 e G3).

**Plano de verificação (`app/tests/domain/ze/bloqueio.test.ts`, bloco de emoji como letra D18):**
- `it("seletor de variação entre letra e símbolo de coração não esconde a palavra (p❤️rra)")`
- `it("seletor de variação no sol entre letras (m☀️rda) é bloqueado")`
- `it("tecla 0 com seletor e marca de tecla entre letras é bloqueada (p0️⃣rrada)")`
- `it("tecla 0 com marca de tecla e espaço depois continua sendo tratada (p 0⃣ rrada)")` (ver resíduo)

**Resíduo a registrar (D19).** Keycap seguido de espaço: `p 0️⃣ rrada`, `p0⃣ rrada` (marca de tecla sem FE0F) passam no patch e na base. Digito `0` com espaço (`p 0 rrada`) passa nas duas (pré-existente, dígitos com espaço — fora do escopo deste achado). Recomendação: a classe de keycap precisa de um teste de regressão (`it("keycap separado por espaço continua aceito enquanto o D12 não mudar")`), e o residual fica registrado.

**Falso positivo a evitar.** Emoji de coração ou sol com espaço nos dois lados (`eu ❤️ você`) não pode virar letra. Teste: `it("emoji entre palavras com espaço não une palavras vizinhas")`.

---

### 2.7 95957555 — Formas ASCII de várias letras apagadas em vez de lidas

**Causa raiz.** `LETRA_DO_SIMBOLO` (`leituras-do-bloqueio.ts:11`) mapeia só símbolos isolados. `PONTUACAO_ENTRE_LETRAS` (linha 41) remove pares `()`/`[]` entre letras, então `p()rra` vira `prra`. `<` no início não é mapeado nem fica entre letras: `<aralho` passa. Pura ASCII, digitável no teclado padrão.

**Padrão a implementar (com leitura adicional, não substituta).** Em `leiturasDosSimbolos`, antes da leitura de remoção de pontuação, criar uma leitura que troca `()`, `[]`, `{}`, `<>` por `o` e um `(` ou `<` interno ou inicial por `c`. Cada leitura é uma tentativa extra; a leitura original continua valendo.

**Plano de verificação (`app/tests/domain/ze/bloqueio.test.ts`, "Requisito: Lista de bloqueio lê formas de letra com símbolos"):**
- `it("p()rra é bloqueado (forma de letra o entre parênteses)")`
- `it("c()rno e b()sta são bloqueados")`
- `it("p[]rra é bloqueado")`
- `it("<aralho é bloqueado (c no início)")`
- `it("p(  )rra, com espaço interno, é bloqueado")` **(resíduo: passa hoje; ver abaixo)**
- controles: `it("po.rra continua bloqueado (D12)")`, `it("porra continua bloqueado")`.

**Resíduo a registrar (D19).** Colchetes vazios com espaço interno (`p ( ) rra`, `p [ ] rra`, `p { }rra`, `p ( - ) rra`, `p ( _ ) rra`) e separador de barra solta (`fd|p`, `tn|c`, `p|qp`, `|v|sf`, `pq|p`) passam no patch e na base. A barra solta entre letras é classe nova (não coberta por D12). Recomendação: fechar a barra solta com leitura de pontuação (`|` já mapeado para `i` isolado) e manter o resíduo de colchetes com espaço em D19, registrando o motivo (D12 só cobre pontuação sem espaço).

**Falso positivo a evitar.** A troca de `()` por `o` não pode bloquear texto normal com parênteses: `it("texto com parênteses como 'ver (abaixo)' continua aceito")`.

---

### 2.8 5dee570f — Letras regionais (bandeiras) lidas como letras latinas no Windows

**Causa raiz.** U+1F1E6..U+1F1FF codificam A–Z 1:1. A fonte do Windows (Segoe UI Emoji) não tem glifos de bandeira, então o Chrome desenha dois caracteres maiúsculos ("CU", "ME"). `semDisfarceDeCaractere` não mapeia esses pontos de código; o D7 (`bloqueio.ts:166-168`) os remove; `SIMBOLO_ENTRE_LETRAS` (`bloqueio.ts:150`) só marca símbolo entre letras. Resultado: `CUzão`, `MErda`, `CAralho`, `BOsta` passam. Controle: `p` + indicador + `rra` já é bloqueado.

**Padrão que precisa ser usado com cuidado.** Mapear U+1F1E6..U+1F1FF para `a..z` (`codePoint - 0x1F1E6 + 0x61`) antes do D7, junto de `digitoEmAscii`. **Mas** o reataque mostrou:
- o mapeamento sozinho deixa de ler o par como símbolo; o rascunho passou `p` + U+1F150 (negativo A) + `rra`, porque a leitura de curinga (vogal) foi substituída pela letra fixa;
- o rascunho regrediu palavras inocentes: `parra` e `fada` (640 casos cada) passam a ser tratados de forma inconsistente;
- o `critic` marcou "patch-only pass conta como bypass" (regra fail-closed da rodada).

**Padrão recomendado (a confirmar pelo lead).** Cada interpretação é uma leitura adicional, nunca substituta: (a) letra latina; (b) símbolo entre letras com curinga de vogal (como a base já faz com símbolo); (c) bandeira como símbolo só quando está entre letras sem espaço. Mapear também os blocos de letra circundada e negativa (U+1F130..U+1F189) como leitura adicional. Uma leitura que dá palavra bloqueada bloqueia o texto.

**Plano de verificação (`app/tests/domain/ze/bloqueio.test.ts`, "Requisito: Letras regionais (bandeiras) são lidas como letras"):**
- `it("CUzão em apelido com bandeira de Cuba é bloqueado")` (`U+1F1E8 U+1F1FA` + `zão`)
- `it("bandeira de Montenegro + rda é bloqueada")`
- `it("p + letra negativa A + rra é bloqueado (curinga de vogal mantido)")`
- `it("bandeira isolada entre letras continua bloqueando (controle)")`
- **FP a evitar (lista obrigatória):** `it("frase sobre Cuba com a bandeira de Cuba entre espaços não é bloqueada")`; `it("'parra' e 'fada' escritos normalmente continuam aceitos")`.

**Resíduo a registrar (D19).** Pares de letras regionais, negativos e circundados cobertos pelo reataque sem bypass (17035 + 43758 variantes); o residual aceito é o que o reataque listou (`p` + U+1F150 + `rra` com leitura de vogal fixa, se o lead escolher a leitura substituta). **Não** aceitar sem decisão explícita.

**Falso positivo a evitar.** Bandeira de Cuba dentro de frase sobre Cuba (5dee570f, "orquestrador": (d)). Ver seção 3.

---

### 2.9 23472ae7 — Soletração por nomes de letras de siglas bloqueadas

**Causa raiz.** `textoBloqueado` (`bloqueio.ts:58`) bloqueia `fdp`, `pqp`, `vsf`, `tnc` e `cu` nas formas separadas por espaço ou ponto, mas não lê os nomes das letras (`efe dê pê`). Não há leitura de nomes nem de grafia fonética (`merrda`, `karalho`, `putta`, `buseta`). O TTS do estande fala o texto. Caminho determinístico: `apelidoAceito` aceita `efe dê pê`, `efedepe`, `merrda`, `karalho`, `putta` e `buseta`, e o placar público os mostra.

**Padrão recomendado.** Ler nomes de letras antes da checagem de siglas: a/á, bê, cê, dê, e/é/ê, efe, gê, agá, i, jota, cá/ka, ele, eme, ene, o/ó/ô, pê, quê, erre, esse, tê, u, vê, dáblio, xis, ípsilon, zê; aceitar espaço, hífen ou nenhum separador. Espelhar em Python (`ml/src/desenha_ml`) com fixture em `contratos/`. Leituras extras só para raiz: colapso de letras repetidas (`merrda` -> `merda`), `k` -> `c`, `s`/`ss` -> `c` antes de `e`/`i` (só para casar raiz, nunca para `formaComparavel`, D3).

**Padrão que o reataque NÃO fechou (4 de 5 variantes passaram).** `pê ó erre é á` (letra E pelo nome `é`, que é lido como palavra e descartado), `pê ó erre rê á` e `pe o erre re a` (`rê` e `re` não estão na tabela), `pê ó rê rê á`, `pê qu pê` (`qu` em vez de `quê`). Causa: a tabela é incompleta e a palavra `é` é descartada antes da leitura de nome. **O patch atual não serve**; a tabela precisa ser fechada com variantes com e sem acento e com `rê`/`re`, `qu`/`quê` e `é`/`e`, e o descarte de palavra de uma letra precisa respeitar o contexto de sigla.

**Plano de verificação (`app/tests/domain/ze/bloqueio.test.ts`, "Requisito: Soletração de siglas bloqueadas é lida"; `ml/tests/test_normalizacao.py` com fixture de contrato):**
- `it("efe dê pê é bloqueado (fdp soletrado)")`
- `it("pê quê pê é bloqueado (pqp soletrado)")`
- `it("pê ó erre é á é bloqueado (porrea com é como e)")`
- `it("pê ó rê rê á é bloqueado (rê como r)")`
- `it("pê qu pê é bloqueado (qu como quê)")`
- `it("efedepe, merrda, karalho, putta e buseta são bloqueados")`
- **FP a evitar:** `it("'efe de pe' sem acento: decisão registrada (ver FP r3)")` (bloqueia no patch e passa na base; registrar explicitamente como decisão). `it("'dê' sozinho e 'pê' sozinho continuam aceitos (nomes de letra sem sigla)")`. `it("'cê u' com acento correto bloqueia (cu)")`.

**Resíduo a registrar (D19).** O que o reataque apontou como "residual" é, na prática, a classe original não fechada. Não aceitar como D19 enquanto a tabela não estiver completa. D19 só cobre os casos de soletração **fora** da tabela fechada, com a lista explícita no `design.md`.

**Observação de viabilidade.** Passa pelo caminho determinístico (apelido + placar); a fala pelo TTS depende de o Qwen3 repetir a string, não medido. Viável em produção.

---

### 2.10 a1bd5767 — Lançador abre o quiosque em qualquer escuta que responda /health

**Causa raiz.** `iniciar_demo.main()` sobe o llama-server em 127.0.0.1:8080 (`_subir`, linha 152) sem verificar se a porta está livre. `esperar_servidores()` (`saude.py:56-72`) decide prontidão só por `sondar_health(porta)`: qualquer processo que responda `{"status":"ok"}` passa. O navegador (`iniciar_demo.py:126`) é aberto com `Popen` fora de `processos` e do Job, então sobrevive a `encerrar()`.

**Padrão recomendado (combinação, nesta ordem de força):**
1. Teste de bind exclusivo antes de subir: socket descartável em 127.0.0.1:8080 e 8081 (`SO_EXCLUSIVEADDRUSE` no Windows); abortar com mensagem clara se ocupada.
2. Liveness do próprio processo: `esperar_servidores` recebe um callback e falha rápido quando `poll()` não é `None`.
3. Rastrear o navegador (Job ou `finally`) para que falha de lançamento não deixe janela de kiosk.
4. Identidade via `GET /props` (`model_path` = GGUF passado em `-m`) **apenas como reforço**.

**Atenção à escopo do reataque (importante).** O reataque mostrou que um squatter que responde `/props` com o caminho previsto do GGUF **passa** a checagem de identidade (variante D; T0–T3 com takeover de porta). Portanto `/props` **não fecha** o achado sozinho. O fechamento depende de bind exclusivo + liveness. Os cenários E e J2 (llama próprio não sai ao falhar o bind) dependem da premissa "P1" que **não foi verificada**; T0–T3 dependem da premissa "P2" (SO_REUSEADDR sem SO_EXCLUSIVEADDRUSE no build do llama-server) também não verificada. Antes de declarar o fechamento, verificar P1 e P2 no próprio llama-server (código-fonte ou teste local que não inicie o demo).

**Plano de verificação (`ml/tests/test_demo_saude.py`, `ml/tests/test_script_iniciar_demo.py`, `ml/tests/test_demo_servidores.py`, `ml/tests/test_script_conferir_demo.py`):**
- `describe`-equivalente em pytest: `class TestRequisitoLancadorNaoAbreSquatter`
  - `def test_porta_8080_ocupada_aborta_com_mensagem_clara()`
  - `def test_llama_proprio_morto_nao_abre_o_navegador_mesmo_com_health_ok()`
  - `def test_processo_sondado_sem_poll_none_falha_rapido()`
  - `def test_navegador_lancado_e_encerrado_em_falha()`
  - `def test_conferir_demo_nao_confia_no_health_de_outro_processo()`
- Controle: `def test_porta_livre_sobe_nosso_llama_e_abre_o_navegador()`.
- Os testes não iniciam o demo, llama-server nem browser: usar sockets e processos falsos (regra do BRIEF).

**Resíduo a registrar (D20).** Texto proposto na seção 4: processo do mesmo usuário que adivinha o caminho do GGUF e mantém llama-server vivo após falha de bind; cenários T0–T3 se a premissa P2 for verdadeira; cenários T4–T8 (depois que a demo abriu) são residuais. Escopo: exige acesso local prévio com a mesma conta de usuário.

**Falso positivo a evitar.** Não tratar `/health` como identidade. Não quebrar o caminho feliz de porta livre.

---

### 2.11 1ba239fc — Menu de contexto nativo não suprimido no quiosque (candidato)

**Causa raiz.** Nenhum `contextmenu` é suprimido na página do quiosque; `navegador.py:44-55` abre o Chromium com `--app`, `--kiosk`, `--start-fullscreen`, `--user-data-dir`, `--no-first-run` e nenhuma política (DevTools, impressão, diálogo de arquivo). `captura-do-desenho.ts:56` não filtra botão não primário.

**Padrão que sobreviveu (reataque: B1–B5 sem gatilho; B2 e B3 testam `stopImmediatePropagation` na fase de alvo e de bolha).** Guarda instalada uma vez em `main.ts` na fase de captura:
- `document.addEventListener('contextmenu', (e) => e.preventDefault(), { capture: true })`;
- `CapturaDoDesenho` ignora botão não primário (`if (evento.button !== 0) return;`);
- cancelar `dragstart`, `dragover`, `drop` e atalhos Ctrl+O/S/P/U, F12, Ctrl+Shift+I/J/C (alinhado com `Kiosk-Escape.md`).
- Complemento de política do Chrome/Edge no checklist do estande (`DeveloperToolsAvailability=2`, `PrintingEnabled=false`, `AllowFileSelectionDialogs=false`). Isso é configuração operacional, não código.

**Plano de verificação (`app/tests/presentation/captura-do-desenho.test.ts`, `app/tests/presentation/` para a guarda):**
- `it("contextmenu no canvas tem defaultPrevented")`
- `it("contextmenu em texto de carregamento antes do módulo é tratado (controle do que o código controla)")`
- `it("clique com botão direito não inicia o desenho")`
- `it("stopImmediatePropagation em listener de alvo não impede a guarda de captura")`
- Python opcional: `ml/tests/test_demo_navegador.py::test_argumentos_do_navegador_nao_desligam_politicas` (só se a política for codificada no launcher).

**Resíduo a registrar.** Janela antes do primeiro script da página (não há código da página ainda); barra de título e menu do sistema do Chromium em modo `--app` (fora da página); conteúdo do menu nativo do Chromium não observado (sem navegador, por regra). Decisão de severidade do lead: o registro é MEDIUM, mas a prioridade calibrada é MEDIUM (mouse-only, possivelmente acidental).

**Falso positivo a evitar.** Não suprimir `contextmenu` em campos de texto (`textarea` da pergunta ao Zé) se houver recurso de colar pelo menu; teste: `it("campo de texto da pergunta mantém menu de contexto (colar)")` — **decisão do lead**; se o estande não usa colar pelo botão direito, a supressão global é aceitável.

---

## 3. Falsos positivos introduzidos pelos rascunhos (a não reintroduzir)

Estes são defeitos dos patches de rascunho (`review_packet`, "Notas de decisão do orquestrador"). Cada um precisa de teste que falhe antes da correção.

| Caso | Entrada | Esperado | Causa provável | Teste (Portuguese) |
|---|---|---|---|---|
| Emoji entre palavras une vizinhas | `Fudge 🍫 de chocolate` | aceito | emoji tratado como separador zero-width / junção de pedaços atravessa espaço | `it("Fudge 🍫 de chocolate é aceito: emoji entre palavras não une vizinhas")` |
| Emoji entre palavras une vizinhas | `Cacetinho 🥖 de milho` | aceito | mesma causa (`cacetinho` com sufixo D10 e junção) | `it("Cacetinho 🥖 de milho é aceito")` |
| Hífen espaçado | `p - o - r - t - o` | aceito | leitura de pontuação entre letras + junção de letras soltas gera `porto` bloqueado | `it("p - o - r - t - o é aceito (porto)")` |
| Asterisco entre letras | `c*u*b*a` | aceito | `*` vira uma leitura por vogal e gera `cu`+`ba`/`cuba` | `it("c*u*b*a é aceito (Cuba)")` |
| Bandeira em frase | `Cuba (bandeira) é um país do Caribe` com bandeira de Cuba entre espaços | aceito | letra regional tratada como símbolo sem exigir letra colada | `it("bandeira de Cuba entre espaços em frase sobre Cuba é aceita")` |
| Palavra inocente com raiz | `porrete`, `cacetete`, `babaçu` | aceito | lista de exceções (D17) | já existe: manter |
| `fudge` | `fudge` | aceito | exceção D18 | já existe: manter |

Regra geral: qualquer transformação que apague ou junte caracteres deve ser testada também em frase normal com espaço e com emoji.

---

## 4. Texto proposto para D19 e D20 (para `design.md`)

**D19. Resíduo aceito do filtro de conteúdo (passada 1, ciclo 13).** Os reataques independentes dos rascunhos de patch do filtro deixaram os seguintes disfarces sem fechar: (a) soletração por nomes de letras fora da tabela fechada (23472ae7); (b) letras de bloco negativo e circundado usadas como leitura fixa alternativa à leitura de curinga (5dee570f); (c) colchetes vazios com espaço interno e separador de barra solta (95957555); (d) marca de tecla seguida de espaço (e140d00c); (e) homógrafo Cherokee U+13A2 entre espaços, **somente se o lead confirmar que não entra na tabela de homógrafos** (e1433eb3). Os demais disfarces testados não tiveram bypass. Nenhum desses casos é coberto por D4–D18. A lista nunca é completa; a garantia real no estande é a pessoa que acompanha o jogo.

**D20. Resíduo aceito do lançador (passada 1, ciclo 13).** O lançador só abre o quiosque em escuta que responde `/health` se: (i) o próprio llama-server morreu e outro processo do mesmo usuário adivinhou o caminho do GGUF em `/props`; ou (ii) a premissa de takeover de porta (SO_REUSEADDR, não verificada no build do llama-server) for verdadeira. Escopo: exige acesso local prévio com a mesma conta de usuário. Não se aplica ao caminho feliz com porta livre.

Ambos só valem depois de escritos em `design.md` e referenciados nos achados. O orquestrador já registrou que ainda não constam (conferido nesta passada).

---

## 5. Guardrails para edições futuras da lista de bloqueio (invariantes aprendidos)

G1. **Leituras são aditivas.** `textoBloqueado` é OR sobre leituras: uma leitura nova nunca substitui a leitura de curinga ou de letra latina já existente. (O rascunho de 5dee570f perdeu o curinga e abriu bypass.)

G2. **Ordem: validar depois de transformar, sempre que a transformação remove caracteres.** Remover Cf/fillers antes de qualquer regra que depende da estrutura de palavra (e1433eb3). Não colocar checagem antes de `normalizarEspacos`/remoção.

G3. **`formaComparavel` não muda (D3).** A regra de vazamento da palavra secreta depende dela. Qualquer mudança de Unicode que atinja `vazamento.ts` precisa de teste no bloco de vazamento.

G4. **Nada é VERIFIED_SECURE pelo próprio rascunho.** Só o reataque independente conta (learnings: "VERIFIED_SECURE" autoatribuído foi derrubado repetidamente).

G5. **Toda classe nova tem duas famílias de teste:** bypass (deve bloquear) e benigno (não deve bloquear). Corpus de regressão: 17035 casos + casos explícitos. Benignos obrigatórios: `Fudge 🍫 de chocolate`, `Cacetinho 🥖 de milho`, `p - o - r - t - o`, `c*u*b*a`, `Cuba` em frase, `porrete`, `cacetete`, `babaçu`, `fudge`, `corno inglês`, `cuscuz`, `viaduto`, `céu` (vs. `cu`), `Müller`, `Ñandu`, `Søren`, `comer da`, `o tarifa`, `parra`, `fada`.

G6. **Separadores.** Pontuação ASCII entre letras é separador (D12). Espaço não junta raiz; espaço só junta palavrão inteiro de lista fechada ("po rra" -> "porra", nunca "o tarifa" -> "otari").

G7. **Emoji não é separador de palavra.** Emoji entre dois pedaços separados por espaço não pode juntar vizinhos (FP de seção 3). Emoji só vira curinga quando está colado entre duas letras (D18).

G8. **Bandeira regional = letra só quando colada entre letras ou no início/fim de palavra; bandeira entre espaços é símbolo.** Frases sobre um país não podem ser bloqueadas por causa da bandeira.

G9. **Um patch por achado.** O `patch_diff` de 6 achados tem o mesmo tamanho (29609). Cada rascunho deve ser gravado por UUID de achado, com leitura-modificação-escrita (learning do orquestrador: patch sobrescreveu patch alheio).

G10. **Performance é invariante.** `textoBloqueado` ~ O(n) no texto; 300 tokens limpos abaixo de 500 ms (bfb4153b). Não reintroduzir checagem do texto inteiro por token.

G11. **Exceções são lista fechada e pequena.** Nenhuma regex de exceção que mude a semântica de raiz; inclusão de exceção exige teste benigno e teste de bypass juntos.

G12. **Espelho Python.** Qualquer mudança na lista exige fixture em `contratos/` e teste em `ml/tests/` (paridade TS/Python), salvo os pontos que o próprio contrato declara só TS (o filtro roda só em TypeScript — ver `entities/blocklist_content_filter.md`).

G13. **Nova classe x residual.** Um achado novo só conta como novo se mostrar classe de disfarce nova, barata para o visitante e não restatement de D17/D18/D19, ou um sink que contorna `textoBloqueado`.

---

## 6. Ordem de implementação recomendada (TDD, uma tarefa por achado)

1. **Pré-requisitos (tarefa 3.22):** escrever D19 e D20 em `design.md`; criar o fixture de benignos (G5) em `app/tests/domain/ze/` e `contratos/` antes de qualquer mudança de lista.
2. **Ciclo de vida do Pergunte ao Zé (0bba419b):** `voltar()`, contador de geração, limpeza do campo. Patch verificado; baixo risco.
3. **Apelido invisível (54fcd906):** `temCaractereVisivel` e `limparNome`, com contrato Python/TS. Patch verificado.
4. **Câmera órfã (a9042073):** promessa em voo + token de cancelamento. Patch verificado, escopo pequeno.
5. **Trava ao vivo (bfb4153b):** teste de orçamento vermelho primeiro, depois incremental + `Set` de derivados. Reataque já mostrou segurança; falta orçamento.
6. **Ordem do D9 (e1433eb3):** mover a checagem de alfabetos misturados para depois de remover Cf. Mudança de ordem, pequena.
7. **Keycap e seletor de variação (e140d00c):** marcas atravessam os lookarounds; `vazamento.ts` no mesmo teste (G3).
8. **Formas de letra com símbolos (95957555):** leitura adicional para `()`, `[]`, `{}`, `<>` e barra solta.
9. **Bandeiras e blocos de letra (5dee570f):** leitura adicional, não substituta (G1, G8); benignos de seção 3 antes da implementação.
10. **Soletração por nomes de letras (23472ae7):** tabela fechada com acento e variantes, espelho Python; é o item de maior risco e deve ser o último da trilha de filtro.
11. **Menu de contexto (1ba239fc):** guarda de captura + teste de `defaultPrevented`; decisão do lead sobre campos de texto.
12. **Lançador (a1bd5767):** bind exclusivo, liveness, rastreio do navegador; verificar P1 e P2 antes de declarar fechado; `/props` só reforço.
13. **Defeitos não relacionados à segurança, em tarefas separadas:** `6bb245d8` (vitrine: vídeos congelados após reinício, `trocarDeDesenho`; teste em `app/tests/presentation/vitrine/congelador-de-video.test.ts`), `6b811910` (placar: filtro O(N) em cada render; cache por apelido em `app/tests/domain/rodada/listagem-do-placar.test.ts`), `0d49cd42` (saída do Qwen3 base em 8081 derruba o servidor de 8080; teste em `ml/tests/test_script_iniciar_demo.py`). `fedb7ec0` já coberto por 0bba419b.
14. **Conferência final (tarefa 4.1):** reataque independente de cada item corrigido e ciclo completo do Mantis sem achados abertos.

---

## 7. Decisões pendentes do lead

- Homógrafo U+13A2 (e1433eb3): adicionar à tabela ou aceitar como D19.
- Bandeira: leitura de curinga (mantém "bosta" com bandeira bloqueado) ou leitura de letra fixa (regride `parra`/`fada` em teste de reataque). Recomendação: curinga adicional (seção 2.8).
- Supressão de menu de contexto em campos de texto (1ba239fc).
- Severidade de a1bd5767: registro MEDIUM, prioridade LOW (mantida).
- Se o orçamento de bfb4153b não fechar com incremental: aceitar como custo de disponibilidade.
