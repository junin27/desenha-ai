# Dossiê de remediação arquitetural (/mantis-advise --remediate) — passada 2, 14º ciclo

Data: 2026-12-14. Projeto: "Desenha Aí, Sô!". Código de revisão: alvo14 em `5e44ebb` (com `116f78c`). Base dos achados: `ea20c32`.

## 0. Adaptação do método (registro)

- `reference/scripts/advise.py` e `knowledge.db` não existem nesta máquina (só as skills foram copiadas; sem instalação, sem rede). Não há fallback escrito na skill para isso. Usei a mesma adaptação da passada 1: leitura direta dos artefatos de `workspace/archive/findings_pass_2/` (campos `mitigation`, `reasoning`, `critic_reasoning`, `reattack_output`, `patch_status`), do `review_packet_pass_2.md`, do KB (`workspace/kb/`) e do código em alvo14.
- Verificação do estado no código: feita por leitura de código e do histórico de commits em `5e44ebb`. Os testes NÃO foram executados e os reprodutores NÃO foram rodados de novo. Por isso nenhum status abaixo é VERIFIED_SECURE.
- Nada foi alterado em CODE_ROOT nem no repositório real.

## 1. Visão geral

| Achado | Título curto | Prioridade calibrada | patch_status (JSON) | Situação em 5e44ebb (leitura) | Pendência |
|---|---|---|---|---|---|
| 0cebfcf8 | Escape do quiosque pelo teclado e por arrastar/soltar | MEDIUM (5.6) | MITIGATION_PROPOSED | Políticas do Chrome/Edge e arrastar/soltar cancelado; resíduo de teclas do sistema | Decisão T2(c) não registrada; teclas de escape |
| 5689ea51 | Cadeia: escape + navegador deixado aberto | MEDIUM (3.9) | MITIGATION_PROPOSED | Elo 2 quebrado (Job Object); elo 1 parcial | Depende do resíduo de 0cebfcf8 |
| 8daad04f | Navegador do quiosque fica aberto ao fechar o lançador | LOW (2.2) | MITIGATION_PROPOSED | Corrigido (Job Object, encerramento ao sair, verificação de vida) | Re-ataque em 5e44ebb |
| d48d4e70 | Busca do placar ecoa o texto digitado (contra D22) | LOW (2.8) | MITIGATION_PROPOSED | Corrigido (seleção de apelidos, aviso fixo) | Re-ataque em 5e44ebb |
| 402528b2 | Falha do detector de mão fica em cache | LOW (1.6) | MITIGATION_PROPOSED | Corrigido (falha não é guardada, nova tentativa) | Re-ataque em 5e44ebb |
| 2d632162 | Palavra secreta soletrada não pega em `vaza()` | — (FALSE_POSITIVE) | VERIFIED_SECURE | Fechado por construção (D31: charada só do banco revisado) | Nenhuma |

Os demais 17 achados do pass 2 são FALSE_POSITIVE (blocklist de disfarces resolvida pela D22; falhas já corrigidas no 13º ciclo; itens de design rejeitados). Não entram no plano.

## 2. Itens abertos: causa, estado e próximo passo

### 2.1 0cebfcf8 — escape do quiosque (resíduo)

**Causa.** `--kiosk` não impede teclas do sistema. O lançador não aplicava políticas do Chrome/Edge, e a página não cancelava arrastar/soltar.

**Estado em 5e44ebb.** Políticas no registro (`ml/src/desenha_ml/demo/politicas.py`: `DeveloperToolsAvailability=2`, `URLAllowlist` para o endereço do jogo) gravadas por `scripts/politicas_do_quiosque.py` (commits `2d71b66`, `99fc9cc`). O lançador recusa abrir o quiosque sem elas (`9df75e1`). `app/public/bloqueio-do-menu.js` cancela `dragover`, `drop` e `dragstart` (`7c03dee`).

**Resíduo.** Alt+F4, Win, Ctrl+W/N/T/P e Alt+Tab. Uma página web não consegue bloquear essas teclas; a única proteção é a supervisão do operador.

