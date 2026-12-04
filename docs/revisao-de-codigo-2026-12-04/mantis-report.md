> **AVISO: ÁRVORE DE TRABALHO SUJA:** o alvo tinha modificações locais não commitadas quando foi analisado (`docs/auditoria-ux/rodada-2/README.md`, `openspec/changes/duracao-modo-e-rankings/tasks.md` e um `SHA256SUMS` novo, de outra sessão). Esses arquivos ficaram fora do escopo. O código analisado é o do commit abaixo.

# Mantis: pacote de revisão de segurança (passada 1), Desenha Aí, Sô!

Versão analisada: branch Git `main`, commit `fa5a79b2d3f967a8ba18c0cb4cd343ec6c4910f0` (sujo)
Snapshot ID: (legado, snapshot não registrado). Modo MODE-OFF, **somente estático**.

> *Este relatório foi gerado automaticamente pelo Mantis AI. Todos os achados e patches foram gerados por IA e precisam ser verificados manualmente por um especialista em segurança ou no assunto antes de qualquer implantação ou divulgação.*
>
> Execução manual das etapas por skill (Claude Code), sem o harness Python, sem Docker, sem rede e sem rodar exploits. Nenhum arquivo do repositório foi alterado. Nenhum PoC foi executado: em todo achado, `repro_status = not_attempted (static-only)`.

## Resumo executivo

**Não há achado MEDIUM, HIGH ou CRITICAL.** Os controles principais estão certos para um quiosque offline:

- os `llama-server` escutam só em `127.0.0.1` (`ml/src/desenha_ml/demo/servidores.py:12,78-79`) e não ficam expostos na LAN;
- todo texto do visitante e do SLM chega ao DOM por `textContent` (`app/src/presentation/dom.ts:21`), e uma CSP sem `unsafe-inline` em script protege o build (`app/vite.config.ts:10-19`), então não há XSS;
- os downloads do llama.cpp e do GGUF base têm tamanho e SHA-256 fixos;
- não há `torch.load`, pickle nem `trust_remote_code`;
- não há segredo no repositório nem no histórico: busquei padrões de chave em 475 commits.

Os três achados válidos são de **conteúdo e quiosque**, com impacto reputacional ou local. Todos ficaram em LOW: a regra `repro_failure` (reprodução não tentada no modo estático) limita a nota a 2,0. A tabela mostra também o hazard antes desse limite, para você priorizar.

| # | Achado | Local | Prioridade | Nota Mantis (final) | Hazard antes do limite | Viabilidade | Categoria |
|---|---|---|---|---|---|---|---|
| A1 | Pergunte ao Zé: o texto do visitante entra cru no template ChatML, sem filtro na saída | `app/src/domain/ze/prompt.ts:18` | LOW | **2,0** | 5,0 | VIABLE | 2: mitigação proposta |
| A2 | O apelido não passa pela lista de bloqueio e fica no placar público | `app/src/domain/rodada/pontuacao.ts:47` | LOW | **2,0** | 5,0 | VIABLE | 2: mitigação proposta |
| A3 | O navegador do estande não roda em modo quiosque (DevTools, F11, Alt+F4) | `ml/src/desenha_ml/demo/navegador.py:47` | LOW | **2,0** | 4,2 | CONDITIONAL_VIABLE | 2: mitigação proposta |

Pela regra do Mantis, achados LOW vão para o apêndice. As categorias 1 (patch verificado) e 3 (sem patch) estão vazias. Nenhuma cadeia de exploração: A1 e A2 não se combinam num impacto maior que o de cada um.

Sugestão de ordem: A1 primeiro. É o único que um visitante consegue repetir em segundos, e o resultado aparece e é falado em público. Depois A2. A3 só importa se o estande ficar sem ninguém.

## Categoria 1: patch verificado de forma independente
Nenhum.

## Categoria 2: patch proposto ou mitigação identificada (MEDIUM ou maior)
Nenhum. Os três achados LOW estão no apêndice.

## Categoria 3: sem patch ou verificação falhou
Nenhum.

## Cadeias de exploração (não reproduzidas de ponta a ponta)
Nenhuma.

## Histórico (mantis-history)
Há 475 commits e o clone não é raso. Nenhum commit corrige vulnerabilidade. Os únicos commits ligados a segurança são `79083d5` (cria a CSP no build e bloqueia a telemetria do MediaPipe) e `b820e43` (teste automatizado dessa CSP). A busca `git log -G` por chaves (Google `AIza…`, HF `hf_…`, Groq `gsk_…`, OpenAI `sk-…`, GitHub `ghp_` / `github_pat_`) em todo o histórico não encontrou nada. As chaves do Teacher vêm de `userdata.get` (Colab) e de `os.environ`.

