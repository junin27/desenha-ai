## 1. Regra de pontos pelos segundos gastos (Python, contrato, TypeScript)

- [ ] 1.1 Teste falhando em `ml/tests`: `pontos_da_rodada(veredito, segundos_gastos)` com os 7 cenários de "Pontos da rodada"; depois mudar `ml/src/desenha_ml/pontuacao.py` (D2)
- [ ] 1.2 Mudar `contratos_regras.py` para gerar `segundos_gastos` e regenerar `contratos/regras.json`; o teste de contrato do app fica vermelho
- [ ] 1.3 Teste falhando em `app/tests/domain`: `pontosDaRodada(veredito, segundosGastos)`; depois mudar `domain/rodada/pontuacao.ts` (o contrato volta ao verde)

## 2. Duração no domínio e no cronômetro

- [ ] 2.1 Teste falhando: `criarDuracao` aceita 5 a 300 e "ilimitada"; devolve `duracao_invalida` com o valor recebido para 3, 301, 4.5 e NaN; depois criar `domain/rodada/duracao.ts` (D1)
- [ ] 2.2 Teste falhando: `segundosRestantes`, `esperaEsgotada` e `fracaoDoTempo` recebem a duração; o ilimitado nunca esgota e devolve os segundos decorridos; depois mudar `application/cronometro.ts` (D3)
- [ ] 2.3 Teste falhando com dublês (`RelogioFalso`): `Partida` com 30 s esgota aos 30 s; com "ilimitada" continua aos 400 s; espera sem traço de 10 s dá ERROU; pontos usam segundos gastos; depois mudar `application/partida.ts` e `estado-da-partida.ts`

## 3. Modo fixo e modo gravado

- [ ] 3.1 Mover `ModoDeDesenho` para `domain/rodada` e ajustar imports (refactor; teste de arquitetura verde)
- [ ] 3.2 Teste falhando: a tela de desenho não tem `[data-parte="seletor-de-modo"]`; depois remover o seletor de `tela-desenho.ts` (D4)
- [ ] 3.3 Teste falhando: partida com as 3 rodadas na mão grava "mao"; com fallback para o mouse na 2ª rodada grava "mouse"; depois mudar `Partida` e `PartidaNoPlacar` (D5)

## 4. Placar v2 e rankings por modo

- [ ] 4.1 Teste falhando: `rankingDoModo(partidas, modo)` filtra, ordena e corta em 10; depois mudar `listagem-do-placar.ts`
- [ ] 4.2 Teste falhando: `PlacarLocalStorage` grava em `placar:v2`; migra um JSON v1 real como "mao" sem apagar a v1; JSON corrompido dá placar vazio; zerar apaga v1 e v2; depois mudar o adaptador (D6)
- [ ] 4.3 Teste falhando: a tela do placar tem duas colunas com os títulos "Mouse" e "Mão", cada uma com o seu pódio e a sua lista; o ranking vazio mostra "Ninguém jogou neste modo ainda"; a pesquisa filtra as duas; o destaque fica no ranking do modo da partida; depois mudar `tela-placar.ts` (D9)
- [ ] 4.4 Teste de CSS falhando: `.rankings` em 2 colunas acima de 900 px e 1 abaixo, com a ordem pelo modo da partida; depois o CSS

## 5. Escolha da duração na tela do apelido

- [ ] 5.1 Teste falhando: o adaptador de preferências lê e grava a duração (`"45"`, `"ilimitada"`); valor inválido vira 20 (D7)
- [ ] 5.2 Teste falhando: a tela do apelido mostra os atalhos 10/20/30/60 s e Ilimitado, com 20 marcado por padrão; o campo com 45 desmarca os atalhos; 3 desabilita "Começar partida" com a mensagem; depois criar o seletor de duração em `presentation/` e ligar em `tela-inicio.ts` (D8)
- [ ] 5.3 Teste falhando: "Começar partida" passa a duração escolhida à partida; depois ligar em `main.ts` e `interface-do-jogo.ts`
- [ ] 5.4 Teste falhando: no ilimitado o relógio em anel mostra os segundos decorridos e o anel cheio; depois mudar `relogio-em-anel.ts`

## 6. Verificação

- [ ] 6.1 Rodar `foto.mjs` nas 20 resoluções para as telas do apelido, do desenho e do placar: texto ≥ 24 px, sem rolagem em 1366×768 e 1920×1080, sem choque com a barra; corrigir o que aparecer, com teste antes
- [ ] 6.2 Conferir no navegador uma partida de 10 s, uma ilimitada e uma com a mão, e os dois rankings
- [ ] 6.3 `bash scripts/verificar.sh` verde (pytest, mypy, ruff, vitest, lint, typecheck, `openspec validate --strict`); rebuild do `app/dist`
