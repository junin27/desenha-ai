## 1. B1: tokens especiais do Qwen3 na pergunta

- [x] 1.1 Teste e correção em Python (`entrada_pergunta`)
- [x] 1.2 Casos no contrato `contratos/conversa.json`
- [x] 1.3 Teste e correção em TypeScript (`entradaPergunta`)

## 2. B2: placar sem apelido bloqueado gravado

- [x] 2.1 Teste e correção: o placar não mostra partida com apelido que não passa pela regra do apelido

## 3. B3 (ciclo completo do Mantis, achado 358ca0bd): disfarces na lista de bloqueio

- [x] 3.1 Teste e correção: letras separadas e dígitos no lugar de letras são bloqueados

- [x] 3.2 Teste e correção: caracteres invisíveis, `@` e letras cirílicas/gregas parecidas (2º ciclo do Mantis: 878ec9b3, 7111ba09 e parte de 358ca0bd)

- [x] 3.3 Teste e correção: NFKC, dígitos 2/6/8/9 e símbolos `$ ! | + #` (3º ciclo: F-1, F-2, F-3)
- [x] 3.4 Teste e correção: pergunta conferida depois da limpeza (3º ciclo: F-4)

- [x] 3.5 Teste e correção: preenchedores invisíveis fora de Cf, letras latinas parecidas e dígitos de outros alfabetos (4º ciclo: 2a15c7fb, 7ba69574, 0cb50d50)

- [x] 3.6 Teste e correção: a lista só lê alfabeto latino, dígitos, pontuação ASCII e espaço (decisão do usuário, D7)

- [x] 3.7 Teste e correção: letra latina fora do português bloqueia o texto (5º ciclo: 370bd6d2, D8)

- [x] 3.8 Teste e correção: palavra com alfabetos misturados bloqueia o texto (6º ciclo: 4c0e8af7, D9)

- [x] 3.9 Teste e correção: apelido só de preenchedores invisíveis é recusado (7º ciclo: 60e3194f)

- [x] 3.10 Teste e correção: derivados e grafias comuns dos palavrões (8º ciclo: 9b34677b, D10)

- [x] 3.11 Teste e correção: charada, narração e fala ao vivo da partida passam pela lista (8º ciclo: dcf346ee, D11)

- [x] 3.12 Teste e correção: pontuação e espaço dentro da palavra, e asterisco como vogal (9º ciclo: cc0584d0, 57d744ab, D12)

- [x] 3.13 Teste e correção: "puta" sem a raiz "put" e letras ø ß æ œ lidas (9º ciclo: a8328999, a7e04453, D13)

- [x] 3.14 Teste e correção: SHA-256 das redes conferido no navegador (9º ciclo: 1e5147ca, D14)

- [x] 3.15 Teste e correção: zip do llama.cpp com caminho validado e GGUF com `.sha256` (9º ciclo: b8c82dff, D15)

- [x] 3.16 Teste e correção: manifesto SHA-256 dos desenhos do Quick Draw (9º ciclo: 4baa90cf, D16)

- [x] 3.17 Teste e correção: fontes dos notebooks compilam (10º ciclo: 01474f8c)

- [x] 3.18 Teste e correção: .sha256 vazio é erro (10º ciclo: 1d55ee5b)

- [x] 3.19 Teste e correção: pedaços separados sem falso positivo, inocentes com raiz e micro (10º ciclo: 03cdefe5, 629d2b79, 76f70fe3, 7b96098a, D17)

- [x] 3.20 Teste e correção: plurais, fodeu em pedaços, emoji como letra, corno inglês e fudge (11º ciclo: 3d74ad31, c9117a66, fc23b4e8, 0f68ab06, 3336705e, D18)

- [x] 3.21 Teste e correção: junção vai até o tamanho do maior palavrão (12º ciclo: d9ceb9a0)

- [x] 3.22 Teste e correção: conversa com o Zé fecha e não passa ao próximo visitante (13º ciclo: 0bba419b; também fedb7ec0)

- [x] 3.23 ~~Teste e correção: apelido sem marca, controle ou caractere de substituição~~ (13º ciclo: 54fcd906; substituída por D22: o apelido vem da lista)

- [x] 3.24 Teste e correção: câmera não fica ligada ao alternar o modo (13º ciclo: a9042073)

- [x] 3.25 Teste e correção: fala ao vivo conferida aos saltos (13º ciclo: bfb4153b, D21)

- [x] 3.26 Teste e correção: menu de contexto bloqueado no quiosque (13º ciclo: 1ba239fc)

- [x] 3.27 ~~Teste e correção: letras desenhadas e símbolos no lugar de letra~~ (13º ciclo: 5dee570f, e140d00c, 95957555; substituída por D22: o visitante não digita texto)

- [x] 3.28 ~~Teste e correção: letra de outro alfabeto separada dentro da palavra~~ (13º ciclo: e1433eb3; substituída por D22: o visitante não digita texto)

- [x] 3.29 ~~Teste e correção: nomes de letras, grafias de som e vocabulário~~ (13º ciclo: 23472ae7; substituída por D22: o visitante não digita texto)

- [x] 3.30 Teste e correção: lançador só abre o quiosque no próprio servidor (13º ciclo: a1bd5767, D20)

- [x] 3.31 Teste e correção: servidor opcional não derruba o jogo, vídeos da abertura voltam a tocar, placar lido sem refazer o filtro (13º ciclo: 0d49cd42, 6bb245d8, 6b811910)

- [x] 3.32 Teste e correção: apelido escolhido da lista e placar só com apelidos da lista (13º ciclo, D22)

- [x] 3.33 Teste e correção: perguntas prontas para o Zé, sem campo de texto (13º ciclo, D22)

