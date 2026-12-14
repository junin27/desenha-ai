# Continuação do trabalho (handoff entre sessões do Claude Code)

## Estado em 08/12/2026 (tarde) — LEIA PRIMEIRO: 13º ciclo do Mantis (tarefa 4.1) nesta máquina

- A outra máquina fez 12 ciclos do Mantis em `correcoes-da-passada-2-do-mantis`, até `031b3d2` (3.1 a 3.21), e foi desligada. Esta máquina assumiu a 4.1: um ciclo completo, com todas as skills, sobre `031b3d2`.
- Como roda: estágios 0 a 15 do `mantis-meta-agent`, cada um num subagente com a sua skill. Não há `--sync`. O código analisado é uma cópia `git worktree` na pasta temporária da sessão, e o projeto não é tocado durante a análise.
- `mantis-pipeline-adapter` não entra: é uma consultoria para montar outro orquestrador, e a própria skill diz para não usá-la ao rodar o pipeline.
- Achado novo vira tarefa 3.22 em diante na change, com teste vermelho antes da correção, como nos ciclos anteriores.
- Se a sessão cair, refaça o ciclo do zero sobre o commit mais novo: a pasta temporária não sobrevive.
- Andamento (08/12):
  - Estágios 0 a 10 prontos.
  - Os pesquisadores (5) acharam 18 candidatos. A deduplicação (6) deixou 16. A revisão (7) marcou 5 como falso positivo de segurança. O crítico (8) julgou os 11 restantes viáveis, 3 deles só sob condição.
  - Reprodução (9): 10 dos 11 reproduzidos por scripts locais (happy-dom e fakes, sem navegador). O menu do botão direito foi só confirmado na leitura do código. O estouro dos 25 s no filtro da fala ao vivo **não** se reproduziu.
  - Cadeia (10): nenhuma cadeia vale a pena. A recomendação é corrigir os 11 achados um por um.
  - Correção com novo ataque (11), em andamento: os rascunhos de correção existem só na cópia descartável (`git worktree`). Valem como pista. A correção de verdade segue a TDD na change.
    - **Filtro:** bandeiras, seletor de emoji, "p()rra" e hífen invisível ficaram fechados.
      - O apelido invisível ainda deixa passar 16 × U+FDFD (caractere largo). Pede regra de largura ou corte no CSS.
      - Das siglas soletradas e grafias de mesmo som, "efe dê pê", "merrda" e "karalho" ficaram fechados. Duas escolhas são do usuário:
        - "efedê pê": separar os nomes colados bloqueia "céu".
        - "buseta" e "imbessil": a troca s/ss → c bloqueia "cassete".
      - Leituras novas no arquivo novo `leituras-por-nome-e-som.ts`: nome de letra e som, com letra repetida reduzida e k → c.
    - **Interface:**
      - Menu de contexto cancelado no documento, e o botão direito não desenha.
      - A conversa com o Zé fecha ao sair da tela inicial, e um contador de geração descarta a resposta atrasada.
      - A câmera aceita um pedido pendente por vez, e o pedido que chega depois de desligar fecha as faixas na hora.
      - A trava da fala ao vivo (`trava-da-fala-ao-vivo.ts`) só confere o texto aos saltos e só mostra texto já conferido. Uma resposta de 300 tokens caiu de 12 s para 1 s.
    - **Lançador:** conferir se a porta está livre e se o processo continua vivo não basta. O atacante independente passou por três caminhos:
      - outro programa ocupa a 8080 entre a conferência e o bind do `llama-server`;
      - o nosso `llama-server` não consegue o bind e continua vivo;
      - o navegador fica aberto quando o servidor cai depois.
      - Falta conferir a identidade de quem responde (por exemplo `/props` com o caminho do modelo), pôr o navegador no Job ou encerrá-lo no `finally`, e corrigir `ocupacao_da_porta`.
    - **Lançador, versão 2:**
      - Conferências novas:
        - `/props` tem de informar o mesmo `model_path` do `-m`;
        - a porta tem de estar livre antes do spawn;
        - o processo tem de continuar vivo;
        - o navegador é encerrado no `finally`;
        - `ocupacao_da_porta` passa a conferir a identidade.
      - O atacante independente ainda passou, mas só com duas premissas não verificadas:
        - um processo do mesmo usuário adivinha o caminho do GGUF;
        - o `llama-server` não sai quando o bind falha, ou o loopback do Windows é sequestrado.
      - Decisão proposta: aceitar esse resíduo numa decisão nova (D20), porque um processo do mesmo usuário já controla o notebook. A alternativa seria conferir o PID dono da porta.
      - Antes do evento, conferir no binário do estande que o `/props` informa `model_path`. Se não informar, o quiosque não abre.
    - **Filtro, rodada 3 da correção:**
      - Furos derrubados: blocos de letras desenhadas (U+1F130, U+1F150, U+1F170), emoji entre espaços, a tabela geral de formas ASCII, a letra estrangeira unida por espaço, ponto, hífen, NBSP ou NEL, os controles C0/C1 e as ligaduras U+FDFA a U+FDFD no apelido, e vogais repetidas.
      - A bateria de ataque caiu de 61 furos para 5. Os que sobram são homófonos e gírias fora da lista.
      - Bloqueios indevidos ("cornice", "porrada"...): os mesmos da base `031b3d2`, nenhum novo.
      - Rodada 2 do atacante independente: rodando.
    - **Interface, depois de duas rodadas do atacante independente:**
      - Seguros: o painel do Zé, com a fala cancelável e o balão que volta à saudação ao fechar (isso também corrige as duas falas misturadas), e a câmera.
      - Filtro ao vivo: o furo de segurança está fechado, mas o custo ainda cresce mais que o linear.
      - Menu: o bloqueio agora também vem do script clássico `app/public/bloqueio-do-menu.js`, carregado no `<head>` antes do módulo (a CSP proíbe script inline).
    - **Filtro, rodada 2 do atacante:**
      - Bandeiras e letras de bloco ficaram seguras.
      - Furos novos: emoji seguido de pontuação, formas ASCII fora da tabela ("car^lho", "m&rda"), qualquer outro separador em volta da letra estrangeira, U+FFFC no apelido e "err" no lugar de "erre".
      - A rodada 3 da correção passou a bloquear matemática com grego ("Ω m", "Δ x"), o que é ruim.
      - A rodada 4 da correção está rodando, com regras genéricas:
        - um curinga de uma letra para qualquer grupo de símbolos dentro de uma palavra;
        - a letra estrangeira só é juntada quando parece uma latina;
        - "err" lido como r;
        - U+FFFC recusado no apelido.
      - Se ainda sobrar furo depois disso, a proposta é registrar o resíduo numa D19 e parar.
      - **Rodada 4 da correção, pronta:**
        - `curingas.ts`: um grupo de 1 a 3 símbolos dentro de uma palavra conta como uma letra qualquer.
        - `homoglifos.ts`: letras parecidas com latinas viram latinas, e as outras são descartadas. O `juncao-de-alfabetos.ts` foi removido.
        - "err", "erre", "er" e "ere" são lidos como r.
        - U+FFF9 a U+FFFD são recusados no apelido.
        - Resultados: a bateria do atacante zerou nas classes (estrangeira 11.655→0, leet 31→0, emoji 4→0, pedaços 59→0). Nenhum bloqueio indevido novo além da bandeira de Cuba, e matemática com grego voltou a passar. Custo: 16 ms para 200 caracteres e 198 ms para 1500, menor que na base.
        - Resíduo: "ceu", "cêu" e "sêu" (soletram "cu") são a mesma grafia de "céu". Proposta: aceitar o resíduo.
        - Rodada 3 do atacante independente:
          - Dois problemas causados pela correção: bandeira no meio da palavra ("p🇧🇷rra") passou a escapar, e a leitura de nome de letra passou a bloquear "cacetinho de pão".
          - Furos que a base já tinha: colchetes, quatro ou mais símbolos, letras parecidas fora da tabela, "por rada".
      - **Rodada 5 da correção, a última, pronta:**
        - Corrigidos os dois problemas: o texto agora tem um modo "bandeira", e o nome de letra não entra mais na junção de pedaços.
        - Colchetes com 1 a 6 símbolos e sequências de até 6 símbolos contam como curinga.
        - NFD antes da tabela de homóglifos, mais 5 letras cherokee e armênias na tabela.
        - Resultados: nenhum furo que a base bloqueava, nenhum bloqueio indevido novo (só a bandeira de Cuba e "efe de pe", de propósito), 523 testes passando e custo dentro da meta.
        - Resíduo proposto para a D19, todos os casos passando também na base:
          - "m,ԁ,a";
          - no apelido, U+D7B0 e U+1D15D;
          - "ceu", "cêu" e "sêu";
          - fragmentos incompletos;
          - cerca de 130 letras parecidas fora da tabela;
          - "por rada", "me rdinha", "ca ralhada", "pó rrada", "pô erre", "pô rr", "carálio", "caráio" e "me erre dê";
          - palavras fora da lista ("chochota", "caraio") e "buseta"/"imbessil";
          - "efedê pê" e o curinga no fim da palavra.
        - Rodada final do atacante independente:
          - Regressões: zero. Foram 17.035 variantes de disfarce, além das bandeiras.
          - Furos restantes, todos estreitos e quase todos também presentes na base:
            - nomes de letra com "é", "rê" e "qu";
            - formas ASCII com espaço ("p ( ) rra");
            - siglas com barra ("fd|p");
            - keycap seguido de espaço ("p0️⃣ rrada");
            - a letra cherokee U+13A2 com espaços.
          - Bloqueios indevidos criados pela correção, a corrigir na implementação:
            - emoji entre palavras junta as vizinhas ("Fudge 🍫 de chocolate", "Cacetinho 🥖 de milho");
            - "p - o - r - t - o";
            - "c*u*b*a";
            - a bandeira de Cuba dentro de frases sobre Cuba.
          - Estágio 11 encerrado aqui, como combinado. O que sobra vai para a D19 (filtro) e a D20 (lançador).
    - **Menu:** a rodada 3 do atacante independente não achou furo em 13 variantes. Fora do alcance do código ficam os milissegundos antes do script do `<head>` e a interface do navegador; isso vai para o checklist do estande.
    - A bandeira de Cuba passa a ser bloqueada de propósito, porque o Windows a mostra como "CU".
- Os 11 que passaram no crítico, ainda à espera da reprodução:
  - **Médios:**
    - Na fala ao vivo, o filtro roda de novo sobre todo o texto a cada token. O custo cresce de forma quadrática: cerca de 12 a 14 s de CPU numa resposta de 300 tokens.
    - O menu do botão direito não é suprimido na página do quiosque.
    - Siglas soletradas ("efe dê pê") e grafias de mesmo som ("merrda", "karalho") passam no filtro.
    - Bandeiras de emoji aparecem como letras ("🇨🇺" mostra CU) e passam no filtro.
    - U+FE0F e o keycap U+20E3 quebram as leituras da D18 e da D12 ("p❤️rra").
    - O lançador confia em qualquer programa que responda `/health` na 8080 (condicional).
  - **Baixos:**
    - O "Pergunte ao Zé" nunca fecha: a pergunta e a resposta ficam na tela para o próximo visitante.
    - "p()rra" e "<aralho" passam: dois sinais ASCII no lugar de uma letra são apagados em vez de lidos como letra.
    - A regra de alfabetos misturados (D9) roda antes de remover os caracteres invisíveis. Com um hífen invisível de cada lado, "pµta" passa; no apelido, o U+2800 faz o mesmo papel.
    - Apelido feito só de marcas invisíveis é aceito (condicional).
    - A webcam fica ligada quando o modo Mão alterna enquanto a câmera ainda abre (condicional).
- Defeitos que não são de segurança, a corrigir à parte:
  - os vídeos da vitrine não voltam a tocar quando a história recomeça;
  - duas falas do Zé se misturam letra a letra no balão;
  - o placar refiltra todas as partidas salvas a cada leitura;
  - a queda da 8081 encerra a 8080.
- Os rascunhos de correção estão copiados em `docs/revisao-de-codigo-2026-12-04/mantis-ciclo-13-rascunhos/`, como diffs sobre `031b3d2`. Servem só de pista: a correção de verdade entra com TDD (teste vermelho antes).
- Estágio 12 (calibrar), pronto. Prioridades medidas no código original:
  - **Alta (7,0):** o painel do Zé persistente, as siglas soletradas, as bandeiras como letras, "p()rra" e o U+FE0F.
  - **Média:**
    - menu (4,8);
    - hífen invisível (4,0);
    - custo do filtro ao vivo (3,8);
    - apelido invisível (3,5).
  - **Baixa:**
    - webcam (2,8);
    - porta 8080 (1,6, vira a D20).
  - A regra de acesso físico temporário não foi aplicada: no quiosque, o visitante é o atacante principal.
- Estágio 13 (refletir), pronto. Foram 16 lições sobre o processo, gravadas no `learnings.jsonl` da pasta temporária. As principais:
  - persistir o resultado parcial por causa do limite de gasto;
  - usar sempre caminhos absolutos e longos (o 8.3 `GILBER~1.JUN` quebra scripts);
  - gerar scripts com a ferramenta de escrita, não com heredoc;
  - só o atacante independente marca VERIFIED_SECURE.
- Estágio 14 (relatório), pronto: `docs/revisao-de-codigo-2026-12-04/mantis-ciclo-13-relatorio.md`.
  - 10 achados incluídos: 5 de prioridade alta, 3 média e 2 baixa (no apêndice). Os 5 FALSE_POSITIVE ficaram de fora.
  - O menu (1ba239fc) não entrou porque foi só confirmado por leitura de código, mas continua na lista de correções.
- Estágio 15 (síntese e arquivo), pronto.
  - A KB foi atualizada, os achados foram arquivados em `workspace/archive/findings_pass_1/` e o estado passou para a passada 2.
  - Ressalva para a D20: no re-ataque do lançador v2, um ocupante local que responde `/props` com o caminho do GGUF passou. É preciso confirmar o escopo antes de aceitar o risco.
- O `mantis-advise` também está pronto, e com ele **o 13º ciclo terminou**, todas as skills. O dossiê de remediação está em `docs/revisao-de-codigo-2026-12-04/mantis-ciclo-13-remediacao.md`, com a ordem recomendada:
  1. Registrar a D19 e a D20 e criar a fixture de frases benignas.
  2. O painel do Zé.
  3. O apelido invisível.
  4. A câmera.
  5. O custo do filtro ao vivo.
  6. A regra D9.
  7. O U+FE0F e o keycap.
  8. As formas ASCII.
  9. As bandeiras e os blocos.
  10. Os nomes de letra.
  11. O menu.
  12. O lançador.
- **Decisão do usuário (09/12): "aceite nada, corrija tudo até zerar".** Ficou registrada assim:
  - D19: nenhum resíduo, só regras gerais;
  - D20: o PID dono da porta precisa conferir, além do `/props`;
  - D21: a fala ao vivo é conferida aos saltos.
  - Requisitos e tarefas 3.22 a 3.31 estão na change (`e7e5243`).
