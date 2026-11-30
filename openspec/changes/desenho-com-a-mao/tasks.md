# Tasks

## 1. Domínio: gestos e limpeza (TDD, puro)

- [x] 1.1 `domain/mao/pontos.ts` e `domain/mao/gestos.ts`: testes com pontos sintéticos (indicador esticado → `lapis`; mão fechada → `borracha`; cinco esticados → `mao_aberta`; outra forma → `nenhum`; polegar solto não atrapalha o `lapis`) → implementar. Verifica: `npm --prefix app test -- gestos`
- [x] 1.2 `EstabilizadorDeGesto`: testes (só troca após 3 quadros iguais; um quadro ruidoso não troca) → implementar. Verifica: `npm --prefix app test -- gestos`
- [x] 1.3 `domain/mao/limpeza.ts`: testes (3 s parada dispara; 2 s e depois anda 10% zera; trocar de gesto zera; fração do anel) → implementar. Verifica: `npm --prefix app test -- limpeza`
- [x] 1.4 `domain/mao/coordenadas.ts`: testes (espelhamento do X; margem de 15% mapeia para as bordas do quadro; suavização α = 0,5; centro da palma) → implementar. Verifica: `npm --prefix app test -- coordenadas`

## 1B. Lápis, partículas, som e painel (modo Mouse primeiro)

- [x] 1B.1 `domain/desenho/balde.ts`: testes de `preencherArea` (pinta a área fechada e não vaza para fora; tolera a borda suavizada; mesma cor não faz nada) → implementar. Verifica: `npm --prefix app test -- balde`
- [x] 1B.2 `presentation/lapis/desgaste.ts` e `presentation/lapis/particulas.ts` (puros): testes do desgaste (encurta com a distância, para no mínimo e continua; volta inteiro) e da física (gravidade, quique, assentada não muda de posição e só desbota; limite de 600 desbota as antigas) → implementar. Verifica: `npm --prefix app test -- desgaste particulas`
- [x] 1B.3 `presentation/lapis/lapis-no-quadro.ts`: SVG próprio por ferramenta (lápis de cor, borracha virada, balde, conta-gotas) com a ponta no ponto; some fora do quadro; testes em jsdom da posição da âncora e da ferramenta mostrada. Verifica: `npm --prefix app test -- lapis-no-quadro`
- [x] 1B.4 `presentation/lapis/som-do-desenho.ts` atrás de uma interface (`SomDoDesenho`), com dublê nos testes: toque ao encostar, volume pela velocidade, silêncio ao parar, desligado não toca; preferência salva. Verifica: `npm --prefix app test -- som-do-desenho`
- [x] 1B.5 Captura com cor e espessura por traço e as três camadas (pintura, traços, partículas); painel com ferramentas, espessuras, 16 cores e cor atual; balde e conta-gotas; testes da tela de desenho (começo da rodada com Lápis/média/tinta; traço vermelho manda os mesmos pontos; borracha não apaga a pintura; conta-gotas volta ao Lápis). Verifica: `npm --prefix app test -- tela-desenho paleta`
- [x] 1B.6 Conferência no navegador (modo Mouse): desenhar, colorir, balde, conta-gotas, borracha; capturas sem rolagem a 1366×768 e 1920×1080; `bash scripts/verificar.sh` verde.

## 2. Portas e adaptadores

- [x] 2.1 Portas `DetectorDeMao` e `CameraDoEstande` em `application/portas.ts`; teste de arquitetura continua verde. Verifica: `npm --prefix app test -- arquitetura`
- [x] 2.2 Baixar `@mediapipe/tasks-vision` (npm) e o `hand_landmarker.task` (download autorizado); script de cópia para `app/public/mao/` integrado ao `copiar_modelos.sh`; teste de build: wasm e modelo no `dist`, nada carregado de fora (lista fechada atualizada se preciso). Verifica: `npm --prefix app run build && npm --prefix app test -- build`
- [x] 2.3 `infrastructure/mao/detector-mediapipe.ts` e `camera-do-navegador.ts`: teste do adaptador da câmera com `getUserMedia` falso (permissão negada vira erro esperado, não exceção; desligar para as trilhas) → implementar; o detector real é conferido no navegador (tarefa 5.1). Verifica: `npm --prefix app test -- camera`. Conferido em 25/11/2026 no Edge headless com câmera falsa: o modelo e o wasm carregam e o laço de detecção roda; a detecção de uma mão de verdade fica na 5.1

