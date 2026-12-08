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
