## Context

Achados B1 e B2 da passada 2 do Mantis (`docs/revisao-de-codigo-2026-12-04/mantis-passada-2.md`).

## Decisions

**D1. Lista explícita dos tokens especiais do Qwen3.** Os tokens `<|…|>` já saem pelos pedaços `<|` e `|>`. Os restantes têm forma de tag: `<think>`, `</think>`, `<tool_call>`, `</tool_call>`, `<tool_response>` e `</tool_response>`. A lista continua igual nas duas linguagens e o contrato prova isso. Alternativa descartada: tokenizar no `llama-server` e recusar perguntas com token especial, porque exige uma ida ao servidor a mais e não funciona com o narrador de reserva.

**D2. O placar filtra na leitura com `apelidoAceito`.** A regra do apelido mora na aplicação (a lista fica em `domain/ze`), então o filtro também fica na aplicação, sobre o que o repositório devolve, e não no adaptador do `localStorage`. Nada é apagado do navegador.

**D3. Disfarces só na lista de bloqueio (B3).** `textoBloqueado` compara também uma segunda forma do texto: dígitos de leetspeak trocados por letras e as sequências de palavras de uma letra juntadas. `formaComparavel` não muda, porque a regra do vazamento da palavra secreta depende dela. Homóglifos de outros alfabetos ficam de fora: a lista é conservadora e o estande tem alguém olhando.

**D4. Invisíveis, `@` e homóglifos sim; separadores no meio da palavra não (decisão do usuário, 08/12).** O 2º ciclo do Mantis achou mais disfarces. Caracteres invisíveis (Cf), `@` e letras cirílicas/gregas parecidas são trocados antes da lista: não geram falso positivo. Separar pedaços de palavra ("po.rra") fica como risco aceito: juntar o texto sem separadores bloquearia frases como "comer da" (→ "comerda"). `*` também fica de fora: não tem letra óbvia.