- Implementação em andamento, com três agentes em paralelo. Cada um trabalha num worktree e num branch, sem push. O orquestrador junta na `main` depois do `verificar.sh`.
  - `wt13/ui` (`mantis13-ui`): 3.22, 3.24, 3.25, 3.26, mais os vídeos da vitrine e o custo do placar (3.31).
  - `wt13/filtro` (`mantis13-filtro`): 3.23, 3.27, 3.28 e 3.29. Critério: zerar a bateria acumulada dos atacantes sem falso positivo novo.
  - `wt13/lancador` (`mantis13-lancador`): 3.30 e a parte 8081 da 3.31.
  - Os worktrees ficam em `C:/Users/gilberto.junior/Downloads/n3sandro/wt13/` e têm uma junção para `app/node_modules`. Para remover: primeiro `cmd /c rmdir` da junção, depois `git worktree remove`.
  - Brief comum dos agentes: `BRIEF_IMPLEMENTACAO_13.md`, na pasta temporária da sessão.
  - Se a sessão cair, os branches ficam no repositório local: confira com `git log mantis13-*`.
- Depois da junção: rodar o Mantis de novo até zero achado (4.1).

### Parada em 09/12/2026 (noite), a pedido do usuário

Os três agentes foram parados. Cada branch está no GitHub (`origin/mantis13-*`) e **nada foi juntado na `main`**. O orquestrador ainda **não revisou** esses commits nem rodou o `verificar.sh` neles.

- **`mantis13-ui`** (tip `725b538`): 3.22, 3.24, 3.25, 3.26, mais os vídeos da vitrine e o placar da 3.31. Cada tarefa tem o commit vermelho e o verde; depois vêm o lint e uma refatoração.
  - O agente parou no meio dos re-ataques finais: o menu e o balão passaram; faltavam a fala ao vivo (bfb4153b) e o reprodutor do 0bba419b.
  - O worktree `wt13/ui` tem `app/dist` alterado e não commitado, sobra de um build. Não entra; rebuildar o `dist` depois da junção.
- **`mantis13-filtro`** (tip `988c4ca`, que é um commit **vermelho**): 3.23 e 3.27 completas, com vermelho e verde. O teste vermelho da 3.29 já está commitado.
  - O trabalho em andamento da 3.28 e da 3.29 não estava commitado. Foi salvo em `docs/revisao-de-codigo-2026-12-04/mantis-ciclo-13-rascunhos/filtro-em-andamento.diff`; ele também continua no worktree `wt13/filtro`.
  - Os arquivos desse trabalho: `nomes-das-letras.ts` e `letras-de-outro-alfabeto.test.ts` (novos), mais mudanças em `bloqueio.ts`, `leituras-do-bloqueio.ts` e `normalizacao-do-bloqueio.ts`.
  - Falta: commit vermelho da 3.28, verdes da 3.28 e da 3.29, bateria acumulada dos atacantes, conferência de falso positivo e custo.
  - Escolhas "decida" ainda em aberto: "ceu" sem acento, "cor no", "p - o - r - t - o", "c*u*b*a" e a bandeira de Cuba numa frase.
- **`mantis13-lancador`** (tip `926f5c4`): 3.30 (PID dono da porta via `GetExtendedTcpTable`, `/props`, processo vivo, navegador encerrado) e a parte 8081 da 3.31. Tudo com vermelho e verde.
  - Falta conferir o `verificar.sh` e rodar os atacantes (`poc_a1bd5767`, `reattack_a1bd5767_adversarial.py`, `reattack_a1bd_v2/harness_v2.py`).
  - O agente mencionou criar uma junção com `New-Item -ItemType Junction`; conferir se ficou alguma no `wt13/lancador` antes de remover o worktree.

### Retomada em 10/12/2026

- **Lançador e interface juntados na `main` e enviados** (`cb0893a`, `d2a291a`, `590560a`, com o `dist` rebuildado). As tarefas 3.22, 3.24 a 3.26, 3.30 e 3.31 estão marcadas.
  - Re-ataques feitos pelo orquestrador:
    - painel `t_painel_r2` e `poc_0bba419b`: não reproduzem;
    - `poc_bfb4153b`: não reproduz. O custo ficou linear, mas uma resposta de 300 tokens ainda soma cerca de 1 s em blocos de até 144 ms. Medir de novo depois do filtro novo.
    - lançador: `harness_v3.py`, uma cópia do `harness_v2` com tabela TCP falsa, em `workspace/reattack_a1bd_v2/`. O controle abre no nosso servidor e nenhum dos 20 cenários de ocupante abre o quiosque.
  - A tabela TCP real do Windows foi conferida: ela acha o PID certo.
  - Correção extra no lançador: o navegador que não abre vira erro (`75e0962` vermelho, `3407fdb` verde).
  - Armadilha dos worktrees: o `ml/.venv` é uma junção para o venv da cópia principal, que importa o `desenha_ml` dela. Rode o `verificar.sh` com `PYTHONPATH=<worktree>/ml/src`. O teste da vitrine falha no worktree porque falta o `app/public/modelos/vitrine_tracos.json`, que o Git ignora.
- **Filtro (`mantis13-filtro`, `wt13/filtro`): não fechado.**
  - Commitados: 3.23 e 3.27 (vermelho e verde), mais os vermelhos da 3.28 (`befbed5`) e da 3.29 (`988c4ca`).
  - Os verdes da 3.28 e da 3.29 estão no worktree sem commit.
  - Bateria acumulada contra ele:
    - ainda passam milhares de variantes: 5.770 na família "letra estrangeira + separador", 1.434 sílabas e fonética, 918 variantes de nome de letra, 14 de 88 curingas ("p^r^a", "c?");
    - 280 regressões no `corpus_r4`;
    - 2 falsos positivos novos: "efe de pe" e "chochota".
  - Os PoCs dos 5 achados do filtro não reproduzem mais.
  - Conclusão: a lista de bloqueio não zera.
- **Decisão do usuário (10/12): D22, apelido e pergunta fechados.**
  - O apelido vem de listas fechadas, o placar mostra só esses apelidos e o Pergunte ao Zé tem perguntas prontas.
  - As tarefas 3.23, 3.27, 3.28 e 3.29 ficam substituídas. As novas são 3.32 (apelido e placar), 3.33 (perguntas prontas) e 3.34 (busca do placar vazia ao sair). Spec: `684166b` e `94ba633`.
  - A 3.27 chegou a ser juntada, mas deixava a lista cerca de 10 vezes mais lenta (1.200 caracteres em 1,1 s). O merge local foi desfeito com o OK do usuário. O `mantis13-filtro` fica no GitHub só como referência.
  - Em andamento: um agente Haiku implementa a 3.32, a 3.33 e a 3.34 no worktree `wt13/fechado`, branch `mantis13-fechado`, a partir de `94ba633`. Esse worktree tem junções em `app/node_modules` e `ml/.venv` e cópias dos dois JSON ignorados da vitrine.

**Próximos passos, em ordem:**
1. Feito: `mantis13-fechado` juntado (`9323336`, com o `dist`). Tarefas 3.22 a 3.34 concluídas ou substituídas.
   - Conferido no navegador: o apelido sai de botões (4 opções e "Outros"), "Começar partida" só libera com um escolhido, há 8 perguntas prontas em botões e nenhum campo de texto.
   - Ajuste pequeno pendente: o balão inicial do Zé ainda diz "Pergunta o que quiser", e agora as perguntas são prontas.
