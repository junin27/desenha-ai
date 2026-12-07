## 1. Começar partida espera o Zé (D1)

- [x] 1.1 Teste falhando na apresentação: com o Zé respondendo, "Começar partida" fica desabilitado e a frase diz "Espere o Zé terminar de responder."; quando a resposta termina, o botão volta. Depois mudar `tela-inicio.ts`

## 2. Câmera fecha durante a abertura (D2)

- [x] 2.1 Teste falhando com câmera falsa de promessa atrasada: `desligar()` antes de a câmera abrir faz a câmera ser fechada quando abre, e nenhum quadro é lido. Depois mudar `modo-mao.ts`

## 3. Constantes e sobras (D9)

- [x] 3.1 Gerador de `contratos/regras.json` com `rodadas_por_partida` e `palpites_por_rede` (preservando CRLF em `contratos_regras.py`); teste do app falhando; depois exportar `PALPITES_POR_REDE` em `julgamento-da-rodada.ts` e renomear o da vitrine para `PALPITES_NA_VITRINE`
- [x] 3.2 Teste falhando: o texto do capítulo do jogo contém "Você desenha a resposta em 20 segundos, ou no tempo que escolher."; depois usar `DURACAO_PADRAO_S` e apagar `SEGUNDOS_DA_RODADA`
- [x] 3.3 Apagar os três `index.ts` vazios, `palpitesNaTela`, o reexporte de `ModoDeDesenho` em `portas.ts`, `inicioDaSaidaDoCartao` e o reexporte de `opacidadeDaCenaNova` (testes apontam para a origem); `grep` antes de cada um
- [x] 3.4 `test_script_iniciar_demo.py` importa `job_do_windows` direto; apagar o `__all__` de `iniciar_demo.py`

## 4. Configuração da demo numa fonte só (D4)

- [x] 4.1 Teste falhando em `ml/tests`: `desenha_ml.demo.configuracao` tem host, portas, tokens, temperatura, penalidade, tempo-limite e nomes dos GGUF; depois criar o módulo e usar em `servidores.py` e `checklist.py`
- [x] 4.2 Gerador de `contratos/demo.json`; teste do app falhando contra `CONFIGURACAO_PADRAO` e `enderecos-do-ze.ts`; depois ajustar o app se preciso
- [x] 4.3 `preparar_demo.py`, `iniciar_demo.py` e `conferir_demo.py` usam o módulo; testes dos scripts e testes com `Q4_K_M` passam a usar os nomes do módulo

## 5. Um leitor por arquivo do treino (D3)

- [x] 5.1 Testes dos leitores e da paridade ONNX passam a ler `app/public/modelos/` (versionado) sem `skipIf` (decidido na implementação: dispensa os exemplos em `contratos/treino/`)
- [x] 5.2 `metricas-do-treino.ts` ganha o que a vitrine usa (teste falhando antes)
- [x] 5.3 `resumo-da-vitrine.ts` recebe objetos tipados; `main.ts` baixa cada arquivo uma vez (teste com busca espiã contando pedidos)

## 6. Testes de distribuição num alvo próprio (D7)

- [x] 6.1 `test:dist` no `package.json`; `npm test` exclui `tests/distribuicao`; tirar os `skipIf` do `dist`; mover `classificador-onnx.test.ts` para o alvo de distribuição lendo `app/public/modelos/`
- [x] 6.2 `verificar.sh` roda `test` e `test:dist` e grava a ficha só em `public/` antes do build

## 7. Notebooks sem cópia (D8)

- [x] 7.1 Teste falhando em `ml/tests`: `desenha_ml.colab.baixar_com_menu` com dublê do Colab (limite de 40 MB e download normal); depois criar o módulo
- [x] 7.2 As três fontes importam de `desenha_ml.colab`; o teste de `exigir_arquivos` cobre os três notebooks com `parametrize`; regenerar os `.ipynb`

## 8. Roteiro da vitrine numa tabela (D6)

- [x] 8.1 Teste da derivação: início, parada, portal e duração da história saem de `roteiro.ts`; depois criar `roteiro.ts` e derivar as constantes de `controle-da-historia.ts` e `animacao-da-vitrine.ts`
- [x] 8.2 `classes-da-vitrine.ts` com as classes procuradas pelas entradas; `cenas-*.ts` e `entradas-dos-capitulos.ts` usam as constantes; `grid` e `nth-child` derivados de `PESOS_NA_GRADE` e `BITS_DO_PESO`
- [x] 8.3 Teste: `.em-portal` não tira a tela de apelido do lugar e cobre a vitrine só com o fundo; depois corrigir o CSS e medir no navegador em 350 px e 1920×1080 (D10)

## 9. CSS dentro do limite (D5)

- [x] 9.1 Medir o layout antes (`scripts/medir_layout.mjs` nas 20 resoluções) e guardar o resultado
- [x] 9.2 Teste falhando: nenhum `.css` de `app/src` acima de 500 linhas
- [x] 9.3 Apagar a seção morta da abertura em `estilo.css` (depois de `grep` nas classes)
- [x] 9.4 Dividir `estilo.css` por tela e `vitrine.css` por capítulos; criar `estilos.css` com a ordem da cascata; `main.ts` importa só a entrada
- [x] 9.5 Medir o layout depois e comparar com 9.1 (tem de ser igual); capturas das 18 telas conferidas no navegador

## 10. Verificação

- [ ] 10.1 `bash scripts/verificar.sh` verde; rebuild do `app/dist`; conferir no navegador a abertura, uma partida inteira e o "Pergunte ao Zé" com Começar travado
