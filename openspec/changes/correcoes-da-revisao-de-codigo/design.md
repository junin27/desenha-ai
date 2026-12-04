## Context

A revisão de 04/12/2026 (`docs/revisao-de-codigo-2026-12-04/README.md`) rodou o Mantis, o Ponytail e o untangle só em leitura. Os quatro achados urgentes foram conferidos no código:

- `promptDeInferencia` (`app/src/domain/ze/prompt.ts:18`) interpola a entrada crua entre `<|im_start|>user` e `<|im_end|>`. O llama.cpp transforma esses marcadores em tokens especiais, então um visitante consegue abrir um turno `system` falso.
- `perguntaBloqueada` (`app/src/domain/ze/bloqueio.ts`) só olha a pergunta (`conversa-com-o-ze.ts:73`). A resposta e a fala ao vivo vão direto ao estado, e dele para a tela (`tela-pergunta.ts`) e a voz (`tela-pergunta.ts:90`).
- `limparNome` (`pontuacao.ts`) e `limpar_nome` (`pontuacao.py:51`) só conferem espaços e tamanho.
- `.gitignore:20` (`modelos/`) e `.gitignore:31` (`demo/`) não estão ancorados na raiz. `git check-ignore ml/src/desenha_ml/demo/novo.py` confirma que um arquivo novo nessa pasta seria ignorado.
- `argumentos_do_navegador` (`ml/src/desenha_ml/demo/navegador.py:44`) já usa `--app`, `--start-fullscreen` e um perfil próprio, mas não `--kiosk`. F11 tira a tela cheia.

## Goals / Non-Goals

**Goals:**
- A conversa livre com o Zé não aceita marcadores do modelo, e nada ofensivo do modelo aparece ou é lido em voz.
- O placar não guarda apelido ofensivo nem caracteres invisíveis.
- O código em `ml/src/desenha_ml/demo/` é sempre rastreado.
- A tela cheia do estande não se desfaz pelo teclado.

**Non-Goals:**
- Ampliar a lista de bloqueio, filtrar charadas e vereditos, retreinar o Zé ou desligar o DevTools por política (ver proposta).

## Decisions

### D1. Tirar `<|`, `|>`, `<think>` e `</think>` da pergunta, nas duas linguagens

A limpeza entra em `entradaPergunta` / `entrada_pergunta`, antes de normalizar os espaços e conferir o tamanho. Remover só as sequências de abertura e fechamento já desmonta qualquer token especial do Qwen3: `<|im_start|>` vira o texto comum `im_start`. Assim não é preciso manter a lista de tokens do modelo, que muda de uma versão para outra.

A regra vale também no Python porque `entrada_pergunta` é a mesma função do dataset, verificada pelo contrato `contratos/conversa.json`. Os casos novos entram no gerador desse contrato.

Alternativas descartadas:
- **Escapar os marcadores** (por exemplo `<\|`): o Zé leria barras estranhas, e o formato de treino não tem escape.
- **Apagar os tokens inteiros** (`<|im_start|>` some todo): exige lista fechada; um marcador fora da lista passaria.
- **Limpar só no TypeScript**: quebraria o contrato de paridade.

### D2. Uma função de bloqueio para qualquer texto; checagem da saída na aplicação

`perguntaBloqueada` vira `textoBloqueado(texto)`, a mesma regra com nome que serve para pergunta, resposta e apelido. As chamadas atuais trocam de nome; nada passa por um apelido antigo.

Em `ConversaComOZe`:
- O ouvinte da fala ao vivo só publica `falaAoVivo` enquanto `textoBloqueado(falaAoVivo)` for falso. Quando a fala fica bloqueada, publica `falaAoVivo: undefined` e ignora o resto do streaming.
- Na resposta final, se `textoBloqueado(texto)` for verdadeiro, a resposta vira `{ texto: reserva.respostaBloqueada(), origem: "reserva" }`.

A voz já lê `estado.resposta.texto` (`tela-pergunta.ts:90`), então passa a ler a resposta-modelo sem mudança na apresentação.