1a. **Em andamento: 14º ciclo do Mantis (passada 2 desta máquina) para a 4.1.**
   - CODE_ROOT novo: `scratchpad/mantis/alvo14`, worktree desanexado em `9323336`, com junção em `app/node_modules` e os dois JSON da vitrine copiados.
   - O `alvo` antigo (031b3d2, com os rascunhos) continua lá; remover no fim, junto com o `alvo14`.
   - `BRIEF.md` atualizado para a passada 2. O CODE_ROOT foi movido para `ea20c32`, que já inclui a saudação "Escolhe uma pergunta" (`ea20c32` fix, com vermelho antes).
   - Estágios do 14º ciclo:
     - 0 (histórico): pronto, com 10 correções de segurança novas aprendidas.
     - 0.5 (índice): pronto, 419 arquivos.
     - 1 (resumos): pronto, 176 `mantis-summary.md` gerados por script.
     - 2 (arquitetura): pronto. A KB foi atualizada para `ea20c32`.
     - 3 (ameaças): pronto. Ameaças altas:
       - T1: a busca do placar ecoa o texto digitado, sem filtro e sem limite de tamanho;
       - T2: dá para sair do quiosque pelo teclado (Alt+F4, Ctrl+W, F12…), e o Chrome está sem políticas.
       - Também levantou: pedidos repetidos ao Zé, `llama-server` sem autenticação, `Partida.comecar` sem `apelidoDaLista`.
     - 4 (plano): pronto, com 18 itens em 6 grupos. Retries copiados: 23472ae7, 5dee570f, 95957555, e140d00c, e1433eb3, a1bd5767 e bfb4153b.
     - 5 (pesquisa): pronto, com 15 achados novos:
       - ALTO: escape do quiosque pelo teclado e por arrastar arquivo, sem políticas do Chrome.
       - MÉDIO: a busca do placar ecoa o texto digitado; o navegador continua aberto quando a janela do lançador é fechada pelo X.
       - BAIXO:
         - `Partida.comecar` aceita um apelido fora da lista;
         - um item inválido apaga o placar inteiro;
         - Ctrl+Shift+Z zera o placar;
         - o pedido ao Zé não é cancelado ao sair;
         - `?ze=` não é validado;
         - o `conferir_demo` não confere o PID dono da porta;
         - a falha do detector da mão fica em cache;
         - os assets da mão e os JSONs não têm SHA;
         - a palavra secreta soletrada ("v a c a") escapa do `vaza()`;
         - "cavalo" não tem charada de reserva;
         - a charada de reserva não passa pela lista;
         - o custo da trava ao vivo (residual do bfb4153b).
       - O a1bd5767 foi confirmado como resolvido.
     - 6 (dedupe): pronto, sem duplicatas. Ficaram 22 ativos: 15 novos e 7 retries.
     - 7 (revisão): pronto.
       - Seguem válidos 4: 0cebfcf8 (arrastar arquivo ou link e falta de política do Chrome), 8daad04f (o navegador sobrevive quando o console fecha), d48d4e70 (a busca do placar ecoa o texto) e 402528b2 (a falha do detector fica em cache).
       - Os outros 18 são falsos positivos de segurança. Os 5 disfarces perderam o caminho com a D22, e o a1bd5767 está mitigado.
       - Mesmo assim, vão para a correção (o usuário pediu "mesmo que não seja grave"):
         - a charada de "cavalo" que falta;
         - a lista de bloqueio na charada de reserva;
         - a palavra soletrada no `vaza()`;
         - o PID no `conferir_demo`;
         - o `?ze=` validado;
         - `Partida.comecar` com `apelidoDaLista`;
         - abortar o pedido ao sair;
         - o placar tolerante a item inválido.
     - 8 (crítica): pronto. Os 4 achados são viáveis.
     - 9 (reprodução): pronto. Os 4 foram confirmados por teste de unidade (`statically_confirmed`); o E2E ficou bloqueado pela regra de não abrir o navegador.
     - 10 (cadeia): pronto. Achou a cadeia 5689ea51 (HIGH): o escape do quiosque mais o navegador que sobrevive ao console.
     - Correções de verdade: D23 e as tarefas 3.35 a 3.44 na change (`7a11846`). Dois agentes Haiku trabalham em worktrees:
       - `wt13/app14` (`mantis14-app14`): 3.35 a 3.37 e 3.41 a 3.44;
       - `wt13/lanc14` (`mantis14-lanc14`): 3.38 a 3.40.
     - Correções juntadas na `main` (`3bc05b7`, mais `dd881ac`): as tarefas 3.35 a 3.44 estão concluídas e o `verificar.sh` passou.
       - Revisão do orquestrador: `DeveloperToolsAvailability` foi de 1 para 2. O valor 1 libera o F12, só o 2 bloqueia.
       - Cancelamento feito pelo visitante não conta mais como falha do modelo no painel técnico.
       - O aviso `nome_invalido` agora pede "um apelido da lista".
       - O ruff passou a ter `known-first-party = ["desenha_ml"]`: no worktree ele ordenava os imports de outro jeito.
       - Pendência conhecida: as charadas de cavalo foram escritas à mão em `charadas_reserva.json`. Uma nova exportação do Colab sem cavalo derruba o teste "toda categoria tem charada de reserva"; a exportação já lista as categorias ausentes.
       - `scripts/conferir_demo.py` e `scripts/iniciar_demo.py` passaram de 300 linhas (313 e 314). É um sinal para extrair código, não um erro.
     - Estágio 11 pronto (`alvo14` em `dd881ac`). O re-ataque furou 5 correções:
       - a busca do placar ainda mostrava o texto no próprio campo;
       - o navegador que encerra depois dos 2 s deixava a demo sem quiosque;
       - o dono da porta era conferido só pelo nome `llama-server.exe`;
       - a palavra soletrada escapava com "a v a c a", "v a ca", "va c a" e "vá c a";
       - as políticas do navegador dependiam do operador.
       - Também apareceram resíduos: o detector da mão que lança erro e a carga sem tempo limite, e `?ze=` aceitando porta acima de 65535.
     - D24 e as tarefas 3.45 a 3.51 estão na change (`f1de937`). Dois agentes Haiku trabalham nelas:
       - `wt13/app14b` (`mantis14-app14b`): 3.45, 3.49, 3.50 e 3.51;
       - `wt13/lanc14` (`mantis14-lanc14`): 3.46, 3.47 e 3.48.
       - `wt13/app14` ficou com o `dist` sujo e o trabalho já está juntado na `main`. Removo esse worktree na limpeza final.
     - Correções do re-ataque juntadas na `main` (`a8b5e93`), com o `verificar.sh` verde. Tarefas 3.45 a 3.51 concluídas.
       - Busca do placar: virou `<select>` de apelidos.
       - Lançador: confere as políticas antes de subir os servidores, e a demo encerra quando o navegador fecha.
       - Dono da porta: conferido pelo caminho inteiro.
       - Palavra soletrada: as corridas de pedaços curtos passam a contar, e nenhuma das 166 charadas de reserva vaza.
       - Detector da mão: ganhou tempo limite de 30 s.
       - `?ze=`: porta de 1 a 65535.
       - `iniciar_demo.py` e `conferir_demo.py` voltaram a ficar abaixo de 300 linhas.
     - Rodada 3 do re-ataque (`alvo14` em `a8b5e93`). O que sobrou:
       - navegador fora do grupo de processos quando o Windows recusa;
       - "v aca", letras de largura total e cirílicas na palavra secreta;
       - câmera sem tempo limite.
       - Dois achados não eram contorno: o eco do placar (a composição filtra pela lista) e o caminho 8.3 (falha fechada).
     - D25 e as tarefas 3.52 a 3.55 juntadas na `main` (`ffa2bf4`), com o `verificar.sh` verde.
       - Navegador encerrado quando não entra no grupo de processos.
       - Vazamento passa a usar NFKC, a trocar letras cirílicas e gregas pelas latinas e a juntar a palavra vizinha. Nenhuma das 166 charadas de reserva vaza.
       - Câmera com tempo limite de 15 s.
       - A montagem do placar foi extraída para `informacoesDoPlacar`, com teste.
       - Servidor que não abre vira erro como valor e encerra os outros.
       - `scripts/iniciar_demo.py` tem 306 linhas (sinal, não erro).
     - Rodada 4 do re-ataque (`alvo14` em `ffa2bf4`): 12 dos 13 achados estão corrigidos. Sobraram:
       - na palavra secreta, a izhitsa "ѵ" e os pedaços longos "gir afa" e "cav alo";
       - na câmera, o `video.play()` sem prazo.
     - D26 e as tarefas 3.56 e 3.57 estão na change.
       - A charada com letra fora do alfabeto latino passa a ser rejeitada.
       - A junção exata de palavras seguidas que forma a palavra secreta passa a vazar.
       - O tempo limite da câmera passa a cobrir também o vídeo.
     - 3.56 e 3.57 juntadas na `main` (`255e135`), com o `verificar.sh` verde. Nenhuma das 166 charadas de reserva vaza.
     - Rodada 5 do re-ataque (`alvo14` em `255e135`): 12 dos 13 achados estão corrigidos, incluindo o `video.play()` da câmera.
       - O 2d632162 ainda escapa com latinas raras ("gırafa"), símbolos ("∨aca") e dígitos ("v4c4").
       - A D27 troca por um alfabeto fechado do português, com dígito separado de letra e "/" só entre letras (tarefa 3.58).
     - 3.58 juntada na `main`, com o `verificar.sh` verde.
       - Alfabeto fechado depois do NFC; dígito separado de letra; barra entre letras ou entre espaços (separador de verso). Nenhuma das 166 charadas de reserva vaza.
       - Incidente: o commit `0ad21b3` subiu com o `openspec validate` reprovando, porque um `echo exit=$?` mascarava a falha no encadeamento. A correção é o `1a7811e`. Desde então, encadeio o `verificar.sh` direto com `&&`.
     - Rodada 6 do re-ataque (`alvo14` em `1e71e73`): 12 dos 13 achados estão corrigidos.
       - O 2d632162 ainda escapa dentro do alfabeto fechado com "vaaca", "acav", "v(ca", "v 4 c 4" e "riavaca". É ortografia, e nenhuma regra de caracteres fecha isso.
       - Medição: um vocabulário fechado montado só com as palavras do dataset rejeitaria 27 das 28 charadas de validação e teste. Ele só funcionaria com um dicionário completo do português, o que exige download.
     - O usuário escolheu o dicionário em 10/12 ("só pare quando zerar"), registrado como D28.
       - Fonte: VERO pt_BR (LGPL 2.1) já instalado com o Acrobat, sem download.
       - Consulta como a do Hunspell, ao contrário e sem acento, mais uma lista regional.
       - Tarefas 3.59 e 3.60.
       - Pendência: o texto integral da LGPL 2.1, cujo download precisa de autorização.
     - 3.59 e 3.60 juntadas na `main` (`0fab882`, com o `dist` e o dicionário dentro dele). O `verificar.sh` passou no worktree e na `main`.
       - Entregue:
         - o dicionário em UTF-8 com o `LEIAME`;
         - a consulta em Python e em TypeScript, com contrato;
         - a lista `regionais.txt` com "mais", "frizinho" e "motorada";
         - a elisão "d'".
       - A charada ao vivo espera o dicionário por até 5 s. Se ele não carregar, vai direto para a reserva.
       - Rejeitadas: 10 de 307 charadas legítimas (3,3%). Antes eram 26. Todas são por palavra fora do dicionário, e nenhuma pela regra da raiz.
       - Ainda fora do dicionário: aalada, barcaza, descapis, pedaleia, Segita, cips e cochoada.
       - No VERO, "vaca" vem da raiz "vacar". Por isso a flexão é pega pela raiz.
       - O `dicionario.py` tem 306 linhas (aviso de arquivo acima de 300).
       - O agente rodou `npx vite-node` uma vez, o que baixou o vite-node 6.0.0 para o cache do npm. As dependências do projeto não mudaram.
     - Rodada 7 do re-ataque (`alvo14` em `5a3652b`, agente Haiku, arnês `workspace/reproducers/g1_placar_r7`, saídas `workspace/verify_r7_*.txt`): os outros 12 achados seguem corrigidos e não há divergência entre TS e Python.
       - O 2d632162 ainda escapa com palavras reais do dicionário:
         - letra trocada por pontuação ("va!a", "cava/o", "(aca");
         - palavra invertida ("los");
         - composto ("minivaca", "girassol");
         - diminutivo fora da raiz ("luinha");
         - sinônimo ou tradução ("cão", "luna", "ananás", "serpente").
       - Bloqueados: ênclise, secreta partida em duas palavras, caixa, acento, elisão e charada longa (2.000 palavras em 272 ms no TS).
     - D29 (`44f6b33`): cinco regras novas (máscara, inversão, composto, diminutivo e sinônimos por categoria). O protótipo em `workspace/prototipo_d29.py` rejeita 0 das 307 legítimas e fecha tudo o que entrega a resposta. Os parônimos ("vaga", "calvo") ficam de fora, e "paiol" sai da lista de sinônimos.
     - 3.61 juntada na `main` (11/12), com o `verificar.sh` verde.
       - As cinco regras da D29 estão em Python e TypeScript, com contrato.
       - A máscara também é lida sem a pontuação final colada ("cava/o,").
       - O teste de desempenho do dicionário roda à parte (`test:desempenho`). Na suíte paralela ele media 2,2 s, que é disputa por CPU.
       - Charadas legítimas rejeitadas: continuam 10 de 307, sem nenhuma nova.
       - Pendência para o arquivamento: o `openspec validate` avisa que o delta MODIFIED de `desenho-com-a-mao` ("Modo de desenho") não acha o cabeçalho na spec viva, e o archive recusaria. Isso já acontecia antes desta tarefa.
     - Rodada 8 do re-ataque (`alvo14` em `9683a5a`, arnês `workspace/reproducers/g1_placar_r8`, resumo `workspace/verify_r8_ataques_d29.txt`): os outros 12 achados seguem corrigidos e TS e Python não divergem.
       - O 2d632162 ainda escapa em 186 casos que entregam a resposta:
         - máscara cercada ("(c-valo)");
         - pontuação solta ("va ! a!");
         - reticências ("va…a");
         - hífen soletrado ("l-o-s");
         - sinônimo mascarado ("pe?ro");
         - composto no plural ("minicasas");
         - sinônimos fora da lista ("cusco", "naja").
     - D30 (`50b7a96`):
       - pontuação só em posição de texto corrido;
       - hífen só com a palavra inteira no dicionário;
       - máscara com corrida de pontuação e também nos sinônimos;
       - composto flexionado e inversão de derivado;
       - sinônimos regionais e tipos do objeto.
       - O protótipo (`workspace/prototipo_d30.py`) rejeita 0 das 307 legítimas.
       - A D30 lista o que não é vazamento (boné, binóculo, cabana…), e essa lista vale para os próximos re-ataques.
     - 3.62 juntada na `main` (11/12), com o `verificar.sh` verde.
       - Na revisão, a raiz dos sinônimos foi restrita ao próprio sinônimo: "sabe", "fala", "mora" e "pescar" iam para a reserva sem entregar nada.
       - sabiá, falò e vélo saíram da lista.
       - As 307 legítimas seguem com 10 rejeitadas.
       - Armadilha: o `ml/.venv` tem o `desenha_ml` instalado em modo editável, apontando para a cópia principal. No worktree, sem `PYTHONPATH=<worktree>/ml/src`, roda o código da `main`.
     - Rodada 9 do re-ataque (`alvo14` em `56b731e`, arnês `workspace/reproducers/g1_placar_r9`, resumo `workspace/verify_r9_ataques_d30.txt`):
       - Todos os 186 casos da r8 que entregavam estão fechados, e TS e Python não divergem.
       - O 2d632162 ainda escapa com 660 casos novos:
         - sinônimo partido por vírgula ("cad, ela");
         - hífen dentro de sinônimo ("suí-no");
         - tipos do objeto fora da lista ("rosa", "cravo" para flor; "persa" para gato; "carpa" para peixe; "carvalho" para árvore).
       - Falso positivo em 300 charadas novas no estilo do Zé: cerca de 3%.
       - Conclusão: as contagens por rodada não convergem (r7 339, r8 186, r9 660). Os tipos do objeto não têm fim (toda flor, toda raça de cachorro, todo peixe), então a lista de bloqueio não chega a zero.
     - **Decisão do usuário (11/12): banco revisado (D31, `3855175`).** A charada da rodada passa a sair de um banco que o próprio Zé gera antes do evento e que é revisado. Leia a D31 no `design.md` e os três requisitos novos no fim de `specs/vazamento-da-palavra-secreta/spec.md`.
     - Feito: 3.66 ("anana" e "plane" na lista de sinônimos, com vermelho antes do verde).
     - **PARADA em 11/12 (troca de conta). Próximos passos, em ordem:**
     - **Retomada em 14/12:** o GitHub não tinha nada novo.
       - 3.63 juntada na `main` (`343b808`).
       - A geração da 3.64 está rodando nesta máquina: `notebooks/resultados/banco_de_charadas/candidatas.json`, com 10 por célula. A casca retoma de onde parou, porque pula as células já gravadas.
       - 3.65 juntada na `main` (`2720a15`).
         - A charada sai do banco: porta `BancoDeCharadas`, adaptador `infrastructure/banco/banco-de-arquivo.ts`, `obterCharada` sem narrador e com nova conferência.
         - Até o banco ser publicado, a rodada usa a reserva.
         - O teste `tests/distribuicao/banco-de-charadas.test.ts` fica pulado enquanto `charadas_do_ze.json` não existe.
         - A 3.65 só é marcada `[x]` depois de publicar o banco.
       - **Revisão:** a primeira passada aprovou cerca de 15%. Por isso o gerador ganhou mais dois subcomandos (`6298fc1`):
         - `revisar --revisoes <arq>` grava as revisões nas candidatas. O arquivo mapeia `"cat|nível|semente"` para a revisão.
         - `completar` pede candidatas novas só para as células sem aprovada.
         - O ciclo para fechar a 3.64 é: `gerar`, depois `revisar`, depois `completar` e `revisar` até cobrir as 30 × 3 células, e por fim `publicar`.
       - **3.64 e 3.65 concluídas em 14/12 (`3d7b224`).**
         - O banco `app/public/modelos/charadas_do_ze.json` foi publicado com 120 charadas aprovadas, a partir de 1.091 candidatas em quatro rodadas.
         - Banana no nível fácil e xícara de café no médio ficaram sem aprovada e foram listadas em `na_reserva`, com a reserva no lugar. A spec e o design foram atualizados.
         - As revisões estão em `notebooks/resultados/banco_de_charadas/revisoes_rodada1..4.json`.
         - O teste de distribuição do banco passa.
         - Conferido no navegador: a rodada 1 mostrou uma charada do banco na hora, com "Zé destilado".
         - **Falta o usuário conferir as 120 aprovadas** (D31: primeira passada pelo Claude, conferência final pelo usuário).
         - `scripts/gerar_banco_de_charadas.py` tem 314 linhas (aviso de arquivo acima de 300). Separar a casca em dois scripts fica como melhoria.
       - **Rodada 10 do re-ataque (`alvo14` em `5e44ebb`):** 2d632162 fechado por construção (`VERIFIED_SECURE`). Relatório em `scratchpad/mantis/workspace/reattack_r10.md`.
         - O narrador nunca é chamado para a charada.
         - Banco publicado: 0 vazamentos e 0 bloqueadas, com Python igual ao TS.
         - `npm test` 1414/1414, desempenho 2/2, pytest verde.
         - Resíduo corrigido (`116f78c`): três charadas de reserva tinham palavra inexistente (cochoada, descapis, Segita). Um teste do build agora confere toda a reserva com o dicionário.
       - **14º ciclo concluído (14/12).** Relatório em `docs/revisao-de-codigo-2026-12-04/mantis-ciclo-14-relatorio.md`, dossiê em `mantis-ciclo-14-remediacao.md`. O estado do Mantis está na passada 3.
         - A calibragem deu 0cebfcf8 MEDIUM 5.6, a cadeia 5689ea51 MEDIUM 3.9, e os outros LOW.
         - O advise diz que 8daad04f, d48d4e70 e 402528b2 já estão corrigidos no código. O único resíduo real é o do 0cebfcf8: Alt+F4, Win, Alt+Tab e Ctrl+W saem do quiosque.
         - Resposta: D32 e as tarefas 3.67 e 3.68, feitas e juntadas na `main`.
           - `scripts/teclado_do_quiosque.py` instala um gancho `WH_KEYBOARD_LL` que engole Win, Alt+qualquer tecla, Ctrl+qualquer tecla (menos Ctrl+Shift+Z) e F1 a F12 (menos F2). A regra pura está em `desenha_ml.demo.teclas_do_quiosque`.
           - O lançador liga a trava depois de abrir o navegador e a solta em toda saída.
           - A lembrança da Alt e da Win vale 1,5 s, para uma subida perdida no Ctrl+Alt+Del não prender as setas.
           - O operador sai com Ctrl+Alt+Del.
           - Conferido com o gancho real: instala, lê os eventos e remove.
           - Falta ensaiar no quiosque de verdade, com o Chrome e o Edge: Alt+F4, Win, Alt+Tab e Ctrl+W não podem sair do jogo.
           - `ml/tests/test_script_lancador_fakes.py` tem 354 linhas (aviso de arquivo acima de 300).
       - **Depois:** 15º ciclo completo (estágios 0 a 15 e advise) sobre a `main` com a D32, até zero achado aberto. Então, marcar a 4.1.
         - `partida.ts` tem 303 linhas (aviso de arquivo acima de 300; antes tinha 307).
       1. **3.63: feita.** Comandos: `ml/.venv/Scripts/python scripts/gerar_banco_de_charadas.py gerar --endereco http://127.0.0.1:8090 --por-celula 10 --saida notebooks/resultados/banco_de_charadas/candidatas.json` e `... publicar --candidatas <arq> --saida app/public/modelos/charadas_do_ze.json --gerado-em AAAA-MM-DD`. No worktree, use `PYTHONPATH=<worktree>/ml/src`. Detalhes originais da tarefa:
          - `ml/src/desenha_ml/banco_de_charadas.py`, núcleo puro:
            - `corpo_do_pedido(categoria, nivel, semente)`: POST `/completion` com `prompt_de_inferencia(entrada_charada(...))`, `n_predict` 300, `stop` [PARADA], `temperature` 0.6, `seed`, `stream` False;
            - `ler_candidata(...)`: `ler_fala` e `ler_charada` e descarte do que `vaza(categoria, texto, dicionario)` pega;
            - `sem_repetidas`;
            - `montar_banco(...)`: só `revisao == "aprovada"`, no máximo 5 por categoria e nível; recusada exige motivo; formato `{"modelo": "destilado", "gerado_em", "charadas": {cat: {nivel: [..]}}}`.
          - `scripts/gerar_banco_de_charadas.py`, a casca:
            - `gerar --endereco --por-celula --saida notebooks/resultados/banco_de_charadas/candidatas.json`, incremental;
            - `publicar --candidatas --saida app/public/modelos/charadas_do_ze.json`.
       2. **3.64: gerar e revisar.**
          - O GGUF Q8_0 do Zé está no cache LFS local (`.git/lfs/objects/f9/55/f95567c7...`). O arquivo em `notebooks/resultados/rodada5/` é só o ponteiro. Use o cache direto, sem `git lfs checkout`. Em outra máquina, rode `git lfs pull --include` nesse arquivo.
          - Servidor: `demo/llama/llama-server.exe -m <gguf> --host 127.0.0.1 --port 8090 -c 2048 -n 300 --threads 8 --parallel 1`, em segundo plano.
          - Medido: cerca de 9 s por charada na CPU. Com 10 por célula (30 × 3 × 10 = 900), são cerca de 2 h 15 min.
          - A qualidade varia. Na sonda saíram "fruto vermelho" para o abacaxi e "óculos" na charada dos óculos, que o `vaza` pega.
          - Revisão: o Claude lê cada candidata e marca "aprovada" ou "recusada: motivo"; depois o usuário confere.
       3. **3.65: no jogo.**
          - Porta `BancoDeCharadas` e adaptador de arquivo.
          - `obterCharada` sorteia do banco e confere de novo com `vaza` (com o dicionário) e `textoBloqueado`. Se falhar, vale a reserva.
          - O narrador não é chamado na charada.
          - Teste de distribuição do banco: vazamento, bloqueio e 30 × 3 coberto.
       4. Juntar na `main`, fazer a rodada 10 do re-ataque (o 2d632162 deve fechar por construção), os estágios 12 a 15 e o advise, e então o 15º ciclo. Depois, marcar a 4.1.
