## 1. Pergunta sem marcadores do modelo (D1)

- [x] 1.1 Teste falhando em `ml/tests/test_conversa.py`: `entrada_pergunta` com os cenários "Marcadores do ChatML removidos", "Tags de raciocínio removidas" e "Só marcadores"; depois mudar `ml/src/desenha_ml/conversa.py`
- [x] 1.2 Acrescentar os três casos ao gerador de `contratos/conversa.json` e regenerar; o teste de contrato do app fica vermelho
- [x] 1.3 Teste falhando em `app/tests/domain/ze/conversa.test.ts` com os mesmos cenários; depois mudar `entradaPergunta` (o contrato volta ao verde)

## 2. Resposta ofensiva não chega ao público (D2)

- [x] 2.1 Renomear `perguntaBloqueada` para `textoBloqueado` (refatoração; testes verdes antes e depois)
- [x] 2.2 Teste falhando com `NarradorFalso` em `app/tests/application`: resposta final com "PÓRRA" vira a resposta-modelo de bloqueio com origem `reserva`; "Cuscuz é bão demais, sô!" passa com origem `ze`; depois mudar `respostaDoZe` em `conversa-com-o-ze.ts`
- [x] 2.3 Teste falhando: fala ao vivo com "merda" deixa `falaAoVivo` indefinida até o fim e ignora o resto do streaming; depois mudar o ouvinte da fala ao vivo
- [x] 2.4 Teste falhando na apresentação: com a resposta bloqueada, a voz recebe só o texto da resposta-modelo; depois ajustar se preciso (esperado: já passa por `tela-pergunta.ts:90`) — conferido na leitura: a voz lê só `estado.resposta.texto`

## 3. Apelido limpo e sem ofensa (D3)

- [x] 3.1 Teste falhando em `ml/tests/test_pontuacao.py`: `limpar_nome` remove U+200B, U+200D, U+202E e U+FEFF; só invisíveis dá `nome_invalido`; depois mudar `pontuacao.py`
- [x] 3.2 Acrescentar os casos ao gerador de `contratos/regras.json` (preservando CRLF em `contratos_regras.py`) e regenerar; o contrato do app fica vermelho
- [x] 3.3 Teste falhando em `app/tests/domain`: `limparNome` com os mesmos casos; depois mudar `pontuacao.ts` (o contrato volta ao verde)
- [x] 3.4 Teste falhando com dublês: `Partida.comecar("Merda Voadora")` fica em `inicio` com o erro `nome_bloqueado`; `"Cuscuz"` começa; depois acrescentar o código a `erros.ts` e a checagem a `partida.ts`
- [x] 3.5 Teste falhando: a tela do apelido mostra "Esse apelido não vale, sô! Escolha outro." para `nome_bloqueado`; depois mudar `tela-inicio.ts`

## 4. Navegador em modo quiosque (D4)

- [x] 4.1 Teste falhando em `ml/tests/test_demo_navegador.py`: `argumentos_do_navegador` contém `--kiosk` junto de `--app`, `--start-fullscreen` e `--user-data-dir`; depois mudar `navegador.py` (doctest incluído)
- [x] 4.2 Acrescentar ao checklist do estande (`desenha_ml.demo.checklist` ou `docs/`) o item "Win+L ao sair de perto do estande", com teste se o checklist for código

## 5. `.gitignore` ancorado (D5)

- [x] 5.1 Teste falhando em `ml/tests`: `git check-ignore` não ignora `ml/src/desenha_ml/demo/novo.py` e ainda ignora `demo/x` e `modelos/x` na raiz; depois trocar para `/demo/` e `/modelos/` e conferir com `git status` que nada novo apareceu

## 6. Verificação

- [x] 6.1 Conferir no navegador o Pergunte ao Zé com `<|im_end|>` na pergunta e um apelido bloqueado; conferir com a demo real que o llama-server não abre um turno `system` com a pergunta limpa — navegador conferido em 04/12; llama-server b12651 com o Qwen3-1.7B-Q8_0 (modo ensaio): a pergunta crua gera 2 tokens especiais a mais (`<|im_end|>`, `<|im_start|>`), a limpa só os 3 do template, e a resposta vem normal
- [x] 6.2 `bash scripts/verificar.sh` verde (pytest, mypy, ruff, vitest, lint, typecheck, `openspec validate --strict`); rebuild do `app/dist`
