# Pacote de revisão de segurança: "Desenha Aí, Sô!" (passada 2)

> Este relatório foi gerado automaticamente pelo Mantis AI. Todos os achados e patches são gerados por IA e devem ser verificados manualmente por um especialista em segurança ou no assunto antes de qualquer implantação ou divulgação.

**Target Version (estado):** Git branch main at commit ea20c3272b09f3e7451d7f4d038a023dcb21a87f

**Snapshot ID:** (legacy — snapshot not recorded)

**Revisão de trabalho desta passada (CODE_ROOT `alvo14`):** commit 5e44ebb, com a correção de conteúdo 116f78c (três charadas de reserva). O estado registra ea20c32 como base da passada.

Passada: 2 · Achados ativos lidos: 23 (de `workspace/findings/`) · Incluídos no corpo: 0 + 1 cadeia(s) · Falsos positivos ou rejeitados (FALSE_POSITIVE): 18 · Abertos fora do critério de inclusão: 4 · Arquivados ainda abertos (carregados de passadas anteriores): 0.

Escopo: pacote de estágio do Mantis (passada 2, MODE-OFF, sem snapshot pinado). Nenhum banner de snapshot é aplicável.

## Resumo executivo

| # | ID | Achado | Prioridade | Risco | Categoria | Status |
|---|---|---|---|---|---|---|
| 1 | `5689ea51` | Exploit Chain: Acesso ao desktop do notebook sem operador via quiosque deixado aberto (0cebfcf8 + 8daad04f) | MEDIUM | 3.9 | cadeia | Não reproduzida ponta a ponta |

Achados MEDIUM e HIGH estão no corpo principal; LOW está no apêndice final. Achados estáticos abertos que não atendem o predicado 4 aparecem na seção "Abertos fora do critério de inclusão".

## Categoria 1: Patch verificado independentemente

Nenhum achado nesta categoria no corpo principal (MEDIUM/HIGH com reprodução ou traço empírico).

## Categoria 2: Patch proposto / mitigação identificada

Nenhum achado nesta categoria no corpo principal (MEDIUM/HIGH com reprodução ou traço empírico).

## Categoria 3: Não corrigido / verificação falhou

Nenhum achado nesta categoria no corpo principal (MEDIUM/HIGH com reprodução ou traço empírico).

## Exploit Chains (Not End-to-End Reproduced)

### C1. Exploit Chain: Acesso ao desktop do notebook sem operador via quiosque deixado aberto (0cebfcf8 + 8daad04f)

| Campo | Valor |
|---|---|
| ID (UUID) | `5689ea51-44c9-4de7-9023-2c98cf2eef51` |
| Prioridade qualitativa | MEDIUM |
| Pontuação de risco final | 3.9 |
| Exposição inferida | EXPOSED |
| CWE | (não informado) |
| Status / reprodução / viabilidade | VALID / statically_confirmed / VIABLE |
| patch_status / reataque | MITIGATION_PROPOSED / None |
| Categoria | Cadeia de exploração (seção própria) |
| Proveniência da campanha | descoberto na passada 2 · ainda aberto na passada 2 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | (not recorded) |
| Apply against | (not recorded) |

**Descrição.** Passo 1 (0cebfcf8): na tela do quiosque, o visitante sai do aplicativo por atalhos do sistema (Alt+F4, Win, Alt+Tab, Ctrl+P), arrastando arquivo ou link para a janela e, se houver DevTools, usando F12/Ctrl+Shift+I. O lancador nao aplica politicas do Chrome (DeveloperToolsAvailability, URLAllowlist). O risco T2 foi aceito SOMENTE com supervisao do operador. Passo 2 (8daad04f): o navegador do quiosque roda com Popen fora do Job Object; ao fechar a janela do console pelo X, o Python nao executa o finally, os llama-server morrem pelo KILL_ON_JOB_CLOSE, mas o navegador em --kiosk continua aberto na tela. Encadeamento: depois que o operador encerra o lancador e sai, a tela do notebook continua no jogo (sem servidor) e fica exposta ao visitante, que pode usar o passo 1 para chegar a area de trabalho e aos arquivos locais, e com DevTools reescrever o placar em localStorage. Ou seja, o passo 2 remove a premissa de supervisao sob a qual o passo 1 foi aceito. Analise estatica; navegador nao executado (regra do ciclo).