2. Revisar o diff de cada branch, rodar o `verificar.sh` em cada worktree e rodar os atacantes contra cada cópia.
3. Juntar os três branches na `main` (merge sem force). Rebuildar o `app/dist` (`git add -u app/dist` e `git add -f` nos assets novos), rodar o `verificar.sh`, marcar `[x]` nas tarefas 3.22 a 3.31 e fazer o push.
4. Remover os worktrees `wt13/*` (primeiro `cmd /c rmdir` nas junções `app/node_modules`), apagar os branches `mantis13-*` locais e remotos, e remover também o worktree `alvo` do Mantis (junções em `alvo/app/node_modules` e `workspace/g6_shadow`).
5. Rodar o ciclo completo do Mantis de novo, até zero achado, e marcar a 4.1.
6. Pendências antigas: `scripts/capturar_telas.mjs`, arquivar as outras changes e o checklist do evento (`/props` com `model_path` no estande; menu de contexto no Chrome quiosque). Depois começa a implementação de verdade, com TDD, na change `correcoes-da-passada-2-do-mantis`:
  - tarefas 3.22 em diante;
  - D19 e D20 no `design.md`;
  - teste vermelho antes de cada correção.
  - Depois, rodar o Mantis de novo para fechar a 4.1. Depois, cada achado confirmado vira tarefa 3.22 em diante.

## Estado em 07/12/2026 (noite) — LEIA PRIMEIRO: revisão manual (não é Mantis); ciclo completo do Mantis em andamento

- **Revisão manual** (nenhuma skill do Mantis rodou) sobre `7e6b582`: A1, A2 e A3 continuam corrigidos. Dois resíduos validados e corrigidos na change **`correcoes-da-passada-2-do-mantis`** (todas as tarefas feitas, **não arquivada**; arquive só quando o usuário pedir):
  - B1: `<tool_call>`/`<tool_response>` (e os fechamentos) viravam tokens especiais no llama-server; agora saem da pergunta (Python, TS e contrato).
  - B2: apelido gravado antes da lista de bloqueio aparecia no placar; agora `partidasExibiveis` filtra na leitura.
- Conferência manual sobre `dc4c936`. Relatório em `docs/revisao-de-codigo-2026-12-04/revisao-manual-2026-12-07.md`. **Falta o ciclo completo do Mantis** (summarize → reflect) sobre o código atual.
- `contratos/regras.json` muda só na última casa decimal quando gerado no Python 3.15 desta máquina: **não** faça commit dessa diferença.
- `app/dist` reconstruído com as duas correções e enviado.

## Estado em 07/12/2026: revisão de código concluída, `limpeza-da-revisao-de-codigo` arquivada

**Regra pedida pelo usuário:** depois de cada passo, atualizar esta seção (o que foi feito e o que falta) e dar `git push origin main`. Os tokens podem acabar a qualquer momento, e o trabalho continua em casa.

**Feito:**
- **Revisão de código** com Mantis, Ponytail e untangle: relatórios em `docs/revisao-de-codigo-2026-12-04/`, com 16 achados.
- **`correcoes-da-revisao-de-codigo`** (achados 1 a 4): implementada e no GitHub.
  - Pergunte ao Zé sem marcadores `<|` e `|>`, e saída filtrada pela lista de bloqueio.
  - Apelido sem caracteres invisíveis e sem palavra bloqueada.
  - Navegador com `--kiosk`.
  - `.gitignore` ancorado.
  - **Arquivada** em 04/12 (`openspec/changes/archive/2026-12-04-correcoes-da-revisao-de-codigo`); as specs vivas `pergunte-ao-ze`, `pontuacao-e-placar` e `inicializacao-da-demo` foram atualizadas.
  - 6.1 conferida com o llama-server real (b12651, Qwen3-1.7B-Q8_0, modo ensaio):
    - a pergunta crua gera 2 tokens especiais a mais, ou seja, a injeção era real;
    - a pergunta limpa gera só os 3 do template, e a resposta vem normal.
- **Testes acima de 300 linhas** divididos (commit b3d0cc0); o lint não tem mais nenhum aviso.
- **`limpeza-da-revisao-de-codigo`** (achados 5 a 16) proposta e **aprovada pelo usuário**; implementação em andamento.
  - 1.1 feita: Começar partida fica desabilitado enquanto o Zé responde.
  - 2.1 feita: a câmera fecha se o desligar chega enquanto ela abre.
  - 3.1 a 3.4 feitas:
    - `palpites_por_rede` no contrato, e o app confere as constantes contra `regras.json`;
    - a vitrine diz "em 20 segundos, ou no tempo que escolher", e `SEGUNDOS_DA_RODADA` saiu;
    - saíram os `index.ts` vazios, `palpitesNaTela` e os reexportes de teste;
    - saiu o `__all__` de `iniciar_demo.py`.
  - 4.1 a 4.3 feitas: `desenha_ml.demo.configuracao` é a fonte única da configuração da demo, com `contratos/demo.json` conferido pelo app.
  - 5.1 feita: os testes com `skipIf(saida/ensaio)` leem os arquivos versionados em `app/public/modelos/` e rodam sempre.
  - 5.2 e 5.3 feitas: um leitor por arquivo do treino, na infraestrutura (`lerArquivosDoTreino`), e cada JSON baixado uma vez (conferido no navegador).
  - 6.1 e 6.2 feitas: `npm --prefix app run test:dist` faz o build e roda `tests/distribuicao`, sem `skipIf`; o `npm test` exclui essa pasta; o `verificar.sh` roda os dois, e a ficha soma as duas contagens.
  - 7.1 e 7.2 feitas: o botão de download do Colab está em `desenha_ml.colab`, os notebooks importam de lá, e o `exigir_arquivos` é testado nos três.
  - 8.1 feita: `presentation/vitrine/roteiro.ts` guarda o tempo de cada portal; início, parada e duração da história saem dele (mesmos números do roteiro aprovado).
  - 8.2 feita: `presentation/vitrine/classes-da-vitrine.ts` guarda as classes que a animação procura, usadas pelas cenas e pelas entradas; a grade dos pesos (`--colunas-dos-pesos`) e os bits que caem saem de `COLUNAS_DOS_PESOS` e `BITS_QUE_FICAM` (`cenas-tecnicas.ts`). Conferido no navegador.
  - 8.3 feita (pedido do usuário em 07/12): a tela de apelido não pula mais no fim do portal do "Jogar". O `.em-portal` deixou de ser `position: fixed; inset: 0` (a tela ficava presa no canto e ia para o centro no último quadro; em 1920×1080 o campo andava 122 px); agora a tela fica no lugar dela e só um `::before` de papel cobre a vitrine. Medido no navegador em 1920×1080, 1366×768 e 375×812: o campo fica parado do último quadro ao fim, na ida e na volta.

**Demo nesta máquina:** `demo/` preparada em modo ensaio, só com o modelo base, sem o GGUF do Zé. A pasta é ignorada pelo Git; em outra máquina, rode `scripts/preparar_demo.py`.

  - 9.1 a 9.5 feitas (07/12): nenhum CSS do app passa de 500 linhas, e há um teste para isso.
    - `estilo.css` virou `app/src/estilos/` (base e um arquivo por tela).
    - `vitrine.css` virou quatro arquivos.
    - A seção morta da abertura antiga saiu.
    - `app/src/estilos.css` é a entrada única, e a ordem dos `@import` dela é a cascata. Só o `main.ts` importa CSS.
    - O CSS do build saiu idêntico byte a byte.
    - Com o sorteio fixo, `medir_layout.mjs` deu o mesmo resultado nas 20 resoluções, antes e depois.
    - As capturas da partida e dos 10 capítulos foram conferidas; detalhes no D5 do `design.md`.
  - Ao medir, ver que o topo do quadro de desenho muda com a charada sorteada. Para comparar dois builds, fixe o `Math.random`.

**Pendência pequena (fora da change):** `scripts/capturar_telas.mjs` ainda troca para o modo Mão no meio da rodada, e o jogo não deixa mais. O script para com erro depois da captura `4b`. Precisa decidir como capturar a `4c-desenho-mao` sem câmera.

  - 10.1 feita (07/12): `verificar.sh` verde e `dist` reconstruído. No Chrome headless, a abertura, a história e uma partida de 3 rodadas até o placar estão certas. O "Começar partida" trava junto com o "Enviar" enquanto o Zé responde e volta quando a resposta chega.
  - **Arquivada** em 07/12 (`openspec/changes/archive/2026-12-07-limpeza-da-revisao-de-codigo`).
    - As specs vivas `inicializacao-da-demo` e `pontuacao-e-placar` ganharam um requisito cada.
    - Foram criadas `desenho-com-a-mao`, `interface-do-jogo` e `vitrine-da-abertura`. As changes de origem delas ainda não estão arquivadas.
    - O Purpose dessas três foi trocado pelo das changes de origem (`desenho-com-a-mao`, `jogo-web` e `vitrine-viva`), porque o arquivamento delas ignora o Purpose do delta.

**Próximos passos, em ordem:**
1. Nada pendente da revisão de código: os 16 achados estão resolvidos e as duas changes, arquivadas.
2. Para o usuário decidir: arquivar as changes concluídas que ainda estão abertas.
   - A ordem importa. `desenho-com-a-mao` vem antes de `duracao-modo-e-rankings`, que modifica o requisito "Modo de desenho" criado por ela.
   - `openspec validate --all --strict` mostra as outras dependências como INFO.
3. A pendência pequena do `capturar_telas.mjs`, acima.

## Estado em 04/12/2026 — `duracao-modo-e-rankings` concluída (não arquivada)

Pedido do usuário: escolher a duração da rodada na tela do apelido (padrão 20 s, atalhos 10/20/30/60 s, "Ilimitado" e campo livre de 5 a 300 s), modo mão/mouse só antes da partida e dois rankings separados (Mouse e Mão), cada um com pódio. Todas as tarefas do `tasks.md` marcadas; arquive só quando o usuário pedir.

- Pontos: bônus pelos segundos gastos, `⌊50 × (20 − gastos) ÷ 20⌋` com os gastos entre 0 e 20, igual em Python e TypeScript (`contratos/regras.json` regenerado). Rodada ilimitada não esgota; o relógio conta para cima.
- Placar v2 em `desenha-ai-so:placar:v2`; as partidas da v1 migram como "mao" (decisão do usuário) e a v1 fica guardada. Sem câmera, a partida cai para o mouse e é gravada como "mouse".
- Layout medido com `foto.mjs` nas 20 resoluções: telas largas sem rolagem, sem choque com "Voz / Bastidores" e sem texto abaixo de 24 px. Ajustes: cartão do apelido em 1.5fr; faixa do tablet deitado (901–1100 px, deitado) e da tela baixa em `layout-baixo.css`; placar com folga de 64 px para a barra e topo em duas linhas.
- Corrigido junto (o usuário pediu): `button[hidden]` com `display: none`, porque `button:has(> .icone)` mostrava "Jogar de novo" no placar aberto pelo Início. Também entraram as somas SHA-256 das folhas da remedição (trabalho de outro agente, commit 9a6bb91).
- Não testado: o ranking "Mão" com câmera real (o navegador do agente não tem câmera).
- Pendente, para o usuário decidir: a vitrine ainda diz "em 20 segundos" (`textos-da-vitrine.ts`, `SEGUNDOS_DA_RODADA`). Em 1280x600, o "‹ Voltar à história" encosta 7 px na borda de cima do cartão "Pergunte ao Zé"; isso já acontecia antes desta change.

## Estado em 03/12/2026 (tarde) — LEIA PRIMEIRO: `correcoes-da-auditoria-ux-2` concluída (não arquivada)

Todas as tarefas do `tasks.md` marcadas, inclusive a 5.1. A change **não** foi arquivada: arquive só quando o usuário pedir (`/openspec-archive-change`).

- Remedição nas 20 resoluções: 0 sobreposições em telas que não rolam, 0 elementos fora pela lateral, 0 textos abaixo de 24 px. Tabela antes/depois e folhas de contato em `docs/auditoria-ux/rodada-2/README.md` e `folhas-depois/`.
- Correções da remedição (cada uma com commit `test` vermelho e depois `fix`): controles do celular deitado com 24 px; rótulo do pote com 24 px quebrando linha; convite deitado (Zé 18vh); crédito da abertura em celular baixo; padding da faixa estreita usa `--reserva-de-cima`; bits da quantização quebram linha; novo `presentation/layout-baixo.css` (≥ 901 px e ≤ 650 px de altura: placar numa linha, relógio do desenho com 96 px); 3 charadas "O que é, o que é".
- Porta 5173 pode ficar presa por um vite antigo; há a configuração "jogo-dev-5174" em `n3sandro/.claude/launch.json`.
- Continua valendo: não fazer commit de `app/package-lock.json` com as linhas `libc` removidas.