**Decisão pendente (do usuário, T2).** A opção (c), aceite formal com supervisão do operador em `docs/decisoes.md`, ainda não está registrada (grep sem resultado para T2/quiosque). Próximo passo: registrar o aceite com o texto do resíduo e incluir no checklist do evento (`docs/checklist_evento.md`) a verificação de que o operador está presente.

### 2.2 5689ea51 — cadeia

Quebrar o elo 2 era a recomendação preferida. Está feito: o navegador entra no Job Object (`71a8739`, `iniciar_no_job`), e o lançador encerra a demo quando o navegador sai (`a61f681`, `c21e96d`). O elo 1 segue como o resíduo de 2.1. Com o elo 2 quebrado, a cadeia não deixa a área de trabalho acessível depois de o operador fechar a janela.

### 2.3 8daad04f — navegador deixado aberto (corrigido por leitura)

Recomendação do JSON: Job Object com `KILL_ON_JOB_CLOSE`, verificação `poll()` depois de abrir, e `--user-data-dir` que não reaproveite instância antiga. Em 5e44ebb: Job Object (`71a8739`), verificação de vida após a espera (`scripts/iniciar_demo.py`, `_abrir_o_jogo`), encerramento ao sair do navegador (`a61f681`). Não verificado: reuso de instância antiga pelo mesmo `--user-data-dir` (o JSON pedia fechar a antiga pelo PID; conferir no código antes de dar por fechado).

Teste a rodar (TDD, se a conferência acima não cobrir): job com navegador vivo, navegador que sai cedo gera `Erro`, fechamento pelo X encerra o navegador (teste de unidade do job; o ensaio com janela real fica para o operador).

### 2.4 d48d4e70 — busca do placar (corrigido por leitura)

A recomendação era um aviso fixo ou busca limitada e filtrada. Em 5e44ebb a busca é uma seleção de apelidos da lista (`6c2d512`), e o aviso de busca vazia não repete o termo (`5f21131`, `ranking-do-placar.ts:83-86`). Isso cumpre a D22. Teste de regressão a manter: o aviso não contém o termo digitado.

### 2.5 402528b2 — detector de mão (corrigido por leitura)

Recomendação: não guardar a falha. Em 5e44ebb, `modo-mao.ts:79-80` zera `this.detector` quando o resultado é falha, e `59656b1` cobre a nova tentativa. Teste de regressão do JSON (falha na primeira chamada, sucesso na segunda) deve existir; conferir em `app/tests/presentation/mao/`.

## 3. Consistência de documentação

- `design.md` em 5e44ebb já contém D19 (13º ciclo, nenhum resíduo aceito por decisão do usuário), D20, D21, D22 e D31. A pendência da passada 1 (D19 e D20 ausentes) está resolvida nesse commit.
- Os itens "ainda abertos" da passada 2 no KB (`workspace/kb/index.md`, seção "Pass 2 summary", baseada em ea20c32) estão parcialmente desatualizados. Ex.: `Partida.comecar` sem checagem da lista (corrigido em `3f22ad6`). Revisar o KB na próxima passada.

## 4. Recomendações

1. Antes de qualquer evento: registrar o aceite T2(c) em `docs/decisoes.md` e checar a presença do operador no checklist (decisão do usuário; não aceitar em nome dele).
2. Rodar um re-ataque da passada 3 em 5e44ebb para 0cebfcf8, 5689ea51, 8daad04f, d48d4e70 e 402528b2. Só então mudar `patch_status` para VERIFIED_SECURE ou MITIGATION_PROPOSED com evidência nova. Nenhum desses status foi alterado nesta etapa.
3. Ensaio no navegador real (kiosk, Alt+F4 e arrastar/soltar) antes do evento, como a própria mitigação pede.
4. Atualizar o KB (`workspace/kb/`) e o pacote de revisão depois do re-ataque: hoje o pacote da passada 2 mostra os cinco itens como "fora do critério" com a situação de código anotada.

## 5. Arquivos

- Achados (arquivados): `workspace/archive/findings_pass_2/*.json`
- Pacote: `workspace/report/review_packet_pass_2.md` e `workspace/report/review_packet-latest.md`
- KB: `workspace/kb/` (cópia: `workspace/archive/kb/kb_pass_2_2/` e `workspace/archive/findings_pass_2/kb/`)