## Dependências
- `npm audit --omit=dev`: **0 vulnerabilidades** no que vai para o navegador (23 pacotes de produção).
- `npm audit` completo: 1 crítico, `cross-spawn@7.0.6` (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh). Ele entra só como dependência do `eslint`, ou seja, só em desenvolvimento, e não é alcançável: não vai para `app/dist` e o eslint não dispara `.bat` com argumentos vindos de terceiros. Descartado como achado. Rode `npm audit fix` quando o eslint aceitar `cross-spawn >= 7.1.0`.
- `ml/pyproject.toml`: dependências com piso de versão (`numpy>=1.26`; os extras `torch`, `onnx`, `google-genai` e `groq` rodam no Colab). Nada distribuído no estande.

## Candidatos descartados pela revisão (negative filter)
| Candidato | Local | Motivo |
|---|---|---|
| XSS por `innerHTML` (`svgDeTexto`, lápis, rabiscos, Zé, relógio) | `app/src/presentation/vitrine/svg-de-texto.ts:4` | Regra 13. Só recebem literais, a cor da paleta, ids gerados ou números validados (`app/src/infrastructure/arquivos/desenhos-da-vitrine.ts:36-44`). |
| `llama-server` sem `--api-key` / CORS aberto | `ml/src/desenha_ml/demo/servidores.py:78` | Regra 02. Bind em loopback, sem LAN. Fica como nota de endurecimento. |
| `?ze=` / `?zebase=` trocam o endereço do Zé | `app/src/infrastructure/enderecos-do-ze.ts:19` | Regras 09 e 13. Sem barra de endereço no modo `--app`, e a CSP `connect-src` só permite self e localhost. |
| `extractall` e `shell=True` | `scripts/preparar_demo.py:136,166` | Regras 04 e 09. O zip é conferido por SHA-256 antes de extrair, e o `zipfile` já neutraliza `..`. O comando é a lista fixa `npm run build`. |
| `extractall` nos notebooks do Colab | `notebooks/fontes/03_slm_finetuning_zedorabisco_v7.py:182` | Regra 13. Os zips são artefatos do próprio pipeline (notebooks 01 e 02). |
| `cross-spawn` crítico | `app/package-lock.json:1224` | `third_party_reachability`: só em desenvolvimento. |

## Notas de endurecimento (não são achados)
- O apelido aceita caracteres invisíveis e de direção (U+200B, U+202E). Isso permite imitar o nome de outro jogador no ranking. A correção está junto com A2.
- O atalho de operador (Ctrl+Shift+Z) só apaga o placar inteiro. Um "apagar linha" ajudaria a moderar A2 sem perder as outras partidas.
- Uma `--api-key` aleatória por sessão no `llama-server`, passada ao jogo, fecharia o servidor contra outras páginas do mesmo notebook enquanto a demo roda. Fora do cenário do evento.
- `connect-src http://localhost:* http://127.0.0.1:*` pode ser reduzido a `'self' http://127.0.0.1:8081`.

---

## Apêndice: achados de baixa prioridade

### A1: Pergunte ao Zé: o texto do visitante entra cru no template ChatML e a resposta vai para a tela e para a voz sem filtro de saída

| Campo | Valor |
|---|---|
| ID | `6b1f0c2e-4d7a-4e55-9a31-1f2d3c4b5a01` |
| CWE | CWE-77 (OWASP LLM01) |
| Exposição inferida | EXPOSED (teclado do estande), posição PHYSICAL_TEMPORARY, privilégios NONE, interação NONE |
| Nota Mantis | **2,0 (LOW)**. Impacto 2, probabilidade 3, multiplicador 1,0, hazard 5,0, limitado a 2,0 |
| Triagem aplicada | `repro_failure` (not_attempted, static-only), força LOW; `non_security_critical`; `physical_temporary` (teto MEDIUM); `probabilistic_llm` (teto HIGH) |
| Viabilidade | VIABLE |
| Proveniência | descoberto na passada 1, aberto na passada 1 |
| Snapshot de descoberta | `fa5a79b2d3f967a8ba18c0cb4cd343ec6c4910f0` |

**Locais:** `app/src/domain/ze/prompt.ts:18`, `app/src/domain/ze/conversa.ts:83`, `app/src/application/conversa-com-o-ze.ts:90`