## Estado em 03/12/2026 (manhã): `correcoes-da-auditoria-ux-2` quase no fim

Tudo no GitHub (`main`, último commit `4129b2a`); `bash scripts/verificar.sh` verde.

**Feito desde o estado da madrugada** (abaixo):
- 4.1 bastidores: fonte 24 px e duas colunas a partir de 1280 px (`presentation/painel-tecnico.css`); sem rolagem em 1280×720, 1366×768 e 1536×864.
- 4.2 telas grandes (`presentation/tela-grande.css`, a partir de 2200×1200): texto até 48/76 px, cartão da charada 1400 px, quadro 840 px. Também: botão "SOM" do painel de desenho vazava da barra em qualquer tamanho; agora 24 px e largura da barra.
- Refactor: capítulos da faixa estreita saíram de `layout-estreito.css` (577 → 419 linhas) para `layout-estreito-capitulos.css`, importado antes dele.
- Tarefas 1.1 a 4.2 marcadas no `tasks.md`.

**Falta (só a 5.1 e um ajuste):**
1. **Ajuste antes da 5.1:** a remedição parcial mostrou **30 textos abaixo de 24 px em 667×375 e 844×390** (celular deitado). Suspeita: os controles fixos que a 3.1 reduziu para 18 px em `layout-deitado.css` (`.pular-vitrine`, `.navegar-vitrine`). Confirmar no JSON (`telas[*].sonda.textoAbaixo24`), escrever teste falhando e corrigir (24 px, talvez só ícone + nome acessível se não couber).
2. **5.1:** com o dev server no ar (`preview_start` "jogo", porta 5173), remedir as 20 resoluções **uma por vez** (em paralelo as capturas pegam a tela errada):
   `cd docs/auditoria-ux/rodada-2/scripts && for t in "360 800" "375 667" "390 844" "412 915" "430 932" "360 640" "844 390" "667 375" "768 1024" "820 1180" "1024 768" "1180 820" "1024 1366" "1280 600" "1280 720" "1366 768" "1440 900" "1536 864" "1920 1080" "2560 1440"; do URL_JOGO=http://localhost:5173/ timeout 900 node foto.mjs $t <pasta>; done` (≈ 1 h).
   Olhar as capturas (os "choques" de telas que rolam com a barra/navegação fixas são falso positivo conhecido) e registrar antes/depois no `docs/auditoria-ux/rodada-2/README.md` por achado R2-01…R2-09.
3. Reconstruir: `bash scripts/copiar_modelos.sh`, `npm --prefix app run build`, `git add -u app/dist && git add -f app/dist`, verificar e push. **Não** arquivar a change.
4. Não fazer commit de `app/package-lock.json` (o npm local removeu linhas `libc`).

**Remedição parcial de 03/12 (18 de 20; choques / fora da tela / textos < 24 px):** PC de 1024×768 a 1536×864: 0 choques, 0–1 fora, ≤ 1 texto pequeno. 1024×1366: 27/11/1. Celular em pé: 36–68 choques (maioria falso positivo de tela que rola, conferir nas capturas). Celular deitado: 22–30 choques, 32–33 fora, **30 textos < 24 px**. Tablets em pé: 35–44 choques. Esses números ficaram só na máquina de casa: refaça a medição no serviço.

## Estado em 03/12/2026 (madrugada): `correcoes-da-auditoria-ux-2` em andamento

Tudo no GitHub (`main`, último commit `7edbfcb`); `bash scripts/verificar.sh` verde.

**Feito nesta sessão** (cada tarefa com commit `test` falhando e depois `fix`, medida com `foto.mjs`):
- 1.2 remedida: capítulos 02–11 sem choques em 1024×768, 1280×600, 1366×768, 1440×900 e 1536×864.
- 1.3 desenho entre 901 e 1280 px (quadro `min(58vh, 600px, 100vw - 600px)`, relógio quebra linha).
- 2.1 tablet em pé até 1100 px na coluna única; regras de 901–1400/1280 px só para tela deitada ou > 1100 px; texto cresce em tela estreita e alta.
- 2.2 folha do desenho quadrada; QLoRA em grade (A ao lado dos pesos, B em cima).
- 2.3 nuvem/pote/mapa/cartão maiores no celular; chuva entre nuvem e pote; "1,83 GB" sem quebra; rótulo do pote encolhe.
- 2.4 "Começar partida" e "Próxima rodada →" numa linha (letra até 24 px); cartões das redes empilham até 420 px; Zé do convite menor em celular baixo.
- 3.1 novo `app/src/presentation/layout-deitado.css` (importado depois do estreito em `main.ts`): controles compactos nos cantos, cenas com 60 px em cima e embaixo.
- 3.2 abertura deitada em duas colunas (mancha marrom só na metade esquerda).

**Falta, nesta ordem:** 3.3 (desenho deitado: quadro do tamanho da altura ao lado das ferramentas, D6), 3.4 (charada, apelido, veredito e placar deitados sem nada atrás da barra), 4.1 (bastidores sem rolar em 1280×720+ e texto ≥ 24 px), 4.2 (telas ≥ 2200×1200, D8), 5.1 (20 resoluções, antes/depois no README da rodada 2, rebuild do `app/dist`). Não arquivar.

**Pendência de qualidade:** `app/src/presentation/layout-estreito.css` passou de 500 linhas (~580) com as correções. Separar num commit `refactor(app)` (por exemplo, mover as regras dos capítulos da história para um arquivo próprio) e ajustar `lerCssDoApp` nos testes de `layout-da-rodada-2.test.ts` e `layout-estreito.test.ts`.

**Dicas de medição:** rode `foto.mjs` **um tamanho por vez** (vários Chromes em paralelo atrasam o jogo e a captura do desenho pega o veredito). A sonda de contraste dá falso positivo no título da abertura (a mancha é SVG). Choques com "Voz/Bastidores" ou "‹ Voltar" em telas que rolam na coluna estreita são o falso positivo já conhecido.

## Estado em 02/12/2026 (fim da tarde) — LEIA PRIMEIRO: change `correcoes-da-auditoria-ux-2`

**Para continuar no Codex**, o prompt pronto está em `docs/prompt-codex.md`.

**Rodada 1 da auditoria de UX** (`docs/auditoria-ux/README.md`):
- 9 achados, todos corrigidos.
- A change `correcoes-da-auditoria-ux` está completa e **não foi arquivada**. Só arquive quando o usuário pedir.

**Rodada 2** (`docs/auditoria-ux/rodada-2/README.md`):
- 18 telas × 20 resoluções.
- Achados R2-01 a R2-09.
- Folhas de contato em `folhas/`.
- Scripts em `scripts/`.

**Change `openspec/changes/correcoes-da-auditoria-ux-2`** (aprovada: o usuário pediu "corrigir absolutamente tudo"):
- **1.1 (R2-03) feito:** o crédito CC BY fica acima da navegação. Commits `bb86ab6` (teste) e `1c5413b` (correção).
- **1.2 (R2-04) feito:** faixas de reserva `--reserva-de-cima`, `--reserva-de-baixo` e derivadas em `.tela-vitrine` (`vitrine.css`), usadas pela LSTM, CNN, QLoRA, quantização, engenharia e pelos Zés. Até 1400 px, a navegação vai para a esquerda. Commits `b38c3e0` (teste) e o `fix` seguinte.
  - A última medição, com os Zés acima da faixa de baixo, foi interrompida. **Remedir** 1024×768, 1280×600, 1366×768, 1440×900 e 1536×864, capítulos 02 a 11.
- **Faltam de 1.3 a 5.1.** Ver `tasks.md` e `design.md` (D1–D8).

**Como medir:**
- Use `docs/auditoria-ux/rodada-2/scripts/foto.mjs`:
  ```
  URL_JOGO=http://localhost:5173/ ATE=11 DESDE=2 node foto.mjs 1366 768 pasta
  ```
  - O número da tela vai de 01 (abertura) a 18 (bastidores).
  - A ferramenta salva uma captura por tela, a versão rolada e `pasta/<W>x<H>.json` com `telas[nome].choques`, que são as sobreposições de controle fixo × conteúdo e de fixo × fixo.
  - Precisa de Chrome e do `npm --prefix app run dev -- --port 5173`.
- **Falsos positivos já conhecidos:**
  - A barra "Voz / Bastidores" sobre conteúdo nas telas que **rolam** no celular. O conteúdo é alcançável rolando.
  - A captura de `02-cap-jogo` tirada no meio da transição, quando a espera é curta.

**Regras deste trabalho:**
- Para cada tarefa, faça um commit `test(app): reprova …` com o teste falhando e depois um `fix(app): …`.
- Os testes ficam em `app/tests/presentation/layout-da-rodada-2.test.ts` e usam o helper `regras-de-css.ts`. O happy-dom não calcula layout: o teste prova a regra no CSS, e a geometria é medida com `foto.mjs`.
- Envie com `git push origin main` só depois de `bash scripts/verificar.sh` verde. Isso vale também para o `app/dist` reconstruído no fim, com `git add -u app/dist && git add -f app/dist`.

## Estado em 02/12/2026 — change `layout-responsivo` (celular e tablet)

- Auditoria de UX/UI (plugin `ux-ui-audit`) em 375×812, 768×1024, 1366×768, 1920×1080 e 1280×600 achou botões, quadro e título fora da tela no celular e no tablet. A change `openspec/changes/layout-responsivo` corrige com `app/src/presentation/layout-estreito.css` (`@media (max-width: 900px)`), alvos de toque de 44 px e testes em `app/tests/presentation/layout-estreito.test.ts`. Medidas antes e depois e capturas: `docs/capturas/layout-responsivo/`; medir de novo com `node scripts/medir_layout.mjs 375 812` (precisa do build em `localhost:4173`; `CAPTURAS=pasta` salva PNG).
- **Fora desta change (follow-ups):** a vitrine de 11 capítulos em celular (só a abertura foi tratada); modo Mão em celular; contraste WCAG e ordem de foco com Tab (não auditados); transições da abertura e do portal do apelido em celular (o navegador do agente não mostra animação: ver no Chrome).
- Armadilha: item estático da abertura pinta **abaixo** do SVG absoluto da mancha; o crédito Quick, Draw! (licença) ficou coberto até receber `position: relative; z-index: 3`. `medir_layout.mjs` reprova crédito coberto.

Atualizado em 30/11/2026 (noite). Ver primeiro a seção **Estado em 30/11/2026 (noite) — LEIA PRIMEIRO**; as seções de estado anteriores ficam como histórico. Esta é a fonte para continuar em **outra máquina**: leia antes de qualquer coisa, junto com `CLAUDE.md`, `.claude/rules/`, `docs/roteiro.md` e `docs/decisoes.md`.

## Quem é o usuário e o que ele espera (antes só na memória local do Claude)

- Trabalho final de **Redes Neurais + Small Language Models** (Engenharia de Software, UniRV, prof. Sandro). Exposição no 5º Workshop de IA da FASOFT em **30/11/2026**, com votação popular. O cadastro do título e do escopo fecha em **27/11/2026**.
- Também é **projeto de portfólio** (LinkedIn): precisa parecer profissional. Ele quer nota alta nas duas matérias, principalmente em SLM.
- Exige: **SDD com OpenSpec** (spec aprovada por ele antes do código), **TDD** (teste falhando antes do código), arquitetura **hexagonal** no app e **núcleo funcional** testado no Python, contratos Python ↔ TypeScript e commits pequenos com o porquê no corpo. Ele interrompeu uma sessão que foi direto ao código sem spec, então **nunca pule a aprovação**.
- Antes de implementar, confirme o entendimento em 2 a 3 linhas. Converse em **português**.
- Remoto: `https://github.com/junin27/desenha-ai` (branch `main`). **Ele pediu que o GitHub fique sempre atualizado:** depois de cada commit com `bash scripts/verificar.sh` verde, `git push origin main`, sem `--force`. **Nunca encadeie commit e push depois de um `verificar.sh` que falhou** (aconteceu duas vezes nesta sessão e foi corrigido).
- **Só o Colab** para treinar (ele descartou o Kaggle depois de eu adaptar o notebook; a adaptação foi revertida em `0065517`). Baixar arquivos exige o OK dele antes (nome, origem e tamanho).
- Ele fala pouco e direto; espera que eu faça de ponta a ponta, teste de verdade (navegador, servidores reais) e diga com franqueza o que não consegui provar.

## Estado das changes (OpenSpec)

| Change | Estado | Próximo passo |
|---|---|---|
| pre-processamento-de-tracos, regras-da-rodada | arquivadas (specs vivas em `openspec/specs/`) | — |
| treino-das-redes | 17/17, **notebook 1 rodado no Colab em 24/11/2026**: CNN 92,4%, LSTM 92,8%, Ensemble 94,7% (top-3 99,3%), critério mínimo aprovado; resultados em `notebooks/resultados/modelos_redes/` | arquivar (critério batido) |
| dataset-do-ze | 18/18, **notebook 2 rodado em 24/11/2026**: 455 amostras aprovadas (CHARADA 161, VEREDITO 218, PERGUNTA 76), `suficiente: true` depois do reparo de marcação do Teacher (recuradoria offline do bruto do Drive, sem novas chamadas); resultado em `notebooks/resultados/dataset_slm/` (cavalo sem charada de reserva) | rodar o notebook 3; arquivar |
| fine-tuning-do-ze | 11/11, **ensaio do notebook 3 rodado em 24/11/2026** (pipeline e exportação GGUF ok: Q4_K_M real 1,107 GB; perplexidade 88,4 → 14,2; métricas em `notebooks/resultados/ensaio_metricas_slm.json`) | **rodar a rodada completa** (`MODO_ENSAIO = False`, T4, 40–60 min), baixar o GGUF do Drive (`desenha_ai_so/`), `preparar_demo.py --gguf-do-ze`; arquivar quando bater o critério |
| jogo-web | **18/18**, conferida no navegador e com o `llama-server` real (ensaio 23/11) | arquivar depois do ensaio com o Zé treinado |
| bancada-do-ze | **17/17**, conferida no navegador e com os dois `llama-server` | arquivar depois do ensaio com o Zé treinado |
| **demo-offline** | **11/11**, aprovada e implementada; ensaio real com o Qwen3 base (modo ensaio), ver `docs/capturas/README.md` | repetir o ensaio com o GGUF do Zé treinado (`preparar_demo.py --gguf-do-ze`), voltar o formato do Zé a ✗ e arquivar |

Para retomar, a próxima sessão deve: ler os arquivos acima, rodar `git log --oneline | head -30` e `bash scripts/verificar.sh` e confirmar o estado em 2 a 3 linhas. O que falta: rodar os notebooks 1, 2 e 3 no Colab (os `.ipynb` abrem menu de upload e botão "Salvar como"), preparar a demo com o GGUF do Zé, ensaio final, arquivar as changes, banner e pitch (`docs/banner.md` e `docs/pitch.md` ainda não existem) e cadastro do título até 27/11.