## 3. Captura e controle da mão

- [x] 3.1 `CapturaDoDesenho` com a interface de fonte (começar, continuar, terminar, apagar em): os testes atuais continuam verdes e um teste novo prova que traços vindos da fonte da mão saem iguais aos do mouse. Verifica: `npm --prefix app test -- captura`
- [x] 3.2 `presentation/mao/controle-da-mao.ts` com `DetectorFalso` e relógio falso: `lapis` desenha e termina o traço ao sumir; `borracha` apaga; mão aberta parada 3 s limpa; troca de modo termina o traço e mantém os traços. Verifica: `npm --prefix app test -- controle-da-mao`

## 4. Telas

- [x] 4.1 Seletor de modo (Mouse/Mão) na tela de apelido e na de desenho, salvo nas preferências do estande; teste: escolha lembrada após recarregar; troca durante o desenho não apaga nem pausa. Verifica: `npm --prefix app test -- seletor-de-modo`
- [x] 4.2 Miniatura espelhada com os pontos e o nome do gesto; câmera ligada só no desenho em modo Mão; aviso "Câmera indisponível: desenhe com o mouse" e volta ao Mouse quando falha. Verifica: `npm --prefix app test -- miniatura`
- [x] 4.3 O lápis da tarefa 1B.3 segue o dedo no modo Mão (indicador no lápis, palma na borracha e na mão aberta) e some quando a mão some. Verifica: `npm --prefix app test -- lapis-no-quadro controle-da-mao`
- [x] 4.4 `main.ts` liga câmera, detector e controle; o CSS das peças novas passa no teste de estilo (paleta, contraste, 24 px). Verifica: `bash scripts/verificar.sh`

## 5. Conferência real

- [ ] 5.1 Na máquina com webcam: desenhar uma casa com o dedo, apagar com a mão fechada, limpar com a mão aberta parada 3 s, trocar Mouse↔Mão no meio da rodada; medir quadros por segundo com as redes ligadas (meta ≥ 10). Registrar em `docs/capturas/README.md`. **Parcial (25/11/2026):** o usuário testou com webcam e mão reais e relatou que "ficou bom"; os gestos e a fluidez foram aprovados por ele, mas sem o número de quadros por segundo nem o detalhe de cada gesto. **Falta só medir o FPS com as redes ligadas** (trecho de console em `docs/capturas/README.md`), no ensaio de 29/11; só então marcar esta tarefa.
- [x] 5.2 Capturas novas (`scripts/capturar_telas.mjs`) do modo Mouse com o lápis no quadro; nenhuma tela com rolagem; `bash scripts/verificar.sh` verde. Feito em 25/11/2026: 20 capturas (10 telas a 1366×768 e a 1920×1080, incluindo a 4c com o modo Mão ligado) em `docs/capturas/desenho-com-a-mao/`, nenhuma com rolagem; verificação verde (472 testes Python, 622 TypeScript)

## Workflow follow-up

- Banner e pitch: uma linha sobre o desenho no ar (MediaPipe, 21 pontos, offline).
- Checklist da demo: liberar a câmera para `localhost` no navegador do evento.
- Arquivar esta change depois da `visual-tinta-cinetica` (as duas tocam a tela de desenho).

## 10. Gestos revistos (30/11/2026)

- [x] 10.1 Testes e código: mão fechada move sem desenhar, mão aberta apaga, joinha parado 3 s limpa (`gestos.ts`, `controle-da-mao.ts`, `limpeza.ts`, miniatura).
- [x] 10.2 Detecção: tolerância de 300 ms, filtro 1 Euro, último quadro reaproveitado no detector e câmera a 30 fps (retidão e confiança 0,3 revertidas depois do teste real).
- [ ] 10.3 Na máquina com webcam: desenhar, mover com a mão fechada, apagar com a mão aberta e limpar com o joinha; conferir que o traço não se parte.