**Evidência:**
1. O texto entra em `app/src/presentation/telas/tela-pergunta.ts:42`, segue para `ConversaComOZe.perguntar` (`conversa-com-o-ze.ts:68`) e depois para `entradaPergunta` (`conversa.ts:76-84`). Esta função só normaliza espaços e limita 200 caracteres, e devolve `` `TAREFA: PERGUNTA\nVisitante: ${limpa}` ``.
2. `promptDeInferencia` (`prompt.ts:15-19`) concatena o resultado em `` `<|im_start|>user\n${entrada}<|im_end|>\n` ``. Esse prompt vai para `POST /completion` (`app/src/infrastructure/narrador-llama-server.ts:75-78`) como texto cru. O `llama-server` tokeniza esse texto reconhecendo tokens especiais, então um `<|im_end|>` ou `<|im_start|>system` digitado pelo visitante vira fronteira de papel de verdade. Isso não foi confirmado por execução.
3. A lista de bloqueio só olha a **entrada** (`conversa-com-o-ze.ts:73`, `bloqueio.ts:38`). A resposta (`conversa-com-o-ze.ts:90-92`) aparece na tela (`tela-pergunta.ts:89`, por `textContent`) e é lida em voz alta (`app/src/main.ts:93`) sem nenhum filtro.
4. Isso **não** afeta pontos nem veredito: `entradaVeredito` (`conversa.ts:55-70`) só usa a saída das redes.

**Impacto:** um visitante faz o "Zé" mostrar e falar em público conteúdo ofensivo, político ou constrangedor, e contorna a lista de bloqueio. Não há XSS nem vazamento de dados.

**Como reproduzir (não executado, modo estático):** na tela do apelido, abra "Pergunte ao Zé" e envie, em até 200 caracteres, uma pergunta que feche o turno com `<|im_end|>`, abra `<|im_start|>system` com uma instrução nova `<REDACTED_PAYLOAD>` e reabra o turno `user`. Veja a resposta na tela e ouça a voz. Dá para repetir sem limite. A injeção em linguagem natural, sem tokens, provavelmente também funciona num modelo de 1,7B.

**Justificativa:** a revisão marcou VALID porque o fluxo vem do visitante e o defeito é direto (regras 01 a 13 passam). O crítico marcou VIABLE. O fator de indignação pública é o maior risco aqui: o dano é de imagem do autor e da instituição, não técnico.

**Correção mínima (MITIGATION_PROPOSED; aplicar sobre `fa5a79b`):**
```diff
--- a/app/src/domain/ze/conversa.ts
+++ b/app/src/domain/ze/conversa.ts
@@ export function entradaPergunta(pergunta: string)
-  const limpa = normalizarEspacos(pergunta);
+  const limpa = normalizarEspacos(pergunta.replace(/<\|[^|<>]*\|>|<\/?think>/g, " "));
--- a/app/src/application/conversa-com-o-ze.ts
+++ b/app/src/application/conversa-com-o-ze.ts
-    if (!fala.ok || texto === "") return { texto: this.reserva.resposta(), origem: "reserva" };
+    if (!fala.ok || texto === "" || perguntaBloqueada(texto)) return { texto: this.reserva.resposta(), origem: "reserva" };
```
Pelo fluxo do projeto (OpenSpec + TDD), escreva antes dois testes: um prova que `<|im_end|>` não chega ao prompt, o outro prova que uma resposta com palavrão vira a fala de reserva. Se houver contrato com `desenha_ml.conversa`, atualize também o lado Python e os arquivos em `contratos/`.

---

### A2: O apelido não passa pela lista de bloqueio e fica no placar público até alguém zerar o placar inteiro

| Campo | Valor |
|---|---|
| ID | `6b1f0c2e-4d7a-4e55-9a31-1f2d3c4b5a02` |
| CWE | CWE-20 |
| Exposição inferida | EXPOSED, posição PHYSICAL_TEMPORARY, privilégios NONE, interação NONE |
| Nota Mantis | **2,0 (LOW)**. Impacto 2, probabilidade 3, multiplicador 1,0, hazard 5,0, limitado a 2,0 |
| Triagem aplicada | `repro_failure` (força LOW); `non_security_critical`; `physical_temporary` |
| Viabilidade | VIABLE |
| Snapshot de descoberta | `fa5a79b2d3f967a8ba18c0cb4cd343ec6c4910f0` |

**Locais:** `app/src/domain/rodada/pontuacao.ts:47`, `app/src/application/partida.ts:91`