## Configurar outra máquina

```bash
git clone https://github.com/junin27/desenha-ai.git && cd desenha-ai
python -m venv ml/.venv            # Python >= 3.11
ml/.venv/Scripts/python -m pip install -e "ml[dev,treino]"  # o mypy precisa do torch/onnx do extra treino; Linux/macOS: ml/.venv/bin/python
cd app && npm install && cd ..       # `npm --prefix app` falha no Git Bash do Windows
git config core.autocrlf false        # o Git for Windows vem com true e o Prettier reprova CRLF
npm install -g @fission-ai/openspec   # CLI do OpenSpec (openspec validate/list/instructions)
bash scripts/verificar.sh             # tem de terminar com "OK: verificação completa passou."
```

- **Fora do Git** (são gerados ou baixados): `saida/` (artefatos de ensaio), `app/public/modelos/`, `app/dist/`, `*.gguf`, `*.zip` e `demo/`. Sem `saida/ensaio`, os testes de paridade ONNX são **pulados** (e não reprovados). Para recriar:
  - redes de ensaio: `ml/.venv/Scripts/python -m pip install -e "ml[dev,treino]"` e `ml/.venv/Scripts/python scripts/ensaio_treino_local.py` (ver o README);
  - dataset de ensaio: `ml/.venv/Scripts/python scripts/ensaio_dataset_local.py --redes saida/ensaio --saida saida/dataset_ensaio`.
- **Jogar localmente:** `bash scripts/copiar_modelos.sh` (ensaio ou o zip do Colab), `npm --prefix app run build` e `npm --prefix app run preview` (porta 4173). `?ze=` troca o endereço do Zé destilado (padrão 8080) e `?zebase=` o do Qwen3 base (padrão 8081). O painel técnico abre com F2. Ctrl+Shift+Z zera o placar na tela de início.
- As skills do OpenSpec estão em `.claude/skills/` e `.agents/skills/`, versionadas. Se o Claude Code não as listar, siga o `SKILL.md` à mão, como foi feito nesta sessão.

## O que foi feito nesta sessão (resumo)

- **jogo-web:** partida (máquina de estados imutável), palpites ao vivo com ONNX no navegador, narrador por *streaming* com reserva, placar no `localStorage`, telas, autoteste de paridade e build sem endereços externos (lista fechada de textos de terceiros, aprovada pelo usuário). Um bug achado jogando foi corrigido: a narração dizia "n" em vez de "nada".
- **bancada-do-ze:** voz local pt-BR com botão, "Pergunte ao Zé" com bloqueio de ofensas, narrador alternável base × destilado com selo e painel técnico (F2) com medições e métricas do treino.
- Capturas e o que foi conferido em `docs/capturas/README.md`.

## Pendências e observações

- **Voz:** o Windows desta máquina só tem a "Microsoft Zira" (en-US). Para o Zé falar, instale "Português (Brasil)" com a voz **Microsoft Maria** em Configurações → Hora e idioma → Fala.
- **Painel a 1366×768:** quando aberto, cobre a coluna dos palpites e o botão Pronto (F2 fecha). Dá para estreitá-lo, se ele quiser.
- **Memória:** com ~3 GB livres, o Qwen3 base pode não subir junto com o destilado (a proposta da demo-offline trata disso).
- **Cronograma** (`docs/roteiro.md`): cadastro do título até 27/11; banner, pitch e ensaio em 29/11.

## Armadilhas (também no CLAUDE.md)

- A ferramenta de edição converte `\uXXXX` em caracteres reais. Gere esses textos com `chr()` num script e confira com `grep -rl $'\xc2\xa0' ml app/src app/tests`.
- O Python do Windows grava CRLF: use `open(p, 'w', encoding='utf8', newline='')` e confira `git diff --stat` antes do commit.
- O `.gitignore` ignora qualquer pasta `build/`.
- Use `set -o pipefail` antes de `| tail`, senão uma falha passa despercebida.
- O mypy precisa de `--config-file ml/pyproject.toml`.
- Não nomeie funções do pacote começando com "teste" (o pytest coleta como teste).
- Heredoc do bash com `\n` dentro de strings Python vira quebra de linha real: prefira escrever o script num arquivo.

## O que está no GitHub e o que não está (24/11/2026)

- **Versionado** (para recomeçar em outra máquina): código, specs, notebooks (`.ipynb` já com menu de upload, botão "Salvar como", checagem de GPU e correção do `warmup_ratio`), `notebooks/resultados/` (redes ONNX treinadas, `modelos_redes.zip`, `dataset_slm.zip`, métricas, figuras) e o bruto do Teacher em `drive/dataset_ze/artefatos/`.
- **Fora do Git** (refazer ou baixar): `ml/dist/*.whl` (`ml/.venv/Scripts/python -m build --wheel ml`), `demo/` (`scripts/preparar_demo.py`), `saida/`, `ml/.venv`, `app/node_modules` e qualquer `*.gguf`. O GGUF do Zé treinado ainda não existe: sai da rodada completa do notebook 3, no Drive.
- Notebook 1 e 2 estão concluídos; falta só a rodada completa do notebook 3, depois a demo com o Zé treinado, o banner e o pitch (`docs/banner.md` e `docs/pitch.md` ainda não existem).

## Estado ao fim de 24/11/2026 (tarde) e o que falta

- **Concluído:** `jogo-web`, `bancada-do-ze`, `demo-offline` (11/11) e notebooks 1 e 2 (redes 94,7%; dataset suficiente com 455 amostras). O ensaio do notebook 3 passou (10 passos).
- **Bloqueio atual:** a **rodada completa do notebook 3** precisa de GPU, e o Colab não alocou T4/L4 (cota diária ou demanda: "Nenhum back-end com GPU disponível"; o `nvidia-smi` nem existe). Tentar de manhã cedo, ou Colab Pro. **Não aceitar "usar sem acelerador".** O notebook já vem em `MODO_ENSAIO = False`, abre menu de upload (`.whl`, `modelos_redes.zip`, `dataset_slm.zip`), confere a GPU na primeira célula e termina com o critério de aprovação (APROVADO/REPROVADO) e onde pegar o GGUF no Drive (`desenha_ai_so/`). Os arquivos de entrada estão no Git: `ml/dist` (gerar com `python -m build --wheel ml`), `notebooks/resultados/modelos_redes/modelos_redes.zip` e `notebooks/resultados/dataset_slm/dataset_slm.zip`.
- **Depois do GGUF** (colocar em `notebooks/resultados/` com o `metricas_slm.json`): `bash scripts/copiar_modelos.sh notebooks/resultados/modelos_redes ...`, `ml/.venv/Scripts/python scripts/preparar_demo.py --gguf-do-ze <gguf>`, ensaio real da demo (portas 8080/8081; um Apache do EDB PEM ocupa a 8080 na máquina dele, ver `docs/checklist_evento.md`), voltar a exigir o formato do Zé (✗ fora do modo ensaio), conferir o limite de 25 s por fala, arquivar as 6 changes (`/openspec-archive-change`).
- **Sem GPU também dá para:** escrever `docs/banner.md`, `docs/pitch.md` (não existem) e o texto do cadastro do título/escopo (**até 27/11**). Ensaio geral da demo em 29/11; evento em 30/11.
- **Opcional:** portas configuráveis da demo (muda a spec), capturas a 1366×768 da demo.

## Armadilhas novas (24/11/2026)

- `verificar.sh` falha no `openspec validate` se um requisito tiver mais de 500 caracteres: separe em requisitos menores.
- Um `sed -i 'Ns/.*/.../'` por número de linha já trocou a linha errada (derrubou uma asserção); prefira substituição por texto exato e rode os testes.
- O ruff formata depois de você editar: releia o trecho antes de uma substituição por texto.
- O Colab novo removeu `warmup_ratio` do `SFTConfig` (o notebook escolhe `warmup_ratio` ou `warmup_steps` pelos campos) e o Unsloth quer ser importado antes de trl/transformers/peft.
- `git status` pode listar centenas de arquivos como modificados por *cache* de `stat` depois de normalizar fim de linha; confirme com `git diff --stat` e `git diff --ignore-cr-at-eol`.

## Estado ao fim de 24/11/2026 (noite) — histórico

- **Feito hoje:** `docs/cadastro.md` (texto da planilha, prazo **27/11**), `docs/banner.md` e `docs/pitch.md` (com `[PENDENTE]` só nos números do Zé final). Git configurado só no repositório (`--local`, usuário junin27); nada global.
- **Colab liberou a T4 e a rodada completa do notebook 3 rodou, mas REPROVOU** (métricas em `notebooks/resultados/rodada1_reprovada/`): o destilado repetia frases até os 300 tokens (formato 32,6% contra 78,3% do base; CHARADA e VEREDITO 0%), embora a perplexidade tenha caído de 88,4 para 10,1. Causa: o Unsloth novo liga *packing* por padrão (363 conversas viraram 110 linhas, 21 passos) e o modelo não aprendeu a parar no `<|im_end|>`. **Corrigido em `a894ed4`** (`packing=False` no `SFTConfig`); ainda não provado.
- **Próximo passo:** rodar de novo o notebook 3 no Colab (T4, `MODO_ENSAIO = False`, mesmos 3 uploads; ~69 passos, ~12 min de treino + ~10 min de GGUF). Se der **APROVADO**: trazer `zedorabisco-1.7b-Q4_K_M.gguf` (pelo Drive) e `metricas_slm.json` para `notebooks/resultados/` e seguir a lista "Depois do GGUF" acima, mais preencher os `[PENDENTE]` de `docs/banner.md` e `docs/pitch.md` (% do veredito, tempo de treino, tokens/s). Se reprovar de novo: olhar os exemplos da célula de comparação (laço ou não fecha `</resposta>`?) antes de mexer em hiperparâmetros.
- **Contingência (limite: manhã de 28/11):** demo sem o Zé treinado, usando charadas/narrações de reserva; no banner, dataset + ensaio + quantização.
- **Com o usuário:** cadastro na planilha até 27/11, template oficial do banner, voz pt-BR (Microsoft Maria) no notebook do evento, impressão, ensaio em 29/11.
- O GGUF da rodada reprovada ficou no Drive (`desenha_ai_so/`); não usar.

## Estado em 25/11/2026 (madrugada) — histórico

- **Rodadas do notebook 3** (resultados em `notebooks/resultados/rodada{3,4,5}`, medições locais em `…/avaliacao_local/`; teste e validação congelados, mesmo SHA-256 desde a v3):
  - v5 (5 épocas): oficial formato 93,5%, CHARADA 75%, VEREDITO 90,9%, PERGUNTA 100%: reprovado.
  - v6 (treino revisado: veredito pela regra, charada sem a palavra no pensamento): oficial VEREDITO 100%, mas o GGUF **Q4** perdia o formato.
  - **v7** (v6 + abertura da charada sem "o que é, o que é", dataset `notebooks/resultados/dataset_slm_v3/`): **oficial APROVADO, 100% em formato, CHARADA, VEREDITO e PERGUNTA** (Colab, 16 bits, guloso).
- **GGUF do jogo:** o **Q4_K_M quebra o formato** da v7 (validação: formato 65%, VEREDITO 23%); o **Q8_0** (1,83 GB) não. Com temperatura 0,3 e sem penalidade (escolhido na validação: 100% / 93,8% / 95,5% / 100%), o teste deu formato 100%, CHARADA 81,2% (13/16, abaixo de 85% por uma charada; as 3 falhas vazam a palavra e o jogo troca pela reserva), VEREDITO 100%, PERGUNTA 100%, máximo de 17,8 s por fala. O teste do Q8 foi usado duas vezes: a primeira, com penalidade 1,1, revelou o "VEREDITO: PELADO" (a penalidade punia repetir o rótulo).
- **Feito nesta sessão:** charada sem vazamento na tela; parâmetros corrigidos (1,72 bi, LoRA 1,01%, FP16 3,44 GB) no notebook e no banner; revisão offline do treino (`scripts/revisar_dataset.py`); jogo com temperatura 0,3 e sem penalidade; `docs/cadastro.md` com os campos do formulário e o padrão da planilha do professor (repetição = vermelho).
- **Próximo passo:** change na demo-offline para usar o GGUF Q8_0 (hoje `preparar_demo.py` grava o Zé com o nome `…Q4_K_M.gguf`); `preparar_demo.py --gguf-do-ze notebooks/resultados/rodada5/zedorabisco-1.7b-Q8_0.gguf`; ensaio real; voltar o formato do Zé a ✗ no checklist; preencher os `[PENDENTE]` de banner e pitch; arquivar as 6 changes. Cadastro no formulário até 27/11 (com o usuário).

## Estado em 30/11/2026 (manhã) — LEIA PRIMEIRO (modo mão e entrega)

- **Gestos novos do modo mão (pedido do usuário, change `desenho-com-a-mao`, D8 do design):** só o indicador esticado desenha; mão fechada só move o lápis (sem desenhar); esticar o indicador volta a desenhar; mão aberta = borracha pela palma; polegar para cima (joinha) parado 3 s = limpar tudo. Miniatura: "Lápis", "Mover", "Borracha", "Limpar?".
- **Detecção:** ficaram a tolerância de 300 ms a falhas (o traço não se parte), o detector repetindo a última mão até chegar quadro novo da câmera (tela 60 Hz × câmera 30), o filtro 1 Euro na ponta do dedo e a câmera pedindo 30 fps.
- **Revertido após teste real:** confiança 0,3 do MediaPipe e "retidão com histerese" fizeram o jogo desenhar e mover sozinho. Voltaram a confiança padrão (0,5) e a regra do punho de 25/11. **A versão revertida ainda não foi testada com a webcam.** Se ainda desenhar sozinho, o próximo passo é desligar a tolerância de 300 ms e o filtro 1 Euro (em `controle-da-mao.ts`), ficando igual a 25/11 só com os gestos trocados. Tarefa 10.3 de `desenho-com-a-mao` está aberta.
- **Entrega do professor:** `docs/entrega/documento_de_arquitetura.pdf` (4 páginas: identificação, descritivo técnico, diagrama em SVG, status). Fonte em `documento_de_arquitetura.html`; regenerar o PDF com o Chrome headless (`--print-to-pdf --no-pdf-header-footer`). Se o professor exigir Draw.io/Mermaid, refazer o diagrama em Mermaid.
- `app/package-lock.json` local tem linhas `libc` removidas pelo npm: não commitar.

## Nota de 30/11/2026 (noite, feira) — demo offline

- A pasta `demo/jogo` (ignorada pelo Git) estava com um build antigo: foi trocada por uma cópia do `app/dist` atual (a antiga ficou em `demo/jogo.antigo`). Depois de cada build novo, copie o `app/dist` para `demo/jogo` (ou rode o `preparar_demo.py`).
- Na máquina de casa a porta 8080 é ocupada pelo serviço `PEMHTTPD-x64` (Apache do PostgreSQL Enterprise Manager, da EDB), que inicia com o Windows: pare-o antes da demo (`Stop-Service PEMHTTPD-x64`, como admin).
- Com só 2,7 GB de RAM livre, o `iniciar_demo.py` subiu apenas o Zé destilado (8080); o Qwen3 base (8081, comparação dos Bastidores) não subiu. Feche programas pesados antes, se quiser a comparação.