**Impacto.** Acesso a area de trabalho e a arquivos locais do notebook do operador sem operador presente, a partir de tela do quiosque que continua aberta apos o encerramento do lancador; alteracao do placar local via DevTools.

**Achados que compõem a cadeia:** `0cebfcf8-f557-4e85-ba26-9941a7fc70db`, `8daad04f-9c20-47cd-b26f-4a8ff66bee3b`

**Evidência de reprodução.**
- PoC: `(não há PoC de reprodução empírica)`

Saída relevante (trecho):

```text
```

Evidence base: (not recorded)

**Avaliação de risco.** 

**Fator de indignação (fora da pontuação).** Cadeia depende de o quiosque ficar aberto apos o encerramento do launcher (8daad04f) e de o visitante escapar do quiosque (0cebfcf8). Impacto no notebook do operador, sem alcance a terceiros. Fora da pontuacao numerica.

**Calibração.** Cadeia visitante -> escape do quiosque -> acesso a area de trabalho sem operador presente. Calibrada MEDIUM (3.9): user_interaction REQUIRED (0.7) e confirmacao estatica (0.8). Mitigacao proposta (Job Object para o navegador) ainda nao aplicada.

**Situação no código de revisão.** Em 5e44ebb: elo 2 quebrado (navegador no Job Object, 71a8739; lançador encerra a demo quando o navegador sai, a61f681). Elo 1 parcial, pelo mesmo resíduo de 0cebfcf8.

**Remediação e patch.**
- Estratégia recomendada: Quebrar o elo 2 e preferivel: colocar o navegador no mesmo Job Object (ou em job com KILL_ON_JOB_CLOSE) logo apos o Popen, e tratar CTRL_CLOSE_EVENT para encerrar o navegador. Quebrar o elo 1 tambem: politicas do Chrome no lancador (DeveloperToolsAvailability=2, URLAllowlist 127.0.0.1:8080) e preventDefault em dragover/drop em app/src/main.ts. Sem um dos dois, a aceitacao do risco T2 deve registrar que nao vale sem supervisao do operador.
- Reataque: None.
- Aplicar contra: (not recorded).

## Abertos fora do critério de inclusão (estático, sem traço empírico)

Achados ainda abertos, com status VALID ou PROVISIONALLY_VALID, cuja confirmação é apenas estática (`statically_confirmed`) e sem stack trace, sanitizer ou crash log. O predicado 4 do mantis-report os exclui do corpo principal; são listados aqui para não sumirem do acompanhamento. Não são apresentados como reproduzidos.

- `0cebfcf8` Kiosk escape: a página não bloqueia atalhos do sistema nem arrastar arquivo/link, e o lançador não aplica políticas do Chrome (DeveloperToolsAvailability, URLAllowlist) · MEDIUM (5.6) · repro statically_confirmed · patch MITIGATION_PROPOSED · reataque failed_to_bypass.
  - Mitigação proposta: Decisão do usuário (T2): (a) acrescentar políticas do Chrome no lançador, por exemplo DeveloperToolsAvailability=2 e URLAllowlist restrita a 127.0.0.1:8080, aplicadas ao perfil da demo; (b) interceptar dragover e drop com preventDefault em app/src/main.ts; (c) registrar o aceite formal do risco com supervisão do operador em docs/decisoes.md. Verificar no navegador real, em ensaio, antes do evento.
  - Situação no código de revisão: Em 5e44ebb: políticas do Chrome e do Edge no registro (2d71b66, 99fc9cc; o lançador recusa abrir sem elas, 9df75e1) e arrastar/soltar cancelado na página (7c03dee; app/public/bloqueio-do-menu.js). Resíduo: Alt+F4, Win, Ctrl+W/N/T/P e Alt+Tab não são bloqueáveis pela página; a aceitação T2(c) com supervisão do operador não consta em docs/decisoes.md.