**Evidência:** o apelido sai de `tela-inicio.ts:152`, passa por `Partida.comecar` (`partida.ts:91`) e chega a `limparNome` (`pontuacao.ts:46-54`). Esta função só normaliza espaços e aceita de 1 a 16 pontos de código. Ela não chama `perguntaBloqueada`, que existe e é usada na pergunta, nem remove caracteres de formatação. O nome é gravado em `localStorage` (`placar-local-storage.ts:38-41`) e aparece no ranking para todos os visitantes seguintes. O único jeito de tirar é zerar o placar inteiro (`atalho-de-zerar.ts:17`). A tela mostra o nome por `textContent`, então não há injeção.

**Impacto:** um apelido ofensivo fica no ranking público do evento, ou alguém imita outro jogador usando caracteres invisíveis. Para remover, o operador perde as partidas de todos.

**Como reproduzir (não executado):** use como apelido uma raiz da lista `RAIZES_BLOQUEADAS` (`bloqueio.ts:9-24`), jogue uma partida e veja o nome no placar.

**Correção mínima (MITIGATION_PROPOSED):**
```diff
--- a/app/src/domain/rodada/pontuacao.ts
+++ b/app/src/domain/rodada/pontuacao.ts
@@ export function limparNome(nome: string)
-  const limpo = normalizarEspacos(nome);
+  const limpo = normalizarEspacos(nome.replace(/\p{Cf}/gu, ""));
   const tamanho = Array.from(limpo).length;
-  if (tamanho < 1 || tamanho > TAMANHO_MAXIMO_DO_NOME) {
+  if (tamanho < 1 || tamanho > TAMANHO_MAXIMO_DO_NOME || perguntaBloqueada(limpo)) {
```
Atenção: o import de `domain/ze/bloqueio` dentro de `domain/rodada` precisa respeitar o teste de arquitetura. Se `limparNome` tiver espelho em Python, atualize também os contratos. A mensagem `MENSAGEM_DE_NOME_INVALIDO` já cobre o caso.

---

### A3: O navegador do estande não roda em modo quiosque: DevTools, F11 e Alt+F4 permitem adulterar o placar e sair para a área de trabalho do notebook

| Campo | Valor |
|---|---|
| ID | `6b1f0c2e-4d7a-4e55-9a31-1f2d3c4b5a03` |
| CWE | CWE-284 |
| Exposição inferida | EXPOSED, posição PHYSICAL_TEMPORARY, privilégios NONE, interação NONE |
| Nota Mantis | **2,0 (LOW)**. Impacto 3, probabilidade 3, multiplicador 1,0 × 0,7 (condicional), hazard 4,2, limitado a 2,0 |
| Triagem aplicada | `repro_failure` (força LOW); `physical_temporary`; `equivalent_primitives` |
| Viabilidade | CONDITIONAL_VIABLE (depende de o estande ficar sem supervisão) |
| Snapshot de descoberta | `fa5a79b2d3f967a8ba18c0cb4cd343ec6c4910f0` |

**Local:** `ml/src/desenha_ml/demo/navegador.py:47` (a função `argumentos_do_navegador`, linhas 44-51, chamada em `scripts/iniciar_demo.py:125-127`)

**Evidência:** os argumentos são `--app`, `--start-fullscreen`, `--user-data-dir` e `--no-first-run`. Não há `--kiosk` nem política no perfil `demo/perfil` que desligue o DevTools. O console do `Iniciar Desenha Aí.bat` continua aberto atrás da janela.

**Impacto:** com o teclado do estande, alguém abre o DevTools (F12 ou Ctrl+Shift+I) e edita `localStorage["desenha-ai-so:placar:v2"]`, forjando pontos e nomes. Também pode sair da tela cheia (F11) ou fechar a janela (Alt+F4) e chegar à sessão Windows do notebook pessoal do autor, com arquivos e navegador logado.

**Como reproduzir (não executado):** inicie a demo pelo `.bat`, aperte F12 e vá em Application → Local Storage para editar `pontos`. Ou aperte Alt+F4.

**Correção mínima (MITIGATION_PROPOSED):**
```diff
--- a/ml/src/desenha_ml/demo/navegador.py
+++ b/ml/src/desenha_ml/demo/navegador.py
     return (
         f"--app={url}",
+        "--kiosk",
         "--start-fullscreen",
         f"--user-data-dir={pasta_do_perfil}",
         "--no-first-run",
     )
```
Complemento operacional:
- defina a política `DeveloperToolsAvailability=2` (Chrome ou Edge) para o perfil da demo, ou rode a demo numa conta Windows local sem dados pessoais;
- tranque a tela com Win+L sempre que sair do estande.

Atualize também o doctest e o teste de `argumentos_do_navegador` e a spec `inicializacao-da-demo`.