## Estado em 30/11/2026 (noite) — LEIA PRIMEIRO (continuação em casa)

**Tudo está no GitHub** (`main`, último commit `ed758be`); `bash scripts/verificar.sh` verde (485 Python, 776 TS, OpenSpec 14/14).

**Feito hoje (30/11):**
- `vitrine-viva` (D1d–D1f do `design.md`): passagem com mola (acelera e freia), rodinha que responde na hora (gesto separado por pausa de 400 ms; trecho parado atravessado de uma vez), portais que mergulham numa **parte lisa** do objeto (`alvos-dos-portais.ts`: margem da folha, canto vazio da grade, faixa acima da resposta da LSTM, testa do Zé), **tinta despintada** no portal do "ô" (`tinta-despintada.ts`, `despintar-tinta.ts`) e **elementos desenhados ao vivo** depois de cada portal (`desenho-ao-vivo.ts`: contorno a lápis, cor da esquerda para a direita, traços de dentro). Pontos de volta: tags `antes-da-transicao-suave` e `antes-das-melhorias-dos-portais` (ou `git revert --no-edit 25904fc..5525658`).
- Change nova `palavra-no-desenho` (3/3 tarefas): a tela de desenho mostra "Desenhe: <palavra>" acima da charada; a tela da charada continua sem a palavra. Conferida no navegador (cabe em 1366×768 e 1920×1080).

**Ainda não visto no navegador:** as transições D1f (tinta despintada, desenho ao vivo, alvos lisos) não foram vistas rodando pelo agente: o painel do navegador dele roda a ~1,5 fps e cai no corte direto. O usuário precisa avaliar a 60 fps e dizer o que ajustar (posição do contorno a lápis em elementos girados, se a testa do Zé fica só na cor da pele no corte, os dois afastamentos).

**Falta:**
- `vitrine-viva`: tarefas 5.6, 5.7, 5.8 (marcar depois da avaliação do usuário), 7.1, 7.2, 8.1, 9.1, 9.2. Opcional oferecido: fundo branco liso na cena do Zé (hoje tem um brilho amarelado radial).
- Arquivos acima de 300 linhas a separar: `app/src/presentation/vitrine/animacao-da-vitrine.ts` (320) e `cenas-da-historia.ts` (313).
- `desenho-com-a-mao` tarefa 10.3 (testar com a webcam a detecção revertida).
- Arquivar changes só quando o usuário pedir (inclui `palavra-no-desenho`).

**Em outra máquina:** depois do `git clone`, `app/public/modelos/` vem vazio (pasta ignorada). O jeito mais curto de recriá-la é copiar do `dist` versionado, que tem exatamente os arquivos que o jogo lê: `mkdir -p app/public/modelos && cp app/dist/modelos/* app/public/modelos/` (o `charadas_reserva.json` já vem pelo Git); depois `npm --prefix app ci` e `bash scripts/verificar.sh`. O `app/dist/` versionado já tem tudo e roda com `npm --prefix app run preview`. **Os GGUF do Zé estão no Git LFS** (ver "Git LFS" acima): `git lfs install` uma vez e `git lfs pull --include "notebooks/resultados/rodada5/zedorabisco-1.7b-Q8_0.gguf"` traz o do evento; sem ele o jogo usa as charadas de reserva.

## Estado em 27/11/2026 (tarde) — vitrine-viva: transição APROVADA

O usuário **aprovou** a transição entre capítulos ("perfeito") vendo no navegador dele a 60 fps. Como ficou:

- **Corte pela cor, com o fundo do capítulo seguinte na cor do objeto:** a câmera mergulha até o **miolo** do objeto cobrir a tela inteira (zoom final = cobrir nas duas direções × 2; `zoomFinal` em `domain/vitrine/portal.ts`) e o capítulo seguinte começa dessa mesma cor: janela da casa → "O desenho" no marrom `#5d442d` (medido nos pixels do vídeo); desenho/grade/resposta → papel `#fffdf6`; cabeça do Zé → destilação na pele `#f3c79b`; jarro → QLoRA na tinta; peso → quantização `#cfc3a6` (e o hexágono do llama.cpp na mesma cor); engenharia no marrom da janela do convite.
- **Tela nova vazia por 1 s** (`ATRASO_DA_CARGA`, `INICIO_DAS_ENTRADAS` em `controle-da-historia.ts`); depois a camada de detalhes (linhas + rabiscos SVG, mesma família de cor) se desenha e os elementos **nascem da tela** (scale 0,6 → 1, um por vez; `nascerDaTela` em `entradas-dos-capitulos.ts`).
- **Corte direto** (movimento reduzido ou < 30 fps): a animação é revertida (`revert()`, não `kill()`), a abertura pousa com a mancha pronta e o título visível, contadores e jarro já no valor final.
- O navegador embutido do app roda a 15–30 fps e sempre cai no corte direto: **para ver os portais, abrir http://localhost:4173 no navegador do usuário** (launch "jogo-build").

**Ainda em aberto:** portal do "ô" → roça (ainda troca do escuro para a roça clara; opções: entrar na letra creme ou a roça surgir do escuro — perguntar); voltar com PageUp a partir da LSTM não funcionou no painel embutido (conferir no navegador real); `animacao-da-vitrine.ts` tem 317 linhas (> 300, separar); tarefas 5.6, 7.1, 7.2, 8.1, 9.1, 9.2 de `vitrine-viva`; não commitar o `app/package-lock.json` se o npm remover linhas `libc`.

## Estado em 27/11/2026 (madrugada) — histórico (vitrine-viva, transições)

O usuário ainda **não aprovou** a transição entre capítulos; vai continuar no serviço.

- **Feito:** rodinha para cima avança e para baixo volta, na medida do giro (0,5 s por 100 px), e parar de girar para no meio. O trecho parado antes de cada parada é pulado. Teclas vão de parada em parada. A vitrine cobre telas acima de 1600 px. O texto do capítulo fica visível na parada.
- **Transição atual (corte pela cor):** a câmera mergulha só na cena atual até a cor do objeto cobrir a tela (o buraco do "ô", a janela marrom); o capítulo seguinte surge em tela cheia de 85% do zoom em diante (`opacidadeDaCenaNova` em `animacao-da-vitrine.ts`).
- **O que o usuário rejeitou:** prévia ou miniatura visível no objeto, a cena nova recortada dentro do objeto (a roça no "ô", o desenho bege na janela) e o véu colorido sobre a cena recortada. Ele quer a sensação de que a próxima tela "já fazia parte do cenário".
- **Problemas conhecidos:** no "ô" pode sobrar um pouco do anel laranja nos cantos quando a roça surge (`RAIO_DO_BURACO_DO_O = 0.1`; com 0.06 a tela fica escura antes, mas o zoom pesa demais). A fluidez não foi medida nesta máquina: o painel do navegador do app ficou preso em 30 fps e liga o modo lento.
- **Ideia a discutir com ele:** desenhar o capítulo seguinte com fundo da mesma cor do objeto, para o corte não ter troca de cor.
- `app/package-lock.json` local tem linhas `libc` removidas pelo npm: não faça commit.

## Estado em 26/11/2026 (tarde) — LEIA PRIMEIRO (change `vitrine-viva`)

**Onde paramos:** implementando a change `openspec/changes/vitrine-viva` (aprovada pelo usuário em 26/11). 27 de 33 tarefas feitas e no GitHub; `bash scripts/verificar.sh` verde (485 testes Python, 701 TS, OpenSpec 13/13).

**O que é:** a primeira tela do jogo virou uma "vitrine" (landing em 11 capítulos: Início, O jogo, O desenho, A CNN, A LSTM, O Zé (SLM), Destilação, QLoRA, Quantização GGUF, Engenharia, Sua vez) ligada por **portais** (a cena seguinte aparece dentro de um objeto — o "ô" do título, a janela da casa, o desenho, a grade, a resposta da LSTM, a cabeça do Zé, o jarro, um peso — e uma câmera única atravessa; dois afastamentos: GGUF→hexágono do llama.cpp, engenharia→janela da casa). Rodinha/teclas/toque movem a história sem rolar; 4 s parado anda sozinha; 10 s no fim recomeça. "Jogar!"/"Jogar agora ›" abrem o apelido por portal; "‹ Voltar à história" desfaz. Protótipo aprovado: `prototipos_visual/16_landing_viva.html`.

**Código:** `app/src/domain/vitrine/` (portal.ts = geometria pura do portal; capitulos.ts), `app/src/application/` (palpites-da-vitrine.ts, resumo-da-vitrine.ts, desenhos-da-vitrine.ts), `app/src/infrastructure/arquivos/desenhos-da-vitrine.ts`, `app/src/presentation/vitrine/` (tela-vitrine.ts, cenas-*.ts, animacao-da-vitrine.ts + entradas-dos-capitulos.ts com GSAP, controle-da-historia.ts, medidor-de-quadros.ts, portal-do-apelido.ts, motor-do-portal.ts, textos-da-vitrine.ts, vitrine.css). `interface-do-jogo.ts` usa `TelaVitrine` no lugar da antiga `TelaAbertura` (removida). Ligação real em `main.ts` (`lerConteudoDaVitrine`).

**Dados:** `notebooks/resultados/modelos_redes/vitrine_tracos.json` (8 desenhos reais do conjunto de teste do Quick, Draw!, escolhidos por `desenha_ml/vitrine.py` com as redes ONNX do jogo; gerado por `scripts/gerar_desenhos_da_vitrine.py`, que baixa por streaming — só rodar de novo com OK do usuário). `copiar_modelos.sh` leva ao `app/public/modelos` (pasta ignorada pelo Git). `contratos/vitrine.json` confere Python×TS. `ficha_da_vitrine.json` (contagem de testes) é gerada pelo `verificar.sh`. Vídeo: `app/public/vitrine/fundo-roca-toon.mp4` (Google Flow/Veo 3.1 Lite, 1280×720, 1,56 MB; mantém as credenciais C2PA de "gerado por IA", aceitas só em vídeo pelo teste de distribuição). GSAP 3.15.1 no `app/package.json` (OK do usuário).

**Falta (tarefas abertas em `tasks.md`):**
- 5.6 conferir no navegador o afastamento GGUF→hexágono e engenharia→janela (só existe na animação; não há teste em happy-dom).
- 7.1 `npm --prefix app run build` + `vite preview` (launch "jogo-build", porta 4173): percorrer os 11 capítulos em 1366×768 e 1920×1080 (sem rolagem, fonte ≥ 24 px), capturas. **Ainda não foi visto no navegador o jogo de verdade** — só o protótipo 16. Esperar ajustes de CSS/tempo (o CSS foi portado do protótipo e nunca renderizado no app).
- 7.2 medir FPS (portal da janela ≈ 25×) aqui e no ensaio de 29/11.
- 8.1 atualizar `docs/decisoes.md` (vitrine, portal, GSAP local, C2PA).
- 9.1 só com `visual-tinta-cinetica` arquivada (quando o usuário pedir): delta de `tela-de-abertura` (REMOVED "Demonstração em loop"; limite 1,2 s → 2,2 s).
- 9.2 verificação completa final.
- CSS morto da abertura antiga em `app/src/estilo.css` (`.tela-abertura`, `.chamada-da-abertura`, `.ze-da-abertura`) pode sair.

**Decisões desta sessão (não reabrir sem o usuário):** vídeos do Wan 2.2 (Hugging Face) reprovados por realismo/baixa resolução; só o fundo toon do Veo ficou. Transições reprovadas: "zoom num ponto e a tela muda de cor"; aprovadas: portal em que o objeto vira a próxima tela inteira (recorte começa no formato do objeto e abre até a tela; nada de "cartão" com borda). Barra de progresso e "Role a rodinha" foram removidas a pedido. Rolagem: "os dois" (rodinha + modo atração), sem rolar a página. A vitrine não roda o Zé ao vivo (fala gravada, marcada). Mão não controla a vitrine. Abaixo de 30 fps por 3 s: corte direto + vídeo parado, mas continua andando sozinha.

**Pendências do usuário:** medir FPS do modo Mão no ensaio de 29/11 (tarefa 5.1 de `desenho-com-a-mao`); arquivar changes só quando ele pedir; liberar a câmera para localhost no checklist do evento.

## Estado em 25/11/2026 (manhã) — histórico

**A parte técnica está pronta.** O Zé v7 foi aprovado no critério oficial (100% em formato, CHARADA, VEREDITO e PERGUNTA) e a demo com o GGUF **Q8_0** passou no ensaio real: `conferir_demo.py` deu "Pronto para o evento" e uma partida de 3 rodadas rodou no navegador, com a comparação base × destilado (detalhes em `docs/capturas/README.md`). Treino, dataset e avaliação estão encerrados.

### Próxima sessão: só visual e experiência do usuário

O usuário vai trabalhar no **design, na experiência do usuário e em funcionalidades para o visitante**, **sem mexer em treinamento, dataset, avaliação nem no Zé**. Regras que continuam valendo:
- Comportamento novo ou alterado da interface passa por OpenSpec (proposta aprovada por ele antes do código) e TDD. As specs da interface estão em `openspec/changes/jogo-web/specs/` (`interface-do-jogo`, `partida`, `palpites-ao-vivo`, `placar-local`) e `openspec/changes/bancada-do-ze/specs/` (voz, "Pergunte ao Zé", comparação). Como essas changes ainda não foram arquivadas, ajuste os deltas delas ou crie uma change nova de interface.
- A mudança fica na camada `app/src/presentation/` (e em `application/` só se for caso de uso novo); o teste de arquitetura reprova import proibido.
- Requisitos que a interface tem de manter: tudo **offline** (nada de CDN, fonte externa ou endereço externo: o teste do build reprova), fonte ≥ 24 px no texto do jogo, caber sem rolagem em **1366×768** e 1920×1080, tela da charada só com "Pensando…" enquanto o Zé gera (não mostrar o raciocínio: ele cita a palavra secreta).
- **Jogar sem o Zé, só para mexer no visual:** `bash scripts/copiar_modelos.sh notebooks/resultados/modelos_redes/modelos_redes.zip notebooks/resultados/dataset_slm/charadas_reserva.json notebooks/resultados/rodada5/metricas_slm.json` (as métricas da v7 estão no Git), depois `cd app && npm run dev`. Sem `llama-server` o jogo usa a reserva (charadas e narrações prontas), o que basta para o visual.
- **Jogar com o Zé:** os GGUF não estão no Git (≈ 1,8 GB cada). Copie `notebooks/resultados/rodada5/zedorabisco-1.7b-Q8_0.gguf` da máquina de casa (pendrive ou Drive) e rode `ml/.venv/Scripts/python scripts/preparar_demo.py --gguf-do-ze <caminho>` (baixa o llama.cpp e o Qwen3 base Q8_0, ~1,8 GB, com a permissão do usuário).