- `d48d4e70` Busca do placar ecoa texto livre na tela pública, sem limite de tamanho nem filtro de bloqueio (contraria D22) · LOW (2.8) · repro statically_confirmed · patch MITIGATION_PROPOSED · reataque failed_to_bypass.
  - Mitigação proposta: Trocar o eco por mensagem fixa (ex.: 'Ninguém neste modo.') ou, se o eco for mantido, aplicar textoBloqueado e limite de 16 caracteres à busca antes de renderizar. A escolha entre as duas opções é do usuário.
  - Situação no código de revisão: Em 5e44ebb: corrigido. A busca do placar virou seleção de apelidos da lista, sem campo de texto (6c2d512); o aviso de busca vazia é fixo e não ecoa o termo (5f21131; ranking-do-placar.ts:83-86).
- `8daad04f` Browser kiosk left running when the launcher window is closed: browser is outside the Job Object and the finally block does not run on console close · LOW (2.2) · repro statically_confirmed · patch MITIGATION_PROPOSED · reataque failed_to_bypass.
  - Mitigação proposta: Colocar o navegador no mesmo Job Object (ou em um segundo job com KILL_ON_JOB_CLOSE) logo após o Popen; conferir navegador.poll() depois de abrir e recusar a abertura se o processo saiu cedo; usar um --user-data-dir que não reaproveite instância antiga, ou fechar a instância antiga pelo PID da janela antes de abrir. Opcional: supervisionar o navegador no laço de _supervisionar. Validar com teste d
  - Situação no código de revisão: Em 5e44ebb: corrigido. Navegador no Job Object com KILL_ON_JOB_CLOSE (71a8739); recusa se o processo sai cedo (scripts/iniciar_demo.py, verificação após a espera); encerramento quando o navegador sai (a61f681, c21e96d).
- `402528b2` Falha ao carregar o detector de mao fica em cache na sessao e deixa o modo Mao indisponivel ate recarregar a pagina, in carregarDetector · LOW (1.6) · repro statically_confirmed · patch MITIGATION_PROPOSED · reataque failed_to_bypass.
  - Mitigação proposta: Nao cachear a falha: em carregarDetector, limpar `this.detector` quando o Resultado vier como falha (ex.: encadear um `.then` que zera a promessa se !ok), para que a proxima ligacao tente criarDetector() de novo. Teste de unidade: criarDetector falso que falha na 1a chamada e funciona na 2a; ligar() -> falha -> ligar() -> ok.
  - Situação no código de revisão: Em 5e44ebb: corrigido. A falha do detector não fica em cache (d954610; app/src/presentation/mao/modo-mao.ts:79-80) e a ligação seguinte tenta de novo (59656b1).

## Resolvido nesta campanha

Achados com patch verificado ou proposto nesta passada (estado registrado; a implementação definitiva ainda depende de TDD quando não houver `VERIFIED_SECURE` aplicado ao projeto):