- [x] 3.34 Teste e correção: busca do placar volta vazia ao sair do placar (13º ciclo, D22)

- [x] 3.35 Teste e correção: busca do placar sem eco e com limite de 16 (14º ciclo: d48d4e70, D23)

- [x] 3.36 Teste e correção: detector da mão tenta de novo depois de falhar (14º ciclo: 402528b2)

- [x] 3.37 Teste e correção: arrastar e soltar cancelado na página (14º ciclo: 0cebfcf8)

- [x] 3.38 Teste e correção: script de políticas do navegador do quiosque e aviso na conferência (14º ciclo: 0cebfcf8, D23)

- [x] 3.39 Teste e correção: navegador no grupo de processos do lançador e erro se não subir (14º ciclo: 8daad04f)

- [x] 3.40 Teste e correção: conferência da demo confere o dono da porta (14º ciclo: 58459efb)

- [x] 3.41 Teste e correção: ?ze= e ?zebase= só locais (14º ciclo: e383a77f)

- [x] 3.42 Teste e correção: pergunta cancelada ao sair e partida só com apelido da lista (14º ciclo: f1fefdcd, e9338a51)

- [x] 3.43 Teste e correção: placar lido mesmo com partida inválida (14º ciclo: a58a62f2)

- [x] 3.44 Teste e correção: palavra soletrada vaza, charada de reserva conferida e charadas de cavalo (14º ciclo: 2d632162, a8e358e8, d39a88e6)

- [x] 3.45 Teste e correção: busca do placar por escolha do apelido, sem campo de texto (re-ataque do 14º ciclo: d48d4e70, D24)

- [x] 3.46 Teste e correção: lançador encerra a demo quando o navegador encerra (re-ataque do 14º ciclo: 8daad04f)

- [x] 3.47 Teste e correção: lançador recusa abrir o quiosque sem as políticas do navegador (re-ataque do 14º ciclo: 0cebfcf8)

- [x] 3.48 Teste e correção: conferência compara o caminho inteiro do llama-server (re-ataque do 14º ciclo: 58459efb)

- [x] 3.49 Teste e correção: palavra soletrada em pedaços curtos e com acento vaza, nos dois lados do contrato (re-ataque do 14º ciclo: 2d632162)

- [x] 3.50 Teste e correção: detector da mão esquece erro lançado e tem tempo limite de carga (re-ataque do 14º ciclo: 402528b2)

- [x] 3.51 Teste e correção: ?ze= com porta entre 1 e 65535 (re-ataque do 14º ciclo: e383a77f)

- [x] 3.52 Teste e correção: navegador encerrado quando não entra no grupo de processos (rodada 3 do re-ataque: 8daad04f, D25)

- [x] 3.53 Teste e correção: vazamento com NFKC, letras cirílicas e gregas e a palavra vizinha dos pedaços curtos, nos dois lados do contrato (rodada 3: 2d632162, D25)

- [x] 3.54 Teste e correção: câmera com tempo limite para ligar, e teste da composição de que o placar só mostra apelidos da lista (rodada 3: D25, d48d4e70)

- [x] 3.55 Teste e correção: servidor que não abre encerra os já abertos e vira erro como valor (rodada 3: D25)

- [x] 3.56 Teste e correção: charada com letra fora do alfabeto latino é rejeitada e palavras seguidas que formam a secreta vazam, nos dois lados do contrato (rodada 4: 2d632162, D26)

- [x] 3.57 Teste e correção: tempo limite da câmera cobre também o início do vídeo (rodada 4: D26)

- [x] 3.58 Teste e correção: charada só com o alfabeto do português, dígito separado de letra e barra só entre letras ou entre espaços, nos dois lados do contrato (rodada 5: 2d632162, D27)

- [x] 3.59 Dicionário em UTF-8 com créditos, consulta de referência em Python (Hunspell ao contrário, sem acento) e contrato (rodada 6: 2d632162, D28)

- [x] 3.60 Teste e correção: charada só com palavras do dicionário e da lista regional, flexão da secreta vaza, falha fechada sem dicionário, no TypeScript e na reserva (rodada 6: 2d632162, D28)

- [x] 3.61 Teste e correção: máscara de pontuação, inversão, composto, diminutivo e aumentativo, sinônimos e traduções por categoria, no Python e no TypeScript, com contrato (rodada 7: 2d632162, D29)

- [x] 3.62 Teste e correção: texto corrido, hífen inteiro, máscara com corrida de pontuação e nos sinônimos, composto flexionado, inversão de derivado, sinônimos e sufixos novos, no Python e no TypeScript (rodada 8: 2d632162, D30)

- [x] 3.63 Teste e correção: funções puras do banco de charadas (pedido ao llama-server, leitura da candidata, descarte automático, montagem do banco só com aprovadas) e script de geração (rodada 9: 2d632162, D31)

- [x] 3.64 Gerar as candidatas com o GGUF Q8_0 do Zé, revisar cada uma e publicar `charadas_do_ze.json` (D31)

- [x] 3.65 Teste e correção: porta e adaptador do banco, `obterCharada` sorteia do banco com conferência e reserva, sem chamar o narrador; teste de distribuição do banco (D31)

- [x] 3.66 Teste e correção: "anana" e "plane" na lista de sinônimos (rodada 9, D31)
- [ ] 3.67 Teste e correção: regra pura das teclas presas no quiosque (`desenha_ml.demo.teclas_do_quiosque`) (0cebfcf8, D32)
- [ ] 3.68 Teste e correção: gancho de teclado do Windows na casca e trava ligada pelo lançador enquanto o quiosque está aberto, solta ao encerrar (0cebfcf8, D32)

## 4. Conferência

- [ ] 4.1 Ciclo completo do Mantis (todas as skills) sobre o código corrigido, sem achados abertos