**D5. 3º ciclo do Mantis.** F-1 a F-3 ampliam a leitura de disfarces (NFKC; 2→z, 6→g, 8→b, 9→g; $→s, !→i, |→i, +→t, #→h), sem mudar o risco aceito de D4. F-4: a lista confere `entrada.valor` (texto que o Zé recebe) além da pergunta crua. F-5 (download do Quick Draw sem SHA-256, no Colab) é só informativo: o operador baixa de uma fonte do Google por HTTPS e ninguém do público alcança esse caminho; fica registrado, sem correção.

**D6. 4º ciclo do Mantis.** Preenchedores invisíveis que não são Cf (U+115F, U+1160, U+2800, U+3164, U+FFA0), mais letras parecidas (ı, ɑ, ᴘ, օ) e dígitos decimais de outros alfabetos (lidos como ASCII) entram na normalização. Emoji ou keycap entre pedaços da palavra (2861e3b0) é separador: fica no risco aceito de D4.

**D7. Lista só lê o alfabeto latino (decisão do usuário, 08/12).** Os ciclos 2 a 4 do Mantis acharam, um por vez, mais caracteres Unicode que imitam letras; traduzir um por um nunca zera. Depois das trocas de homóglifos e dígitos, a lista ignora tudo que não for letra latina, marca de acento, dígito, pontuação ASCII ou espaço. O texto enviado ao Zé não muda. Isso também fecha o emoji entre pedaços da palavra (2861e3b0), que saía de D4; separar com pontuação ASCII ou espaço continua como risco aceito.

**D8. Letra latina exótica bloqueia (5º ciclo, 370bd6d2).** Versaletes e letras fonéticas (ᴜ, ᴏ…) são do alfabeto latino e passavam por D7; mapear uma a uma repetiria o problema. Regra geral, dentro da decisão do usuário de aceitar "letras latinas com acento": letra latina cujo NFD sem acento não é `a`-`z` torna o texto bloqueado (resposta educada). Nomes como "Müller" e "Ñandu" continuam aceitos; "Søren" ou "Straße" seriam bloqueados, o que é aceitável num estande no Brasil.

**D9. Palavra com alfabetos misturados bloqueia (6º ciclo, 4c0e8af7).** O 6º ciclo achou mais letras gregas e cirílicas sem troca, que D7 apagava e assim quebravam a palavra. Em vez de mais um mapa, a regra dos navegadores contra endereço falsificado: depois das trocas, palavra com letra latina e letra de outro alfabeto torna o texto bloqueado. Palavra inteira de outro alfabeto continua aceita.

**D10. Derivados dos termos curtos (8º ciclo, 9b34677b; decisão do usuário: nenhum risco aceito).** Termo curto bloqueia também quando seguido de sufixo de grau ou derivação (-inho/-inha, -zinho/-zinha, -ão, -ona, -agem, -ice, plural), trocando a vogal final quando há ("viado" → "viad" + "inho"). A lista fechada de sufixos mantém "cuscuz" e "viaduto" aceitos. Raízes novas: "bocet", "xoxot", "fud".

**D11. Fala da partida filtrada (8º ciclo, dcf346ee).** Charada e narração do veredito passam por `textoBloqueado`; bloqueada, vira reserva, como no chat. A fala ao vivo da partida usa a mesma trava do chat: bloqueou, some até a próxima fala.

**D12. Separadores e asterisco (9º ciclo; decisão do usuário: nenhum risco aceito; revoga a parte de D4 sobre separadores e `*`).** Pontuação ASCII entre letras some numa leitura extra ("po.rra" → "porra"). Espaço é mais arriscado ("o tarifa" começaria com "otari"), então duas palavras vizinhas só bloqueiam quando juntas formam um palavrão inteiro de uma lista fechada ("po rra" → "porra"), nunca por raiz. `*` gera uma leitura por vogal.

**D13. "puta" e letras estrangeiras (9º ciclo).** A raiz "put" sai e "puta"/"puto" entram como termos com os sufixos de D10 ("putinha", "putaria" e "puteiro" à parte). O sufixo "s" só vale sobre o termo inteiro, para "puts" seguir aceito. ø, ß, æ e œ são lidos como o, ss, ae e oe antes da regra de D8: "Søren" passa, "pørra" bloqueia.

**D14. SHA-256 das redes no build (9º ciclo, decisão do usuário).** `copiar_modelos.sh` grava o SHA-256 de `cnn.onnx` e `lstm.onnx` em `app/src/infrastructure/onnx/sha256-das-redes.json`, que entra no bundle. O navegador baixa os bytes, confere com `crypto.subtle` e abre a sessão a partir dos bytes já conferidos. Retreinou: o script atualiza o arquivo.

**D15. Demo confere o que instala (9º ciclo, decisão do usuário).** O zip do llama.cpp é recusado inteiro se algum membro sai da pasta. O notebook 3 grava `<gguf>.sha256`; o `preparar_demo.py` recusa o GGUF sem ele ou com SHA diferente.

**D16. Manifesto do Quick Draw (9º ciclo, decisão do usuário).** O arquivo da categoria tem centenas de MB e lemos só o começo, então o SHA vale para as linhas lidas e a quantidade pedida. O manifesto fica em `ml/src/desenha_ml/dados/manifesto_quickdraw.json` e é gerado uma vez com rede (`scripts/gerar_manifesto_quickdraw.py`).

**D17. Pedaços separados com dicionário curto (10º ciclo).** Juntar palavras vizinhas pegou "cor no" (→ "corno") e não pegou quatro pedaços. A junção vai de 2 pedaços até o tamanho do maior palavrão (cada pedaço tem ao menos uma letra; o teto fixo de 6 caiu no 12º ciclo), mas é ignorada quando todos os pedaços são palavras comuns do português (lista curta). Limite honesto: um palavrão escrito só com palavras comuns ("cor no") passa, porque é indistinguível da frase inocente. Palavras inocentes que começam com raiz da lista ("porrete", "cacetete", "babaçu") ficam numa lista de exceções. O "μ" de micro antes de unidade é lido como "u", em vez de contar como alfabeto misturado.

**D18. Plurais, emoji e exceções (11º ciclo).** Todo sufixo de D10 aceita plural, e entram "-udo/-uda". "fodeu", "fudeu", "fode" e "foder" entram nos palavrões inteiros da junção de pedaços. Símbolo que não é letra (emoji) entre duas letras vira `*`, que já é lido como cada vogal ou como nada. "Corno inglês" sai antes da lista e "fudge" entra nas exceções. Opinião franca registrada: cada ciclo acha mais variações; a lista nunca será completa, e a garantia real no estande é a pessoa que acompanha o jogo.

**D19. 13º ciclo: nenhum resíduo aceito (decisão do usuário, 09/12).** O usuário recusou aceitar como risco os restos do filtro e do lançador: "aceite nada, corrija tudo até zerar". Por isso, em vez de mapear forma por forma, valem estas regras gerais:
- letras de bloco e bandeiras lidas como letras;
- grupo de até seis símbolos dentro da palavra lido como uma letra qualquer, ao lado da leitura antiga;
- letra não latina entre letras latinas lida como curinga;
- nomes de letras e grafias de som;
- variantes de vocabulário na lista.

"Zerar" quer dizer: a bateria acumulada dos atacantes do Mantis (ciclos 1 a 13) não deixa passar nenhum texto, e um atacante independente novo não acha furo. Opinião franca registrada: uma lista nunca é completa, e um ciclo futuro pode achar outra grafia. "céu" com acento continua aceito; "cêu" e "sêu" bloqueiam.

**D20. Dono da porta (13º ciclo, decisão do usuário).** `/props` com o GGUF certo não basta, porque um processo local pode imitar a resposta. O lançador confere também o PID dono da porta na tabela TCP do Windows (`GetExtendedTcpTable` via `ctypes`), que tem de ser o PID do `llama-server` que ele iniciou. O navegador fica num `finally` que o encerra.

**D21. Fala ao vivo aos saltos (13º ciclo).** A lista roda a cada 8 caracteres novos, dobrando até 100, e a tela só mostra o texto já conferido. A conferência completa no fim continua igual.

**D22. Apelido e pergunta fechados (13º ciclo, decisão do usuário, 10/12).** A bateria dos atacantes mostrou que a lista de bloqueio não zera: depois das correções, ainda passavam milhares de variantes (letra estrangeira com pontuação, sílabas, nomes de letras). O usuário escolheu tirar o texto livre:
- o apelido é escolhido entre combinações de duas listas fechadas;
- o placar mostra só apelidos dessas listas;
- o Pergunte ao Zé oferece perguntas prontas em botões.

Assim o visitante não digita nada que apareça na tela ou na voz. A lista de bloqueio continua, agora como defesa da fala do modelo. As tarefas 3.23, 3.27, 3.28 e 3.29 eram sobre o texto digitado e ficam substituídas por esta decisão. A 3.27 chegou a ser juntada, mas deixava a lista cerca de 10 vezes mais lenta (1.200 caracteres em 1,1 s). Esse custo pesa na fala ao vivo e não protege nada, porque o modelo não escreve com símbolos ou bandeiras. O merge foi desfeito antes do envio, com o OK do usuário. O branch `mantis13-filtro` fica no GitHub como referência. A busca do placar continua sendo texto livre, mas só filtra a lista e não é gravada nem falada; ao sair do placar, ela volta vazia.

**D23. 14º ciclo do Mantis (10/12).** A revisão deixou 4 achados válidos e 18 falsos positivos de segurança. Pelo pedido do usuário ("corrija mesmo que não seja grave"), entram também os falsos positivos com conserto barato e sem efeito colateral:
- `vaza()` com a palavra soletrada;
- a charada de reserva conferida e a charada de "cavalo" que faltava;
- o PID dono da porta no `conferir_demo`;
- `?ze=` só local;
- `Partida.comecar` só com apelido da lista;
- o pedido ao Zé cancelado ao sair;
- o placar tolerante a uma partida inválida.

Ficam de fora, com o motivo registrado:
- Os cinco disfarces da lista (23472ae7, 5dee570f, 95957555, e140d00c, e1433eb3): perderam o caminho do visitante com a D22, e o modelo não produz esses disfarces.
- O SHA dos assets da mão e dos JSON (dd88a555): quem grava na pasta do jogo troca também o JS, que nenhum SHA confere (D14).
- Ctrl+Shift+Z (76245630): é um requisito do placar, com confirmação.
- O custo da trava ao vivo (a6fdd4e5): é limitado pelo `n_predict` de 300 tokens e fica espalhado pela transmissão (D21).

Para a busca do placar foi escolhido o aviso fixo, sem eco, porque segue o princípio da D22. As políticas do Chrome e do Edge ficam num script separado, que o operador roda, porque gravam no registro do Windows. O lançador não muda configuração do sistema sozinho.

**D24. Re-ataque do 14º ciclo (10/12).** O estágio 11 conseguiu contornar 5 correções. Cada contorno vira correção nova:

- **Busca do placar (d48d4e70):** o próprio campo continuava mostrando o texto digitado. A busca vira escolha entre os apelidos do placar e deixa de existir campo de texto, pelo mesmo princípio da D22. Isto substitui o requisito "Pesquisa por apelido" (`placar-com-busca`, change duracao-modo-e-rankings).
- **Navegador (8daad04f):** um navegador que encerrava depois da conferência de 2 s deixava a demo sem quiosque. Agora o lançador supervisiona também o navegador, e se ele encerra, a demo inteira termina.
- **Dono da porta (58459efb):** a conferência aceitava qualquer `llama-server.exe`. Agora compara o caminho inteiro com o da pasta da demo.
- **Palavra soletrada (2d632162):** "a v a c a", "v a ca", "va c a" e "vá c a" escapavam. A regra passa a tirar os acentos e juntar a sequência de palavras de até duas letras, procurando a palavra secreta dentro dela. O falso positivo exigiria a palavra secreta formada por palavras de uma ou duas letras seguidas, o que não acontece com as 30 categorias. Um teste confere todas as charadas de reserva.
- **Políticas do navegador (0cebfcf8):** dependiam de o operador lembrar de rodar o script. Agora o lançador recusa abrir o quiosque sem elas. O lançador continua sem gravar no registro sozinho (D23).
- **Resíduos menores:**
  - o detector da mão também esquece a falha quando lança erro, e a carga ganha tempo limite;
  - `?ze=` passa a exigir porta entre 1 e 65535.

**Fica como está:** o JSON do placar inteiro corrompido continua virando placar vazio. É regra da spec (`placar-local`), só se chega a ela escrevendo no `localStorage`, e a gravação por item (a58a62f2) já protege o caso comum.

**D25. Rodada 3 do re-ataque do 14º ciclo (10/12).**

O que foi corrigido:
- **Navegador fora do grupo de processos (8daad04f):** se o Windows recusar pôr o navegador no grupo, ele continuava vivo. Agora é encerrado antes do erro.
- **Palavra secreta (2d632162):** ainda escapavam "v aca" (pedaço curto mais palavra longa), letras de largura total e letras cirílicas. A normalização passa a usar NFKC, a trocar letras cirílicas e gregas de mesmo desenho pelas latinas e a juntar também a palavra vizinha de cada lado da sequência de pedaços curtos. O texto vem do modelo, não do visitante; mesmo assim entra, pelo D19.
- **Câmera sem prazo:** a abertura da câmera não tinha tempo limite e agora tem.

O que não era contorno:
- **Busca do placar (d48d4e70):** o reprodutor montou a tela do placar sem a composição do `main.ts`. No jogo, `lerPlacar` passa por `partidasExibiveis`, que só deixa apelidos da lista. O "PÓRRA" antigo do `localStorage` não chega à tela, e um teste da composição garante isso.
- **Caminho 8.3 do `llama-server` (58459efb):** é falso negativo e falha fechada; a porta aparece como ocupada por outro programa.

**D26. Rodada 4 do re-ataque do 14º ciclo (10/12).** Sobraram dois contornos da palavra secreta: a izhitsa "ѵ" faltava na tabela de letras parecidas, e "gir afa" e "cav alo" eram pedaços longos. Remendar a tabela não acaba, porque o Unicode tem centenas de letras parecidas. Por isso a regra passa a ser estrutural:
- **Letra fora do alfabeto latino:** a charada é rejeitada. O Zé escreve em português, então uma letra cirílica ou grega já é sinal de disfarce. A tabela da D25 continua só para o caso comum.
- **Palavras seguidas:** a charada vaza se a junção de duas ou mais palavras seguidas for igual à palavra secreta. A igualdade exata, e não "contém", evita o falso positivo de palavras que só encostam ("nova casa" não vira "vaca").

Charada rejeitada cai na de reserva, e as charadas de reserva são medidas de novo.

A câmera também ganha o mesmo tempo limite para o início do vídeo, porque o `video.play()` podia ficar pendente para sempre.

**D27. Alfabeto fechado da charada (rodada 5 do re-ataque do 14º ciclo, 10/12).**

A D26 ainda deixava passar três tipos de disfarce:
- letras latinas raras que o NFKC não decompõe ("gırafa", "vaȼa");
- símbolos ("∨aca");
- dígitos no lugar de letras ("v4c4").

Toda lista de disfarces fica incompleta, então a regra passa a ser uma lista de caracteres permitidos, e não de caracteres proibidos. A charada só pode ter:
- as letras do português, com acentos e ç, em minúscula e maiúscula;
- espaço;
- uma pontuação fixa, incluindo as aspas, travessões e reticências tipográficos;
- dígitos separados de letras;
- a barra "/" só entre duas letras, como em "e/ou", ou entre dois espaços, como separador de verso ("Tece rede sem tear / Caçadora de padrão"). As charadas da aranha e o formato que o modelo aprendeu usam o separador de verso; a barra encostada em letra de um lado só ("/aca") continua rejeitada;
- o texto passa por NFC antes da conferência, para letra acentuada decomposta contar como letra do português.

Qualquer outro caractere rejeita a charada, que cai na de reserva.

Com o alfabeto finito, a palavra secreta só pode aparecer de três formas, e cada uma já tem regra própria:
- **por inteiro:** a regra original;
- **soletrada:** as letras soltas e os pedaços curtos (D24 e D25);
- **partida em palavras seguidas:** a junção exata (D26).

O que sobra é dizer a palavra com outras palavras, e isso é a própria charada. Fica fora do filtro, que é o propósito do jogo.

As 166 charadas de reserva usam só letras do português e `! ' , - . / : ?` (medido em 10/12), então cabem no alfabeto. Com a D27, a tabela de letras parecidas da D25 fica redundante para letras fora do alfabeto, mas continua no código para o caso comum.

**D28. Vocabulário do dicionário na charada (rodada 6 do re-ataque do 14º ciclo, 10/12).**

O problema: dentro do alfabeto fechado, a rodada 6 ainda escreveu a palavra secreta de outros jeitos:
- com erro ("vaaca");
- ao contrário ("acav");
- com lacuna ("v(ca");
- em leet separado ("v 4 c 4");
- colada a outra palavra ("riavaca").

Isso é ortografia, e nenhuma regra de caracteres fecha. O usuário escolheu o dicionário (10/12): o Zé continua criando a charada ao vivo, mas toda palavra dela tem de existir no português.

**O dicionário**
- É o VERO pt_BR do BrOffice, LGPL 2.1, com 307 mil raízes. A cópia é a que vem com o Acrobat nesta máquina. O arquivo de hifenização da Adobe, que é proprietário, não é usado.
- A versão expandida teria 8,1 milhões de formas (119 MB). Por isso o jogo leva as raízes e as regras de afixo, convertidas para UTF-8 (cerca de 5,5 MB), e consulta cada palavra ao contrário, como o Hunspell faz:
  - a palavra inteira;
  - um sufixo;
  - dois sufixos (classes de continuação);
  - um prefixo;
  - prefixo mais sufixo, quando os dois aceitam combinação.
- Acentos e maiúsculas são ignorados, porque o dataset tem muitas palavras sem acento ("nao", "peao") e o modelo aprendeu assim.
- Palavras regionais ficam numa lista nossa, curada a partir do dataset ("bão", "zóio", "corguinho").

**Comportamento**
- Charada com palavra fora do dicionário cai na de reserva. Isso inclui os erros de digitação do próprio dataset.
- Uma palavra cuja raiz é a palavra secreta também vaza ("vacas").
- Se o dicionário não carregar, a regra falha fechada: toda charada ao vivo vai para a reserva.

**Paridade**
- O Python tem a consulta de referência, e um contrato confere a mesma resposta no TypeScript.
- A primeira medição, sem a consulta completa e sem ignorar acentos, rejeitou 117 de 307 charadas legítimas. Por isso a taxa é medida de novo com a consulta completa.

**Pendência de licença:** a LGPL 2.1 pede o texto integral junto. A cópia local disponível é a LGPL 3, e baixar a 2.1 depende de autorização do usuário. Até lá, ficam o aviso de licença e os créditos.

**Detalhes da implementação (3.59 e 3.60)**
- Palavras de uma letra aceitas: a, e, o, é, à, ô. As formas "á" e "ó" ficam de fora.
- A elisão aceita qualquer letra antes do apóstrofo, reto ou tipográfico ("d'água").
- "mais", "frizinho" e "motorada" entram na lista regional. "cochoada" fica fora porque não tem grafia certa clara.
- A charada ao vivo espera o dicionário por até 5 s (`TEMPO_LIMITE_DO_DICIONARIO_MS`). Se ele não carregar, nem pede ao Zé e vai direto para a reserva.
- A reserva sem dicionário segue com a regra antiga: o texto é nosso e já foi conferido. Com o dicionário, ela recusa as 3 charadas com palavra fora dele ("cochoada", "descapis", "Segita"), e toda categoria continua com charada limpa.
- Medição final sobre as 307 charadas: 10 rejeitadas (3,3%). São 7 do dataset e 3 da reserva, todas por palavra fora do dicionário. A regra da raiz não rejeitou nenhuma charada legítima.
- `ml/src/desenha_ml/dicionario.py` tem 306 linhas, acima das 300 que pedem aviso e abaixo do limite de 500.

### D29 — Máscara, inversão, composto, diminutivo e sinônimos (rodada 7 do re-ataque, 2d632162)

**Contexto:** a rodada 7 achou 339 contornos que passam com o dicionário. Em todos eles, a palavra da charada existe no VERO, mas mesmo assim entrega a resposta:
- letra trocada por pontuação ("va!a", "cava/o", "(aca"), que o separador de palavras parte em palavras reais;
- palavra invertida ("los" para sol);
- composto com a secreta no fim ("minivaca", "girassol");
- diminutivo que o VERO não liga à raiz ("luinha");
- sinônimo ou tradução que está no VERO ("cão", "luna", "ananás", "serpente").

**Decisão:** cinco regras novas, em Python e TypeScript, com contrato:
1. Máscara: uma palavra, ou palavras seguidas juntadas sem espaço, do tamanho da secreta, com pontuação no lugar de letras e o resto das letras igual. Precisa ter mais letras do que pontuação. A pontuação de fim de frase (. , ! ? ; : …) só conta como máscara quando a palavra não tem acento: "sô?" é dialeto, e "so!" é máscara.
2. Inversão: uma palavra, ou palavras seguidas juntadas, de trás para frente igual à secreta.
3. Composto: uma palavra que termina com a secreta inteira, de três letras ou mais.
4. Diminutivo e aumentativo: a secreta, ou o tronco dela sem a vogal final, mais um sufixo de uma lista fechada.
5. Sinônimos e traduções: lista fechada por categoria, com o que dá a resposta e está ou pode estar no VERO. Vale por forma igual, por mesma raiz no dicionário e por diminutivo. A fonte é o Python, e um contrato confere a mesma lista no TypeScript.

**O que não entra:**
- Palavra só parecida ("vaga", "calvo", "lula", "sou"): não mostra a resposta.
- Palavra da mesma área que não é o objeto ("caminhão" e "caminhoneiro" para caminhonete, "violino" e "guitarra" para violão, "nevoeiro" para nuvem, "oculista" para óculos, "chapada", "fogueteiro"): a charada pode usar essas palavras como pista.
- "paiol" e "tulha" não entram nos sinônimos de celeiro. São tipos de depósito que as charadas legítimas usam ("lá em cima do paiol"), e o protótipo mostrou que só elas dariam falso positivo.
- "mariposa" também fica de fora: em português é outro inseto.

**Medição do protótipo** (scratchpad, `prototipo_d29.py`): nas 307 charadas legítimas, máscara 0 (com a regra do acento), inversão 0, composto 0, diminutivo 0 e sinônimos 0 (sem "paiol"). Dos 339 contornos da r7, sobram só os parônimos acima, o controle legítimo e "so" com pontuação final, que a regra do acento fecha.

**Implementação (3.61):**
- As regras ficam em `vazamento_por_disfarce.py` e `vazamento-por-disfarce.ts`, e os sinônimos em `sinonimos_da_categoria.py`/`.ts`. A normalização foi extraída para `vazamento_normalizacao.py`/`.ts`, para não haver import circular.
- Os casos das cinco regras entraram no contrato `contratos/vazamento_do_dicionario.json`, e a lista de sinônimos tem o contrato próprio `contratos/sinonimos_da_categoria.json`.
- A máscara é lida duas vezes: com a pontuação final como máscara ("so!") e sem ela. Assim, uma vírgula colada não esconde a máscara do meio ("cava/o,").
- O teste de desempenho do dicionário roda à parte (`test:desempenho`). Sob os workers da suíte inteira, ele media 2,2 s, que é tempo de disputa por CPU; sozinho, mede 0,8 s.
- Medição: 10 de 307 charadas legítimas rejeitadas, as mesmas de antes, todas por palavra fora do dicionário. As regras novas não rejeitaram nenhuma.

### D30 — Texto corrido, hífen inteiro, máscara com corrida e sinônimos novos (rodada 8, 2d632162)

**Contexto:** a rodada 8 (`workspace/verify_r8_ataques_d29.txt`) achou 186 charadas que entregam a resposta e passam pela D29:
- máscara cercada por aspas, parênteses ou travessão ("(c-valo)");
- pontuação solta entre espaços ("va ! a!");
- reticências no lugar de letra ("va…a"): o NFKC vira três pontos;
- secreta invertida soletrada com hífen ("l-o-s");
- sinônimo mascarado ("pe?ro", "fel/no");
- plural de composto ("minicasas");
- pontuação final dupla ("so!?");
- sinônimos fora da lista ("cusco", "rocim", "naja").

As regras de máscara anteriores tratavam sintomas. A D30 fecha a causa: pontuação onde o texto corrido não tem.

**Decisão:**
1. Forma de texto corrido:
   - fim de frase, vírgula e fecha aspas vêm colados depois de letra e antes de espaço ou do fim;
   - abre aspas e parêntese vêm depois de espaço e antes de letra;
   - pontuação solta entre espaços só pode ser traço ou a barra de verso;
   - barra entre letras só em "e/ou". Isso aperta a D27, que aceitava barra entre quaisquer letras.
2. Hífen: com o dicionário, a palavra com hífen tem de existir inteira (o VERO tem 51.888 compostos com hífen) ou ser verbo mais pronome oblíquo, com partes de duas letras ou mais. Sem o dicionário, cada parte precisa de duas letras ou mais.
3. Máscara:
   - uma corrida de pontuação conta como uma posição;
   - o texto passa pelo NFKC antes, então "…" e "..." dão no mesmo;
   - a máscara vale também para os sinônimos de três letras ou mais;
   - continua a regra do acento da D29: "sô?" não é máscara.
4. Composto flexionado e inversão de derivado: tira-se uma terminação de plural ou de diminutivo antes de conferir composto ("minicasas") e inversão ("losinho").
5. Lista:
   - sinônimos regionais e tipos que nomeiam o próprio objeto:
     - cachorro: cusco, guaipeca, rafeiro, caniche, pinscher, dogue, poodle;
     - cavalo: rocim, matungo, pônei, potranca, rocinante;
     - cobra: ofídio, naja, sucuri, cascavel, jiboia, jararaca, anaconda;
     - sol: astro-rei;
     - casa: morada, domicílio;
     - bicicleta: velocípede;
     - vaca: novilha;
     - porco: marrano, varrão, leitoa, marrã, cachaço;
     - lua: selene;
     - aranha: tarântula, caranguejeira, viúva-negra;
     - passarinho: pardal, canário, sabiá, beija-flor, bem-te-vi, tico-tico, curió;
     - chapéu: cartola, sombreiro;
     - nuvem: cúmulo, cirro, nimbo;
     - árvore: bonsai;
     - borboleta: lepidóptero;
     - celeiro: espigueiro;
     - avião: aeródino;
     - óculos: pince-nez;
   - sufixos -eco e -ucho e as flexões deles.

**O que não entra:** palavras de objeto diferente da mesma área não entregam o desenho e continuam permitidas:
- boné, boina e quepe (chapéu);
- binóculo, monóculo e lentes (óculos);
- cabana (casa);
- pira (fogueira);
- botão (flor);
- "musa" (banana, nome do gênero botânico);
- "avio" (verbo aviar);
- "mimoso" (gato).

Esta lista vale também para os próximos re-ataques.

**Protótipo** (`workspace/prototipo_d30.py`): nas 307 charadas legítimas, nenhuma rejeição nova em nenhuma das regras. Dos 394 casos que passavam na rodada 8, sobram só os da lista acima, o controle legítimo e os 26 que o atacante já classificou como "não entrega".

**Implementação (3.62):**
- O texto corrido e o hífen ficam em `vazamento_por_texto_corrido.py`/`.ts`.
- Abre aspas e parêntese vale também depois de travessão.
- Sem o dicionário, "mu-ca" e "cor-el" vazam pela máscara dos sinônimos ("mucca", "corcel").
- "beija-flor" vaza para passarinho porque está na lista de sinônimos. A regra do hífen sozinha aceita a palavra.
- Revisão: a raiz do sinônimo no dicionário ligava verbos comuns ao sinônimo: "sabe" e sabiá, "fala" e falò, "mora" e morada, "pescar" e pescado, "revelar" e vélo. Por isso, só vale a raiz que é o próprio sinônimo.
- Saem da lista "sabiá", "falò" e "vélo", que sem acento são formas de verbo ("sabia", "falo", "velo").
- As 307 legítimas seguem com 10 rejeitadas, todas por palavra fora do dicionário. Toda categoria da reserva tem charada limpa.

### D31 — Banco de charadas gerado pelo Zé e revisado (decisão do usuário em 11/12/2026)

**Contexto:** cada rodada de re-ataque do 2d632162 achou uma classe nova de texto que entrega a resposta: r7 339, r8 186, r9 660. Os tipos do objeto (toda flor, toda raça de cachorro, todo peixe) não têm fim. Filtrar o texto que o modelo gera ao vivo não chega a zero.

**Decisão:** a charada da rodada passa a sair de um banco que o próprio Zé gera antes do evento e que é revisado.
- A charada continua sendo criada pelo SLM, mas nenhum texto não revisado do modelo vira charada na tela, então o achado fecha por construção.
- O Zé continua ao vivo no julgamento, na narração e no Pergunte ao Zé.

**Geração** (`scripts/gerar_banco_de_charadas.py`, casca; regras puras em `desenha_ml/banco_de_charadas.py`):
- Usa o `llama-server` com o GGUF Q8_0 do Zé e o mesmo prompt de inferência do jogo (`entrada_charada` e `prompt_de_inferencia`).
- Pede 8 candidatas por categoria e nível (30 × 3 × 8 = 720), com temperatura 0,6 e semente diferente em cada uma. A temperatura do jogo, 0,3, repete demais para um banco.
- Descarta automaticamente as candidatas fora do formato, as repetidas e as que vazam (`vaza` com o dicionário).
- Grava as candidatas, com o pensamento do Zé, em `notebooks/resultados/banco_de_charadas/candidatas.json`.

**Revisão:**
- Cada candidata recebe `"aprovada"` ou `"recusada: <motivo>"`.
- Critérios de recusa:
  - entrega a resposta;
  - descreve outro objeto;
  - frase confusa ou com erro de português que atrapalha;
  - repete outra charada já aprovada.
- Primeira passada pelo Claude, lendo cada candidata, e conferência final pelo usuário quando ele puder.
- A revisão fica num arquivo `revisoes.json` (`"categoria|nível|semente": "aprovada" | "recusada: motivo"`).
  - O subcomando `revisar` grava cada revisão na candidata correspondente.
  - Uma chave que não existe, ou uma revisão fora do formato, faz o subcomando recusar tudo.
- A aprovação na primeira passada ficou em torno de 15%. Com isso, muitas células ficam sem nenhuma aprovada.
  - O subcomando `completar` pede candidatas novas só para as células sem aprovada e sem candidata esperando revisão.
  - As sementes novas começam depois da maior já usada no arquivo.
  - O ciclo gerar, revisar e completar repete até cobrir 30 × 3.
- **Resultado das quatro rodadas (14/12):** 1.091 candidatas, 120 aprovadas e 88 das 90 células cobertas.
  - Banana no nível fácil e xícara de café no médio não tiveram nenhuma aprovada.
  - Baixar o critério poria na tela uma charada pior que a da reserva, que é revisada.
  - Por isso o `publicar` lista as células sem aprovada em `na_reserva`, com a forma `[[categoria, nível], ...]`, e a rodada dessas células usa a reserva.
  - O teste do build exige que as células vazias sejam exatamente as da lista e que cada uma tenha charada na reserva.
- O banco publicado (`app/public/modelos/charadas_do_ze.json`) é montado por script e leva só as aprovadas, até 5 por categoria e nível. Ele registra o modelo (`destilado`) e a data.

**No jogo:**
- Uma porta nova (`BancoDeCharadas`) com um adaptador de arquivo.
- `obterCharada` sorteia do banco e confere de novo a charada com `vaza` (com o dicionário) e com a lista de bloqueio, como defesa em profundidade.
- Se faltar charada, se a conferência falhar ou se o dicionário não carregar, vale a reserva.
- A etapa de charada não chama mais o narrador. A charada aparece logo, sem o "Pensando…".
- O teste de distribuição confere o banco inteiro no build: vazamento, bloqueio e cobertura de 30 categorias × 3 níveis.

**Fica:** as regras D27 a D30 continuam valendo como conferência do banco, da reserva e da defesa em profundidade.

**Pendências da r9 que ficam no `vaza`:** "anana" para abacaxi e "plane" para avião entram como formas exatas na lista de sinônimos. Com o banco revisado, esses casos já não chegam à tela.

### D32 — Teclas de saída presas no Windows (14º ciclo, estágio 15, 14/12/2026)

- O advise deixou um resíduo real do 0cebfcf8: Alt+F4, Win, Alt+Tab e Ctrl+W/N/T/P saem do quiosque, e a página não consegue bloqueá-los. O usuário pediu para não aceitar resíduo e corrigir.
- **Decisão:** enquanto o quiosque está aberto, o lançador instala um gancho de teclado de baixo nível do Windows (`SetWindowsHookExW` com `WH_KEYBOARD_LL`, por `ctypes`) e engole:
  - a tecla Win;
  - qualquer tecla com Alt;
  - qualquer tecla com Ctrl, menos Ctrl+Shift+Z (zerar o placar);
  - F1 a F12, menos F2 (painel técnico).
- O visitante não digita nada desde a D22, então nada que o jogo usa fica preso: setas, Enter, Esc, F2 e Ctrl+Shift+Z passam.
- A regra é uma função pura em `desenha_ml.demo.teclas_do_quiosque`, testada com TDD. O gancho é a casca, em `scripts/`, e é testado com uma API do Windows falsa.
- A trava sai quando a demo encerra, por qualquer caminho.
- Alt e Win morrem no gancho, então o Windows nunca as vê seguradas, e a trava lembra sozinha que estão presas.
  - Uma subida perdida, como no Ctrl+Alt+Del, em que a tela segura do Windows fica com a subida, prenderia as setas e o Enter.
  - Por isso a lembrança vale só 1,5 s depois da última descida. Uma tecla segurada se repete sozinha mais rápido que isso, então Alt+F4 com a Alt segurada continua preso.
- Ctrl+Alt+Del não pode ser preso por programa. Fica como saída do operador: Gerenciador de Tarefas, e depois encerrar o lançador.
- **Alternativa descartada:** o Acesso Atribuído do Windows (quiosque do sistema) muda a configuração da conta e exige preparo do notebook. O lançador não muda o sistema sozinho (D23).