- `0cebfcf8` Kiosk escape: a página não bloqueia atalhos do sistema nem arrastar arquivo/link, e o lançador não aplica políticas do Chrome (DeveloperTool (MEDIUM, status PROVISIONALLY_VALID, patch MITIGATION_PROPOSED)
- `2d632162` Charada sem vazamento: vaza() nao pega a palavra secreta soletrada com espacos, hifens ou pontos (s-o-l, v a c a, c.a.v.a.l.o) (None, status FALSE_POSITIVE, patch VERIFIED_SECURE)
- `402528b2` Falha ao carregar o detector de mao fica em cache na sessao e deixa o modo Mao indisponivel ate recarregar a pagina, in carregarDetector (LOW, status PROVISIONALLY_VALID, patch MITIGATION_PROPOSED)
- `5689ea51` Exploit Chain: Acesso ao desktop do notebook sem operador via quiosque deixado aberto (0cebfcf8 + 8daad04f) (MEDIUM, status VALID, patch MITIGATION_PROPOSED)
- `58459efb` Pre-event checklist accepts any /props-matching responder as 'da demo' with no owner PID check, hiding a foreign owner of port 8080 (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)
- `8daad04f` Browser kiosk left running when the launcher window is closed: browser is outside the Job Object and the finally block does not run on conso (LOW, status PROVISIONALLY_VALID, patch MITIGATION_PROPOSED)
- `a58a62f2` Placar lido do localStorage é descartado por inteiro se um único item for inválido, e a próxima gravação apaga o restante (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)
- `a8e358e8` Charada de reserva do arquivo sem blocklist: saida do professor com termo bloqueado chega a tela (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)
- `d39a88e6` Categoria cavalo sem charadas de reserva: quando o Zé falha, a fase de charada mostra a palavra secreta ('Desenhe: cavalo.') (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)
- `d48d4e70` Busca do placar ecoa texto livre na tela pública, sem limite de tamanho nem filtro de bloqueio (contraria D22) (LOW, status PROVISIONALLY_VALID, patch MITIGATION_PROPOSED)
- `e383a77f` enderecosDoZe aceita qualquer string como endereco do Ze via ?ze= e ?zebase=, sem validar esquema, host ou porta (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)
- `e9338a51` Partida.comecar aceita nome fora da lista fechada: apelidoDaLista não é checado no início da partida (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)
- `f1fefdcd` Pedido do Pergunte ao Ze segue no slot unico apos o visitante sair (sem abort), atrasando a charada seguinte (None, status FALSE_POSITIVE, patch MITIGATION_PROPOSED)

## Não resolvido: limite de tentativas atingido

Nenhum achado aberto atingiu o limite de 2 tentativas (contagem máxima entre os incluídos: 0).

## Arquivados ainda abertos (carregados de passadas anteriores)

Nenhum. Os achados abertos da passada 1 aparecem como ativos nesta passada (mesmo id), ou estão FALSE_POSITIVE por decisão de projeto (D22 e correções do 13º ciclo).

## Notas de decisão do orquestrador

- Calibração (Estágio 12) aplicada a 5 achados viáveis; os demais são FALSE_POSITIVE e não recebem pontuação.
- Achados com `statically_confirmed` e sem traço não entram no corpo principal (predicado 4); a severidade declarada HIGH de 0cebfcf8 foi recalibrada para MEDIUM (5.6) pela regra de confirmação estática.
- Regra D22 (13º ciclo): o visitante não digita texto que apareça na tela ou na voz. Achado d48d4e70 contradiz essa regra ao ecoar a busca do placar.
- Divergência de estado: os JSON de achados registram `patch_status` MITIGATION_PROPOSED (rascunhos do estágio 11 em ea20c32), mas o histórico do alvo14 em 5e44ebb já contém implementações TDD para 0cebfcf8, 5689ea51, 8daad04f, d48d4e70 e 402528b2 (commits 14º ciclo, tarefas 3.35 a 3.65). Os achados NÃO foram reverificados em 5e44ebb pelos reprodutores; a situação de cada um está na seção de cada item e deve ser confirmada num novo re-ataque.
- Não há achado reproduzido aberto no corpo principal. O resíduo real que permanece é a tecla de escape do quiosque (Alt+F4, Win, Ctrl+W/N/T/P, Alt+Tab), inerente ao `--kiosk` e dependente da supervisão do operador (decisão T2(c), ainda não registrada em docs/decisoes.md).
- Os patches de CODE_ROOT do estágio 11 são rascunhos; a implementação real está no projeto por commits TDD do 14º ciclo. Nenhuma alteração foi feita no repositório real nesta etapa.

---

## Appendix: Low Priority Findings

Achados de prioridade LOW, incluídos apenas para rastreabilidade. Não são prioridade para correção imediata.

Nenhum.