### Pendências anotadas (não são para agora)

1. **Antes de enviar o cadastro (prazo 27/11):** `docs/cadastro.md` diz "quantizado em 4 bits", mas o evento usa o GGUF **Q8_0** (8 bits); o treino é QLoRA sobre o modelo em 4 bits (NF4). Corrigir o texto antes do envio, porque o escopo não muda depois do prazo. A mesma correção vale para `docs/banner.md`, `docs/pitch.md` e o cabeçalho do `CLAUDE.md` ("GGUF 4 bits").
2. **Banner e pitch:** preencher os 6 `[PENDENTE]` com os números da v7: oficial base × destilado (formato 78,3% → 100%; CHARADA, VEREDITO 0% → 100%; PERGUNTA 62,5% → 100%), treino de 6,4 min na T4, ~11 tokens/s no Q8_0 nesta máquina, e o GGUF do jogo no teste (formato 100%, CHARADA 81,2%, VEREDITO 100%, PERGUNTA 100%). Dizer na banca que o teste foi consultado mais de uma vez e que a curva de validação estabiliza a partir da 3ª época (sobreajuste leve nas épocas 4 e 5).
3. **Arquivar as 6 changes** (`/openspec-archive-change`): `treino-das-redes`, `dataset-do-ze`, `fine-tuning-do-ze`, `jogo-web`, `bancada-do-ze`, `demo-offline` (as 6 aparecem como Complete no `openspec list`). Se a próxima sessão mexer na interface antes disso, arquivar depois.
4. **Com o usuário:** enviar o formulário (um envio só; nomes exatos das disciplinas, ver `docs/cadastro.md`), encaixar o texto no modelo oficial de banner, ensaio de 29/11 no notebook do evento (tela cheia do `Iniciar Desenha Aí.bat`, Wi-Fi desligado, porta 8080 livre: o serviço `PEMHTTPD-x64` do EDB PEM ocupa a 8080 na máquina de casa, `Stop-Service PEMHTTPD-x64` como administrador), voz pt-BR.
5. **Opcional:** guardar o modelo da 3ª época (menor perda de validação) exigiria outra rodada no Colab com *checkpoints*; não recomendado antes do evento.

### Arquivos grandes (Git LFS) e o que ficou fora do Git — 25/11/2026

- Os **GGUF de todas as rodadas** (v3 a v7, Q4_K_M e o **Q8_0 do evento** em `notebooks/resultados/rodada5/`) e o zip baixado do Drive estão no GitHub por **Git LFS** (~7,4 GB). Na outra máquina: `git lfs install` uma vez; `git clone`/`git pull` baixa tudo. Para o trabalho só de visual, dá para pular os modelos: `GIT_LFS_SKIP_SMUDGE=1 git pull` (os GGUF ficam como ponteiros) e, quando precisar do Zé, `git lfs pull --include "notebooks/resultados/rodada5/zedorabisco-1.7b-Q8_0.gguf"`.
- O wheel do `desenha_ml` está versionado em `ml/dist/` e as cópias do dataset do Drive em `drive/dataset_ze/`; o diagnóstico do Codex que orientou as rodadas v6 e v7 está em `docs/diagnostico_codex.md`.
- **Fora do Git de propósito:** `PROJETOS VALIDADOS - 24_11.xlsx` (tem nome e e-mail de outros alunos e o repositório é público; o padrão de aprovação está resumido em `docs/cadastro.md`), `demo/` (gerada por `preparar_demo.py`), `.venv` e `node_modules`.

## Estado em 25/11/2026 (tarde): visual e experiência do usuário — LEIA PRIMEIRO

**Feito hoje no jogo (testado, verificação verde):**
- A fala de reserva aparece **sem selo** para o visitante (o painel técnico continua contando as reservas); a spec `comparacao-base-destilado` (bancada-do-ze) foi ajustada.
- Narrações de reserva **sem artigo fixo** antes do desafio ("o banana", "o cobra" erravam o gênero) e com maiúscula no início de cada frase; um teste reprova se voltar.
- Tela de desenho: o **quadro encolhe** para a coluna da direita e o botão Pronto caberem (conferido a 1024×640, 1366×768 e 1920×1080).

**O que o usuário quer (pedido de 25/11), ainda não feito — passa por proposta no OpenSpec e aprovação dele:**
1. **Tela de introdução** antes de tudo: explicar o jogo e o objetivo com pegada de marketing, para atrair quem passa no estande, com uma **demonstração** rodando; um botão **Jogar** leva para a tela de apelido, que também tem o **Pergunte ao Zé** (a tela inicial de hoje).
2. **Zé como personagem** (hoje é só texto), **veredito** com o desenho do visitante, o que as redes acharam e comemoração no acerto, **palpites** com barras animadas, **cronômetro** visual, **tela inicial/placar** com top 5 e medalhas.
3. **Placar** com ordenar e pesquisar.
4. **Borracha** no desenho (hoje só há "Limpar", que apaga tudo).
5. Pediu para usar o **Impeccable** (github.com/pbakaus/impeccable: regras de craft e anti-padrões de "AI slop"; licença Apache 2.0) pensando em UX, e a skill **site-motion-director** para pensar o design.

**Direções já mostradas e REJEITADAS pelo usuário ("não gostei de nenhum"; protótipos apagados):**
- A "Rodeio de Feira": creme/terracota/mostarda, moldura de madeira, mascote geométrico do Zé com balão, corrida de barras, anel do tempo, confete de fitas, placar com fivelas.
- B "Caderno do Zé": caderno aberto, papel pautado, letra à mão, marca-texto, lápis que encurta, nota carimbada.
- C "Show de TV": palco escuro, letreiro dourado e magenta, barra de LEDs, placar eletrônico, holofote.
- Próximo passo: **não propor de novo essas três**. Fazer a **descoberta guiada** da skill site-motion-director (perguntar o que ele não gostou em cada uma, pedir referências de sites ou jogos de que ele gosta, contrastes como claro/escuro e sóbrio/divertido) antes de prototipar outra vez.
- **Voz do Zé:** o usuário decidiu manter a voz do Windows por enquanto. Pesquisa feita: não existe voz caipira pronta e offline; o viável é Piper pt-BR no navegador (sotaque neutro); caipira de verdade exige gravar 30–60 min de alguém com o sotaque (com consentimento) e treinar a voz.

## Estado em 25/11/2026 (noite): desenho com a mão — LEIA PRIMEIRO

- **change `desenho-com-a-mao`:** código e testes do modo Mão prontos e verificados (472 Python, 622 TypeScript, OpenSpec 12/12). Todas as tarefas estão marcadas, **menos a 5.1**. O usuário testou com webcam e mão reais em 25/11 e disse que "ficou bom" (sem o detalhe de cada gesto nem o FPS). **Falta só medir o FPS com as redes ligadas** (meta ≥ 10; trecho de console em `docs/capturas/README.md`), no ensaio de 29/11 no notebook do evento; só então marcar a 5.1.
- **CSP só no build** (`app/vite.config.ts`, decisão D11): bloqueia a telemetria do MediaPipe (`odml.pa.googleapis.com`, a cada 60 s). Conferida no Edge headless com `node scripts/conferir_politica_de_conteudo.mjs [pasta] 75` (precisa do build servido em `localhost:4173`). Se um dia ela quebrar algo, ajuste a política, não a remova.
- **Pendências anotadas pelo usuário (não são para agora):** (a) antes de 27/11, corrigir "4 bits" em `docs/cadastro.md` para GGUF Q8_0 (ele envia o formulário); (b) preencher os `[PENDENTE]` do banner e do pitch e citar o desenho com a mão; (c) arquivar as changes só quando ele pedir; (d) trocar "nunca git push" na linha 33 de `openspec/config.yaml` (hoje contradiz a regra de push depois de cada commit verde); (e) checklist do evento: liberar a câmera para `localhost` e medir o FPS no ensaio de 29/11 (`docs/checklist_evento.md` ainda não fala de câmera).

## Banner (25/11/2026): montado no template oficial

- O template do professor (`Banner Workshop IA.pptx`, pôster de 90 × 120 cm, um slide) está **versionado** em `docs/banner/Banner Workshop IA.pptx` (cópia do original, que antes ficava só na pasta acima do repositório). O pôster pronto é `docs/banner/Banner Desenha Ai.pptx` (**versionado**, já com o template dentro, então dá para editar em outra máquina), com a prévia em `docs/banner/previa.png`.
- Gerar de novo: `python scripts/figuras_do_banner.py` (precisa do Pillow; lê os JSONs de métricas e desenha `docs/banner/figuras/`) e `python scripts/montar_banner.py --email SEU@academico.unirv.edu.br` (o template padrão é o de `docs/banner/`). Os textos do pôster ficam em `TEXTOS` no `montar_banner.py`.
- **O e-mail acadêmico** (gilberto.junior@academico.unirv.edu.br) já está no `docs/banner/Banner Desenha Ai.pptx`, com autorização do usuário para ficar no repositório público. Para trocar, rodar o segundo comando com `--email`.
- **Figura 1** (captura do jogo, 4098 × 2136 px, categoria "casa" para a charada, o desenho e os palpites combinarem): refazer com o build servido em `localhost:4173` e o comando que está no topo de `scripts/figuras_do_banner.py` (`CATEGORIA=casa ESCALA=3 CLIPE=... node scripts/capturar_telas.mjs docs/banner/figuras 1366 768`). Ele esconde só na hora da foto a barra técnica, o padrão da câmera falsa e os rabiscos de fundo.
- Para a impressão, os gráficos e o diagrama são **vetoriais (SVG)** desde 26/11/2026: `figuras_do_banner.py` gera `arquitetura.svg` e `resultados.svg` (sem precisar do Pillow), com linhas 1,5x mais grossas e letras 5% maiores; depois do `montar_banner.py`, rodar `powershell -ExecutionPolicy Bypass -File scripts/vetorizar_figuras_do_banner.ps1` (troca os PNG pelos SVG via PowerPoint, que guarda a imagem reserva). O PowerPoint ignora `dominant-baseline` e `paint-order` em SVG: por isso o gerador calcula a linha de base e desenha o halo branco como cópia por baixo. A captura do jogo continua PNG (~430 dpi).
- Limites conhecidos: as figuras usam Segoe UI (o template usa Open Sans, que está embutida no .pptx mas não instalada); a última referência fica a cerca de 3 cm da borda; o banner é uma versão curta do `docs/banner.md`.

## Estado em 25/11/2026 (fim do dia) — LEIA PRIMEIRO

**Tudo o que foi feito está no GitHub (`main`); nada ficou só nesta máquina.** Verificação completa verde (472 testes Python, 622 TypeScript, OpenSpec 12/12).

### Changes (`openspec list`)
- **Completas, ainda não arquivadas** (só arquivar quando o usuário pedir, com `/openspec-archive-change`): `treino-das-redes`, `dataset-do-ze`, `fine-tuning-do-ze`, `jogo-web`, `bancada-do-ze`, `demo-offline`, `visual-tinta-cinetica`.
- **`desenho-com-a-mao`: 20/21.** Falta só a 5.1: medir o **FPS do modo Mão com as redes ligadas** (meta ≥ 10) com webcam real, no ensaio de 29/11 no notebook do evento (trecho de console em `docs/capturas/README.md`). O usuário testou os gestos com mão real em 25/11 e disse que "ficou bom", sem números; por isso a 5.1 não foi marcada.
- A **CSP do build** (D11 no `design.md` dessa change) bloqueia a telemetria do MediaPipe; foi conferida no Edge headless (`scripts/conferir_politica_de_conteudo.mjs`).

### Banner e pitch: prontos
- Pôster: `docs/banner/Banner Desenha Ai.pptx` (prévia `docs/banner/previa.png`), no template oficial, com os números reais do Zé v7 (base × destilado 0% → 100% em charada e veredito), Q8_0 e uma frase de limites. Figuras de gráfico e diagrama em alta resolução e linhas grossas para impressão; a Figura 1 é a tela do jogo em resolução tripla. Detalhes e como regerar: seção "Banner" acima. `docs/banner.md` e `docs/pitch.md` estão sem `[PENDENTE]`.
- **Conferir antes de imprimir:** as 5 referências do banner foram escritas de memória, sem acesso aos artigos (autores, anos e links arXiv).

### Pendências do usuário (por prazo)
1. **Até 27/11 (cadastro):** `docs/cadastro.md` ainda diz "quantizado em 4 bits", mas o evento usa **GGUF Q8_0** (8 bits; o treino é QLoRA sobre o modelo em 4 bits NF4). Corrigir **antes** de enviar o formulário (o escopo trava depois). A mesma correção vale para o cabeçalho do `CLAUDE.md` ("GGUF 4 bits").
2. **`openspec/config.yaml`, linha 33:** diz "nunca git push", o que contradiz a regra atual (push depois de cada commit com a verificação verde).
3. **Checklist do evento** (`docs/checklist_evento.md`): liberar a câmera para `localhost` no navegador e medir o FPS do modo Mão; voz pt-BR (Microsoft Maria) instalada; porta 8080 livre (o serviço `PEMHTTPD-x64` do EDB PEM a ocupa na máquina de casa).
4. **Ensaio de 29/11 e evento de 30/11**; impressão do banner (exportar o `.pptx` para PDF no PowerPoint).

### O que NÃO está no Git (recriar na máquina nova)
`ml/.venv` e `app/node_modules` (grandes e específicos da máquina: recriar com os comandos de "Configurar outra máquina"), `demo/` (`scripts/preparar_demo.py`) e caches. **Estão no Git por pedido do usuário (25/11, fim do dia):** `saida/` (ensaio das redes e do dataset), `app/public/` (modelos e MediaPipe) e `app/dist/` (build); se ficarem velhos, regenerar com `bash scripts/copiar_modelos.sh ...` e `npm --prefix app run build`. Os GGUF estão no Git LFS (`git lfs install` antes do clone; `GIT_LFS_SKIP_SMUDGE=1 git pull` para pular os modelos).
- Os scripts `scripts/capturar_telas.mjs` e `scripts/conferir_politica_de_conteudo.mjs` assumem o **Edge** em `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe` e o build servido em `localhost:4173` (`npm --prefix app run build` e `npm --prefix app run preview`).
- `scripts/figuras_do_banner.py` precisa do **Pillow** (`python -m pip install pillow`; baixar só com o OK do usuário) e das fontes Segoe UI ou Arial do Windows.

### Regras de trabalho que continuam valendo
OpenSpec (spec aprovada pelo usuário antes do código), TDD, hexagonal no `app/`, commits pequenos com o porquê no corpo, terminando em `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (pedido dele), e **`git push origin main` depois de cada commit com `bash scripts/verificar.sh` verde** (nunca `--force`, nunca commit com a verificação falhando). Baixar arquivos só com o OK dele (nome, origem, tamanho). Testar de verdade e dizer com franqueza o que não foi provado.