Alternativas descartadas:
- **Filtrar na tela**: a regra ficaria na apresentação e se repetiria entre texto e voz.
- **Cancelar o pedido ao llama-server no meio**: a porta `NarradorDoJogo` não tem cancelamento, e a fala termina em poucos segundos (300 tokens). Ignorar o resto é suficiente.

### D3. Apelido: invisíveis no domínio com contrato; lista de bloqueio na aplicação

- **Caracteres `Cf`:** saem dentro de `limparNome` / `limpar_nome`, antes de normalizar os espaços. É limpeza do nome e já tem contrato; casos novos em `contratos/regras.json`. Em TypeScript: `/\p{Cf}/gu`. Em Python: `unicodedata.category(c) == "Cf"`. Os casos do contrato usam U+200B, U+200D, U+202E e U+FEFF, que são `Cf` nas versões de Unicode das duas linguagens.
- **Lista de bloqueio:** checada em `Partida.comecar`, depois de `limparNome`, devolvendo o erro novo `nome_bloqueado`. A lista mora em `domain/ze/bloqueio.ts`, e `domain/ze` já importa `domain/rodada`. Chamar a lista de dentro de `domain/rodada` criaria um ciclo entre as duas pastas do domínio. Na aplicação o import é permitido, e o contrato Python não muda.
- **Tela do apelido:** mostra "Esse apelido não vale, sô! Escolha outro." para `nome_bloqueado`, no mesmo parágrafo de erro de `nome_invalido`.

Alternativa descartada: **mover a lista para `domain/rodada`**. Ela é do Zé (D4 da `bancada-do-ze`), e mudar a pasta só para o apelido inverteria quem é dono da regra.

### D4. `--kiosk` sim; DevTools por política não

`--kiosk` entra em `argumentos_do_navegador`. Chrome e Edge aceitam o flag junto com `--app` e com o perfil próprio, que já isola o placar do estande do navegador pessoal.

Desligar o DevTools exigiria a política `DeveloperToolsAvailability` no registro do Windows. Ela valeria para o Chrome pessoal do notebook (inclusive para o trabalho de desenvolvimento) e mudaria uma configuração do sistema fora do projeto. O risco que ela cobriria é mexer no placar ou fechar a janela com o estande sozinho, o que só acontece se ninguém estiver por perto. Por isso fica no checklist do estande: travar com Win+L ao sair.

### D5. `.gitignore` ancorado na raiz

`modelos/` vira `/modelos/` e `demo/` vira `/demo/`. As duas pastas geradas ficam na raiz do projeto (`scripts/preparar_demo.py` cria `demo/`; `modelos/` é onde ficam os pesos baixados). Antes de trocar, confiro com `git check-ignore` que nenhum outro `modelos/` ou `demo/` versionado depende da regra solta. Um teste em `ml/tests` roda `git check-ignore` para provar que `ml/src/desenha_ml/demo/` não é ignorada e que `demo/` e `modelos/` na raiz continuam ignoradas.

## Risks / Trade-offs

- **Visitante que digita `<|` de propósito numa pergunta inocente perde esses caracteres.** É raro e não muda o sentido da pergunta.
- **A lista curta deixa passar ofensas fora dela.** É uma escolha da `bancada-do-ze` (falso positivo troca uma resposta boa por uma educada); esta change não muda isso.
- **Fala ao vivo cortada no meio** quando aparece uma palavra bloqueada: o visitante vê o texto sumir e depois a resposta-modelo. É o efeito esperado.
- **Emojis com U+200D** (família, profissões) viram emojis separados no apelido. O apelido continua legível, e a regra de tamanho vale sobre o resultado.
- **`--kiosk` sem um jeito de sair pelo mouse:** a demo continua encerrando com Ctrl+C no terminal (requisito "Encerrar"), e Alt+F4 fecha a janela do jogo.

## Migration Plan

Nenhuma migração de dados. Apelidos ofensivos já gravados no placar continuam lá; o estande começa o evento com o placar zerado.
