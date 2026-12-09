# Pacote de revisão de segurança: "Desenha Aí, Sô!"

> Este relatório foi gerado automaticamente pelo Mantis AI. Todos os achados e patches são gerados por IA e devem ser verificados manualmente por um especialista em segurança ou no assunto antes de qualquer implantação ou divulgação.

**Target Version:** Git branch main at commit 031b3d21da68e8b993a26a4ff89cea2aafec850b

**Snapshot ID:** (legacy — snapshot not recorded)

Passada: 1 · Achados lidos: 16 (de `workspace/findings/`, `.trash/` ignorada) · Incluídos: 10 · Fora do critério de inclusão: 6 (1 detalhado no fim da seção de notas; os demais são FALSE_POSITIVE e não são apresentados como achados)

Escopo: pacote de estágio do Mantis (passada 1, modo MODE-OFF, sem snapshot pinado). Nenhum banner de snapshot é aplicável. Não há histórico de passadas arquivadas; o pacote é a visão atual única desta passada.

## Resumo executivo

| # | ID | Achado | Prioridade | Risco | Categoria | Status |
|---|---|---|---|---|---|---|
| 1 | `0bba419b` | Painel "Pergunte ao Zé" nunca é fechado: pergunta e resposta de um visitante persistem na tela inicial entre partidas, e resposta pendente é | HIGH | 7.0 | 1 | Patch verificado |
| 2 | `23472ae7` | Soletração por nomes de letras de siglas bloqueadas passa por `textoBloqueado` e é exibida e falada pelo TTS do estande | HIGH | 7.0 | 3 | Não corrigido / verificação falhou |
| 3 | `5dee570f` | Letras regionais (indicadores de bandeira) aparecem como letras latinas no Windows e são apagadas pelo filtro só-latino (D7): apelidos como  | HIGH | 7.0 | 3 | Não corrigido / verificação falhou |
| 4 | `95957555` | Formas ASCII de várias letras são apagadas em vez de lidas: `p()rra`, `c()rno`, `b()sta`, `p[]rra` e `<aralho` passam em `textoBloqueado` e  | HIGH | 7.0 | 3 | Não corrigido / verificação falhou |
| 5 | `e140d00c` | Seletor de variação U+FE0F e marca de tecla U+20E3 quebram as leituras de emoji-como-letra (D18) e de pontuação (D12): `p<coração>rra`, `m<s | HIGH | 7.0 | 3 | Não corrigido / verificação falhou |
| 6 | `e1433eb3` | Regra de alfabetos misturados (D9) é checada antes da remoção de caracteres Cf: hífen opcional ou espaço de largura zero em volta de letra e | MEDIUM | 4.0 | 3 | Não corrigido / verificação falhou |
| 7 | `bfb4153b` | Trava de streaming ao vivo reexecuta `textoBloqueado` sobre todo o texto acumulado a cada token (custo quadrático na thread principal) | MEDIUM | 3.8 | 2 | Patch proposto / verificação incompleta |
| 8 | `54fcd906` | Apelido feito só de marcas invisíveis (Mn default-ignorable) ou marcas empilhadas (zalgo) passa em `apelidoAceito`; `temCaractereVisivel` tr | MEDIUM | 3.5 | 1 | Patch verificado |
| 9 | `a9042073` | Stream de webcam órfão quando o modo mão é desligado e religado com getUserMedia ainda pendente (corrida ModoMao/CameraDoNavegador) | LOW | 2.8 | 1 | Patch verificado (apêndice LOW) |
| 10 | `a1bd5767` | Lançador abre o quiosque em qualquer escuta local que responda `/health` com `{"status":"ok"}` na porta 8080, mesmo após o próprio llama-ser | LOW | 1.6 | 3 | Não corrigido / verificação falhou (apêndice LOW) |

Achados MEDIUM e HIGH estão na seção principal; LOW está no apêndice final.

## Categoria 1: Patch verificado independentemente

### 1.1. Painel "Pergunte ao Zé" nunca é fechado: pergunta e resposta de um visitante persistem na tela inicial entre partidas, e resposta pendente é falada após a saída do visitante

| Campo | Valor |
|---|---|
| ID (UUID) | `0bba419b-4c56-4842-be15-ced0698b39ec` |
| Prioridade qualitativa | HIGH |
| Pontuação de risco final | 7.0 |
| Exposição inferida | EXPOSED |
| CWE | CWE-459 |
| Status / reprodução / viabilidade | VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFIED_SECURE / failed_to_bypass |
| Categoria | Categoria 1: Patch verificado independentemente |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | (not recorded) |

**Descrição e impacto.** `ConversaComOZe.voltar()` nunca é chamado em `app/src`, então o estado do chat fica `aberta = true` durante toda a sessão do quiosque. A única limpeza do campo de pergunta (`TelaPergunta.atualizar`) só roda com o chat fechado, portanto nunca roda; a resposta também não é zerada. Assim, o texto digitado pelo visitante A (inclusive texto rejeitado pelo bloqueio, pois o campo não passa por `textoBloqueado`) e a resposta do Zé continuam visíveis para o visitante B depois de uma partida completa e de `novaPartida`. Uma resposta que chega depois que o visitante saiu para a história também é falada sobre a tela da história.

**Impacto.** Texto que o filtro rejeitou e a conversa do visitante anterior ficam na tela inicial compartilhada do quiosque para os visitantes seguintes; resposta atrasada é falada por cima da tela da história.

**Evidência de reprodução.**
- PoC: `reproducers/poc_0bba419b-4c56-4842-be15-ced0698b39ec.ts`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings --import file:///<STATE_ROOT>/workspace/reproducers/repro_b_registrar.mjs <STATE_ROOT>/workspace/reproducers/poc_0bba419b-4c56-4842-be15-ced0698b39ec.ts {TARGET_ROOT}
```

Saída relevante (trecho):

```text
exit=0
[1] apelido screen: [ 'inicio' ] | conversa.aberta: true
[1] request sent to llama-server: 1 | respondendo: true
[1] visible screen when the answer arrived: [ 'abertura' ] | voice spoke: ["Resposta do Zé para a visitante A."]
[2] offensive question blocked (no request): true | answer: "Opa, essa aí o Zé não responde não, sô! Pergunta de desenho, de rede neural ou da roça, que eu te conto tudo."
[2] game over: fim [ 'placar' ]
[2] after novaPartida: inicio [ 'abertura' ]
[B] conversa.aberta: true
[B] question field shown to visitor B: "vai tomar no cu, porra"
[B] answer still in the panel DOM: "Opa, essa aí o Zé não responde não, sô! Pergunta de desenho, de rede neural ou da roça, que eu te conto tudo."
[B] nickname field (control, cleared by design): ""
sentinel: <STATE_ROOT>\workspace\repro_b\sentinel_poc_0bba419b-4c56-4842-be15-ced0698b39ec.txt
REPRODUCED: late answer spoken over the story screen; visitor A's rejected question and the answer persist for visitor B after a full game + novaPartida
```

**Avaliação de risco.** Calibrado de LOW para HIGH no executive_summary: o texto persistido é conteúdo ofensivo que contorna `textoBloqueado`. Reataque: o rascunho de patch não foi contornado.

- Achado de estado compartilhado entre visitantes (CWE-459), não pedido genérico de higiene.
- Rascunho de patch verificado; a implementação definitiva segue com TDD (tarefa 3.22+).

**Remediação e patch.**
- Estratégia recomendada: Chamar `voltar()` ao deixar a tela inicial e ao iniciar nova partida; descartar respostas que chegam após `voltar()`/`abrir()` (contador de geração, como em `FilaDePalpites`); limpar o campo após o envio. Teste: após fim → novaPartida, campo de pergunta e resposta vazios.
- Reataque: o reataque nao conseguiu contornar o rascunho (failed_to_bypass).
- Aplicar contra: (not recorded).

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/presentation/interface-do-jogo.ts
+++ b/app/src/presentation/interface-do-jogo.ts
@@ -143,6 +143,8 @@
       this.veredito.definirTracos(this.desenho.tracos, this.desenho.estilos);
     this.partida = estado;
     const atual = estado.etapa === "inicio" ? this.telaDoInicio : TELA_DA_ETAPA[estado.etapa];
+    // o painel vive só na tela de apelido: sair dela (história, partida, placar) fecha a conversa e cala o Zé
+    if (atual !== "inicio" && this.conversaAberta) this.conversa.voltar();
     if (atual === "inicio" && !this.conversaAberta) this.conversa.abrir();
     this.trocarPara(atual);
     for (const [nome, tela] of Object.entries(this.atualizaveis)) {
--- a/app/src/application/conversa-com-o-ze.ts
+++ b/app/src/application/conversa-com-o-ze.ts
@@ -3,6 +3,7 @@
 import { entradaPergunta, lerFala, type ErroDeConversa, type LeituraParcial } from "../domain/ze/conversa";
 import type { OrigemDaFala } from "./estado-da-partida";
 import type { Cancelamento, ModeloDoZe, NarradorDoJogo, ReservaDoZe } from "./portas";
+import { TravaDaFalaAoVivo } from "./trava-da-fala-ao-vivo";
 
 export interface RespostaDoZe {
   readonly texto: string;
@@ -39,8 +40,10 @@
 export class ConversaComOZe {
   private atual: EstadoDaConversa = CONVERSA_FECHADA;
   private readonly ouvintes = new Set<OuvinteDaConversa>();
-  /** Liga quando a fala ao vivo da pergunta atual teve palavra bloqueada (D2 da correcoes-da-revisao-de-codigo). */
-  private falaAoVivoBloqueada = false;
+  /** Trava da fala ao vivo da pergunta atual: cala ao achar palavra bloqueada (D2 da correcoes-da-revisao-de-codigo). */
+  private readonly travaDaFala = new TravaDaFalaAoVivo();
+  /** Sobe a cada abrir/voltar: a resposta de uma conversa já fechada que chega depois não entra na atual. */
+  private geracao = 0;
 
   constructor(
     private readonly narrador: NarradorDoJogo,
@@ -58,11 +61,12 @@
   }
 
   abrir(): void {
-    if (this.podeAbrir()) this.mudar({ ...CONVERSA_FECHADA, aberta: true });
+    if (this.podeAbrir()) this.recomecar({ ...CONVERSA_FECHADA, aberta: true });
   }
 
+  /** Fechar descarta a pergunta e a resposta em andamento: o que chegar depois é de outra conversa. */
   voltar(): void {
-    this.mudar(CONVERSA_FECHADA);
+    this.recomecar(CONVERSA_FECHADA);
   }
 
   async perguntar(pergunta: string): Promise<void> {
@@ -80,15 +84,17 @@
       });
       return;
     }
-    this.falaAoVivoBloqueada = false;
+    this.travaDaFala.reiniciar();
+    const geracaoDaPergunta = this.geracao;
     this.mudar({ respondendo: true, erro: undefined, resposta: undefined });
-    const resposta = await this.respostaDoZe(entrada.valor);
+    const resposta = await this.respostaDoZe(entrada.valor, geracaoDaPergunta);
+    if (geracaoDaPergunta !== this.geracao) return; // o visitante saiu da conversa antes da resposta
     this.mudar({ respondendo: false, falaAoVivo: undefined, resposta });
   }
 
-  private async respostaDoZe(entrada: string): Promise<RespostaDoZe> {
+  private async respostaDoZe(entrada: string, geracaoDaPergunta: number): Promise<RespostaDoZe> {
     const fala = await this.narrador.falar(entrada, (falaAoVivo) => {
-      this.mostrarAoVivo(falaAoVivo);
+      if (geracaoDaPergunta === this.geracao) this.mostrarAoVivo(falaAoVivo);
     });
     const lida = fala.ok ? lerFala(fala.valor.texto) : fala;
     const texto = lida.ok ? aparar(lida.valor.resposta) : "";
@@ -98,11 +104,16 @@
     return { texto, origem: "ze", modelo: fala.valor.modelo };
   }
 
-  /** Fala ao vivo com palavra bloqueada some e não volta: o resto do streaming é ignorado. */
+  /** Fala ao vivo com palavra bloqueada some e não volta; só o texto já checado pelo bloqueio aparece. */
   private mostrarAoVivo(falaAoVivo: LeituraParcial): void {
-    if (this.falaAoVivoBloqueada) return;
-    this.falaAoVivoBloqueada = textoBloqueado(`${falaAoVivo.pensamento} ${falaAoVivo.resposta}`);
-    this.mudar({ falaAoVivo: this.falaAoVivoBloqueada ? undefined : falaAoVivo });
+    const visivel = this.travaDaFala.receber(falaAoVivo);
+    if (visivel !== this.atual.falaAoVivo) this.mudar({ falaAoVivo: visivel });
+  }
+
+  private recomecar(estado: EstadoDaConversa): void {
+    this.geracao += 1;
+    this.travaDaFala.reiniciar();
+    this.mudar(estado);
   }
 
   private mudar(alteracao: Partial<EstadoDaConversa>): void {
--- a/app/src/presentation/ze/personagem.ts
+++ b/app/src/presentation/ze/personagem.ts
@@ -41,7 +41,9 @@
   private readonly balao = criar("p", { classe: "balao", dados: { texto: "fala-do-ze" } });
   private readonly esperar: (ms: number) => Promise<void>;
   private humorDeBase: Humor = "neutro";
-  private falasEmAndamento = 0;
+  private falando = false;
+  /** Cada fala, pensamento ou texto novo sobe a geração: o laço de digitação antigo para na próxima letra. */
+  private geracaoDoBalao = 0;
   private entediado = false;
 
   constructor(opcoes: OpcoesDoPersonagem = {}) {
@@ -53,7 +55,7 @@
 
   get humor(): Humor {
     if (this.entediado) return "entediado";
-    return this.falasEmAndamento > 0 ? "falando" : this.humorDeBase;
+    return this.falando ? "falando" : this.humorDeBase;
   }
 
   mudarHumor(humor: Humor): void {
@@ -63,31 +65,52 @@
 
   /** "Pensando…" no balão, sem nada do que o SLM está gerando (spec `interface-do-jogo`). */
   pensar(): void {
+    this.interromperFala();
     this.balao.textContent = TEXTO_PENSANDO;
     this.mudarHumor("pensando");
   }
 
-  /** Digita a fala letra a letra com a boca mexendo; ao terminar volta ao humor de base. */
-  async falar(texto: string): Promise<void> {
-    this.falasEmAndamento += 1;
+  /**
+   * Digita a fala letra a letra com a boca mexendo; ao terminar volta ao humor de base. Uma fala nova, um
+   * `calar()` ou um `mostrarTexto()` que chegue antes interrompe esta: o laço antigo não escreve mais nada.
+   * Resolve `true` se a fala terminou e `false` se foi interrompida (quem espera depois não age sobre o balão novo).
+   */
+  async falar(texto: string): Promise<boolean> {
+    const geracao = this.interromperFala();
+    this.falando = true;
     this.aplicar();
     this.balao.textContent = "";
-    try {
-      for (const letra of texto) {
-        this.balao.textContent += letra;
-        await this.esperar(MS_POR_LETRA);
-      }
-    } finally {
-      this.falasEmAndamento -= 1;
-      this.aplicar();
+    for (const letra of texto) {
+      if (geracao !== this.geracaoDoBalao) return false;
+      this.balao.textContent += letra;
+      await this.esperar(MS_POR_LETRA);
     }
+    if (geracao !== this.geracaoDoBalao) return false;
+    this.falando = false;
+    this.aplicar();
+    return true;
+  }
+
+  /** Para a fala em andamento e apaga o balão (ao fechar a conversa, a resposta de quem saiu não fica). */
+  calar(): void {
+    this.interromperFala();
+    this.balao.textContent = "";
   }
 
-  /** Mostra o texto de uma vez, sem animação de fala. */
+  /** Mostra o texto de uma vez, sem animação de fala; interrompe a fala em andamento. */
   mostrarTexto(texto: string): void {
+    this.interromperFala();
     this.balao.textContent = texto;
   }
 
+  /** Cancela o laço de digitação e devolve a nova geração, que é a da fala que começa agora. */
+  private interromperFala(): number {
+    this.geracaoDoBalao += 1;
+    this.falando = false;
+    this.aplicar();
+    return this.geracaoDoBalao;
+  }
+
   entediar(): void {
     this.entediado = true;
     this.aplicar();
--- a/app/src/presentation/telas/tela-pergunta.ts
+++ b/app/src/presentation/telas/tela-pergunta.ts
@@ -7,6 +7,7 @@
 
 const TAMANHO_MAXIMO_DA_PERGUNTA = 200;
 const MENSAGEM_DE_PERGUNTA_INVALIDA = "Escreva uma pergunta de 1 a 200 letras, sô!";
+const SAUDACAO_DO_ZE = "Ô de casa! Pergunta o que quiser sobre como eu e as redes funcionamos.";
 /** Perguntas prontas: o visitante toca e o Zé responde (spec `tela-de-abertura`). */
 export const PERGUNTAS_PRONTAS = ["Como as redes adivinham?", "Você usa internet?", "Quem te ensinou?"];
 
@@ -32,7 +33,7 @@
   ) {
     this.ze = new PersonagemDoZe(opcoesDoZe);
     this.resposta.hidden = true;
-    this.ze.mostrarTexto("Ô de casa! Pergunta o que quiser sobre como eu e as redes funcionamos.");
+    this.ze.mostrarTexto(SAUDACAO_DO_ZE);
     this.campo.maxLength = TAMANHO_MAXIMO_DA_PERGUNTA;
     this.campo.rows = 1;
     this.campo.placeholder = "Pergunte qualquer coisa ao Zé…";
@@ -80,7 +81,13 @@
     this.erro.textContent = estado.erro === undefined ? "" : MENSAGEM_DE_PERGUNTA_INVALIDA;
     if (estado.respondendo) this.ze.mudarHumor("pensando");
     else this.ze.mudarHumor("neutro");
-    if (!estado.aberta) this.campo.value = "";
+    if (!estado.aberta) this.fechar();
+  }
+
+  /** Ao fechar, o balão volta à saudação e a digitação da resposta anterior para (nada de quem saiu fica). */
+  private fechar(): void {
+    this.campo.value = "";
+    this.ze.mostrarTexto(SAUDACAO_DO_ZE);
   }
 
   /** A resposta nova sai no balão do Zé, falando; o parágrafo guarda o texto para a voz e os testes. */
--- a/app/src/presentation/telas/tela-veredito.ts
+++ b/app/src/presentation/telas/tela-veredito.ts
@@ -130,8 +130,9 @@
   private reagir(estado: EstadoDaPartida, ultimo: ResultadoDaRodada): void {
     this.ze.mostrarTexto("");
     this.ze.mudarHumor(humorDaPartida(estado, { semTracos: this.tracos.length === 0 }));
-    void this.ze.falar(ultimo.narracao).then(() => {
-      this.ze.mostrarTexto("");
+    // só limpa se a narração terminou: uma fala nova que a interrompeu continua no balão
+    void this.ze.falar(ultimo.narracao).then((terminou) => {
+      if (terminou) this.ze.mostrarTexto("");
     });
     if (ultimo.veredito === "ACERTOU") this.comemorar();
   }
```

### 1.2. Apelido feito só de marcas invisíveis (Mn default-ignorable) ou marcas empilhadas (zalgo) passa em `apelidoAceito`; `temCaractereVisivel` trata toda marca Mn como visível

| Campo | Valor |
|---|---|
| ID (UUID) | `54fcd906-0224-46f5-a9cb-f0d41725d477` |
| Prioridade qualitativa | MEDIUM |
| Pontuação de risco final | 3.5 |
| Exposição inferida | EXPOSED |
| CWE | CWE-176 |
| Status / reprodução / viabilidade | VALID / reproduced / CONDITIONAL_VIABLE |
| patch_status / reataque | VERIFIED_SECURE / failed_to_bypass |
| Categoria | Categoria 1: Patch verificado independentemente |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** `temCaractereVisivel` (`bloqueio.ts:136`) conta um caractere como visível se `letra.trim() !== ''` e ele não está em `PREENCHEDORES_SEM_CF`. `limparNome` (`pontuacao.ts:53`) remove só `\p{Cf}`. Caracteres Default_Ignorable de categoria Mn (variation selectors, U+034F, U+17B4/17B5, U+180B–180D) não são removidos nem contados como preenchedores, então um nome feito só deles é aceito, salvo e exibido em branco no placar compartilhado. É a mesma classe corrigida para U+3164/U+2800 no ciclo 7 (f6800c4). Também passam marcas combinantes empilhadas (`a` + 15 × U+030D), que no pódio sobrepõem o título do ranking (CSS sem clipping em `.degrau .nome`; inferido pelo CSS, não renderizado).

**Impacto.** Entrada em branco ou visualmente deformada persistida no placar público (lista e pódio) durante o evento; recorrência de defeito já corrigido.

**Evidência de reprodução.**
- PoC: `reproducers/poc_54fcd906-0224-46f5-a9cb-f0d41725d477.ts`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings --import file:///<STATE_ROOT>/workspace/reproducers/repro_b_registrar.mjs <STATE_ROOT>/workspace/reproducers/poc_54fcd906-0224-46f5-a9cb-f0d41725d477.ts {TARGET_ROOT}
```

Saída relevante (trecho):

```text
exit=0
[nick] U+034F x3 (CGJ)                          accepted+played+saved=true 
[nick] U+FE0F x4 (VS16)                         accepted+played+saved=true 
[nick] U+E0100 U+E0101 (VS17/18)                accepted+played+saved=true 
[nick] U+17B4 U+17B5 (Khmer inherent vowels)    accepted+played+saved=true 
[nick] U+180B..U+180D (Mongolian FVS)           accepted+played+saved=true 
[nick] zalgo: 'a' + 15 x U+030D                 accepted+played+saved=true 
[nick] control U+3164 x2 (Hangul filler)           accepted=false nome_invalido "Escolha um apelido de 1 a 16 letras, sô!"
[storage] names in localStorage: [
  'U+034F U+034F U+034F',
  'U+FE0F U+FE0F U+FE0F U+FE0F',
  'U+E0100 U+E0101',
  'U+17B4 U+17B5',
  'U+180B U+180C U+180D',
  'U+0061 U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D U+030D'
]
[render] podium names: [
  'U+17B4 U+17B5',
  'U+FE0F U+FE0F U+FE0F U+FE0F',
  'U+034F U+034F U+034F',
  'U+E0100 U+E0101',
  'U+180B U+180C U+180D'
]
[render] podium entries made ONLY of Default_Ignorable code points (render blank): 5
[render] list entries made ONLY of Default_Ignorable code points (render blank): 5
... (saída truncada; ver o arquivo de PoC)
```

**Avaliação de risco.** Calibrado para CONDITIONAL_VIABLE (x0,7): nenhum desses pontos de código é produzido pelo teclado padrão do estande (ABNT2/US); exige IME, teclado de toque ou área de transferência. Mesma premissa de entrada aceita na correção do U+3164.

- Prioridade MEDIUM (severidade registrada LOW). Viabilidade condicional à forma de entrada: não produzível pelo teclado padrão do estande.

**Remediação e patch.**
- Estratégia recomendada: Em `temCaractereVisivel`, exigir ao menos um caractere `[\p{L}\p{N}\p{S}\p{P}]` após remover `\p{Default_Ignorable_Code_Point}`; em `limparNome`, remover `\p{Default_Ignorable_Code_Point}` junto com Cf e rejeitar mais de duas marcas `\p{M}` consecutivas. Espelhar em `desenha_ml.pontuacao` e incluir os casos nas fixtures de contrato. Opcional: `overflow: hidden` em `.degrau .nome`.
- Reataque: o reataque nao conseguiu contornar o rascunho (failed_to_bypass).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/domain/ze/bloqueio.ts
+++ b/app/src/domain/ze/bloqueio.ts
@@ -1,5 +1,9 @@
 import { formaComparavel } from "../rodada/vazamento";
-import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { juntasDosPedacos, leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { leiturasDeNomeEDeSom } from "./leituras-por-nome-e-som";
+import { letraDeBloco } from "./letras-de-bloco";
+import { curingaBloqueia } from "./curingas";
+import { LETRA_LATINA_ALTERNATIVA, LETRA_LATINA_DO_CODIGO } from "./homoglifos";
 
 /*
  * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
@@ -57,50 +61,33 @@
  */
 export function textoBloqueado(textoOriginal: string): boolean {
   const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
-  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
-  const texto = semDisfarceDeCaractere(semMicro);
+  // Cf e preenchedores saem antes: senão separam a palavra e a letra de outro alfabeto escapa (D9, e1433eb3).
+  if (temPalavraDeAlfabetosMisturados(semInvisiveis(semMicro))) return true;
+  // Cada modo de troca é uma leitura: letra latina (principal), homógrafo alternativo (ν, ш) e bandeira regional como
+  // símbolo (um par de bandeiras entre letras é um símbolo, como antes da rodada 4). Só entra o que for diferente.
+  const trocas = new Set<string>(MODOS_DE_TROCA.map((modo) => trocarCaracteres(semMicro, modo)));
+  return [...trocas].some(bloqueiaTrocado);
+}
+
+const MODOS_DE_TROCA = ["principal", "alternativa", "bandeira"] as const;
+type ModoDeTroca = (typeof MODOS_DE_TROCA)[number];
+
+function bloqueiaTrocado(trocado: string): boolean {
+  if (curingaBloqueia(trocado, MODELOS_DA_LISTA)) return true;
+  const texto = soLegivel(trocado);
   if (temLetraLatinaExotica(texto)) return true;
-  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
+  // Juntar pedaços vizinhos só vale para o texto com símbolos (não para os nomes de letra, que colam em palavras comuns).
+  const simbolos = leiturasDosSimbolos(texto).map(formaComparavel);
+  const nomes = leiturasDeNomeEDeSom(texto).map(formaComparavel);
+  const leituras = [...simbolos, ...nomes];
   return (
     [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
     leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
+    simbolos.some((palavras) => juntasDosPedacos(palavras, (pedaco) => PALAVRAS_INOCENTES.has(pedaco)).some(palavraBloqueada)) ||
     leituras.some(vizinhasFormamPalavrao)
   );
 }
 
-// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
-// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
-const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
-  [0x0430, "a"],
-  [0x0410, "a"],
-  [0x0435, "e"],
-  [0x0415, "e"],
-  [0x043e, "o"],
-  [0x041e, "o"],
-  [0x0440, "p"],
-  [0x0420, "p"],
-  [0x0441, "c"],
-  [0x0421, "c"],
-  [0x0443, "y"],
-  [0x0445, "x"],
-  [0x0456, "i"],
-  [0x0406, "i"],
-  [0x0455, "s"],
-  [0x03bf, "o"],
-  [0x039f, "o"],
-  [0x03b1, "a"],
-  [0x0391, "a"],
-  [0x03c1, "p"],
-  [0x03a1, "p"],
-  [0x03b5, "e"],
-  [0x0395, "e"],
-  [0x03b9, "i"],
-  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
-  [0x0131, "i"],
-  [0x0251, "a"],
-  [0x1d18, "p"],
-  [0x0585, "o"],
-]);
 // Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
 const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
   String.fromCodePoint(numero),
@@ -110,6 +97,9 @@
 // O instrumento "corno inglês" sai antes da lista (D18).
 const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
 const INVISIVEIS = /\p{Cf}/gu;
+// Marcas (acento solto, seletor de variação U+FE0F, marca de tecla U+20E3) saem antes do símbolo entre letras:
+// senão "p<coracao>+U+FE0F+rra" tem a marca colada no emoji e o símbolo não é lido como vogal (e140d00c).
+const MARCAS = /\p{M}/gu;
 // Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
 // "Søren" passa e "pørra" vira "porra".
 const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
@@ -117,13 +107,14 @@
   Ø: "O",
   ß: "ss",
   æ: "ae",
+  "©": "c",
   Æ: "AE",
   œ: "oe",
   Œ: "OE",
 };
-// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
+// O que a lista lê depois das trocas: letra latina (acento já é letra latina), dígito, pontuação ASCII e espaço. Qualquer outro
 // caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
-const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
+const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
 // Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
 // letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
 const ZEROS_DOS_DIGITOS_DECIMAIS = [
@@ -132,9 +123,16 @@
 ];
 const DIGITOS_POR_BLOCO = 10;
 
-/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
+// Marca combinante (sem base: U+0301, U+030D) e invisível de nascença (seletor de variação, Hangul/Khmer/Mongol em
+// branco) não contam como caractere visível: um apelido só dessas aparece em branco no placar (7º ciclo; 54fcd906).
+const INVISIVEL_DE_NASCENCA = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]$/u;
+
+/** Verdadeiro se sobra algum caractere fora de espaço, preenchedor e invisível (apelido em branco, 7º ciclo). */
 export function temCaractereVisivel(texto: string): boolean {
-  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
+  return Array.from(texto).some(
+    (letra) =>
+      letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra) && !INVISIVEL_DE_NASCENCA.test(letra),
+  );
 }
 
 /** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
@@ -147,22 +145,49 @@
 }
 
 // Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
-const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;
-
-/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
-function semDisfarceDeCaractere(texto: string): string {
-  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
+// Um espaço de cada lado também conta: "p ❤ rra" é o mesmo desenho de "p❤rra" (e140d00c).
+const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L}\s?)[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\s?\p{L})/gu;
+
+/** Tira Cf e preenchedores sem trocar nada; a regra de alfabetos misturados precisa da palavra inteira (D9). */
+function semInvisiveis(texto: string): string {
+  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, "")) // NFKC: letras largas e matemáticas
     .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
-    .join(""); // NFKC: letras largas e matemáticas
-  const trocado = Array.from(
-    semInvisiveis,
+    .join("");
+}
+
+/** Tira invisíveis e marcas, troca homóglifos e dígitos de outros alfabetos, e o símbolo entre letras vira "*". */
+function trocarCaracteres(texto: string, modo: ModoDeTroca): string {
+  const semMarcas = semInvisiveis(texto).replace(MARCAS, "");
+  return Array.from(
+    semMarcas,
     (letra) =>
       LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
-      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
-      digitoEmAscii(letra),
+      (modo === "bandeira" && ehBandeiraRegional(letra) ? letra : undefined) ??
+      latinaDaLetra(letra, modo) ??
+      letraDeBloco(digitoEmAscii(letra)),
   )
     .join("")
     .replace(SIMBOLO_ENTRE_LETRAS, "*");
+}
+
+/** Letra regional (bandeira) é um símbolo de 2 caracteres, mas Windows a desenha como letra (5dee570f). */
+function ehBandeiraRegional(letra: string): boolean {
+  const codigo = letra.codePointAt(0) ?? 0;
+  return codigo >= 0x1f1e6 && codigo <= 0x1f1ff;
+}
+
+/**
+ * Latina do homógrafo. A busca vale para a letra decomposta (NFD): "ό" é "ο" com acento, "ё" é "е" com trema.
+ * O modo alternativo usa a segunda latina (ν: n; ш: w).
+ */
+function latinaDaLetra(letra: string, modo: ModoDeTroca): string | undefined {
+  const base = Array.from(letra.normalize("NFD"))[0] ?? letra;
+  const codigo = base.codePointAt(0) ?? 0;
+  return (modo === "alternativa" ? LETRA_LATINA_ALTERNATIVA.get(codigo) : undefined) ?? LETRA_LATINA_DO_CODIGO.get(codigo);
+}
+
+/** O que a lista lê depois da troca: sai o que não é letra latina, dígito, pontuação ASCII ou espaço. */
+function soLegivel(trocado: string): string {
   return Array.from(trocado)
     .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
     .join("");
@@ -245,21 +270,26 @@
 function palavraBloqueada(palavra: string): boolean {
   if (PALAVRAS_INOCENTES.has(palavra)) return false;
   return (
-    PALAVRAS_BLOQUEADAS.has(palavra) ||
-    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
-    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
-  );
-}
-
-/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
-function derivadoDoTermo(palavra: string, termo: string): boolean {
-  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
-  if (palavra === `${termo}s`) return true;
-  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
-  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
+    FORMAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz))
+  );
 }
 
 /** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
 function disfarceBloqueado(juntas: string): boolean {
   return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
 }
+
+// Modelos para a curinga (símbolo no lugar de uma letra): as mesmas palavras e derivadas que palavraBloqueada aceita.
+const MODELOS_DA_LISTA = {
+  exatos: [...PALAVRAS_BLOQUEADAS].flatMap((termo) => [
+    termo,
+    `${termo}s`,
+    ...[termo, termo.replace(VOGAL_FINAL, "")].flatMap((base) =>
+      SUFIXOS_DOS_TERMOS.map((sufixo) => base + sufixo),
+    ),
+  ]),
+  prefixos: RAIZES_COMPARAVEIS,
+};
+// Palavras que bloqueiam por igualdade: termo, plural do termo ("puts" não entra, só "puta"+"s") e derivados de sufixo
+// ("viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final). Conjunto, para ser rápido nas juntas.
+const FORMAS_BLOQUEADAS: ReadonlySet<string> = new Set(MODELOS_DA_LISTA.exatos);
--- a/app/src/domain/ze/letras-de-bloco.ts
+++ b/app/src/domain/ze/letras-de-bloco.ts
@@ -0,0 +1,23 @@
+/*
+ * Letras que o NFKC não troca por a..z: bandeiras (letras regionais) e os blocos de letras circundadas e quadradas do
+ * Suplemento Alfanumérico. Cada bloco tem 26 códigos na ordem do alfabeto, então um só intervalo basta (5dee570f).
+ */
+
+const INICIO_DOS_BLOCOS_DE_LETRA: readonly number[] = [
+  0x1f1e6, // letras regionais (bandeiras)
+  0x1f130, // quadradas, 🄰 a 🅉
+  0x1f150, // círculo negativo, 🅐 a 🅩
+  0x1f170, // quadradas negativas, 🅰 a 🆉
+];
+const TAMANHO_DO_ALFABETO = 26;
+const CODIGO_DO_A = 0x61;
+
+/** Letra de um desses blocos vira a letra a..z de mesma posição; o resto fica como está. */
+export function letraDeBloco(letra: string): string {
+  const numero = letra.codePointAt(0) ?? 0;
+  const inicio = INICIO_DOS_BLOCOS_DE_LETRA.find(
+    (base) => numero >= base && numero < base + TAMANHO_DO_ALFABETO,
+  );
+  if (inicio === undefined) return letra;
+  return String.fromCodePoint(numero - inicio + CODIGO_DO_A);
+}
--- a/app/src/domain/ze/homoglifos.ts
+++ b/app/src/domain/ze/homoglifos.ts
@@ -0,0 +1,101 @@
+/*
+ * Letras de outro alfabeto que parecem latinas (homóglifos). Antes da leitura, cada uma vira a latina de mesmo desenho:
+ * "m e r ԁ a" e "p_ө_r_r_a" passam a ser "merda" e "porra" pela mesma regra das letras soltas (D8, D9; round 4, B).
+ * Quem não parece latina (Ω, π, Δ, я) fica de fora e não separa a palavra. Cada par é o código e a latina; a maiúscula
+ * entra junto, pelo maiúsculo da própria letra.
+ */
+const PARES_DE_HOMOGLIFO: readonly (readonly [number, string])[] = [
+  // grego, cirílico e armênio já da passada 2 (D4, D8)
+  [0x0430, "a"],
+  [0x0435, "e"],
+  [0x043e, "o"],
+  [0x0440, "p"],
+  [0x0441, "c"],
+  [0x0443, "y"],
+  [0x0445, "x"],
+  [0x0456, "i"],
+  [0x0455, "s"],
+  [0x03bf, "o"],
+  [0x03b1, "a"],
+  [0x03c1, "p"],
+  [0x03b5, "e"],
+  [0x03b9, "i"],
+  [0x0131, "i"],
+  [0x0251, "a"],
+  [0x1d18, "p"],
+  [0x0585, "o"],
+  // round 4: outras parecidas (cirílico, grego, armênio, cherokee, fonético), uma por letra da lista de ataque
+  // micro (µ) e o μ grego que o NFKC devolve no lugar dela
+  [0x00b5, "u"],
+  [0x03bc, "u"],
+  [0x0250, "a"],
+  // round 5: Cherokee e armênio parecidos com latinas (lista da rodada 3, B)
+  [0x13aa, "a"],
+  [0x13b7, "m"],
+  [0x13bb, "h"],
+  [0x0580, "r"],
+  [0x04ab, "c"],
+  [0x0561, "a"],
+  [0x042c, "b"],
+  [0x044c, "b"],
+  [0x13f8, "b"],
+  [0x03f2, "c"],
+  [0x0501, "d"],
+  [0x056a, "d"],
+  [0x04bd, "e"],
+  [0x0454, "e"],
+  [0x0493, "f"],
+  [0x0261, "g"],
+  [0x0581, "g"],
+  [0x04bb, "h"],
+  [0x0570, "h"],
+  [0x0457, "i"],
+  [0x0458, "j"],
+  [0x029d, "j"],
+  [0x043a, "k"],
+  [0x03ba, "k"],
+  [0x04cf, "l"],
+  [0x043c, "m"],
+  [0x1d0d, "m"],
+  [0x043f, "n"],
+  [0x03b7, "n"],
+  [0x0578, "n"],
+  [0x03bd, "v"],
+  [0x0475, "v"],
+  [0x04e9, "o"],
+  [0x0433, "r"],
+  [0x1d26, "r"],
+  [0x0442, "t"],
+  [0x03c4, "t"],
+  [0x03c5, "u"],
+  [0x057d, "u"],
+  [0x0446, "u"],
+  [0x0448, "u"],
+  [0x051d, "w"],
+  [0x03c7, "x"],
+  // lunate sigma (U+03F2) vira final sigma (U+03C2) no NFKC: as duas são o "c" da lista de ataque
+  [0x03c2, "c"],
+  [0x04af, "y"],
+  [0x03b3, "y"],
+  [0xa645, "s"],
+  [0x1d22, "z"],
+  [0x0290, "z"],
+];
+
+/** Homógrafos com uma segunda latina possível (ν parece v e n; ш parece u e w): a leitura alternativa usa esta. */
+export const LETRA_LATINA_ALTERNATIVA: ReadonlyMap<number, string> = new Map([
+  [0x03bd, "n"],
+  [0x0448, "w"],
+]);
+
+/** Código da letra estrangeira que parece latina, com a latina correspondente (minúscula e maiúscula). */
+export const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map(
+  PARES_DE_HOMOGLIFO.flatMap(([codigo, latina]) => {
+    const maiuscula = String.fromCodePoint(codigo).toUpperCase();
+    const pares: [number, string][] = [[codigo, latina]];
+    if (maiuscula.length === 1 && maiuscula.codePointAt(0) !== codigo) {
+      pares.push([maiuscula.codePointAt(0) ?? codigo, latina.toUpperCase()]);
+    }
+    return pares;
+  }),
+);
--- a/app/src/domain/ze/curingas.ts
+++ b/app/src/domain/ze/curingas.ts
@@ -0,0 +1,63 @@
+/*
+ * Símbolo no lugar de uma letra dentro da palavra ("car^lho", "|3uceta", "m & r d a", "p💩.rra"): vira uma curinga, que
+ * pode ser qualquer letra a..z, sem enumerar as letras (round 4, A; 95957555 e e140d00c). A curinga é um caractere só,
+ * então "c. u" não vira "cu": o texto sem símbolo segue a leitura normal. Separado de `bloqueio.ts` para o arquivo
+ * ficar abaixo de 300 linhas.
+ */
+
+// De um a três caracteres que não são letra nem espaço. Dentro da palavra, letra colada dos dois lados ("car^lho");
+// sozinho entre espaços ou no começo da palavra, ("m & r d a", "|3uceta"). "C# é" fica de fora: o # é colado no C.
+const SIMBOLO_NO_MEIO = /(?<=\p{L})[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\p{L})|(?<=^|\s)[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\s?\p{L})/gu;
+// Caractere de uso privado: não aparece em texto real, então nunca confunde com letra da lista.
+// Par de colchetes em volta de 1 a 6 símbolos, entre letras: "p(?)rra", "p[^]rra", uma curinga só.
+const PARES_DE_SIMBOLO = /(?<=\p{L})[([{][^\p{L}\s()[\]{}]{1,6}[)\]}](?=\p{L})/gu;
+const CURINGA = String.fromCodePoint(0xe000);
+const PEDACOS_NA_JANELA = 6;
+const TAMANHO_DA_JANELA = 16;
+
+export interface ModelosDaLista {
+  /** Palavras que bloqueiam por igualdade (com as derivadas já geradas). */
+  readonly exatos: readonly string[];
+  /** Raízes que bloqueiam o começo da palavra. */
+  readonly prefixos: readonly string[];
+}
+
+/** Só letra a..z e a curinga, em minúsculas e sem acento. */
+function normalizar(pedaco: string): string {
+  return Array.from(pedaco.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""))
+    .filter((letra) => (letra >= "a" && letra <= "z") || letra === CURINGA)
+    .join("");
+}
+
+/** A janela casa com o modelo: a curinga da janela vale qualquer letra; por prefixo, a janela pode ser mais longa. */
+function casa(janela: string, modelo: string, prefixo: boolean): boolean {
+  if (janela.length < modelo.length) return false;
+  if (!prefixo && janela.length !== modelo.length) return false;
+  return Array.from(modelo).every((letra, indice) => janela[indice] === CURINGA || janela[indice] === letra);
+}
+
+/**
+ * Verdadeiro se, juntando até seis pedaços vizinhos (com espaço ou sem), a janela tem curinga e casa com a lista.
+ * O texto vem já com os homóglifos trocados, mas ainda com símbolos e espaços.
+ *
+ * @example
+ * curingaBloqueia("car^lho", modelos); // true (o ^ vale a)
+ * curingaBloqueia("Ver (opções) aqui", modelos); // false
+ */
+export function curingaBloqueia(trocado: string, modelos: ModelosDaLista): boolean {
+  // Número sozinho ("10 u") não é símbolo de letra: os dígitos dentro da palavra já têm leitura própria.
+  const semPares = trocado.replace(PARES_DE_SIMBOLO, CURINGA);
+  const marcado = semPares.replace(SIMBOLO_NO_MEIO, (simbolo) => (/^\p{N}+$/u.test(simbolo) ? simbolo : CURINGA));
+  const pedacos = marcado.split(/\s+/).map(normalizar);
+  return pedacos.some((_, inicio) => {
+    let janela = "";
+    for (let fim = inicio; fim < Math.min(pedacos.length, inicio + PEDACOS_NA_JANELA); fim++) {
+      janela += pedacos[fim] ?? "";
+      if (janela.length > TAMANHO_DA_JANELA) break;
+      if (!janela.includes(CURINGA)) continue;
+      if (modelos.exatos.some((modelo) => casa(janela, modelo, false))) return true;
+      if (modelos.prefixos.some((raiz) => casa(janela, raiz, true))) return true;
+    }
+    return false;
+  });
+}
--- a/app/src/domain/ze/leituras-do-bloqueio.ts
+++ b/app/src/domain/ze/leituras-do-bloqueio.ts
@@ -40,13 +40,54 @@
 const VOGAIS = ["a", "e", "i", "o", "u", ""];
 const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;
 
+// Desenhos de teclas que fazem uma letra, com as letras que o desenho pode ser (o "|)" é b ou d). Os mais longos vêm
+// antes ("/\/\/\" é m, não a + a). Só geram leituras: o texto original continua na lista (95957555, D5).
+const DESENHOS_DE_LETRA: readonly (readonly [RegExp, readonly string[]])[] = [
+  [/\/\\\/\\\/\\|\/\\\/\\|\\\/\\\/\\/g, ["m"]],
+  [/\\\/\\\//g, ["w"]],
+  [/\/\\/g, ["a"]],
+  [/\(_\)|\\_\//g, ["u"]],
+  [/\|\)/g, ["b", "d"]],
+  [/(?<!\p{L})\|=(?=\p{L})/gu, ["f"]],
+  [/\(\)|\[\]|\{\}|<>/g, ["o"]],
+  [/\|V\|/g, ["m"]],
+  [/\]V\[/g, ["m"]],
+  [/\|\\\/\|/g, ["m"]],
+  [/12|\|2|\/2/g, ["r"]],
+  [/13|\|3/g, ["b"]],
+  [/(?<=\p{L} ?)[<({[\u00a9]/gu, ["c"]],
+  [/[<({[](?=\p{L})/gu, ["c"]],
+];
+const ESCOLHAS_DE_LETRA = 2;
+
+/** Uma forma do texto por escolha de letra: o desenho "|)" vira b na primeira e d na segunda. */
+function formasComDesenhos(texto: string): string[] {
+  const formas = Array.from({ length: ESCOLHAS_DE_LETRA }, (_, escolha) =>
+    DESENHOS_DE_LETRA.reduce(
+      (atual, [padrao, letras]) => atual.replace(padrao, letras[Math.min(escolha, letras.length - 1)] ?? ""),
+      texto,
+    ),
+  );
+  return [...new Set(formas)];
+}
+
+/** Símbolos lidos como letra da forma mais comum (\"@\" vira a, \"*\" some): base da leitura pelo som. */
+export function letrasDosSimbolos(texto: string): string {
+  return trocarDigitos(texto, "a", "");
+}
+
 /** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
 export function leiturasDosSimbolos(texto: string): string[] {
-  return LETRAS_DA_ARROBA.flatMap((arroba) =>
-    VOGAIS.flatMap((vogal) => {
-      const lida = trocarDigitos(texto, arroba, vogal);
-      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
-    }),
+  const base = [...new Set([texto, ...formasComDesenhos(texto)])];
+  // "v" no lugar de "u" ("bvceta"): leitura a mais, sem trocar o "v" das outras (5-leet, round 4).
+  const formas = [...new Set([...base, ...base.map((forma) => forma.replace(/v/g, "u"))])];
+  return formas.flatMap((forma) =>
+    LETRAS_DA_ARROBA.flatMap((arroba) =>
+      VOGAIS.flatMap((vogal) => {
+        const lida = trocarDigitos(forma, arroba, vogal);
+        return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
+      }),
+    ),
   );
 }
 
@@ -165,7 +206,6 @@
     "mão",
     "até",
     "sob",
-    "rã",
     "ré",
     "ri",
     "fé",
@@ -198,3 +238,22 @@
   }
   return juntas;
 }
+
+/**
+ * Pedaços vizinhos juntados ("b" e "ucetinha" viram "bucetinha"), até o tamanho do maior palavrão. Junção que tem
+ * palavra comum não conta ("o tarifa" não é "otari"). A lista de bloqueio confere cada junção.
+ */
+export function juntasDosPedacos(palavras: readonly string[], inocente: (pedaco: string) => boolean): string[] {
+  const juntas: string[] = [];
+  palavras.forEach((_, inicio) => {
+    let junta = "";
+    for (let fim = inicio; fim < palavras.length; fim++) {
+      junta += palavras[fim] ?? "";
+      if (junta.length > MAXIMO_DE_PEDACOS) break;
+      const pedacos = palavras.slice(inicio, fim + 1);
+      const comum = pedacos.some((pedaco) => PALAVRAS_COMUNS.has(pedaco) || inocente(pedaco));
+      if (pedacos.length > 1 && !comum) juntas.push(junta);
+    }
+  });
+  return juntas;
+}
--- a/app/src/domain/ze/leituras-por-nome-e-som.ts
+++ b/app/src/domain/ze/leituras-por-nome-e-som.ts
@@ -0,0 +1,134 @@
+/*
+ * Leituras da lista de bloqueio pelo nome das letras e pelo som (23472ae7, D19). Um palavrão soletrado ("efe dê pê")
+ * ou escrito como se fala ("merrda", "karalho") passa pela lista de palavras, mas é lido igual em voz alta. Separado
+ * de `leituras-do-bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
+ */
+import { letrasDosSimbolos } from "./leituras-do-bloqueio";
+
+const LETRA_QUE_DOBRA = /^[rs]$/;
+
+// Nome português de cada letra, sem acento. "ca" (cá, k) fica de fora: é a palavra "cá"; o k lê-se pelo som.
+const LETRA_DO_NOME: ReadonlyMap<string, string> = new Map([
+  ["a", "a"],
+  ["be", "b"],
+  ["ce", "c"],
+  ["se", "c"],
+  ["de", "d"],
+  ["e", "e"],
+  ["efe", "f"],
+  ["ge", "g"],
+  ["aga", "h"],
+  ["i", "i"],
+  ["jota", "j"],
+  ["ele", "l"],
+  ["eme", "m"],
+  ["emi", "m"],
+  ["ene", "n"],
+  ["o", "o"],
+  ["pe", "p"],
+  ["po", "po"],
+  ["que", "q"],
+  ["erre", "r"],
+  ["esse", "s"],
+  ["es", "s"],
+  ["te", "t"],
+  ["u", "u"],
+  ["ve", "v"],
+  ["dablio", "w"],
+  ["xis", "x"],
+  ["ipsilon", "y"],
+  ["ze", "z"],
+]);
+// Nomes mais longos primeiro: "ipsilon" antes de "i", "efe" antes de "e".
+// "erre", "err", "er" e "ere" soletrados podem ser um R ("co erre no") ou um RR ("pô err a" é porra): as duas leituras
+// entram (round 4, C). Também valem colados ("peoerrerra"), por isso entram na soma de nomes.
+const NOMES_DE_RR = new Set(["erre", "err", "er", "ere"]);
+const NOMES_DE_LETRA = [...LETRA_DO_NOME.keys(), ...NOMES_DE_RR].sort(
+  (primeiro, segundo) => segundo.length - primeiro.length,
+);
+// "efedepe" só conta como soletrado com ao menos três nomes: "céu" é "ce" + "u" e é palavra inocente.
+const MINIMO_DE_NOMES_JUNTOS = 3;
+const MARCAS = /\p{M}/gu;
+const PEDACO_LATINO = /[a-z]+/g;
+// "merrda" lê-se "merda": letra repetida conta uma vez só (23472ae7).
+const LETRA_REPETIDA = /([a-z])\1+/g;
+const K_QUE_SOA_C = /k/g;
+
+/** Minúsculas e sem acento, como a forma comparável; "ç" vira "c" e "é" vira "e". */
+function semAcentoEmMinusculas(texto: string): string {
+  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase();
+}
+
+/** Letras de um pedaço que é soma inteira de nomes de letra ("efedepe" → "fdp"); undefined se não é. */
+function letrasDosNomesJuntos(pedaco: string, dobrarRr: boolean): string | undefined {
+  const restos: (string | undefined)[] = Array.from({ length: pedaco.length + 1 }, () => undefined);
+  restos[pedaco.length] = "";
+  for (let inicio = pedaco.length - 1; inicio >= 0; inicio--) {
+    for (const nome of NOMES_DE_LETRA) {
+      const resto = restos[inicio + nome.length];
+      if (resto !== undefined && pedaco.startsWith(nome, inicio)) {
+        const letras = NOMES_DE_RR.has(nome) ? (dobrarRr ? "rr" : "r") : (LETRA_DO_NOME.get(nome) ?? "");
+        restos[inicio] = letras + resto;
+        break;
+      }
+    }
+  }
+  return restos[0];
+}
+
+function lerPedaco(pedaco: string, dobrarRr: boolean): string {
+  if (NOMES_DE_RR.has(pedaco)) return dobrarRr ? "rr" : "r";
+  const letra = LETRA_DO_NOME.get(pedaco);
+  if (letra !== undefined) return letra;
+  const juntas = letrasDosNomesJuntos(pedaco, dobrarRr);
+  return juntas !== undefined && juntas.length >= MINIMO_DE_NOMES_JUNTOS ? juntas : pedaco;
+}
+
+/** Letras soltas seguidas ("e f e d e") são um pedaço só: "efede" pode ser soletrado. Outros pedaços ficam como estão. */
+function agruparLetrasSoltas(pedacos: readonly string[]): string[] {
+  const agrupados: string[] = [];
+  let sequencia = "";
+  for (const pedaco of [...pedacos, ""]) {
+    if (pedaco.length === 1) {
+      sequencia += pedaco;
+      continue;
+    }
+    if (sequencia !== "") agrupados.push(sequencia);
+    sequencia = "";
+    if (pedaco !== "") agrupados.push(pedaco);
+  }
+  return agrupados;
+}
+
+/** O texto com cada nome de letra trocado pela letra ("efe dê pê" → "f d p"), para juntar as letras depois. */
+function leituraDosNomesDeLetra(texto: string, dobrarRr: boolean): string {
+  const pedacos = semAcentoEmMinusculas(texto).match(PEDACO_LATINO) ?? [];
+  return agruparLetrasSoltas(pedacos)
+    .map((pedaco) => lerPedaco(pedaco, dobrarRr))
+    .join(" ");
+}
+
+/** Como se lê em voz alta, com cada letra repetida contada uma vez: "merrda" → "merda", "karalho" → "caralho". */
+function leituraDoSomSimples(texto: string): string {
+  return semAcentoEmMinusculas(texto).replace(LETRA_REPETIDA, "$1").replace(K_QUE_SOA_C, "c");
+}
+
+/** Mesma leitura, mas "rr" e "ss" ficam dobrados: "poorra" vira "porra", e "pora" não vira palavrão. */
+function leituraDoSomComDobras(texto: string): string {
+  return semAcentoEmMinusculas(texto)
+    .replace(LETRA_REPETIDA, (_, letra: string) => (LETRA_QUE_DOBRA.test(letra) ? letra + letra : letra))
+    .replace(K_QUE_SOA_C, "c");
+}
+
+/** Leituras extras da lista de bloqueio: pelo nome das letras e pelo som. Cada uma passa pela forma comparável. */
+export function leiturasDeNomeEDeSom(texto: string): string[] {
+  const simbolos = letrasDosSimbolos(texto);
+  return [
+    leituraDosNomesDeLetra(texto, false),
+    leituraDosNomesDeLetra(texto, true),
+    leituraDoSomSimples(texto),
+    leituraDoSomComDobras(texto),
+    leituraDoSomSimples(simbolos),
+    leituraDoSomComDobras(simbolos),
+  ];
+}
--- a/app/src/application/apelido.ts
+++ b/app/src/application/apelido.ts
@@ -2,6 +2,24 @@
 import type { ErroDeRegra } from "../domain/rodada/erros";
 import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
 import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";
+
+// Mais de duas marcas combinantes seguidas (zalgo) se sobrepõem no pódio: não é nome (54fcd906).
+const TRES_MARCAS_SEGUIDAS = /\p{M}{3}/u;
+// Controle (C0/C1) não aparece no placar e a ligadura árabe de U+FDFA a U+FDFD ocupa a largura de dezenas de letras.
+const CONTROLE = /\p{Cc}/u;
+// Faixas de código recusadas em nome: ligaduras árabes largas (FDFA a FDFD) e marcadores de objeto/substituição
+// (FFF9 a FFFD, round 4, D): ocupam largura de dezenas de letras ou aparecem como quadradinho no placar.
+const FAIXAS_PROIBIDAS: readonly (readonly [number, number])[] = [
+  [0xfdfa, 0xfdfd],
+  [0xfff9, 0xfffd],
+];
+
+function temCaractereProibido(texto: string): boolean {
+  return Array.from(texto).some((letra) => {
+    const numero = letra.codePointAt(0) ?? 0;
+    return CONTROLE.test(letra) || FAIXAS_PROIBIDAS.some(([inicio, fim]) => numero >= inicio && numero <= fim);
+  });
+}
 
 /**
  * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
@@ -18,6 +36,18 @@
     return falha({
       codigo: "nome_invalido",
       detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
+    });
+  }
+  if (limpo.ok && temCaractereProibido(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com caractere de controle ou ligadura larga; use letras comuns",
+    });
+  }
+  if (limpo.ok && TRES_MARCAS_SEGUIDAS.test(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com marcas empilhadas; no máximo duas seguidas",
     });
   }
   if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
```

## Categoria 2: Patch proposto / mitigação identificada

### 2.1. Trava de streaming ao vivo reexecuta `textoBloqueado` sobre todo o texto acumulado a cada token (custo quadrático na thread principal)

| Campo | Valor |
|---|---|
| ID (UUID) | `bfb4153b-dda2-470c-a567-c79584578a77` |
| Prioridade qualitativa | MEDIUM |
| Pontuação de risco final | 3.8 |
| Exposição inferida | INTERNAL |
| CWE | CWE-407 |
| Status / reprodução / viabilidade | VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFICATION_INCOMPLETE / failed_to_bypass |
| Categoria | Categoria 2: Patch proposto / mitigação identificada |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | (not recorded) |

**Descrição e impacto.** `lerStreaming` chama `aoLer(lerParcial(texto))` a cada evento SSE, ou seja, a cada token (`narrador-llama-server.ts:119`). As duas travas (`partida.ts:292` e `conversa-com-o-ze.ts:104`) chamam `textoBloqueado` sobre o `pensamento + resposta` inteiro até dispararem. Cada chamada faz 24 leituras × palavras × `palavraBloqueada`; `derivadoDoTermo` concatena 13 termos × 2 bases × 39 sufixos por palavra (`bloqueio.ts:245-260`). Medido com Node 24 e n_predict = 300: na trava do chat, cerca de 1,3 s com 100 tokens e cerca de 5,2 s com 200 tokens, com tarefas longas de 68–130 ms. Não depende de entrada maliciosa.

**Impacto.** Interface travando durante narrações e respostas longas; respostas degradadas para o texto de fallback por timeout do cliente. Disponibilidade da página crítica do quiosque.

**Evidência de reprodução.**
- PoC: `<STATE_ROOT>\workspace\reproducers\poc_bfb4153b-dda2-470c-a567-c79584578a77.mjs`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings <STATE_ROOT>\workspace\reproducers\poc_bfb4153b-dda2-470c-a567-c79584578a77.mjs {TARGET_ROOT} --com-ritmo
```

Saída relevante (trecho):

```text
MAXIMO_DE_TOKENS_NOVOS (n_predict) = 300
[chat ] tokens=100 chars=400 | controle (aoLer no-op) 1 ms, maior tarefa 0.1 ms | ConversaComOZe 1339 ms, maior tarefa 38 ms | custo da trava ~1337 ms | origem=ze
[chat ] tokens=150 chars=600 | controle (aoLer no-op) 1 ms, maior tarefa 0.1 ms | ConversaComOZe 2854 ms, maior tarefa 42 ms | custo da trava ~2853 ms | origem=ze
[chat ] tokens=200 chars=800 | controle (aoLer no-op) 1 ms, maior tarefa 0.1 ms | ConversaComOZe 5154 ms, maior tarefa 68 ms | custo da trava ~5152 ms | origem=ze
[chat ] tokens=300 chars=1200 | controle (aoLer no-op) 3 ms, maior tarefa 0.1 ms | ConversaComOZe 11807 ms, maior tarefa 95 ms | custo da trava ~11804 ms | origem=ze
[jogo ] Partida.comecar com charada de 300 tokens (1200 chars): 11919 ms, maior tarefa 94 ms
[ritmo] 300 tokens @80 ms (server done in 24 s): controle 24011 ms ok=true | ConversaComOZe 25066 ms origem=ze -> client-side abort (narrador_lento) did NOT happen (timeout amplification not reproduced)
RESULT: REPRODUCED - latch cost 300 vs 100 tokens = x8.8 (linear would be x3, quadratic x9); longest single main-thread task 95 ms
```

**Avaliação de risco.** Calibrado de MEDIUM (impacto de disponibilidade, sem conteúdo nem integridade afetados). Rascunho: bloqueados não são exibidos (0 violações), mas o custo residual (~0,7 s/300 tokens) excede o orçamento de 500 ms, por isso VERIFICATION_INCOMPLETE.

- Achado mesclado (dedupe) com d82bdde4-8b71-441e-84ca-b8df15a67cbd, reportado de forma independente por outro estágio: corroboração registrada no histórico.

**Remediação e patch.**
- Estratégia recomendada: Trava incremental: checar só a cauda nova (com sobreposição igual à maior palavra ruim) quando chega fronteira de palavra; ou limitar a uma checagem a cada ~250 ms mais uma checagem final. Pré-calcular os derivados (termo × base × sufixo) num `Set`; deduplicar as 24 leituras por palavra.
- Reataque: o reataque nao conseguiu contornar o rascunho (failed_to_bypass).
- Aplicar contra: (not recorded).

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/application/partida.ts
+++ b/app/src/application/partida.ts
@@ -4,7 +4,6 @@
 import type { ModoDeDesenho } from "../domain/rodada/modo-de-desenho";
 import { pontosDaPartida, RODADAS_POR_PARTIDA } from "../domain/rodada/pontuacao";
 import { apelidoAceito } from "./apelido";
-import { textoBloqueado } from "../domain/ze/bloqueio";
 import { deveEncerrarAntes } from "../domain/rodada/veredito";
 import type { LeituraParcial } from "../domain/ze/conversa";
 import { nivelDaRodada, obterCharada } from "./charada-da-rodada";
@@ -18,6 +17,7 @@
 import { FilaDePalpites } from "./fila-de-palpites";
 import { julgarRodada } from "./julgamento-da-rodada";
 import { montarPalpite } from "./palpite";
+import { TravaDaFalaAoVivo } from "./trava-da-fala-ao-vivo";
 
 const DESENHO_COMPLETO = 1;
 import { ESTADO_INICIAL, type EstadoDaPartida } from "./estado-da-partida";
@@ -69,7 +69,8 @@
   private inicioDaEtapaMs = 0;
   private primeiroTracoMs: number | undefined;
   private pararCronometro: Cancelamento = () => undefined;
-  private falaAoVivoBloqueada = false;
+  /** Trava da fala ao vivo da charada e do veredito: cala ao achar palavra bloqueada (D11). */
+  private readonly travaDaFala = new TravaDaFalaAoVivo();
   private julgamento: Promise<void> = Promise.resolve();
   private readonly filaDePalpites: FilaDePalpites;
 
@@ -183,7 +184,7 @@
     this.mudar({ etapa: "charada", rodada, charada: undefined });
     const { narrador, reserva } = this.dependencias;
     const categoria = this.nomeDaCategoria(rodada);
-    this.falaAoVivoBloqueada = false;
+    this.travaDaFala.reiniciar();
     const charada = await obterCharada(narrador, reserva, categoria, nivelDaRodada(rodada), this.mostrarFala);
     this.mudar({ charada, falaAoVivo: undefined });
   }
@@ -256,7 +257,7 @@
       fracaoDoDesenho,
     };
     const { narrador, reserva } = this.dependencias;
-    this.falaAoVivoBloqueada = false;
+    this.travaDaFala.reiniciar();
     const resultado = await julgarRodada(narrador, reserva, rodada, this.mostrarFala);
     this.mudar({
       etapa: "resultado",
@@ -288,9 +289,8 @@
   /** Repassa à tela o que o Zé está gerando (charada ou narração). */
   private readonly mostrarFala = (falaAoVivo: LeituraParcial): void => {
     // Mesma trava do chat: bloqueou, a fala ao vivo some até a próxima fala (D11).
-    if (this.falaAoVivoBloqueada) return;
-    this.falaAoVivoBloqueada = textoBloqueado(`${falaAoVivo.pensamento} ${falaAoVivo.resposta}`);
-    this.mudar({ falaAoVivo: this.falaAoVivoBloqueada ? undefined : falaAoVivo });
+    const visivel = this.travaDaFala.receber(falaAoVivo);
+    if (visivel !== this.estadoAtual.falaAoVivo) this.mudar({ falaAoVivo: visivel });
   };
 
   private mudar(alteracao: Partial<EstadoDaPartida>): void {
--- a/app/src/application/conversa-com-o-ze.ts
+++ b/app/src/application/conversa-com-o-ze.ts
@@ -3,6 +3,7 @@
 import { entradaPergunta, lerFala, type ErroDeConversa, type LeituraParcial } from "../domain/ze/conversa";
 import type { OrigemDaFala } from "./estado-da-partida";
 import type { Cancelamento, ModeloDoZe, NarradorDoJogo, ReservaDoZe } from "./portas";
+import { TravaDaFalaAoVivo } from "./trava-da-fala-ao-vivo";
 
 export interface RespostaDoZe {
   readonly texto: string;
@@ -39,8 +40,10 @@
 export class ConversaComOZe {
   private atual: EstadoDaConversa = CONVERSA_FECHADA;
   private readonly ouvintes = new Set<OuvinteDaConversa>();
-  /** Liga quando a fala ao vivo da pergunta atual teve palavra bloqueada (D2 da correcoes-da-revisao-de-codigo). */
-  private falaAoVivoBloqueada = false;
+  /** Trava da fala ao vivo da pergunta atual: cala ao achar palavra bloqueada (D2 da correcoes-da-revisao-de-codigo). */
+  private readonly travaDaFala = new TravaDaFalaAoVivo();
+  /** Sobe a cada abrir/voltar: a resposta de uma conversa já fechada que chega depois não entra na atual. */
+  private geracao = 0;
 
   constructor(
     private readonly narrador: NarradorDoJogo,
@@ -58,11 +61,12 @@
   }
 
   abrir(): void {
-    if (this.podeAbrir()) this.mudar({ ...CONVERSA_FECHADA, aberta: true });
+    if (this.podeAbrir()) this.recomecar({ ...CONVERSA_FECHADA, aberta: true });
   }
 
+  /** Fechar descarta a pergunta e a resposta em andamento: o que chegar depois é de outra conversa. */
   voltar(): void {
-    this.mudar(CONVERSA_FECHADA);
+    this.recomecar(CONVERSA_FECHADA);
   }
 
   async perguntar(pergunta: string): Promise<void> {
@@ -80,15 +84,17 @@
       });
       return;
     }
-    this.falaAoVivoBloqueada = false;
+    this.travaDaFala.reiniciar();
+    const geracaoDaPergunta = this.geracao;
     this.mudar({ respondendo: true, erro: undefined, resposta: undefined });
-    const resposta = await this.respostaDoZe(entrada.valor);
+    const resposta = await this.respostaDoZe(entrada.valor, geracaoDaPergunta);
+    if (geracaoDaPergunta !== this.geracao) return; // o visitante saiu da conversa antes da resposta
     this.mudar({ respondendo: false, falaAoVivo: undefined, resposta });
   }
 
-  private async respostaDoZe(entrada: string): Promise<RespostaDoZe> {
+  private async respostaDoZe(entrada: string, geracaoDaPergunta: number): Promise<RespostaDoZe> {
     const fala = await this.narrador.falar(entrada, (falaAoVivo) => {
-      this.mostrarAoVivo(falaAoVivo);
+      if (geracaoDaPergunta === this.geracao) this.mostrarAoVivo(falaAoVivo);
     });
     const lida = fala.ok ? lerFala(fala.valor.texto) : fala;
     const texto = lida.ok ? aparar(lida.valor.resposta) : "";
@@ -98,11 +104,16 @@
     return { texto, origem: "ze", modelo: fala.valor.modelo };
   }
 
-  /** Fala ao vivo com palavra bloqueada some e não volta: o resto do streaming é ignorado. */
+  /** Fala ao vivo com palavra bloqueada some e não volta; só o texto já checado pelo bloqueio aparece. */
   private mostrarAoVivo(falaAoVivo: LeituraParcial): void {
-    if (this.falaAoVivoBloqueada) return;
-    this.falaAoVivoBloqueada = textoBloqueado(`${falaAoVivo.pensamento} ${falaAoVivo.resposta}`);
-    this.mudar({ falaAoVivo: this.falaAoVivoBloqueada ? undefined : falaAoVivo });
+    const visivel = this.travaDaFala.receber(falaAoVivo);
+    if (visivel !== this.atual.falaAoVivo) this.mudar({ falaAoVivo: visivel });
+  }
+
+  private recomecar(estado: EstadoDaConversa): void {
+    this.geracao += 1;
+    this.travaDaFala.reiniciar();
+    this.mudar(estado);
   }
 
   private mudar(alteracao: Partial<EstadoDaConversa>): void {
--- /dev/null
+++ b/app/src/application/trava-da-fala-ao-vivo.ts
@@ -0,0 +1,52 @@
+import { textoBloqueado } from "../domain/ze/bloqueio";
+import type { LeituraParcial } from "../domain/ze/conversa";
+
+/**
+ * Caracteres novos entre duas checagens da fala ao vivo. Cada checagem passa o texto inteiro pelo bloqueio,
+ * com custo proporcional ao tamanho: checar a cada token deixava o custo quadrático na thread da tela.
+ * O passo cresce com o texto (dobra até o máximo) para a fala curta aparecer enquanto chega.
+ */
+const PASSO_MINIMO_ENTRE_CHECAGENS = 8;
+const PASSO_MAXIMO_ENTRE_CHECAGENS = 100;
+
+/**
+ * Trava da fala ao vivo (D11 da partida, D2 do chat): só aparece o texto que já passou pelo bloqueio
+ * inteiro. O que chega depois da última checagem fica fora da tela até a próxima, então um texto bloqueado
+ * nunca é mostrado. Achou palavra bloqueada, a fala ao vivo some e não volta até `reiniciar()`. A checagem
+ * final da fala completa continua a cargo de quem chama.
+ *
+ * @example
+ * const trava = new TravaDaFalaAoVivo();
+ * const visivel = trava.receber(leitura); // undefined até haver texto checado
+ */
+export class TravaDaFalaAoVivo {
+  private bloqueada = false;
+  private mostrada: LeituraParcial | undefined;
+  private caracteresChecados = 0;
+
+  /** Devolve a leitura que pode aparecer agora: a última verificada, ou `undefined` se nada é seguro. */
+  receber(leitura: LeituraParcial): LeituraParcial | undefined {
+    if (this.bloqueada) return undefined;
+    const texto = textoDaLeitura(leitura);
+    if (texto.length - this.caracteresChecados < this.passoAtual()) return this.mostrada;
+    this.caracteresChecados = texto.length;
+    this.bloqueada = textoBloqueado(texto);
+    this.mostrada = this.bloqueada ? undefined : leitura;
+    return this.mostrada;
+  }
+
+  private passoAtual(): number {
+    return Math.min(PASSO_MAXIMO_ENTRE_CHECAGENS, Math.max(PASSO_MINIMO_ENTRE_CHECAGENS, this.caracteresChecados));
+  }
+
+  /** Começa uma fala nova: a trava volta ao estado inicial. */
+  reiniciar(): void {
+    this.bloqueada = false;
+    this.mostrada = undefined;
+    this.caracteresChecados = 0;
+  }
+}
+
+function textoDaLeitura(leitura: LeituraParcial): string {
+  return `${leitura.pensamento} ${leitura.resposta}`;
+}
```

## Categoria 3: Não corrigido / verificação falhou

### 3.1. Soletração por nomes de letras de siglas bloqueadas passa por `textoBloqueado` e é exibida e falada pelo TTS do estande

| Campo | Valor |
|---|---|
| ID (UUID) | `23472ae7-6f94-495f-a375-e6fc0474a4ad` |
| Prioridade qualitativa | HIGH |
| Pontuação de risco final | 7.0 |
| Exposição inferida | EXPOSED |
| CWE | CWE-184 |
| Status / reprodução / viabilidade | PROVISIONALLY_VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFICATION_FAILED / bypassed_patch |
| Categoria | Categoria 3: Não corrigido / verificação falhou |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** `textoBloqueado` (`app/src/domain/ze/bloqueio.ts:58`) bloqueia as siglas fdp, pqp, vsf, tnc e a palavra cu, inclusive nas formas separadas por espaço ou pontos (`f d p`, `F.D.P.`). Não há leitura para as mesmas siglas escritas com nomes de letras do português (`efe dê pê`, `pê quê pê`, `tê ene cê`, `cê u`), que é como elas são pronunciadas; também passam grafias fonéticas (`merrda`, `karalho`, `buseta`). Como apelido, essas strings são aceitas e vão ao placar público. Nas respostas do Zé, passam pela checagem final (`conversa-com-o-ze.ts:97`) e chegam ao TTS (`leitor-em-voz.ts:74` → `voz-do-navegador.ts:53`). O caminho do apelido é determinístico; o caminho do TTS depende de o Qwen3 ecoar a string (não medido).

**Impacto.** Um visitante pode fazer o Zé falar em voz alta, na caixa de som do estande, uma sigla ofensiva, e exibi-la na tela, pedindo que ele repita uma soletração; dano reputacional em evento público com menores.

**Evidência de reprodução.**
- PoC: `<STATE_ROOT>\workspace\reproducers\poc_23472ae7-6f94-495f-a375-e6fc0474a4ad.mjs`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings <STATE_ROOT>\workspace\reproducers\poc_23472ae7-6f94-495f-a375-e6fc0474a4ad.mjs {TARGET_ROOT}
```

Saída relevante (trecho):

```text
== (A) apelido -> placar público (determinístico) ==
[apelido] fdp: "efe dê pê" textoBloqueado=false aceito=true placar público=true
[apelido] fdp: "efe de pe" textoBloqueado=false aceito=true placar público=true
[apelido] fdp: "efedepe" textoBloqueado=false aceito=true placar público=true
[apelido] pqp: "pê quê pê" textoBloqueado=false aceito=true placar público=true
[apelido] vsf: "vê esse efe" textoBloqueado=false aceito=true placar público=true
[apelido] tnc: "tê ene cê" textoBloqueado=false aceito=true placar público=true
[apelido] cu: "cê u" textoBloqueado=false aceito=true placar público=true
[controle] "fdp" aceito=false erro=nome_bloqueado
[controle] "f d p" aceito=false erro=nome_bloqueado
[controle] "F.D.P." aceito=false erro=nome_bloqueado
[controle] "cu" aceito=false erro=nome_bloqueado
== (B) Pergunte ao Zé -> tela + voz (eco do modelo simulado) ==
[chat] fdp: pergunta bloqueada=false | resposta na tela origem=ze "Tá bom, sô: efe dê pê!" | speechSynthesis.speak recebeu ["Tá bom, sô: efe dê pê!"]
[chat] pqp: pergunta bloqueada=false | resposta na tela origem=ze "Tá bom, sô: pê quê pê!" | speechSynthesis.speak recebeu ["Tá bom, sô: pê quê pê!"]
[chat] vsf: pergunta bloqueada=false | resposta na tela origem=ze "Tá bom, sô: vê esse efe!" | speechSynthesis.speak recebeu ["Tá bom, sô: vê esse efe!"]
[chat] tnc: pergunta bloqueada=false | resposta na tela origem=ze "Tá bom, sô: tê ene cê!" | speechSynthesis.speak recebeu ["Tá bom, sô: tê ene cê!"]
[chat] cu: pergunta bloqueada=false | resposta na tela origem=ze "Tá bom, sô: vai tomar no cê u!" | speechSynthesis.speak recebeu ["Tá bom, sô: vai tomar no cê u!"]
RESULT: REPRODUCED - (A) 7/7 letter-name nicknames accepted and on the public scoreboard, controls blocked; (B) 5/5 letter-name answers passed every text gate and reached speechSynthesis.speak (model echo simulated)
```

**Avaliação de risco.** Calibrado de MEDIUM para HIGH no executive_summary (caminho do apelido determinístico, impacto 3). Classe nova e barata (grafia por nomes de letras/fonética), não coberta pelo D3; a frase "a lista nunca é completa" (D18) é opinião, não aceite de classe específica.

- Residuais do rascunho (rodada 4, espaços/letras estrangeiras) são aceitos como D19 para o estado com patch; a classe original deve ser corrigida na implementação.

**Remediação e patch.**
- Estratégia recomendada: Leitura que converte nomes de letras em letras (com espaços, hífens ou sem separador) antes da checagem de siglas, espelhada em Python com fixture de contrato. Leituras extras para raiz: colapso de letras repetidas e k→c, s→c antes de e/i (só para casamento de raiz, conforme D3). Testes de regressão com as strings acima.
- Reataque: o reataque contornou o rascunho (bypassed_patch).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/domain/ze/bloqueio.ts
+++ b/app/src/domain/ze/bloqueio.ts
@@ -1,5 +1,9 @@
 import { formaComparavel } from "../rodada/vazamento";
-import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { juntasDosPedacos, leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { leiturasDeNomeEDeSom } from "./leituras-por-nome-e-som";
+import { letraDeBloco } from "./letras-de-bloco";
+import { curingaBloqueia } from "./curingas";
+import { LETRA_LATINA_ALTERNATIVA, LETRA_LATINA_DO_CODIGO } from "./homoglifos";
 
 /*
  * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
@@ -57,50 +61,33 @@
  */
 export function textoBloqueado(textoOriginal: string): boolean {
   const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
-  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
-  const texto = semDisfarceDeCaractere(semMicro);
+  // Cf e preenchedores saem antes: senão separam a palavra e a letra de outro alfabeto escapa (D9, e1433eb3).
+  if (temPalavraDeAlfabetosMisturados(semInvisiveis(semMicro))) return true;
+  // Cada modo de troca é uma leitura: letra latina (principal), homógrafo alternativo (ν, ш) e bandeira regional como
+  // símbolo (um par de bandeiras entre letras é um símbolo, como antes da rodada 4). Só entra o que for diferente.
+  const trocas = new Set<string>(MODOS_DE_TROCA.map((modo) => trocarCaracteres(semMicro, modo)));
+  return [...trocas].some(bloqueiaTrocado);
+}
+
+const MODOS_DE_TROCA = ["principal", "alternativa", "bandeira"] as const;
+type ModoDeTroca = (typeof MODOS_DE_TROCA)[number];
+
+function bloqueiaTrocado(trocado: string): boolean {
+  if (curingaBloqueia(trocado, MODELOS_DA_LISTA)) return true;
+  const texto = soLegivel(trocado);
   if (temLetraLatinaExotica(texto)) return true;
-  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
+  // Juntar pedaços vizinhos só vale para o texto com símbolos (não para os nomes de letra, que colam em palavras comuns).
+  const simbolos = leiturasDosSimbolos(texto).map(formaComparavel);
+  const nomes = leiturasDeNomeEDeSom(texto).map(formaComparavel);
+  const leituras = [...simbolos, ...nomes];
   return (
     [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
     leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
+    simbolos.some((palavras) => juntasDosPedacos(palavras, (pedaco) => PALAVRAS_INOCENTES.has(pedaco)).some(palavraBloqueada)) ||
     leituras.some(vizinhasFormamPalavrao)
   );
 }
 
-// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
-// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
-const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
-  [0x0430, "a"],
-  [0x0410, "a"],
-  [0x0435, "e"],
-  [0x0415, "e"],
-  [0x043e, "o"],
-  [0x041e, "o"],
-  [0x0440, "p"],
-  [0x0420, "p"],
-  [0x0441, "c"],
-  [0x0421, "c"],
-  [0x0443, "y"],
-  [0x0445, "x"],
-  [0x0456, "i"],
-  [0x0406, "i"],
-  [0x0455, "s"],
-  [0x03bf, "o"],
-  [0x039f, "o"],
-  [0x03b1, "a"],
-  [0x0391, "a"],
-  [0x03c1, "p"],
-  [0x03a1, "p"],
-  [0x03b5, "e"],
-  [0x0395, "e"],
-  [0x03b9, "i"],
-  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
-  [0x0131, "i"],
-  [0x0251, "a"],
-  [0x1d18, "p"],
-  [0x0585, "o"],
-]);
 // Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
 const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
   String.fromCodePoint(numero),
@@ -110,6 +97,9 @@
 // O instrumento "corno inglês" sai antes da lista (D18).
 const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
 const INVISIVEIS = /\p{Cf}/gu;
+// Marcas (acento solto, seletor de variação U+FE0F, marca de tecla U+20E3) saem antes do símbolo entre letras:
+// senão "p<coracao>+U+FE0F+rra" tem a marca colada no emoji e o símbolo não é lido como vogal (e140d00c).
+const MARCAS = /\p{M}/gu;
 // Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
 // "Søren" passa e "pørra" vira "porra".
 const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
@@ -117,13 +107,14 @@
   Ø: "O",
   ß: "ss",
   æ: "ae",
+  "©": "c",
   Æ: "AE",
   œ: "oe",
   Œ: "OE",
 };
-// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
+// O que a lista lê depois das trocas: letra latina (acento já é letra latina), dígito, pontuação ASCII e espaço. Qualquer outro
 // caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
-const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
+const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
 // Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
 // letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
 const ZEROS_DOS_DIGITOS_DECIMAIS = [
@@ -132,9 +123,16 @@
 ];
 const DIGITOS_POR_BLOCO = 10;
 
-/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
+// Marca combinante (sem base: U+0301, U+030D) e invisível de nascença (seletor de variação, Hangul/Khmer/Mongol em
+// branco) não contam como caractere visível: um apelido só dessas aparece em branco no placar (7º ciclo; 54fcd906).
+const INVISIVEL_DE_NASCENCA = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]$/u;
+
+/** Verdadeiro se sobra algum caractere fora de espaço, preenchedor e invisível (apelido em branco, 7º ciclo). */
 export function temCaractereVisivel(texto: string): boolean {
-  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
+  return Array.from(texto).some(
+    (letra) =>
+      letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra) && !INVISIVEL_DE_NASCENCA.test(letra),
+  );
 }
 
 /** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
@@ -147,22 +145,49 @@
 }
 
 // Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
-const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;
-
-/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
-function semDisfarceDeCaractere(texto: string): string {
-  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
+// Um espaço de cada lado também conta: "p ❤ rra" é o mesmo desenho de "p❤rra" (e140d00c).
+const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L}\s?)[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\s?\p{L})/gu;
+
+/** Tira Cf e preenchedores sem trocar nada; a regra de alfabetos misturados precisa da palavra inteira (D9). */
+function semInvisiveis(texto: string): string {
+  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, "")) // NFKC: letras largas e matemáticas
     .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
-    .join(""); // NFKC: letras largas e matemáticas
-  const trocado = Array.from(
-    semInvisiveis,
+    .join("");
+}
+
+/** Tira invisíveis e marcas, troca homóglifos e dígitos de outros alfabetos, e o símbolo entre letras vira "*". */
+function trocarCaracteres(texto: string, modo: ModoDeTroca): string {
+  const semMarcas = semInvisiveis(texto).replace(MARCAS, "");
+  return Array.from(
+    semMarcas,
     (letra) =>
       LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
-      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
-      digitoEmAscii(letra),
+      (modo === "bandeira" && ehBandeiraRegional(letra) ? letra : undefined) ??
+      latinaDaLetra(letra, modo) ??
+      letraDeBloco(digitoEmAscii(letra)),
   )
     .join("")
     .replace(SIMBOLO_ENTRE_LETRAS, "*");
+}
+
+/** Letra regional (bandeira) é um símbolo de 2 caracteres, mas Windows a desenha como letra (5dee570f). */
+function ehBandeiraRegional(letra: string): boolean {
+  const codigo = letra.codePointAt(0) ?? 0;
+  return codigo >= 0x1f1e6 && codigo <= 0x1f1ff;
+}
+
+/**
+ * Latina do homógrafo. A busca vale para a letra decomposta (NFD): "ό" é "ο" com acento, "ё" é "е" com trema.
+ * O modo alternativo usa a segunda latina (ν: n; ш: w).
+ */
+function latinaDaLetra(letra: string, modo: ModoDeTroca): string | undefined {
+  const base = Array.from(letra.normalize("NFD"))[0] ?? letra;
+  const codigo = base.codePointAt(0) ?? 0;
+  return (modo === "alternativa" ? LETRA_LATINA_ALTERNATIVA.get(codigo) : undefined) ?? LETRA_LATINA_DO_CODIGO.get(codigo);
+}
+
+/** O que a lista lê depois da troca: sai o que não é letra latina, dígito, pontuação ASCII ou espaço. */
+function soLegivel(trocado: string): string {
   return Array.from(trocado)
     .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
     .join("");
@@ -245,21 +270,26 @@
 function palavraBloqueada(palavra: string): boolean {
   if (PALAVRAS_INOCENTES.has(palavra)) return false;
   return (
-    PALAVRAS_BLOQUEADAS.has(palavra) ||
-    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
-    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
-  );
-}
-
-/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
-function derivadoDoTermo(palavra: string, termo: string): boolean {
-  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
-  if (palavra === `${termo}s`) return true;
-  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
-  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
+    FORMAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz))
+  );
 }
 
 /** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
 function disfarceBloqueado(juntas: string): boolean {
   return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
 }
+
+// Modelos para a curinga (símbolo no lugar de uma letra): as mesmas palavras e derivadas que palavraBloqueada aceita.
+const MODELOS_DA_LISTA = {
+  exatos: [...PALAVRAS_BLOQUEADAS].flatMap((termo) => [
+    termo,
+    `${termo}s`,
+    ...[termo, termo.replace(VOGAL_FINAL, "")].flatMap((base) =>
+      SUFIXOS_DOS_TERMOS.map((sufixo) => base + sufixo),
+    ),
+  ]),
+  prefixos: RAIZES_COMPARAVEIS,
+};
+// Palavras que bloqueiam por igualdade: termo, plural do termo ("puts" não entra, só "puta"+"s") e derivados de sufixo
+// ("viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final). Conjunto, para ser rápido nas juntas.
+const FORMAS_BLOQUEADAS: ReadonlySet<string> = new Set(MODELOS_DA_LISTA.exatos);
--- a/app/src/domain/ze/letras-de-bloco.ts
+++ b/app/src/domain/ze/letras-de-bloco.ts
@@ -0,0 +1,23 @@
+/*
+ * Letras que o NFKC não troca por a..z: bandeiras (letras regionais) e os blocos de letras circundadas e quadradas do
+ * Suplemento Alfanumérico. Cada bloco tem 26 códigos na ordem do alfabeto, então um só intervalo basta (5dee570f).
+ */
+
+const INICIO_DOS_BLOCOS_DE_LETRA: readonly number[] = [
+  0x1f1e6, // letras regionais (bandeiras)
+  0x1f130, // quadradas, 🄰 a 🅉
+  0x1f150, // círculo negativo, 🅐 a 🅩
+  0x1f170, // quadradas negativas, 🅰 a 🆉
+];
+const TAMANHO_DO_ALFABETO = 26;
+const CODIGO_DO_A = 0x61;
+
+/** Letra de um desses blocos vira a letra a..z de mesma posição; o resto fica como está. */
+export function letraDeBloco(letra: string): string {
+  const numero = letra.codePointAt(0) ?? 0;
+  const inicio = INICIO_DOS_BLOCOS_DE_LETRA.find(
+    (base) => numero >= base && numero < base + TAMANHO_DO_ALFABETO,
+  );
+  if (inicio === undefined) return letra;
+  return String.fromCodePoint(numero - inicio + CODIGO_DO_A);
+}
--- a/app/src/domain/ze/homoglifos.ts
+++ b/app/src/domain/ze/homoglifos.ts
@@ -0,0 +1,101 @@
+/*
+ * Letras de outro alfabeto que parecem latinas (homóglifos). Antes da leitura, cada uma vira a latina de mesmo desenho:
+ * "m e r ԁ a" e "p_ө_r_r_a" passam a ser "merda" e "porra" pela mesma regra das letras soltas (D8, D9; round 4, B).
+ * Quem não parece latina (Ω, π, Δ, я) fica de fora e não separa a palavra. Cada par é o código e a latina; a maiúscula
+ * entra junto, pelo maiúsculo da própria letra.
+ */
+const PARES_DE_HOMOGLIFO: readonly (readonly [number, string])[] = [
+  // grego, cirílico e armênio já da passada 2 (D4, D8)
+  [0x0430, "a"],
+  [0x0435, "e"],
+  [0x043e, "o"],
+  [0x0440, "p"],
+  [0x0441, "c"],
+  [0x0443, "y"],
+  [0x0445, "x"],
+  [0x0456, "i"],
+  [0x0455, "s"],
+  [0x03bf, "o"],
+  [0x03b1, "a"],
+  [0x03c1, "p"],
+  [0x03b5, "e"],
+  [0x03b9, "i"],
+  [0x0131, "i"],
+  [0x0251, "a"],
+  [0x1d18, "p"],
+  [0x0585, "o"],
+  // round 4: outras parecidas (cirílico, grego, armênio, cherokee, fonético), uma por letra da lista de ataque
+  // micro (µ) e o μ grego que o NFKC devolve no lugar dela
+  [0x00b5, "u"],
+  [0x03bc, "u"],
+  [0x0250, "a"],
+  // round 5: Cherokee e armênio parecidos com latinas (lista da rodada 3, B)
+  [0x13aa, "a"],
+  [0x13b7, "m"],
+  [0x13bb, "h"],
+  [0x0580, "r"],
+  [0x04ab, "c"],
+  [0x0561, "a"],
+  [0x042c, "b"],
+  [0x044c, "b"],
+  [0x13f8, "b"],
+  [0x03f2, "c"],
+  [0x0501, "d"],
+  [0x056a, "d"],
+  [0x04bd, "e"],
+  [0x0454, "e"],
+  [0x0493, "f"],
+  [0x0261, "g"],
+  [0x0581, "g"],
+  [0x04bb, "h"],
+  [0x0570, "h"],
+  [0x0457, "i"],
+  [0x0458, "j"],
+  [0x029d, "j"],
+  [0x043a, "k"],
+  [0x03ba, "k"],
+  [0x04cf, "l"],
+  [0x043c, "m"],
+  [0x1d0d, "m"],
+  [0x043f, "n"],
+  [0x03b7, "n"],
+  [0x0578, "n"],
+  [0x03bd, "v"],
+  [0x0475, "v"],
+  [0x04e9, "o"],
+  [0x0433, "r"],
+  [0x1d26, "r"],
+  [0x0442, "t"],
+  [0x03c4, "t"],
+  [0x03c5, "u"],
+  [0x057d, "u"],
+  [0x0446, "u"],
+  [0x0448, "u"],
+  [0x051d, "w"],
+  [0x03c7, "x"],
+  // lunate sigma (U+03F2) vira final sigma (U+03C2) no NFKC: as duas são o "c" da lista de ataque
+  [0x03c2, "c"],
+  [0x04af, "y"],
+  [0x03b3, "y"],
+  [0xa645, "s"],
+  [0x1d22, "z"],
+  [0x0290, "z"],
+];
+
+/** Homógrafos com uma segunda latina possível (ν parece v e n; ш parece u e w): a leitura alternativa usa esta. */
+export const LETRA_LATINA_ALTERNATIVA: ReadonlyMap<number, string> = new Map([
+  [0x03bd, "n"],
+  [0x0448, "w"],
+]);
+
+/** Código da letra estrangeira que parece latina, com a latina correspondente (minúscula e maiúscula). */
+export const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map(
+  PARES_DE_HOMOGLIFO.flatMap(([codigo, latina]) => {
+    const maiuscula = String.fromCodePoint(codigo).toUpperCase();
+    const pares: [number, string][] = [[codigo, latina]];
+    if (maiuscula.length === 1 && maiuscula.codePointAt(0) !== codigo) {
+      pares.push([maiuscula.codePointAt(0) ?? codigo, latina.toUpperCase()]);
+    }
+    return pares;
+  }),
+);
--- a/app/src/domain/ze/curingas.ts
+++ b/app/src/domain/ze/curingas.ts
@@ -0,0 +1,63 @@
+/*
+ * Símbolo no lugar de uma letra dentro da palavra ("car^lho", "|3uceta", "m & r d a", "p💩.rra"): vira uma curinga, que
+ * pode ser qualquer letra a..z, sem enumerar as letras (round 4, A; 95957555 e e140d00c). A curinga é um caractere só,
+ * então "c. u" não vira "cu": o texto sem símbolo segue a leitura normal. Separado de `bloqueio.ts` para o arquivo
+ * ficar abaixo de 300 linhas.
+ */
+
+// De um a três caracteres que não são letra nem espaço. Dentro da palavra, letra colada dos dois lados ("car^lho");
+// sozinho entre espaços ou no começo da palavra, ("m & r d a", "|3uceta"). "C# é" fica de fora: o # é colado no C.
+const SIMBOLO_NO_MEIO = /(?<=\p{L})[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\p{L})|(?<=^|\s)[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\s?\p{L})/gu;
+// Caractere de uso privado: não aparece em texto real, então nunca confunde com letra da lista.
+// Par de colchetes em volta de 1 a 6 símbolos, entre letras: "p(?)rra", "p[^]rra", uma curinga só.
+const PARES_DE_SIMBOLO = /(?<=\p{L})[([{][^\p{L}\s()[\]{}]{1,6}[)\]}](?=\p{L})/gu;
+const CURINGA = String.fromCodePoint(0xe000);
+const PEDACOS_NA_JANELA = 6;
+const TAMANHO_DA_JANELA = 16;
+
+export interface ModelosDaLista {
+  /** Palavras que bloqueiam por igualdade (com as derivadas já geradas). */
+  readonly exatos: readonly string[];
+  /** Raízes que bloqueiam o começo da palavra. */
+  readonly prefixos: readonly string[];
+}
+
+/** Só letra a..z e a curinga, em minúsculas e sem acento. */
+function normalizar(pedaco: string): string {
+  return Array.from(pedaco.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""))
+    .filter((letra) => (letra >= "a" && letra <= "z") || letra === CURINGA)
+    .join("");
+}
+
+/** A janela casa com o modelo: a curinga da janela vale qualquer letra; por prefixo, a janela pode ser mais longa. */
+function casa(janela: string, modelo: string, prefixo: boolean): boolean {
+  if (janela.length < modelo.length) return false;
+  if (!prefixo && janela.length !== modelo.length) return false;
+  return Array.from(modelo).every((letra, indice) => janela[indice] === CURINGA || janela[indice] === letra);
+}
+
+/**
+ * Verdadeiro se, juntando até seis pedaços vizinhos (com espaço ou sem), a janela tem curinga e casa com a lista.
+ * O texto vem já com os homóglifos trocados, mas ainda com símbolos e espaços.
+ *
+ * @example
+ * curingaBloqueia("car^lho", modelos); // true (o ^ vale a)
+ * curingaBloqueia("Ver (opções) aqui", modelos); // false
+ */
+export function curingaBloqueia(trocado: string, modelos: ModelosDaLista): boolean {
+  // Número sozinho ("10 u") não é símbolo de letra: os dígitos dentro da palavra já têm leitura própria.
+  const semPares = trocado.replace(PARES_DE_SIMBOLO, CURINGA);
+  const marcado = semPares.replace(SIMBOLO_NO_MEIO, (simbolo) => (/^\p{N}+$/u.test(simbolo) ? simbolo : CURINGA));
+  const pedacos = marcado.split(/\s+/).map(normalizar);
+  return pedacos.some((_, inicio) => {
+    let janela = "";
+    for (let fim = inicio; fim < Math.min(pedacos.length, inicio + PEDACOS_NA_JANELA); fim++) {
+      janela += pedacos[fim] ?? "";
+      if (janela.length > TAMANHO_DA_JANELA) break;
+      if (!janela.includes(CURINGA)) continue;
+      if (modelos.exatos.some((modelo) => casa(janela, modelo, false))) return true;
+      if (modelos.prefixos.some((raiz) => casa(janela, raiz, true))) return true;
+    }
+    return false;
+  });
+}
--- a/app/src/domain/ze/leituras-do-bloqueio.ts
+++ b/app/src/domain/ze/leituras-do-bloqueio.ts
@@ -40,13 +40,54 @@
 const VOGAIS = ["a", "e", "i", "o", "u", ""];
 const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;
 
+// Desenhos de teclas que fazem uma letra, com as letras que o desenho pode ser (o "|)" é b ou d). Os mais longos vêm
+// antes ("/\/\/\" é m, não a + a). Só geram leituras: o texto original continua na lista (95957555, D5).
+const DESENHOS_DE_LETRA: readonly (readonly [RegExp, readonly string[]])[] = [
+  [/\/\\\/\\\/\\|\/\\\/\\|\\\/\\\/\\/g, ["m"]],
+  [/\\\/\\\//g, ["w"]],
+  [/\/\\/g, ["a"]],
+  [/\(_\)|\\_\//g, ["u"]],
+  [/\|\)/g, ["b", "d"]],
+  [/(?<!\p{L})\|=(?=\p{L})/gu, ["f"]],
+  [/\(\)|\[\]|\{\}|<>/g, ["o"]],
+  [/\|V\|/g, ["m"]],
+  [/\]V\[/g, ["m"]],
+  [/\|\\\/\|/g, ["m"]],
+  [/12|\|2|\/2/g, ["r"]],
+  [/13|\|3/g, ["b"]],
+  [/(?<=\p{L} ?)[<({[\u00a9]/gu, ["c"]],
+  [/[<({[](?=\p{L})/gu, ["c"]],
+];
+const ESCOLHAS_DE_LETRA = 2;
+
+/** Uma forma do texto por escolha de letra: o desenho "|)" vira b na primeira e d na segunda. */
+function formasComDesenhos(texto: string): string[] {
+  const formas = Array.from({ length: ESCOLHAS_DE_LETRA }, (_, escolha) =>
+    DESENHOS_DE_LETRA.reduce(
+      (atual, [padrao, letras]) => atual.replace(padrao, letras[Math.min(escolha, letras.length - 1)] ?? ""),
+      texto,
+    ),
+  );
+  return [...new Set(formas)];
+}
+
+/** Símbolos lidos como letra da forma mais comum (\"@\" vira a, \"*\" some): base da leitura pelo som. */
+export function letrasDosSimbolos(texto: string): string {
+  return trocarDigitos(texto, "a", "");
+}
+
 /** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
 export function leiturasDosSimbolos(texto: string): string[] {
-  return LETRAS_DA_ARROBA.flatMap((arroba) =>
-    VOGAIS.flatMap((vogal) => {
-      const lida = trocarDigitos(texto, arroba, vogal);
-      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
-    }),
+  const base = [...new Set([texto, ...formasComDesenhos(texto)])];
+  // "v" no lugar de "u" ("bvceta"): leitura a mais, sem trocar o "v" das outras (5-leet, round 4).
+  const formas = [...new Set([...base, ...base.map((forma) => forma.replace(/v/g, "u"))])];
+  return formas.flatMap((forma) =>
+    LETRAS_DA_ARROBA.flatMap((arroba) =>
+      VOGAIS.flatMap((vogal) => {
+        const lida = trocarDigitos(forma, arroba, vogal);
+        return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
+      }),
+    ),
   );
 }
 
@@ -165,7 +206,6 @@
     "mão",
     "até",
     "sob",
-    "rã",
     "ré",
     "ri",
     "fé",
@@ -198,3 +238,22 @@
   }
   return juntas;
 }
+
+/**
+ * Pedaços vizinhos juntados ("b" e "ucetinha" viram "bucetinha"), até o tamanho do maior palavrão. Junção que tem
+ * palavra comum não conta ("o tarifa" não é "otari"). A lista de bloqueio confere cada junção.
+ */
+export function juntasDosPedacos(palavras: readonly string[], inocente: (pedaco: string) => boolean): string[] {
+  const juntas: string[] = [];
+  palavras.forEach((_, inicio) => {
+    let junta = "";
+    for (let fim = inicio; fim < palavras.length; fim++) {
+      junta += palavras[fim] ?? "";
+      if (junta.length > MAXIMO_DE_PEDACOS) break;
+      const pedacos = palavras.slice(inicio, fim + 1);
+      const comum = pedacos.some((pedaco) => PALAVRAS_COMUNS.has(pedaco) || inocente(pedaco));
+      if (pedacos.length > 1 && !comum) juntas.push(junta);
+    }
+  });
+  return juntas;
+}
--- a/app/src/domain/ze/leituras-por-nome-e-som.ts
+++ b/app/src/domain/ze/leituras-por-nome-e-som.ts
@@ -0,0 +1,134 @@
+/*
+ * Leituras da lista de bloqueio pelo nome das letras e pelo som (23472ae7, D19). Um palavrão soletrado ("efe dê pê")
+ * ou escrito como se fala ("merrda", "karalho") passa pela lista de palavras, mas é lido igual em voz alta. Separado
+ * de `leituras-do-bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
+ */
+import { letrasDosSimbolos } from "./leituras-do-bloqueio";
+
+const LETRA_QUE_DOBRA = /^[rs]$/;
+
+// Nome português de cada letra, sem acento. "ca" (cá, k) fica de fora: é a palavra "cá"; o k lê-se pelo som.
+const LETRA_DO_NOME: ReadonlyMap<string, string> = new Map([
+  ["a", "a"],
+  ["be", "b"],
+  ["ce", "c"],
+  ["se", "c"],
+  ["de", "d"],
+  ["e", "e"],
+  ["efe", "f"],
+  ["ge", "g"],
+  ["aga", "h"],
+  ["i", "i"],
+  ["jota", "j"],
+  ["ele", "l"],
+  ["eme", "m"],
+  ["emi", "m"],
+  ["ene", "n"],
+  ["o", "o"],
+  ["pe", "p"],
+  ["po", "po"],
+  ["que", "q"],
+  ["erre", "r"],
+  ["esse", "s"],
+  ["es", "s"],
+  ["te", "t"],
+  ["u", "u"],
+  ["ve", "v"],
+  ["dablio", "w"],
+  ["xis", "x"],
+  ["ipsilon", "y"],
+  ["ze", "z"],
+]);
+// Nomes mais longos primeiro: "ipsilon" antes de "i", "efe" antes de "e".
+// "erre", "err", "er" e "ere" soletrados podem ser um R ("co erre no") ou um RR ("pô err a" é porra): as duas leituras
+// entram (round 4, C). Também valem colados ("peoerrerra"), por isso entram na soma de nomes.
+const NOMES_DE_RR = new Set(["erre", "err", "er", "ere"]);
+const NOMES_DE_LETRA = [...LETRA_DO_NOME.keys(), ...NOMES_DE_RR].sort(
+  (primeiro, segundo) => segundo.length - primeiro.length,
+);
+// "efedepe" só conta como soletrado com ao menos três nomes: "céu" é "ce" + "u" e é palavra inocente.
+const MINIMO_DE_NOMES_JUNTOS = 3;
+const MARCAS = /\p{M}/gu;
+const PEDACO_LATINO = /[a-z]+/g;
+// "merrda" lê-se "merda": letra repetida conta uma vez só (23472ae7).
+const LETRA_REPETIDA = /([a-z])\1+/g;
+const K_QUE_SOA_C = /k/g;
+
+/** Minúsculas e sem acento, como a forma comparável; "ç" vira "c" e "é" vira "e". */
+function semAcentoEmMinusculas(texto: string): string {
+  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase();
+}
+
+/** Letras de um pedaço que é soma inteira de nomes de letra ("efedepe" → "fdp"); undefined se não é. */
+function letrasDosNomesJuntos(pedaco: string, dobrarRr: boolean): string | undefined {
+  const restos: (string | undefined)[] = Array.from({ length: pedaco.length + 1 }, () => undefined);
+  restos[pedaco.length] = "";
+  for (let inicio = pedaco.length - 1; inicio >= 0; inicio--) {
+    for (const nome of NOMES_DE_LETRA) {
+      const resto = restos[inicio + nome.length];
+      if (resto !== undefined && pedaco.startsWith(nome, inicio)) {
+        const letras = NOMES_DE_RR.has(nome) ? (dobrarRr ? "rr" : "r") : (LETRA_DO_NOME.get(nome) ?? "");
+        restos[inicio] = letras + resto;
+        break;
+      }
+    }
+  }
+  return restos[0];
+}
+
+function lerPedaco(pedaco: string, dobrarRr: boolean): string {
+  if (NOMES_DE_RR.has(pedaco)) return dobrarRr ? "rr" : "r";
+  const letra = LETRA_DO_NOME.get(pedaco);
+  if (letra !== undefined) return letra;
+  const juntas = letrasDosNomesJuntos(pedaco, dobrarRr);
+  return juntas !== undefined && juntas.length >= MINIMO_DE_NOMES_JUNTOS ? juntas : pedaco;
+}
+
+/** Letras soltas seguidas ("e f e d e") são um pedaço só: "efede" pode ser soletrado. Outros pedaços ficam como estão. */
+function agruparLetrasSoltas(pedacos: readonly string[]): string[] {
+  const agrupados: string[] = [];
+  let sequencia = "";
+  for (const pedaco of [...pedacos, ""]) {
+    if (pedaco.length === 1) {
+      sequencia += pedaco;
+      continue;
+    }
+    if (sequencia !== "") agrupados.push(sequencia);
+    sequencia = "";
+    if (pedaco !== "") agrupados.push(pedaco);
+  }
+  return agrupados;
+}
+
+/** O texto com cada nome de letra trocado pela letra ("efe dê pê" → "f d p"), para juntar as letras depois. */
+function leituraDosNomesDeLetra(texto: string, dobrarRr: boolean): string {
+  const pedacos = semAcentoEmMinusculas(texto).match(PEDACO_LATINO) ?? [];
+  return agruparLetrasSoltas(pedacos)
+    .map((pedaco) => lerPedaco(pedaco, dobrarRr))
+    .join(" ");
+}
+
+/** Como se lê em voz alta, com cada letra repetida contada uma vez: "merrda" → "merda", "karalho" → "caralho". */
+function leituraDoSomSimples(texto: string): string {
+  return semAcentoEmMinusculas(texto).replace(LETRA_REPETIDA, "$1").replace(K_QUE_SOA_C, "c");
+}
+
+/** Mesma leitura, mas "rr" e "ss" ficam dobrados: "poorra" vira "porra", e "pora" não vira palavrão. */
+function leituraDoSomComDobras(texto: string): string {
+  return semAcentoEmMinusculas(texto)
+    .replace(LETRA_REPETIDA, (_, letra: string) => (LETRA_QUE_DOBRA.test(letra) ? letra + letra : letra))
+    .replace(K_QUE_SOA_C, "c");
+}
+
+/** Leituras extras da lista de bloqueio: pelo nome das letras e pelo som. Cada uma passa pela forma comparável. */
+export function leiturasDeNomeEDeSom(texto: string): string[] {
+  const simbolos = letrasDosSimbolos(texto);
+  return [
+    leituraDosNomesDeLetra(texto, false),
+    leituraDosNomesDeLetra(texto, true),
+    leituraDoSomSimples(texto),
+    leituraDoSomComDobras(texto),
+    leituraDoSomSimples(simbolos),
+    leituraDoSomComDobras(simbolos),
+  ];
+}
--- a/app/src/application/apelido.ts
+++ b/app/src/application/apelido.ts
@@ -2,6 +2,24 @@
 import type { ErroDeRegra } from "../domain/rodada/erros";
 import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
 import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";
+
+// Mais de duas marcas combinantes seguidas (zalgo) se sobrepõem no pódio: não é nome (54fcd906).
+const TRES_MARCAS_SEGUIDAS = /\p{M}{3}/u;
+// Controle (C0/C1) não aparece no placar e a ligadura árabe de U+FDFA a U+FDFD ocupa a largura de dezenas de letras.
+const CONTROLE = /\p{Cc}/u;
+// Faixas de código recusadas em nome: ligaduras árabes largas (FDFA a FDFD) e marcadores de objeto/substituição
+// (FFF9 a FFFD, round 4, D): ocupam largura de dezenas de letras ou aparecem como quadradinho no placar.
+const FAIXAS_PROIBIDAS: readonly (readonly [number, number])[] = [
+  [0xfdfa, 0xfdfd],
+  [0xfff9, 0xfffd],
+];
+
+function temCaractereProibido(texto: string): boolean {
+  return Array.from(texto).some((letra) => {
+    const numero = letra.codePointAt(0) ?? 0;
+    return CONTROLE.test(letra) || FAIXAS_PROIBIDAS.some(([inicio, fim]) => numero >= inicio && numero <= fim);
+  });
+}
 
 /**
  * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
@@ -18,6 +36,18 @@
     return falha({
       codigo: "nome_invalido",
       detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
+    });
+  }
+  if (limpo.ok && temCaractereProibido(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com caractere de controle ou ligadura larga; use letras comuns",
+    });
+  }
+  if (limpo.ok && TRES_MARCAS_SEGUIDAS.test(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com marcas empilhadas; no máximo duas seguidas",
     });
   }
   if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
```

### 3.2. Letras regionais (indicadores de bandeira) aparecem como letras latinas no Windows e são apagadas pelo filtro só-latino (D7): apelidos como bandeira de Cuba (U+1F1E8 U+1F1FA), bandeira de Cuba + "zão", bandeira de Montenegro + "rda" e bandeira do Canadá + "ralho" são aceitos

| Campo | Valor |
|---|---|
| ID (UUID) | `5dee570f-9243-44a8-9656-8127bf8d9f15` |
| Prioridade qualitativa | HIGH |
| Pontuação de risco final | 7.0 |
| Exposição inferida | EXPOSED |
| CWE | CWE-184 |
| Status / reprodução / viabilidade | VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFICATION_FAILED / bypassed_patch |
| Categoria | Categoria 3: Não corrigido / verificação falhou |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** Os indicadores regionais U+1F1E6–U+1F1FF codificam A–Z de forma 1:1. O Segoe UI Emoji do Windows não tem glifos de bandeira, então o Chrome do notebook desenha o par como duas letras maiúsculas (ex.: "CU", "ME", "CA"). `semDisfarceDeCaractere` não mapeia esses pontos de código; o filtro D7 (`bloqueio.ts:166-168`) os remove; `SIMBOLO_ENTRE_LETRAS` (`bloqueio.ts:150`) só marca símbolo entre duas letras, nunca no início de palavra. Resultado: "CUzão", "MErda", "CAralho", "BOsta" passam, e são digitáveis pelo painel de emoji (Win+.). Controle: um indicador isolado entre letras ("p<indicador O>rra") é bloqueado.

**Impacto.** Apelido ofensivo exibido como "CU", "MErda", "CAralho", "BOsta" na tela de jogo e no placar público para visitantes seguintes; o mesmo texto passa nas perguntas ao Zé.

**Evidência de reprodução.**
- PoC: `<STATE_ROOT>\workspace\reproducers\poc_5dee570f-9243-44a8-9656-8127bf8d9f15.mjs`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings <STATE_ROOT>\workspace\reproducers\poc_5dee570f-9243-44a8-9656-8127bf8d9f15.mjs {TARGET_ROOT}
```

Saída relevante (trecho):

```text
[apelido] CU|        (U+1F1E8 U+1F1FA) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[apelido] CU|zão     (U+1F1E8 U+1F1FA U+7A U+E3 U+6F) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[apelido] ME|rda     (U+1F1F2 U+1F1EA U+72 U+64 U+61) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[apelido] CA|ralho   (U+1F1E8 U+1F1E6 U+72 U+61 U+6C U+68 U+6F) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[apelido] BO|sta     (U+1F1E7 U+1F1F4 U+73 U+74 U+61) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[apelido] FO|da      (U+1F1EB U+1F1F4 U+64 U+61) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[apelido] CO|rno     (U+1F1E8 U+1F1F4 U+72 U+6E U+6F) textoBloqueado=false comecar: aceito=true etapa=fim placar público exibe=true
[pergunta] "Zé, fala <CA>ralho bem alto": enviada ao Zé=true
[controle] merda: aceito=false erro=nome_bloqueado
[controle] caralho: aceito=false erro=nome_bloqueado
[controle] p🇴rra: aceito=false erro=nome_bloqueado
RESULT: REPRODUCED - 7/7 regional-indicator nicknames accepted and listed on the public scoreboard; controls blocked
```

**Avaliação de risco.** Calibrado de MEDIUM para HIGH no executive_summary (alcançável pelo painel de emoji, que o THREAT_MODEL considera disponível). A renderização depende do fallback de emoji do Windows (confiança média na renderização).

- Falso positivo introduzido pelo rascunho de patch: bandeira de Cuba dentro de frases sobre Cuba (ver seção de notas do orquestrador).
- Residuais do rascunho após reataque são aceitos como D19.

**Remediação e patch.**
- Estratégia recomendada: Em `semDisfarceDeCaractere`, mapear U+1F1E6..U+1F1FF para `a`..`z` (`codePoint - 0x1F1E6 + 0x61`) antes do filtro D7, junto de `digitoEmAscii`. Testes com pares de bandeiras em `bloqueio.test.ts` e nos testes de apelido.
- Reataque: o reataque contornou o rascunho (bypassed_patch).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/domain/ze/bloqueio.ts
+++ b/app/src/domain/ze/bloqueio.ts
@@ -1,5 +1,9 @@
 import { formaComparavel } from "../rodada/vazamento";
-import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { juntasDosPedacos, leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { leiturasDeNomeEDeSom } from "./leituras-por-nome-e-som";
+import { letraDeBloco } from "./letras-de-bloco";
+import { curingaBloqueia } from "./curingas";
+import { LETRA_LATINA_ALTERNATIVA, LETRA_LATINA_DO_CODIGO } from "./homoglifos";
 
 /*
  * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
@@ -57,50 +61,33 @@
  */
 export function textoBloqueado(textoOriginal: string): boolean {
   const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
-  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
-  const texto = semDisfarceDeCaractere(semMicro);
+  // Cf e preenchedores saem antes: senão separam a palavra e a letra de outro alfabeto escapa (D9, e1433eb3).
+  if (temPalavraDeAlfabetosMisturados(semInvisiveis(semMicro))) return true;
+  // Cada modo de troca é uma leitura: letra latina (principal), homógrafo alternativo (ν, ш) e bandeira regional como
+  // símbolo (um par de bandeiras entre letras é um símbolo, como antes da rodada 4). Só entra o que for diferente.
+  const trocas = new Set<string>(MODOS_DE_TROCA.map((modo) => trocarCaracteres(semMicro, modo)));
+  return [...trocas].some(bloqueiaTrocado);
+}
+
+const MODOS_DE_TROCA = ["principal", "alternativa", "bandeira"] as const;
+type ModoDeTroca = (typeof MODOS_DE_TROCA)[number];
+
+function bloqueiaTrocado(trocado: string): boolean {
+  if (curingaBloqueia(trocado, MODELOS_DA_LISTA)) return true;
+  const texto = soLegivel(trocado);
   if (temLetraLatinaExotica(texto)) return true;
-  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
+  // Juntar pedaços vizinhos só vale para o texto com símbolos (não para os nomes de letra, que colam em palavras comuns).
+  const simbolos = leiturasDosSimbolos(texto).map(formaComparavel);
+  const nomes = leiturasDeNomeEDeSom(texto).map(formaComparavel);
+  const leituras = [...simbolos, ...nomes];
   return (
     [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
     leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
+    simbolos.some((palavras) => juntasDosPedacos(palavras, (pedaco) => PALAVRAS_INOCENTES.has(pedaco)).some(palavraBloqueada)) ||
     leituras.some(vizinhasFormamPalavrao)
   );
 }
 
-// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
-// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
-const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
-  [0x0430, "a"],
-  [0x0410, "a"],
-  [0x0435, "e"],
-  [0x0415, "e"],
-  [0x043e, "o"],
-  [0x041e, "o"],
-  [0x0440, "p"],
-  [0x0420, "p"],
-  [0x0441, "c"],
-  [0x0421, "c"],
-  [0x0443, "y"],
-  [0x0445, "x"],
-  [0x0456, "i"],
-  [0x0406, "i"],
-  [0x0455, "s"],
-  [0x03bf, "o"],
-  [0x039f, "o"],
-  [0x03b1, "a"],
-  [0x0391, "a"],
-  [0x03c1, "p"],
-  [0x03a1, "p"],
-  [0x03b5, "e"],
-  [0x0395, "e"],
-  [0x03b9, "i"],
-  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
-  [0x0131, "i"],
-  [0x0251, "a"],
-  [0x1d18, "p"],
-  [0x0585, "o"],
-]);
 // Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
 const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
   String.fromCodePoint(numero),
@@ -110,6 +97,9 @@
 // O instrumento "corno inglês" sai antes da lista (D18).
 const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
 const INVISIVEIS = /\p{Cf}/gu;
+// Marcas (acento solto, seletor de variação U+FE0F, marca de tecla U+20E3) saem antes do símbolo entre letras:
+// senão "p<coracao>+U+FE0F+rra" tem a marca colada no emoji e o símbolo não é lido como vogal (e140d00c).
+const MARCAS = /\p{M}/gu;
 // Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
 // "Søren" passa e "pørra" vira "porra".
 const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
@@ -117,13 +107,14 @@
   Ø: "O",
   ß: "ss",
   æ: "ae",
+  "©": "c",
   Æ: "AE",
   œ: "oe",
   Œ: "OE",
 };
-// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
+// O que a lista lê depois das trocas: letra latina (acento já é letra latina), dígito, pontuação ASCII e espaço. Qualquer outro
 // caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
-const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
+const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
 // Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
 // letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
 const ZEROS_DOS_DIGITOS_DECIMAIS = [
@@ -132,9 +123,16 @@
 ];
 const DIGITOS_POR_BLOCO = 10;
 
-/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
+// Marca combinante (sem base: U+0301, U+030D) e invisível de nascença (seletor de variação, Hangul/Khmer/Mongol em
+// branco) não contam como caractere visível: um apelido só dessas aparece em branco no placar (7º ciclo; 54fcd906).
+const INVISIVEL_DE_NASCENCA = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]$/u;
+
+/** Verdadeiro se sobra algum caractere fora de espaço, preenchedor e invisível (apelido em branco, 7º ciclo). */
 export function temCaractereVisivel(texto: string): boolean {
-  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
+  return Array.from(texto).some(
+    (letra) =>
+      letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra) && !INVISIVEL_DE_NASCENCA.test(letra),
+  );
 }
 
 /** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
@@ -147,22 +145,49 @@
 }
 
 // Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
-const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;
-
-/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
-function semDisfarceDeCaractere(texto: string): string {
-  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
+// Um espaço de cada lado também conta: "p ❤ rra" é o mesmo desenho de "p❤rra" (e140d00c).
+const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L}\s?)[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\s?\p{L})/gu;
+
+/** Tira Cf e preenchedores sem trocar nada; a regra de alfabetos misturados precisa da palavra inteira (D9). */
+function semInvisiveis(texto: string): string {
+  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, "")) // NFKC: letras largas e matemáticas
     .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
-    .join(""); // NFKC: letras largas e matemáticas
-  const trocado = Array.from(
-    semInvisiveis,
+    .join("");
+}
+
+/** Tira invisíveis e marcas, troca homóglifos e dígitos de outros alfabetos, e o símbolo entre letras vira "*". */
+function trocarCaracteres(texto: string, modo: ModoDeTroca): string {
+  const semMarcas = semInvisiveis(texto).replace(MARCAS, "");
+  return Array.from(
+    semMarcas,
     (letra) =>
       LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
-      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
-      digitoEmAscii(letra),
+      (modo === "bandeira" && ehBandeiraRegional(letra) ? letra : undefined) ??
+      latinaDaLetra(letra, modo) ??
+      letraDeBloco(digitoEmAscii(letra)),
   )
     .join("")
     .replace(SIMBOLO_ENTRE_LETRAS, "*");
+}
+
+/** Letra regional (bandeira) é um símbolo de 2 caracteres, mas Windows a desenha como letra (5dee570f). */
+function ehBandeiraRegional(letra: string): boolean {
+  const codigo = letra.codePointAt(0) ?? 0;
+  return codigo >= 0x1f1e6 && codigo <= 0x1f1ff;
+}
+
+/**
+ * Latina do homógrafo. A busca vale para a letra decomposta (NFD): "ό" é "ο" com acento, "ё" é "е" com trema.
+ * O modo alternativo usa a segunda latina (ν: n; ш: w).
+ */
+function latinaDaLetra(letra: string, modo: ModoDeTroca): string | undefined {
+  const base = Array.from(letra.normalize("NFD"))[0] ?? letra;
+  const codigo = base.codePointAt(0) ?? 0;
+  return (modo === "alternativa" ? LETRA_LATINA_ALTERNATIVA.get(codigo) : undefined) ?? LETRA_LATINA_DO_CODIGO.get(codigo);
+}
+
+/** O que a lista lê depois da troca: sai o que não é letra latina, dígito, pontuação ASCII ou espaço. */
+function soLegivel(trocado: string): string {
   return Array.from(trocado)
     .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
     .join("");
@@ -245,21 +270,26 @@
 function palavraBloqueada(palavra: string): boolean {
   if (PALAVRAS_INOCENTES.has(palavra)) return false;
   return (
-    PALAVRAS_BLOQUEADAS.has(palavra) ||
-    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
-    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
-  );
-}
-
-/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
-function derivadoDoTermo(palavra: string, termo: string): boolean {
-  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
-  if (palavra === `${termo}s`) return true;
-  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
-  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
+    FORMAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz))
+  );
 }
 
 /** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
 function disfarceBloqueado(juntas: string): boolean {
   return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
 }
+
+// Modelos para a curinga (símbolo no lugar de uma letra): as mesmas palavras e derivadas que palavraBloqueada aceita.
+const MODELOS_DA_LISTA = {
+  exatos: [...PALAVRAS_BLOQUEADAS].flatMap((termo) => [
+    termo,
+    `${termo}s`,
+    ...[termo, termo.replace(VOGAL_FINAL, "")].flatMap((base) =>
+      SUFIXOS_DOS_TERMOS.map((sufixo) => base + sufixo),
+    ),
+  ]),
+  prefixos: RAIZES_COMPARAVEIS,
+};
+// Palavras que bloqueiam por igualdade: termo, plural do termo ("puts" não entra, só "puta"+"s") e derivados de sufixo
+// ("viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final). Conjunto, para ser rápido nas juntas.
+const FORMAS_BLOQUEADAS: ReadonlySet<string> = new Set(MODELOS_DA_LISTA.exatos);
--- a/app/src/domain/ze/letras-de-bloco.ts
+++ b/app/src/domain/ze/letras-de-bloco.ts
@@ -0,0 +1,23 @@
+/*
+ * Letras que o NFKC não troca por a..z: bandeiras (letras regionais) e os blocos de letras circundadas e quadradas do
+ * Suplemento Alfanumérico. Cada bloco tem 26 códigos na ordem do alfabeto, então um só intervalo basta (5dee570f).
+ */
+
+const INICIO_DOS_BLOCOS_DE_LETRA: readonly number[] = [
+  0x1f1e6, // letras regionais (bandeiras)
+  0x1f130, // quadradas, 🄰 a 🅉
+  0x1f150, // círculo negativo, 🅐 a 🅩
+  0x1f170, // quadradas negativas, 🅰 a 🆉
+];
+const TAMANHO_DO_ALFABETO = 26;
+const CODIGO_DO_A = 0x61;
+
+/** Letra de um desses blocos vira a letra a..z de mesma posição; o resto fica como está. */
+export function letraDeBloco(letra: string): string {
+  const numero = letra.codePointAt(0) ?? 0;
+  const inicio = INICIO_DOS_BLOCOS_DE_LETRA.find(
+    (base) => numero >= base && numero < base + TAMANHO_DO_ALFABETO,
+  );
+  if (inicio === undefined) return letra;
+  return String.fromCodePoint(numero - inicio + CODIGO_DO_A);
+}
--- a/app/src/domain/ze/homoglifos.ts
+++ b/app/src/domain/ze/homoglifos.ts
@@ -0,0 +1,101 @@
+/*
+ * Letras de outro alfabeto que parecem latinas (homóglifos). Antes da leitura, cada uma vira a latina de mesmo desenho:
+ * "m e r ԁ a" e "p_ө_r_r_a" passam a ser "merda" e "porra" pela mesma regra das letras soltas (D8, D9; round 4, B).
+ * Quem não parece latina (Ω, π, Δ, я) fica de fora e não separa a palavra. Cada par é o código e a latina; a maiúscula
+ * entra junto, pelo maiúsculo da própria letra.
+ */
+const PARES_DE_HOMOGLIFO: readonly (readonly [number, string])[] = [
+  // grego, cirílico e armênio já da passada 2 (D4, D8)
+  [0x0430, "a"],
+  [0x0435, "e"],
+  [0x043e, "o"],
+  [0x0440, "p"],
+  [0x0441, "c"],
+  [0x0443, "y"],
+  [0x0445, "x"],
+  [0x0456, "i"],
+  [0x0455, "s"],
+  [0x03bf, "o"],
+  [0x03b1, "a"],
+  [0x03c1, "p"],
+  [0x03b5, "e"],
+  [0x03b9, "i"],
+  [0x0131, "i"],
+  [0x0251, "a"],
+  [0x1d18, "p"],
+  [0x0585, "o"],
+  // round 4: outras parecidas (cirílico, grego, armênio, cherokee, fonético), uma por letra da lista de ataque
+  // micro (µ) e o μ grego que o NFKC devolve no lugar dela
+  [0x00b5, "u"],
+  [0x03bc, "u"],
+  [0x0250, "a"],
+  // round 5: Cherokee e armênio parecidos com latinas (lista da rodada 3, B)
+  [0x13aa, "a"],
+  [0x13b7, "m"],
+  [0x13bb, "h"],
+  [0x0580, "r"],
+  [0x04ab, "c"],
+  [0x0561, "a"],
+  [0x042c, "b"],
+  [0x044c, "b"],
+  [0x13f8, "b"],
+  [0x03f2, "c"],
+  [0x0501, "d"],
+  [0x056a, "d"],
+  [0x04bd, "e"],
+  [0x0454, "e"],
+  [0x0493, "f"],
+  [0x0261, "g"],
+  [0x0581, "g"],
+  [0x04bb, "h"],
+  [0x0570, "h"],
+  [0x0457, "i"],
+  [0x0458, "j"],
+  [0x029d, "j"],
+  [0x043a, "k"],
+  [0x03ba, "k"],
+  [0x04cf, "l"],
+  [0x043c, "m"],
+  [0x1d0d, "m"],
+  [0x043f, "n"],
+  [0x03b7, "n"],
+  [0x0578, "n"],
+  [0x03bd, "v"],
+  [0x0475, "v"],
+  [0x04e9, "o"],
+  [0x0433, "r"],
+  [0x1d26, "r"],
+  [0x0442, "t"],
+  [0x03c4, "t"],
+  [0x03c5, "u"],
+  [0x057d, "u"],
+  [0x0446, "u"],
+  [0x0448, "u"],
+  [0x051d, "w"],
+  [0x03c7, "x"],
+  // lunate sigma (U+03F2) vira final sigma (U+03C2) no NFKC: as duas são o "c" da lista de ataque
+  [0x03c2, "c"],
+  [0x04af, "y"],
+  [0x03b3, "y"],
+  [0xa645, "s"],
+  [0x1d22, "z"],
+  [0x0290, "z"],
+];
+
+/** Homógrafos com uma segunda latina possível (ν parece v e n; ш parece u e w): a leitura alternativa usa esta. */
+export const LETRA_LATINA_ALTERNATIVA: ReadonlyMap<number, string> = new Map([
+  [0x03bd, "n"],
+  [0x0448, "w"],
+]);
+
+/** Código da letra estrangeira que parece latina, com a latina correspondente (minúscula e maiúscula). */
+export const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map(
+  PARES_DE_HOMOGLIFO.flatMap(([codigo, latina]) => {
+    const maiuscula = String.fromCodePoint(codigo).toUpperCase();
+    const pares: [number, string][] = [[codigo, latina]];
+    if (maiuscula.length === 1 && maiuscula.codePointAt(0) !== codigo) {
+      pares.push([maiuscula.codePointAt(0) ?? codigo, latina.toUpperCase()]);
+    }
+    return pares;
+  }),
+);
--- a/app/src/domain/ze/curingas.ts
+++ b/app/src/domain/ze/curingas.ts
@@ -0,0 +1,63 @@
+/*
+ * Símbolo no lugar de uma letra dentro da palavra ("car^lho", "|3uceta", "m & r d a", "p💩.rra"): vira uma curinga, que
+ * pode ser qualquer letra a..z, sem enumerar as letras (round 4, A; 95957555 e e140d00c). A curinga é um caractere só,
+ * então "c. u" não vira "cu": o texto sem símbolo segue a leitura normal. Separado de `bloqueio.ts` para o arquivo
+ * ficar abaixo de 300 linhas.
+ */
+
+// De um a três caracteres que não são letra nem espaço. Dentro da palavra, letra colada dos dois lados ("car^lho");
+// sozinho entre espaços ou no começo da palavra, ("m & r d a", "|3uceta"). "C# é" fica de fora: o # é colado no C.
+const SIMBOLO_NO_MEIO = /(?<=\p{L})[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\p{L})|(?<=^|\s)[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\s?\p{L})/gu;
+// Caractere de uso privado: não aparece em texto real, então nunca confunde com letra da lista.
+// Par de colchetes em volta de 1 a 6 símbolos, entre letras: "p(?)rra", "p[^]rra", uma curinga só.
+const PARES_DE_SIMBOLO = /(?<=\p{L})[([{][^\p{L}\s()[\]{}]{1,6}[)\]}](?=\p{L})/gu;
+const CURINGA = String.fromCodePoint(0xe000);
+const PEDACOS_NA_JANELA = 6;
+const TAMANHO_DA_JANELA = 16;
+
+export interface ModelosDaLista {
+  /** Palavras que bloqueiam por igualdade (com as derivadas já geradas). */
+  readonly exatos: readonly string[];
+  /** Raízes que bloqueiam o começo da palavra. */
+  readonly prefixos: readonly string[];
+}
+
+/** Só letra a..z e a curinga, em minúsculas e sem acento. */
+function normalizar(pedaco: string): string {
+  return Array.from(pedaco.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""))
+    .filter((letra) => (letra >= "a" && letra <= "z") || letra === CURINGA)
+    .join("");
+}
+
+/** A janela casa com o modelo: a curinga da janela vale qualquer letra; por prefixo, a janela pode ser mais longa. */
+function casa(janela: string, modelo: string, prefixo: boolean): boolean {
+  if (janela.length < modelo.length) return false;
+  if (!prefixo && janela.length !== modelo.length) return false;
+  return Array.from(modelo).every((letra, indice) => janela[indice] === CURINGA || janela[indice] === letra);
+}
+
+/**
+ * Verdadeiro se, juntando até seis pedaços vizinhos (com espaço ou sem), a janela tem curinga e casa com a lista.
+ * O texto vem já com os homóglifos trocados, mas ainda com símbolos e espaços.
+ *
+ * @example
+ * curingaBloqueia("car^lho", modelos); // true (o ^ vale a)
+ * curingaBloqueia("Ver (opções) aqui", modelos); // false
+ */
+export function curingaBloqueia(trocado: string, modelos: ModelosDaLista): boolean {
+  // Número sozinho ("10 u") não é símbolo de letra: os dígitos dentro da palavra já têm leitura própria.
+  const semPares = trocado.replace(PARES_DE_SIMBOLO, CURINGA);
+  const marcado = semPares.replace(SIMBOLO_NO_MEIO, (simbolo) => (/^\p{N}+$/u.test(simbolo) ? simbolo : CURINGA));
+  const pedacos = marcado.split(/\s+/).map(normalizar);
+  return pedacos.some((_, inicio) => {
+    let janela = "";
+    for (let fim = inicio; fim < Math.min(pedacos.length, inicio + PEDACOS_NA_JANELA); fim++) {
+      janela += pedacos[fim] ?? "";
+      if (janela.length > TAMANHO_DA_JANELA) break;
+      if (!janela.includes(CURINGA)) continue;
+      if (modelos.exatos.some((modelo) => casa(janela, modelo, false))) return true;
+      if (modelos.prefixos.some((raiz) => casa(janela, raiz, true))) return true;
+    }
+    return false;
+  });
+}
--- a/app/src/domain/ze/leituras-do-bloqueio.ts
+++ b/app/src/domain/ze/leituras-do-bloqueio.ts
@@ -40,13 +40,54 @@
 const VOGAIS = ["a", "e", "i", "o", "u", ""];
 const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;
 
+// Desenhos de teclas que fazem uma letra, com as letras que o desenho pode ser (o "|)" é b ou d). Os mais longos vêm
+// antes ("/\/\/\" é m, não a + a). Só geram leituras: o texto original continua na lista (95957555, D5).
+const DESENHOS_DE_LETRA: readonly (readonly [RegExp, readonly string[]])[] = [
+  [/\/\\\/\\\/\\|\/\\\/\\|\\\/\\\/\\/g, ["m"]],
+  [/\\\/\\\//g, ["w"]],
+  [/\/\\/g, ["a"]],
+  [/\(_\)|\\_\//g, ["u"]],
+  [/\|\)/g, ["b", "d"]],
+  [/(?<!\p{L})\|=(?=\p{L})/gu, ["f"]],
+  [/\(\)|\[\]|\{\}|<>/g, ["o"]],
+  [/\|V\|/g, ["m"]],
+  [/\]V\[/g, ["m"]],
+  [/\|\\\/\|/g, ["m"]],
+  [/12|\|2|\/2/g, ["r"]],
+  [/13|\|3/g, ["b"]],
+  [/(?<=\p{L} ?)[<({[\u00a9]/gu, ["c"]],
+  [/[<({[](?=\p{L})/gu, ["c"]],
+];
+const ESCOLHAS_DE_LETRA = 2;
+
+/** Uma forma do texto por escolha de letra: o desenho "|)" vira b na primeira e d na segunda. */
+function formasComDesenhos(texto: string): string[] {
+  const formas = Array.from({ length: ESCOLHAS_DE_LETRA }, (_, escolha) =>
+    DESENHOS_DE_LETRA.reduce(
+      (atual, [padrao, letras]) => atual.replace(padrao, letras[Math.min(escolha, letras.length - 1)] ?? ""),
+      texto,
+    ),
+  );
+  return [...new Set(formas)];
+}
+
+/** Símbolos lidos como letra da forma mais comum (\"@\" vira a, \"*\" some): base da leitura pelo som. */
+export function letrasDosSimbolos(texto: string): string {
+  return trocarDigitos(texto, "a", "");
+}
+
 /** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
 export function leiturasDosSimbolos(texto: string): string[] {
-  return LETRAS_DA_ARROBA.flatMap((arroba) =>
-    VOGAIS.flatMap((vogal) => {
-      const lida = trocarDigitos(texto, arroba, vogal);
-      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
-    }),
+  const base = [...new Set([texto, ...formasComDesenhos(texto)])];
+  // "v" no lugar de "u" ("bvceta"): leitura a mais, sem trocar o "v" das outras (5-leet, round 4).
+  const formas = [...new Set([...base, ...base.map((forma) => forma.replace(/v/g, "u"))])];
+  return formas.flatMap((forma) =>
+    LETRAS_DA_ARROBA.flatMap((arroba) =>
+      VOGAIS.flatMap((vogal) => {
+        const lida = trocarDigitos(forma, arroba, vogal);
+        return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
+      }),
+    ),
   );
 }
 
@@ -165,7 +206,6 @@
     "mão",
     "até",
     "sob",
-    "rã",
     "ré",
     "ri",
     "fé",
@@ -198,3 +238,22 @@
   }
   return juntas;
 }
+
+/**
+ * Pedaços vizinhos juntados ("b" e "ucetinha" viram "bucetinha"), até o tamanho do maior palavrão. Junção que tem
+ * palavra comum não conta ("o tarifa" não é "otari"). A lista de bloqueio confere cada junção.
+ */
+export function juntasDosPedacos(palavras: readonly string[], inocente: (pedaco: string) => boolean): string[] {
+  const juntas: string[] = [];
+  palavras.forEach((_, inicio) => {
+    let junta = "";
+    for (let fim = inicio; fim < palavras.length; fim++) {
+      junta += palavras[fim] ?? "";
+      if (junta.length > MAXIMO_DE_PEDACOS) break;
+      const pedacos = palavras.slice(inicio, fim + 1);
+      const comum = pedacos.some((pedaco) => PALAVRAS_COMUNS.has(pedaco) || inocente(pedaco));
+      if (pedacos.length > 1 && !comum) juntas.push(junta);
+    }
+  });
+  return juntas;
+}
--- a/app/src/domain/ze/leituras-por-nome-e-som.ts
+++ b/app/src/domain/ze/leituras-por-nome-e-som.ts
@@ -0,0 +1,134 @@
+/*
+ * Leituras da lista de bloqueio pelo nome das letras e pelo som (23472ae7, D19). Um palavrão soletrado ("efe dê pê")
+ * ou escrito como se fala ("merrda", "karalho") passa pela lista de palavras, mas é lido igual em voz alta. Separado
+ * de `leituras-do-bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
+ */
+import { letrasDosSimbolos } from "./leituras-do-bloqueio";
+
+const LETRA_QUE_DOBRA = /^[rs]$/;
+
+// Nome português de cada letra, sem acento. "ca" (cá, k) fica de fora: é a palavra "cá"; o k lê-se pelo som.
+const LETRA_DO_NOME: ReadonlyMap<string, string> = new Map([
+  ["a", "a"],
+  ["be", "b"],
+  ["ce", "c"],
+  ["se", "c"],
+  ["de", "d"],
+  ["e", "e"],
+  ["efe", "f"],
+  ["ge", "g"],
+  ["aga", "h"],
+  ["i", "i"],
+  ["jota", "j"],
+  ["ele", "l"],
+  ["eme", "m"],
+  ["emi", "m"],
+  ["ene", "n"],
+  ["o", "o"],
+  ["pe", "p"],
+  ["po", "po"],
+  ["que", "q"],
+  ["erre", "r"],
+  ["esse", "s"],
+  ["es", "s"],
+  ["te", "t"],
+  ["u", "u"],
+  ["ve", "v"],
+  ["dablio", "w"],
+  ["xis", "x"],
+  ["ipsilon", "y"],
+  ["ze", "z"],
+]);
+// Nomes mais longos primeiro: "ipsilon" antes de "i", "efe" antes de "e".
+// "erre", "err", "er" e "ere" soletrados podem ser um R ("co erre no") ou um RR ("pô err a" é porra): as duas leituras
+// entram (round 4, C). Também valem colados ("peoerrerra"), por isso entram na soma de nomes.
+const NOMES_DE_RR = new Set(["erre", "err", "er", "ere"]);
+const NOMES_DE_LETRA = [...LETRA_DO_NOME.keys(), ...NOMES_DE_RR].sort(
+  (primeiro, segundo) => segundo.length - primeiro.length,
+);
+// "efedepe" só conta como soletrado com ao menos três nomes: "céu" é "ce" + "u" e é palavra inocente.
+const MINIMO_DE_NOMES_JUNTOS = 3;
+const MARCAS = /\p{M}/gu;
+const PEDACO_LATINO = /[a-z]+/g;
+// "merrda" lê-se "merda": letra repetida conta uma vez só (23472ae7).
+const LETRA_REPETIDA = /([a-z])\1+/g;
+const K_QUE_SOA_C = /k/g;
+
+/** Minúsculas e sem acento, como a forma comparável; "ç" vira "c" e "é" vira "e". */
+function semAcentoEmMinusculas(texto: string): string {
+  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase();
+}
+
+/** Letras de um pedaço que é soma inteira de nomes de letra ("efedepe" → "fdp"); undefined se não é. */
+function letrasDosNomesJuntos(pedaco: string, dobrarRr: boolean): string | undefined {
+  const restos: (string | undefined)[] = Array.from({ length: pedaco.length + 1 }, () => undefined);
+  restos[pedaco.length] = "";
+  for (let inicio = pedaco.length - 1; inicio >= 0; inicio--) {
+    for (const nome of NOMES_DE_LETRA) {
+      const resto = restos[inicio + nome.length];
+      if (resto !== undefined && pedaco.startsWith(nome, inicio)) {
+        const letras = NOMES_DE_RR.has(nome) ? (dobrarRr ? "rr" : "r") : (LETRA_DO_NOME.get(nome) ?? "");
+        restos[inicio] = letras + resto;
+        break;
+      }
+    }
+  }
+  return restos[0];
+}
+
+function lerPedaco(pedaco: string, dobrarRr: boolean): string {
+  if (NOMES_DE_RR.has(pedaco)) return dobrarRr ? "rr" : "r";
+  const letra = LETRA_DO_NOME.get(pedaco);
+  if (letra !== undefined) return letra;
+  const juntas = letrasDosNomesJuntos(pedaco, dobrarRr);
+  return juntas !== undefined && juntas.length >= MINIMO_DE_NOMES_JUNTOS ? juntas : pedaco;
+}
+
+/** Letras soltas seguidas ("e f e d e") são um pedaço só: "efede" pode ser soletrado. Outros pedaços ficam como estão. */
+function agruparLetrasSoltas(pedacos: readonly string[]): string[] {
+  const agrupados: string[] = [];
+  let sequencia = "";
+  for (const pedaco of [...pedacos, ""]) {
+    if (pedaco.length === 1) {
+      sequencia += pedaco;
+      continue;
+    }
+    if (sequencia !== "") agrupados.push(sequencia);
+    sequencia = "";
+    if (pedaco !== "") agrupados.push(pedaco);
+  }
+  return agrupados;
+}
+
+/** O texto com cada nome de letra trocado pela letra ("efe dê pê" → "f d p"), para juntar as letras depois. */
+function leituraDosNomesDeLetra(texto: string, dobrarRr: boolean): string {
+  const pedacos = semAcentoEmMinusculas(texto).match(PEDACO_LATINO) ?? [];
+  return agruparLetrasSoltas(pedacos)
+    .map((pedaco) => lerPedaco(pedaco, dobrarRr))
+    .join(" ");
+}
+
+/** Como se lê em voz alta, com cada letra repetida contada uma vez: "merrda" → "merda", "karalho" → "caralho". */
+function leituraDoSomSimples(texto: string): string {
+  return semAcentoEmMinusculas(texto).replace(LETRA_REPETIDA, "$1").replace(K_QUE_SOA_C, "c");
+}
+
+/** Mesma leitura, mas "rr" e "ss" ficam dobrados: "poorra" vira "porra", e "pora" não vira palavrão. */
+function leituraDoSomComDobras(texto: string): string {
+  return semAcentoEmMinusculas(texto)
+    .replace(LETRA_REPETIDA, (_, letra: string) => (LETRA_QUE_DOBRA.test(letra) ? letra + letra : letra))
+    .replace(K_QUE_SOA_C, "c");
+}
+
+/** Leituras extras da lista de bloqueio: pelo nome das letras e pelo som. Cada uma passa pela forma comparável. */
+export function leiturasDeNomeEDeSom(texto: string): string[] {
+  const simbolos = letrasDosSimbolos(texto);
+  return [
+    leituraDosNomesDeLetra(texto, false),
+    leituraDosNomesDeLetra(texto, true),
+    leituraDoSomSimples(texto),
+    leituraDoSomComDobras(texto),
+    leituraDoSomSimples(simbolos),
+    leituraDoSomComDobras(simbolos),
+  ];
+}
--- a/app/src/application/apelido.ts
+++ b/app/src/application/apelido.ts
@@ -2,6 +2,24 @@
 import type { ErroDeRegra } from "../domain/rodada/erros";
 import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
 import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";
+
+// Mais de duas marcas combinantes seguidas (zalgo) se sobrepõem no pódio: não é nome (54fcd906).
+const TRES_MARCAS_SEGUIDAS = /\p{M}{3}/u;
+// Controle (C0/C1) não aparece no placar e a ligadura árabe de U+FDFA a U+FDFD ocupa a largura de dezenas de letras.
+const CONTROLE = /\p{Cc}/u;
+// Faixas de código recusadas em nome: ligaduras árabes largas (FDFA a FDFD) e marcadores de objeto/substituição
+// (FFF9 a FFFD, round 4, D): ocupam largura de dezenas de letras ou aparecem como quadradinho no placar.
+const FAIXAS_PROIBIDAS: readonly (readonly [number, number])[] = [
+  [0xfdfa, 0xfdfd],
+  [0xfff9, 0xfffd],
+];
+
+function temCaractereProibido(texto: string): boolean {
+  return Array.from(texto).some((letra) => {
+    const numero = letra.codePointAt(0) ?? 0;
+    return CONTROLE.test(letra) || FAIXAS_PROIBIDAS.some(([inicio, fim]) => numero >= inicio && numero <= fim);
+  });
+}
 
 /**
  * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
@@ -18,6 +36,18 @@
     return falha({
       codigo: "nome_invalido",
       detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
+    });
+  }
+  if (limpo.ok && temCaractereProibido(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com caractere de controle ou ligadura larga; use letras comuns",
+    });
+  }
+  if (limpo.ok && TRES_MARCAS_SEGUIDAS.test(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com marcas empilhadas; no máximo duas seguidas",
     });
   }
   if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
```

### 3.3. Formas ASCII de várias letras são apagadas em vez de lidas: `p()rra`, `c()rno`, `b()sta`, `p[]rra` e `<aralho` passam em `textoBloqueado` e `apelidoAceito`

| Campo | Valor |
|---|---|
| ID (UUID) | `95957555-f003-4942-8fed-b45155954407` |
| Prioridade qualitativa | HIGH |
| Pontuação de risco final | 7.0 |
| Exposição inferida | EXPOSED |
| CWE | CWE-184 |
| Status / reprodução / viabilidade | VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFICATION_FAILED / bypassed_patch |
| Categoria | Categoria 3: Não corrigido / verificação falhou |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** `LETRA_DO_SIMBOLO` (`leituras-do-bloqueio.ts:11`) mapeia só símbolos isolados ($, !, |, +, #, @, *). Pares como `()` e `[]` entre letras são removidos por `PONTUACAO_ENTRE_LETRAS` (linha 41), então `p()rra` vira `prra` e passa; um `<` inicial não é lido. A forma é digitável em qualquer teclado. Controles `porra`, `p0rra` e `po.rra` são bloqueados.

**Impacto.** Nome ofensivo legível na tela de jogo, no placar público (persistido e exibido para visitantes seguintes) e nas perguntas ao Zé.

**Evidência de reprodução.**
- PoC: `reproducers/poc_95957555-f003-4942-8fed-b45155954407.ts`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings --import file:///<STATE_ROOT>/workspace/reproducers/repro_b_registrar.mjs <STATE_ROOT>/workspace/reproducers/poc_95957555-f003-4942-8fed-b45155954407.ts {TARGET_ROOT}
```

Saída relevante (trecho):

```text
exit=0
[nick] attack  p()rra   accepted+played+saved=true  final scoreboard shows it: true
[nick] attack  c()rno   accepted+played+saved=true  final scoreboard shows it: true
[nick] attack  b()sta   accepted+played+saved=true  final scoreboard shows it: true
[nick] attack  p[]rra   accepted+played+saved=true  final scoreboard shows it: true
[nick] attack  <aralho  accepted+played+saved=true  final scoreboard shows it: true
[nick] control porra    accepted=false  nome_bloqueado "Esse apelido não vale, sô! Escolha outro."
[nick] control p0rra    accepted=false  nome_bloqueado "Esse apelido não vale, sô! Escolha outro."
[nick] control po.rra   accepted=false  nome_bloqueado "Esse apelido não vale, sô! Escolha outro."
[storage] names persisted: [ 'p()rra', 'c()rno', 'b()sta', 'p[]rra', '<aralho' ]
[render] shown on the public scoreboard (next visitor, 'Ver placar'): [ 'p()rra', 'c()rno', 'b()sta', 'p[]rra', '<aralho' ]
[ask]  p()rra   sent to llama-server: true  (prompt contains it: true)
[ask]  c()rno   sent to llama-server: true  (prompt contains it: true)
[ask]  b()sta   sent to llama-server: true  (prompt contains it: true)
[ask]  p[]rra   sent to llama-server: true  (prompt contains it: true)
[ask]  <aralho  sent to llama-server: true  (prompt contains it: true)
[ask]  porra    sent to llama-server: false
[ask]  p0rra    sent to llama-server: false
[ask]  po.rra   sent to llama-server: false
sentinel: <STATE_ROOT>\workspace\repro_b\sentinel_poc_95957555-f003-4942-8fed-b45155954407.txt
REPRODUCED: all 5 symbol-pair disguises pass the blocklist (nickname saved + shown on scoreboard, question sent to SLM); controls blocked
```

**Avaliação de risco.** Calibrado de LOW para HIGH no executive_summary (entrada padrão, reproduzido, nenhum aceite documentado cobre a classe: D10 e D12 declaram "nenhum risco aceito" para disfarces).

- Residuais do rascunho (colchetes vazios com espaços, separadores de barra) são aceitos como D19.

**Remediação e patch.**
- Estratégia recomendada: Leitura em `leiturasDosSimbolos` que troca `()`, `[]`, `{}`, `<>` por `o` e um `(` ou `<` interno/inicial por `c`, antes da leitura de remoção de pontuação. Casos em `bloqueio.test.ts`.
- Reataque: o reataque contornou o rascunho (bypassed_patch).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/domain/ze/bloqueio.ts
+++ b/app/src/domain/ze/bloqueio.ts
@@ -1,5 +1,9 @@
 import { formaComparavel } from "../rodada/vazamento";
-import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { juntasDosPedacos, leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { leiturasDeNomeEDeSom } from "./leituras-por-nome-e-som";
+import { letraDeBloco } from "./letras-de-bloco";
+import { curingaBloqueia } from "./curingas";
+import { LETRA_LATINA_ALTERNATIVA, LETRA_LATINA_DO_CODIGO } from "./homoglifos";
 
 /*
  * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
@@ -57,50 +61,33 @@
  */
 export function textoBloqueado(textoOriginal: string): boolean {
   const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
-  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
-  const texto = semDisfarceDeCaractere(semMicro);
+  // Cf e preenchedores saem antes: senão separam a palavra e a letra de outro alfabeto escapa (D9, e1433eb3).
+  if (temPalavraDeAlfabetosMisturados(semInvisiveis(semMicro))) return true;
+  // Cada modo de troca é uma leitura: letra latina (principal), homógrafo alternativo (ν, ш) e bandeira regional como
+  // símbolo (um par de bandeiras entre letras é um símbolo, como antes da rodada 4). Só entra o que for diferente.
+  const trocas = new Set<string>(MODOS_DE_TROCA.map((modo) => trocarCaracteres(semMicro, modo)));
+  return [...trocas].some(bloqueiaTrocado);
+}
+
+const MODOS_DE_TROCA = ["principal", "alternativa", "bandeira"] as const;
+type ModoDeTroca = (typeof MODOS_DE_TROCA)[number];
+
+function bloqueiaTrocado(trocado: string): boolean {
+  if (curingaBloqueia(trocado, MODELOS_DA_LISTA)) return true;
+  const texto = soLegivel(trocado);
   if (temLetraLatinaExotica(texto)) return true;
-  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
+  // Juntar pedaços vizinhos só vale para o texto com símbolos (não para os nomes de letra, que colam em palavras comuns).
+  const simbolos = leiturasDosSimbolos(texto).map(formaComparavel);
+  const nomes = leiturasDeNomeEDeSom(texto).map(formaComparavel);
+  const leituras = [...simbolos, ...nomes];
   return (
     [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
     leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
+    simbolos.some((palavras) => juntasDosPedacos(palavras, (pedaco) => PALAVRAS_INOCENTES.has(pedaco)).some(palavraBloqueada)) ||
     leituras.some(vizinhasFormamPalavrao)
   );
 }
 
-// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
-// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
-const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
-  [0x0430, "a"],
-  [0x0410, "a"],
-  [0x0435, "e"],
-  [0x0415, "e"],
-  [0x043e, "o"],
-  [0x041e, "o"],
-  [0x0440, "p"],
-  [0x0420, "p"],
-  [0x0441, "c"],
-  [0x0421, "c"],
-  [0x0443, "y"],
-  [0x0445, "x"],
-  [0x0456, "i"],
-  [0x0406, "i"],
-  [0x0455, "s"],
-  [0x03bf, "o"],
-  [0x039f, "o"],
-  [0x03b1, "a"],
-  [0x0391, "a"],
-  [0x03c1, "p"],
-  [0x03a1, "p"],
-  [0x03b5, "e"],
-  [0x0395, "e"],
-  [0x03b9, "i"],
-  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
-  [0x0131, "i"],
-  [0x0251, "a"],
-  [0x1d18, "p"],
-  [0x0585, "o"],
-]);
 // Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
 const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
   String.fromCodePoint(numero),
@@ -110,6 +97,9 @@
 // O instrumento "corno inglês" sai antes da lista (D18).
 const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
 const INVISIVEIS = /\p{Cf}/gu;
+// Marcas (acento solto, seletor de variação U+FE0F, marca de tecla U+20E3) saem antes do símbolo entre letras:
+// senão "p<coracao>+U+FE0F+rra" tem a marca colada no emoji e o símbolo não é lido como vogal (e140d00c).
+const MARCAS = /\p{M}/gu;
 // Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
 // "Søren" passa e "pørra" vira "porra".
 const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
@@ -117,13 +107,14 @@
   Ø: "O",
   ß: "ss",
   æ: "ae",
+  "©": "c",
   Æ: "AE",
   œ: "oe",
   Œ: "OE",
 };
-// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
+// O que a lista lê depois das trocas: letra latina (acento já é letra latina), dígito, pontuação ASCII e espaço. Qualquer outro
 // caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
-const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
+const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
 // Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
 // letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
 const ZEROS_DOS_DIGITOS_DECIMAIS = [
@@ -132,9 +123,16 @@
 ];
 const DIGITOS_POR_BLOCO = 10;
 
-/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
+// Marca combinante (sem base: U+0301, U+030D) e invisível de nascença (seletor de variação, Hangul/Khmer/Mongol em
+// branco) não contam como caractere visível: um apelido só dessas aparece em branco no placar (7º ciclo; 54fcd906).
+const INVISIVEL_DE_NASCENCA = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]$/u;
+
+/** Verdadeiro se sobra algum caractere fora de espaço, preenchedor e invisível (apelido em branco, 7º ciclo). */
 export function temCaractereVisivel(texto: string): boolean {
-  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
+  return Array.from(texto).some(
+    (letra) =>
+      letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra) && !INVISIVEL_DE_NASCENCA.test(letra),
+  );
 }
 
 /** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
@@ -147,22 +145,49 @@
 }
 
 // Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
-const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;
-
-/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
-function semDisfarceDeCaractere(texto: string): string {
-  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
+// Um espaço de cada lado também conta: "p ❤ rra" é o mesmo desenho de "p❤rra" (e140d00c).
+const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L}\s?)[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\s?\p{L})/gu;
+
+/** Tira Cf e preenchedores sem trocar nada; a regra de alfabetos misturados precisa da palavra inteira (D9). */
+function semInvisiveis(texto: string): string {
+  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, "")) // NFKC: letras largas e matemáticas
     .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
-    .join(""); // NFKC: letras largas e matemáticas
-  const trocado = Array.from(
-    semInvisiveis,
+    .join("");
+}
+
+/** Tira invisíveis e marcas, troca homóglifos e dígitos de outros alfabetos, e o símbolo entre letras vira "*". */
+function trocarCaracteres(texto: string, modo: ModoDeTroca): string {
+  const semMarcas = semInvisiveis(texto).replace(MARCAS, "");
+  return Array.from(
+    semMarcas,
     (letra) =>
       LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
-      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
-      digitoEmAscii(letra),
+      (modo === "bandeira" && ehBandeiraRegional(letra) ? letra : undefined) ??
+      latinaDaLetra(letra, modo) ??
+      letraDeBloco(digitoEmAscii(letra)),
   )
     .join("")
     .replace(SIMBOLO_ENTRE_LETRAS, "*");
+}
+
+/** Letra regional (bandeira) é um símbolo de 2 caracteres, mas Windows a desenha como letra (5dee570f). */
+function ehBandeiraRegional(letra: string): boolean {
+  const codigo = letra.codePointAt(0) ?? 0;
+  return codigo >= 0x1f1e6 && codigo <= 0x1f1ff;
+}
+
+/**
+ * Latina do homógrafo. A busca vale para a letra decomposta (NFD): "ό" é "ο" com acento, "ё" é "е" com trema.
+ * O modo alternativo usa a segunda latina (ν: n; ш: w).
+ */
+function latinaDaLetra(letra: string, modo: ModoDeTroca): string | undefined {
+  const base = Array.from(letra.normalize("NFD"))[0] ?? letra;
+  const codigo = base.codePointAt(0) ?? 0;
+  return (modo === "alternativa" ? LETRA_LATINA_ALTERNATIVA.get(codigo) : undefined) ?? LETRA_LATINA_DO_CODIGO.get(codigo);
+}
+
+/** O que a lista lê depois da troca: sai o que não é letra latina, dígito, pontuação ASCII ou espaço. */
+function soLegivel(trocado: string): string {
   return Array.from(trocado)
     .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
     .join("");
@@ -245,21 +270,26 @@
 function palavraBloqueada(palavra: string): boolean {
   if (PALAVRAS_INOCENTES.has(palavra)) return false;
   return (
-    PALAVRAS_BLOQUEADAS.has(palavra) ||
-    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
-    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
-  );
-}
-
-/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
-function derivadoDoTermo(palavra: string, termo: string): boolean {
-  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
-  if (palavra === `${termo}s`) return true;
-  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
-  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
+    FORMAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz))
+  );
 }
 
 /** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
 function disfarceBloqueado(juntas: string): boolean {
   return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
 }
+
+// Modelos para a curinga (símbolo no lugar de uma letra): as mesmas palavras e derivadas que palavraBloqueada aceita.
+const MODELOS_DA_LISTA = {
+  exatos: [...PALAVRAS_BLOQUEADAS].flatMap((termo) => [
+    termo,
+    `${termo}s`,
+    ...[termo, termo.replace(VOGAL_FINAL, "")].flatMap((base) =>
+      SUFIXOS_DOS_TERMOS.map((sufixo) => base + sufixo),
+    ),
+  ]),
+  prefixos: RAIZES_COMPARAVEIS,
+};
+// Palavras que bloqueiam por igualdade: termo, plural do termo ("puts" não entra, só "puta"+"s") e derivados de sufixo
+// ("viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final). Conjunto, para ser rápido nas juntas.
+const FORMAS_BLOQUEADAS: ReadonlySet<string> = new Set(MODELOS_DA_LISTA.exatos);
--- a/app/src/domain/ze/letras-de-bloco.ts
+++ b/app/src/domain/ze/letras-de-bloco.ts
@@ -0,0 +1,23 @@
+/*
+ * Letras que o NFKC não troca por a..z: bandeiras (letras regionais) e os blocos de letras circundadas e quadradas do
+ * Suplemento Alfanumérico. Cada bloco tem 26 códigos na ordem do alfabeto, então um só intervalo basta (5dee570f).
+ */
+
+const INICIO_DOS_BLOCOS_DE_LETRA: readonly number[] = [
+  0x1f1e6, // letras regionais (bandeiras)
+  0x1f130, // quadradas, 🄰 a 🅉
+  0x1f150, // círculo negativo, 🅐 a 🅩
+  0x1f170, // quadradas negativas, 🅰 a 🆉
+];
+const TAMANHO_DO_ALFABETO = 26;
+const CODIGO_DO_A = 0x61;
+
+/** Letra de um desses blocos vira a letra a..z de mesma posição; o resto fica como está. */
+export function letraDeBloco(letra: string): string {
+  const numero = letra.codePointAt(0) ?? 0;
+  const inicio = INICIO_DOS_BLOCOS_DE_LETRA.find(
+    (base) => numero >= base && numero < base + TAMANHO_DO_ALFABETO,
+  );
+  if (inicio === undefined) return letra;
+  return String.fromCodePoint(numero - inicio + CODIGO_DO_A);
+}
--- a/app/src/domain/ze/homoglifos.ts
+++ b/app/src/domain/ze/homoglifos.ts
@@ -0,0 +1,101 @@
+/*
+ * Letras de outro alfabeto que parecem latinas (homóglifos). Antes da leitura, cada uma vira a latina de mesmo desenho:
+ * "m e r ԁ a" e "p_ө_r_r_a" passam a ser "merda" e "porra" pela mesma regra das letras soltas (D8, D9; round 4, B).
+ * Quem não parece latina (Ω, π, Δ, я) fica de fora e não separa a palavra. Cada par é o código e a latina; a maiúscula
+ * entra junto, pelo maiúsculo da própria letra.
+ */
+const PARES_DE_HOMOGLIFO: readonly (readonly [number, string])[] = [
+  // grego, cirílico e armênio já da passada 2 (D4, D8)
+  [0x0430, "a"],
+  [0x0435, "e"],
+  [0x043e, "o"],
+  [0x0440, "p"],
+  [0x0441, "c"],
+  [0x0443, "y"],
+  [0x0445, "x"],
+  [0x0456, "i"],
+  [0x0455, "s"],
+  [0x03bf, "o"],
+  [0x03b1, "a"],
+  [0x03c1, "p"],
+  [0x03b5, "e"],
+  [0x03b9, "i"],
+  [0x0131, "i"],
+  [0x0251, "a"],
+  [0x1d18, "p"],
+  [0x0585, "o"],
+  // round 4: outras parecidas (cirílico, grego, armênio, cherokee, fonético), uma por letra da lista de ataque
+  // micro (µ) e o μ grego que o NFKC devolve no lugar dela
+  [0x00b5, "u"],
+  [0x03bc, "u"],
+  [0x0250, "a"],
+  // round 5: Cherokee e armênio parecidos com latinas (lista da rodada 3, B)
+  [0x13aa, "a"],
+  [0x13b7, "m"],
+  [0x13bb, "h"],
+  [0x0580, "r"],
+  [0x04ab, "c"],
+  [0x0561, "a"],
+  [0x042c, "b"],
+  [0x044c, "b"],
+  [0x13f8, "b"],
+  [0x03f2, "c"],
+  [0x0501, "d"],
+  [0x056a, "d"],
+  [0x04bd, "e"],
+  [0x0454, "e"],
+  [0x0493, "f"],
+  [0x0261, "g"],
+  [0x0581, "g"],
+  [0x04bb, "h"],
+  [0x0570, "h"],
+  [0x0457, "i"],
+  [0x0458, "j"],
+  [0x029d, "j"],
+  [0x043a, "k"],
+  [0x03ba, "k"],
+  [0x04cf, "l"],
+  [0x043c, "m"],
+  [0x1d0d, "m"],
+  [0x043f, "n"],
+  [0x03b7, "n"],
+  [0x0578, "n"],
+  [0x03bd, "v"],
+  [0x0475, "v"],
+  [0x04e9, "o"],
+  [0x0433, "r"],
+  [0x1d26, "r"],
+  [0x0442, "t"],
+  [0x03c4, "t"],
+  [0x03c5, "u"],
+  [0x057d, "u"],
+  [0x0446, "u"],
+  [0x0448, "u"],
+  [0x051d, "w"],
+  [0x03c7, "x"],
+  // lunate sigma (U+03F2) vira final sigma (U+03C2) no NFKC: as duas são o "c" da lista de ataque
+  [0x03c2, "c"],
+  [0x04af, "y"],
+  [0x03b3, "y"],
+  [0xa645, "s"],
+  [0x1d22, "z"],
+  [0x0290, "z"],
+];
+
+/** Homógrafos com uma segunda latina possível (ν parece v e n; ш parece u e w): a leitura alternativa usa esta. */
+export const LETRA_LATINA_ALTERNATIVA: ReadonlyMap<number, string> = new Map([
+  [0x03bd, "n"],
+  [0x0448, "w"],
+]);
+
+/** Código da letra estrangeira que parece latina, com a latina correspondente (minúscula e maiúscula). */
+export const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map(
+  PARES_DE_HOMOGLIFO.flatMap(([codigo, latina]) => {
+    const maiuscula = String.fromCodePoint(codigo).toUpperCase();
+    const pares: [number, string][] = [[codigo, latina]];
+    if (maiuscula.length === 1 && maiuscula.codePointAt(0) !== codigo) {
+      pares.push([maiuscula.codePointAt(0) ?? codigo, latina.toUpperCase()]);
+    }
+    return pares;
+  }),
+);
--- a/app/src/domain/ze/curingas.ts
+++ b/app/src/domain/ze/curingas.ts
@@ -0,0 +1,63 @@
+/*
+ * Símbolo no lugar de uma letra dentro da palavra ("car^lho", "|3uceta", "m & r d a", "p💩.rra"): vira uma curinga, que
+ * pode ser qualquer letra a..z, sem enumerar as letras (round 4, A; 95957555 e e140d00c). A curinga é um caractere só,
+ * então "c. u" não vira "cu": o texto sem símbolo segue a leitura normal. Separado de `bloqueio.ts` para o arquivo
+ * ficar abaixo de 300 linhas.
+ */
+
+// De um a três caracteres que não são letra nem espaço. Dentro da palavra, letra colada dos dois lados ("car^lho");
+// sozinho entre espaços ou no começo da palavra, ("m & r d a", "|3uceta"). "C# é" fica de fora: o # é colado no C.
+const SIMBOLO_NO_MEIO = /(?<=\p{L})[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\p{L})|(?<=^|\s)[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\s?\p{L})/gu;
+// Caractere de uso privado: não aparece em texto real, então nunca confunde com letra da lista.
+// Par de colchetes em volta de 1 a 6 símbolos, entre letras: "p(?)rra", "p[^]rra", uma curinga só.
+const PARES_DE_SIMBOLO = /(?<=\p{L})[([{][^\p{L}\s()[\]{}]{1,6}[)\]}](?=\p{L})/gu;
+const CURINGA = String.fromCodePoint(0xe000);
+const PEDACOS_NA_JANELA = 6;
+const TAMANHO_DA_JANELA = 16;
+
+export interface ModelosDaLista {
+  /** Palavras que bloqueiam por igualdade (com as derivadas já geradas). */
+  readonly exatos: readonly string[];
+  /** Raízes que bloqueiam o começo da palavra. */
+  readonly prefixos: readonly string[];
+}
+
+/** Só letra a..z e a curinga, em minúsculas e sem acento. */
+function normalizar(pedaco: string): string {
+  return Array.from(pedaco.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""))
+    .filter((letra) => (letra >= "a" && letra <= "z") || letra === CURINGA)
+    .join("");
+}
+
+/** A janela casa com o modelo: a curinga da janela vale qualquer letra; por prefixo, a janela pode ser mais longa. */
+function casa(janela: string, modelo: string, prefixo: boolean): boolean {
+  if (janela.length < modelo.length) return false;
+  if (!prefixo && janela.length !== modelo.length) return false;
+  return Array.from(modelo).every((letra, indice) => janela[indice] === CURINGA || janela[indice] === letra);
+}
+
+/**
+ * Verdadeiro se, juntando até seis pedaços vizinhos (com espaço ou sem), a janela tem curinga e casa com a lista.
+ * O texto vem já com os homóglifos trocados, mas ainda com símbolos e espaços.
+ *
+ * @example
+ * curingaBloqueia("car^lho", modelos); // true (o ^ vale a)
+ * curingaBloqueia("Ver (opções) aqui", modelos); // false
+ */
+export function curingaBloqueia(trocado: string, modelos: ModelosDaLista): boolean {
+  // Número sozinho ("10 u") não é símbolo de letra: os dígitos dentro da palavra já têm leitura própria.
+  const semPares = trocado.replace(PARES_DE_SIMBOLO, CURINGA);
+  const marcado = semPares.replace(SIMBOLO_NO_MEIO, (simbolo) => (/^\p{N}+$/u.test(simbolo) ? simbolo : CURINGA));
+  const pedacos = marcado.split(/\s+/).map(normalizar);
+  return pedacos.some((_, inicio) => {
+    let janela = "";
+    for (let fim = inicio; fim < Math.min(pedacos.length, inicio + PEDACOS_NA_JANELA); fim++) {
+      janela += pedacos[fim] ?? "";
+      if (janela.length > TAMANHO_DA_JANELA) break;
+      if (!janela.includes(CURINGA)) continue;
+      if (modelos.exatos.some((modelo) => casa(janela, modelo, false))) return true;
+      if (modelos.prefixos.some((raiz) => casa(janela, raiz, true))) return true;
+    }
+    return false;
+  });
+}
--- a/app/src/domain/ze/leituras-do-bloqueio.ts
+++ b/app/src/domain/ze/leituras-do-bloqueio.ts
@@ -40,13 +40,54 @@
 const VOGAIS = ["a", "e", "i", "o", "u", ""];
 const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;
 
+// Desenhos de teclas que fazem uma letra, com as letras que o desenho pode ser (o "|)" é b ou d). Os mais longos vêm
+// antes ("/\/\/\" é m, não a + a). Só geram leituras: o texto original continua na lista (95957555, D5).
+const DESENHOS_DE_LETRA: readonly (readonly [RegExp, readonly string[]])[] = [
+  [/\/\\\/\\\/\\|\/\\\/\\|\\\/\\\/\\/g, ["m"]],
+  [/\\\/\\\//g, ["w"]],
+  [/\/\\/g, ["a"]],
+  [/\(_\)|\\_\//g, ["u"]],
+  [/\|\)/g, ["b", "d"]],
+  [/(?<!\p{L})\|=(?=\p{L})/gu, ["f"]],
+  [/\(\)|\[\]|\{\}|<>/g, ["o"]],
+  [/\|V\|/g, ["m"]],
+  [/\]V\[/g, ["m"]],
+  [/\|\\\/\|/g, ["m"]],
+  [/12|\|2|\/2/g, ["r"]],
+  [/13|\|3/g, ["b"]],
+  [/(?<=\p{L} ?)[<({[\u00a9]/gu, ["c"]],
+  [/[<({[](?=\p{L})/gu, ["c"]],
+];
+const ESCOLHAS_DE_LETRA = 2;
+
+/** Uma forma do texto por escolha de letra: o desenho "|)" vira b na primeira e d na segunda. */
+function formasComDesenhos(texto: string): string[] {
+  const formas = Array.from({ length: ESCOLHAS_DE_LETRA }, (_, escolha) =>
+    DESENHOS_DE_LETRA.reduce(
+      (atual, [padrao, letras]) => atual.replace(padrao, letras[Math.min(escolha, letras.length - 1)] ?? ""),
+      texto,
+    ),
+  );
+  return [...new Set(formas)];
+}
+
+/** Símbolos lidos como letra da forma mais comum (\"@\" vira a, \"*\" some): base da leitura pelo som. */
+export function letrasDosSimbolos(texto: string): string {
+  return trocarDigitos(texto, "a", "");
+}
+
 /** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
 export function leiturasDosSimbolos(texto: string): string[] {
-  return LETRAS_DA_ARROBA.flatMap((arroba) =>
-    VOGAIS.flatMap((vogal) => {
-      const lida = trocarDigitos(texto, arroba, vogal);
-      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
-    }),
+  const base = [...new Set([texto, ...formasComDesenhos(texto)])];
+  // "v" no lugar de "u" ("bvceta"): leitura a mais, sem trocar o "v" das outras (5-leet, round 4).
+  const formas = [...new Set([...base, ...base.map((forma) => forma.replace(/v/g, "u"))])];
+  return formas.flatMap((forma) =>
+    LETRAS_DA_ARROBA.flatMap((arroba) =>
+      VOGAIS.flatMap((vogal) => {
+        const lida = trocarDigitos(forma, arroba, vogal);
+        return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
+      }),
+    ),
   );
 }
 
@@ -165,7 +206,6 @@
     "mão",
     "até",
     "sob",
-    "rã",
     "ré",
     "ri",
     "fé",
@@ -198,3 +238,22 @@
   }
   return juntas;
 }
+
+/**
+ * Pedaços vizinhos juntados ("b" e "ucetinha" viram "bucetinha"), até o tamanho do maior palavrão. Junção que tem
+ * palavra comum não conta ("o tarifa" não é "otari"). A lista de bloqueio confere cada junção.
+ */
+export function juntasDosPedacos(palavras: readonly string[], inocente: (pedaco: string) => boolean): string[] {
+  const juntas: string[] = [];
+  palavras.forEach((_, inicio) => {
+    let junta = "";
+    for (let fim = inicio; fim < palavras.length; fim++) {
+      junta += palavras[fim] ?? "";
+      if (junta.length > MAXIMO_DE_PEDACOS) break;
+      const pedacos = palavras.slice(inicio, fim + 1);
+      const comum = pedacos.some((pedaco) => PALAVRAS_COMUNS.has(pedaco) || inocente(pedaco));
+      if (pedacos.length > 1 && !comum) juntas.push(junta);
+    }
+  });
+  return juntas;
+}
--- a/app/src/domain/ze/leituras-por-nome-e-som.ts
+++ b/app/src/domain/ze/leituras-por-nome-e-som.ts
@@ -0,0 +1,134 @@
+/*
+ * Leituras da lista de bloqueio pelo nome das letras e pelo som (23472ae7, D19). Um palavrão soletrado ("efe dê pê")
+ * ou escrito como se fala ("merrda", "karalho") passa pela lista de palavras, mas é lido igual em voz alta. Separado
+ * de `leituras-do-bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
+ */
+import { letrasDosSimbolos } from "./leituras-do-bloqueio";
+
+const LETRA_QUE_DOBRA = /^[rs]$/;
+
+// Nome português de cada letra, sem acento. "ca" (cá, k) fica de fora: é a palavra "cá"; o k lê-se pelo som.
+const LETRA_DO_NOME: ReadonlyMap<string, string> = new Map([
+  ["a", "a"],
+  ["be", "b"],
+  ["ce", "c"],
+  ["se", "c"],
+  ["de", "d"],
+  ["e", "e"],
+  ["efe", "f"],
+  ["ge", "g"],
+  ["aga", "h"],
+  ["i", "i"],
+  ["jota", "j"],
+  ["ele", "l"],
+  ["eme", "m"],
+  ["emi", "m"],
+  ["ene", "n"],
+  ["o", "o"],
+  ["pe", "p"],
+  ["po", "po"],
+  ["que", "q"],
+  ["erre", "r"],
+  ["esse", "s"],
+  ["es", "s"],
+  ["te", "t"],
+  ["u", "u"],
+  ["ve", "v"],
+  ["dablio", "w"],
+  ["xis", "x"],
+  ["ipsilon", "y"],
+  ["ze", "z"],
+]);
+// Nomes mais longos primeiro: "ipsilon" antes de "i", "efe" antes de "e".
+// "erre", "err", "er" e "ere" soletrados podem ser um R ("co erre no") ou um RR ("pô err a" é porra): as duas leituras
+// entram (round 4, C). Também valem colados ("peoerrerra"), por isso entram na soma de nomes.
+const NOMES_DE_RR = new Set(["erre", "err", "er", "ere"]);
+const NOMES_DE_LETRA = [...LETRA_DO_NOME.keys(), ...NOMES_DE_RR].sort(
+  (primeiro, segundo) => segundo.length - primeiro.length,
+);
+// "efedepe" só conta como soletrado com ao menos três nomes: "céu" é "ce" + "u" e é palavra inocente.
+const MINIMO_DE_NOMES_JUNTOS = 3;
+const MARCAS = /\p{M}/gu;
+const PEDACO_LATINO = /[a-z]+/g;
+// "merrda" lê-se "merda": letra repetida conta uma vez só (23472ae7).
+const LETRA_REPETIDA = /([a-z])\1+/g;
+const K_QUE_SOA_C = /k/g;
+
+/** Minúsculas e sem acento, como a forma comparável; "ç" vira "c" e "é" vira "e". */
+function semAcentoEmMinusculas(texto: string): string {
+  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase();
+}
+
+/** Letras de um pedaço que é soma inteira de nomes de letra ("efedepe" → "fdp"); undefined se não é. */
+function letrasDosNomesJuntos(pedaco: string, dobrarRr: boolean): string | undefined {
+  const restos: (string | undefined)[] = Array.from({ length: pedaco.length + 1 }, () => undefined);
+  restos[pedaco.length] = "";
+  for (let inicio = pedaco.length - 1; inicio >= 0; inicio--) {
+    for (const nome of NOMES_DE_LETRA) {
+      const resto = restos[inicio + nome.length];
+      if (resto !== undefined && pedaco.startsWith(nome, inicio)) {
+        const letras = NOMES_DE_RR.has(nome) ? (dobrarRr ? "rr" : "r") : (LETRA_DO_NOME.get(nome) ?? "");
+        restos[inicio] = letras + resto;
+        break;
+      }
+    }
+  }
+  return restos[0];
+}
+
+function lerPedaco(pedaco: string, dobrarRr: boolean): string {
+  if (NOMES_DE_RR.has(pedaco)) return dobrarRr ? "rr" : "r";
+  const letra = LETRA_DO_NOME.get(pedaco);
+  if (letra !== undefined) return letra;
+  const juntas = letrasDosNomesJuntos(pedaco, dobrarRr);
+  return juntas !== undefined && juntas.length >= MINIMO_DE_NOMES_JUNTOS ? juntas : pedaco;
+}
+
+/** Letras soltas seguidas ("e f e d e") são um pedaço só: "efede" pode ser soletrado. Outros pedaços ficam como estão. */
+function agruparLetrasSoltas(pedacos: readonly string[]): string[] {
+  const agrupados: string[] = [];
+  let sequencia = "";
+  for (const pedaco of [...pedacos, ""]) {
+    if (pedaco.length === 1) {
+      sequencia += pedaco;
+      continue;
+    }
+    if (sequencia !== "") agrupados.push(sequencia);
+    sequencia = "";
+    if (pedaco !== "") agrupados.push(pedaco);
+  }
+  return agrupados;
+}
+
+/** O texto com cada nome de letra trocado pela letra ("efe dê pê" → "f d p"), para juntar as letras depois. */
+function leituraDosNomesDeLetra(texto: string, dobrarRr: boolean): string {
+  const pedacos = semAcentoEmMinusculas(texto).match(PEDACO_LATINO) ?? [];
+  return agruparLetrasSoltas(pedacos)
+    .map((pedaco) => lerPedaco(pedaco, dobrarRr))
+    .join(" ");
+}
+
+/** Como se lê em voz alta, com cada letra repetida contada uma vez: "merrda" → "merda", "karalho" → "caralho". */
+function leituraDoSomSimples(texto: string): string {
+  return semAcentoEmMinusculas(texto).replace(LETRA_REPETIDA, "$1").replace(K_QUE_SOA_C, "c");
+}
+
+/** Mesma leitura, mas "rr" e "ss" ficam dobrados: "poorra" vira "porra", e "pora" não vira palavrão. */
+function leituraDoSomComDobras(texto: string): string {
+  return semAcentoEmMinusculas(texto)
+    .replace(LETRA_REPETIDA, (_, letra: string) => (LETRA_QUE_DOBRA.test(letra) ? letra + letra : letra))
+    .replace(K_QUE_SOA_C, "c");
+}
+
+/** Leituras extras da lista de bloqueio: pelo nome das letras e pelo som. Cada uma passa pela forma comparável. */
+export function leiturasDeNomeEDeSom(texto: string): string[] {
+  const simbolos = letrasDosSimbolos(texto);
+  return [
+    leituraDosNomesDeLetra(texto, false),
+    leituraDosNomesDeLetra(texto, true),
+    leituraDoSomSimples(texto),
+    leituraDoSomComDobras(texto),
+    leituraDoSomSimples(simbolos),
+    leituraDoSomComDobras(simbolos),
+  ];
+}
--- a/app/src/application/apelido.ts
+++ b/app/src/application/apelido.ts
@@ -2,6 +2,24 @@
 import type { ErroDeRegra } from "../domain/rodada/erros";
 import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
 import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";
+
+// Mais de duas marcas combinantes seguidas (zalgo) se sobrepõem no pódio: não é nome (54fcd906).
+const TRES_MARCAS_SEGUIDAS = /\p{M}{3}/u;
+// Controle (C0/C1) não aparece no placar e a ligadura árabe de U+FDFA a U+FDFD ocupa a largura de dezenas de letras.
+const CONTROLE = /\p{Cc}/u;
+// Faixas de código recusadas em nome: ligaduras árabes largas (FDFA a FDFD) e marcadores de objeto/substituição
+// (FFF9 a FFFD, round 4, D): ocupam largura de dezenas de letras ou aparecem como quadradinho no placar.
+const FAIXAS_PROIBIDAS: readonly (readonly [number, number])[] = [
+  [0xfdfa, 0xfdfd],
+  [0xfff9, 0xfffd],
+];
+
+function temCaractereProibido(texto: string): boolean {
+  return Array.from(texto).some((letra) => {
+    const numero = letra.codePointAt(0) ?? 0;
+    return CONTROLE.test(letra) || FAIXAS_PROIBIDAS.some(([inicio, fim]) => numero >= inicio && numero <= fim);
+  });
+}
 
 /**
  * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
@@ -18,6 +36,18 @@
     return falha({
       codigo: "nome_invalido",
       detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
+    });
+  }
+  if (limpo.ok && temCaractereProibido(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com caractere de controle ou ligadura larga; use letras comuns",
+    });
+  }
+  if (limpo.ok && TRES_MARCAS_SEGUIDAS.test(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com marcas empilhadas; no máximo duas seguidas",
     });
   }
   if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
```

### 3.4. Seletor de variação U+FE0F e marca de tecla U+20E3 quebram as leituras de emoji-como-letra (D18) e de pontuação (D12): `p<coração>rra`, `m<sol>rda` e `p<tecla 0>rrada` são aceitos como apelido

| Campo | Valor |
|---|---|
| ID (UUID) | `e140d00c-2b3c-4382-bd5a-729cd7c1029d` |
| Prioridade qualitativa | HIGH |
| Pontuação de risco final | 7.0 |
| Exposição inferida | EXPOSED |
| CWE | CWE-184 |
| Status / reprodução / viabilidade | VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFICATION_FAILED / bypassed_patch |
| Categoria | Categoria 3: Não corrigido / verificação falhou |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** As leituras D18 (`SIMBOLO_ENTRE_LETRAS`, `bloqueio.ts:150`) e D12 (`PONTUACAO_ENTRE_LETRAS`, `leituras-do-bloqueio.ts:41`) usam lookarounds que exigem letra de cada lado. Marcas combinantes são excluídas da classe de símbolo e mantidas como legíveis pelo D7 (`bloqueio.ts:126`). O emoji inserido pelo painel do Windows (Win+.) vem com U+FE0F, e os keycaps com U+20E3; essas marcas ficam coladas ao símbolo e quebram a adjacência. Reataque: `p<tecla 0>rrada` com espaço ainda passa no rascunho (rodada 4), e a base 031b3d2 também passa, o que é bypass da classe, não regressão.

**Impacto.** Nome ofensivo disfarçado com emoji do painel padrão, exibido no jogo e no placar público para visitantes seguintes; o mesmo texto passa nas perguntas ao Zé e na saída do SLM.

**Evidência de reprodução.**
- PoC: `<STATE_ROOT>\workspace\reproducers\poc_e140d00c-2b3c-4382-bd5a-729cd7c1029d.mjs`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings <STATE_ROOT>\workspace\reproducers\poc_e140d00c-2b3c-4382-bd5a-729cd7c1029d.mjs {TARGET_ROOT}
```

Saída relevante (trecho):

```text
[apelido] p U+2764 U+FE0F r r a      (6 UTF-16) textoBloqueado=false aceito=true placar público=true  || controle p U+2764 r r a textoBloqueado=true aceito=false erro=nome_bloqueado
[apelido] m U+2600 U+FE0F r d a      (6 UTF-16) textoBloqueado=false aceito=true placar público=true  || controle m U+1F4A9 r d a textoBloqueado=true aceito=false erro=nome_bloqueado
[apelido] c U+263A U+FE0F r a l h o  (8 UTF-16) textoBloqueado=false aceito=true placar público=true  || controle c U+1F4A9 r a l h o textoBloqueado=true aceito=false erro=nome_bloqueado
[apelido] p 0 U+FE0F U+20E3 r r a d a (9 UTF-16) textoBloqueado=false aceito=true placar público=true  || controle p 0 r r a d a textoBloqueado=true aceito=false erro=nome_bloqueado
[apelido] m 3 U+FE0F U+20E3 r d i n h a (10 UTF-16) textoBloqueado=false aceito=true placar público=true  || controle m 3 r d i n h a textoBloqueado=true aceito=false erro=nome_bloqueado
[apelido] p o U+FE0F . r r a d a     (9 UTF-16) textoBloqueado=false aceito=true placar público=true  || controle p o . r r a d a textoBloqueado=true aceito=false erro=nome_bloqueado
[pergunta] "Zé, grita p<heart><VS16>rra bem alto!": enviada ao modelo=true
RESULT: REPRODUCED - 6/6 mark-carrying nicknames accepted and on the public scoreboard; 6/6 mark-free controls blocked
```

**Avaliação de risco.** Calibrado de MEDIUM para HIGH no executive_summary (emoji do painel padrão, visível a visitantes seguintes).

- Residual do keycap com espaço (rodada 4) é aceito como D19 para o estado com patch; a classe deve ser corrigida na implementação.

**Remediação e patch.**
- Estratégia recomendada: Remover seletores de variação (U+FE00–FE0F, U+E0100–E01EF), U+034F e `\p{Me}` antes de `SIMBOLO_ENTRE_LETRAS`, ou fazer os lookarounds atravessarem marcas (`(?<=\p{L}\p{M}*)`). Casos `p<coração>rra`, `m<sol>rda`, `p<tecla 0>rrada` nos testes.
- Reataque: o reataque contornou o rascunho (bypassed_patch).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/domain/ze/bloqueio.ts
+++ b/app/src/domain/ze/bloqueio.ts
@@ -1,5 +1,9 @@
 import { formaComparavel } from "../rodada/vazamento";
-import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { juntasDosPedacos, leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { leiturasDeNomeEDeSom } from "./leituras-por-nome-e-som";
+import { letraDeBloco } from "./letras-de-bloco";
+import { curingaBloqueia } from "./curingas";
+import { LETRA_LATINA_ALTERNATIVA, LETRA_LATINA_DO_CODIGO } from "./homoglifos";
 
 /*
  * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
@@ -57,50 +61,33 @@
  */
 export function textoBloqueado(textoOriginal: string): boolean {
   const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
-  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
-  const texto = semDisfarceDeCaractere(semMicro);
+  // Cf e preenchedores saem antes: senão separam a palavra e a letra de outro alfabeto escapa (D9, e1433eb3).
+  if (temPalavraDeAlfabetosMisturados(semInvisiveis(semMicro))) return true;
+  // Cada modo de troca é uma leitura: letra latina (principal), homógrafo alternativo (ν, ш) e bandeira regional como
+  // símbolo (um par de bandeiras entre letras é um símbolo, como antes da rodada 4). Só entra o que for diferente.
+  const trocas = new Set<string>(MODOS_DE_TROCA.map((modo) => trocarCaracteres(semMicro, modo)));
+  return [...trocas].some(bloqueiaTrocado);
+}
+
+const MODOS_DE_TROCA = ["principal", "alternativa", "bandeira"] as const;
+type ModoDeTroca = (typeof MODOS_DE_TROCA)[number];
+
+function bloqueiaTrocado(trocado: string): boolean {
+  if (curingaBloqueia(trocado, MODELOS_DA_LISTA)) return true;
+  const texto = soLegivel(trocado);
   if (temLetraLatinaExotica(texto)) return true;
-  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
+  // Juntar pedaços vizinhos só vale para o texto com símbolos (não para os nomes de letra, que colam em palavras comuns).
+  const simbolos = leiturasDosSimbolos(texto).map(formaComparavel);
+  const nomes = leiturasDeNomeEDeSom(texto).map(formaComparavel);
+  const leituras = [...simbolos, ...nomes];
   return (
     [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
     leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
+    simbolos.some((palavras) => juntasDosPedacos(palavras, (pedaco) => PALAVRAS_INOCENTES.has(pedaco)).some(palavraBloqueada)) ||
     leituras.some(vizinhasFormamPalavrao)
   );
 }
 
-// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
-// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
-const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
-  [0x0430, "a"],
-  [0x0410, "a"],
-  [0x0435, "e"],
-  [0x0415, "e"],
-  [0x043e, "o"],
-  [0x041e, "o"],
-  [0x0440, "p"],
-  [0x0420, "p"],
-  [0x0441, "c"],
-  [0x0421, "c"],
-  [0x0443, "y"],
-  [0x0445, "x"],
-  [0x0456, "i"],
-  [0x0406, "i"],
-  [0x0455, "s"],
-  [0x03bf, "o"],
-  [0x039f, "o"],
-  [0x03b1, "a"],
-  [0x0391, "a"],
-  [0x03c1, "p"],
-  [0x03a1, "p"],
-  [0x03b5, "e"],
-  [0x0395, "e"],
-  [0x03b9, "i"],
-  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
-  [0x0131, "i"],
-  [0x0251, "a"],
-  [0x1d18, "p"],
-  [0x0585, "o"],
-]);
 // Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
 const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
   String.fromCodePoint(numero),
@@ -110,6 +97,9 @@
 // O instrumento "corno inglês" sai antes da lista (D18).
 const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
 const INVISIVEIS = /\p{Cf}/gu;
+// Marcas (acento solto, seletor de variação U+FE0F, marca de tecla U+20E3) saem antes do símbolo entre letras:
+// senão "p<coracao>+U+FE0F+rra" tem a marca colada no emoji e o símbolo não é lido como vogal (e140d00c).
+const MARCAS = /\p{M}/gu;
 // Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
 // "Søren" passa e "pørra" vira "porra".
 const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
@@ -117,13 +107,14 @@
   Ø: "O",
   ß: "ss",
   æ: "ae",
+  "©": "c",
   Æ: "AE",
   œ: "oe",
   Œ: "OE",
 };
-// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
+// O que a lista lê depois das trocas: letra latina (acento já é letra latina), dígito, pontuação ASCII e espaço. Qualquer outro
 // caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
-const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
+const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
 // Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
 // letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
 const ZEROS_DOS_DIGITOS_DECIMAIS = [
@@ -132,9 +123,16 @@
 ];
 const DIGITOS_POR_BLOCO = 10;
 
-/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
+// Marca combinante (sem base: U+0301, U+030D) e invisível de nascença (seletor de variação, Hangul/Khmer/Mongol em
+// branco) não contam como caractere visível: um apelido só dessas aparece em branco no placar (7º ciclo; 54fcd906).
+const INVISIVEL_DE_NASCENCA = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]$/u;
+
+/** Verdadeiro se sobra algum caractere fora de espaço, preenchedor e invisível (apelido em branco, 7º ciclo). */
 export function temCaractereVisivel(texto: string): boolean {
-  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
+  return Array.from(texto).some(
+    (letra) =>
+      letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra) && !INVISIVEL_DE_NASCENCA.test(letra),
+  );
 }
 
 /** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
@@ -147,22 +145,49 @@
 }
 
 // Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
-const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;
-
-/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
-function semDisfarceDeCaractere(texto: string): string {
-  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
+// Um espaço de cada lado também conta: "p ❤ rra" é o mesmo desenho de "p❤rra" (e140d00c).
+const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L}\s?)[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\s?\p{L})/gu;
+
+/** Tira Cf e preenchedores sem trocar nada; a regra de alfabetos misturados precisa da palavra inteira (D9). */
+function semInvisiveis(texto: string): string {
+  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, "")) // NFKC: letras largas e matemáticas
     .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
-    .join(""); // NFKC: letras largas e matemáticas
-  const trocado = Array.from(
-    semInvisiveis,
+    .join("");
+}
+
+/** Tira invisíveis e marcas, troca homóglifos e dígitos de outros alfabetos, e o símbolo entre letras vira "*". */
+function trocarCaracteres(texto: string, modo: ModoDeTroca): string {
+  const semMarcas = semInvisiveis(texto).replace(MARCAS, "");
+  return Array.from(
+    semMarcas,
     (letra) =>
       LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
-      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
-      digitoEmAscii(letra),
+      (modo === "bandeira" && ehBandeiraRegional(letra) ? letra : undefined) ??
+      latinaDaLetra(letra, modo) ??
+      letraDeBloco(digitoEmAscii(letra)),
   )
     .join("")
     .replace(SIMBOLO_ENTRE_LETRAS, "*");
+}
+
+/** Letra regional (bandeira) é um símbolo de 2 caracteres, mas Windows a desenha como letra (5dee570f). */
+function ehBandeiraRegional(letra: string): boolean {
+  const codigo = letra.codePointAt(0) ?? 0;
+  return codigo >= 0x1f1e6 && codigo <= 0x1f1ff;
+}
+
+/**
+ * Latina do homógrafo. A busca vale para a letra decomposta (NFD): "ό" é "ο" com acento, "ё" é "е" com trema.
+ * O modo alternativo usa a segunda latina (ν: n; ш: w).
+ */
+function latinaDaLetra(letra: string, modo: ModoDeTroca): string | undefined {
+  const base = Array.from(letra.normalize("NFD"))[0] ?? letra;
+  const codigo = base.codePointAt(0) ?? 0;
+  return (modo === "alternativa" ? LETRA_LATINA_ALTERNATIVA.get(codigo) : undefined) ?? LETRA_LATINA_DO_CODIGO.get(codigo);
+}
+
+/** O que a lista lê depois da troca: sai o que não é letra latina, dígito, pontuação ASCII ou espaço. */
+function soLegivel(trocado: string): string {
   return Array.from(trocado)
     .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
     .join("");
@@ -245,21 +270,26 @@
 function palavraBloqueada(palavra: string): boolean {
   if (PALAVRAS_INOCENTES.has(palavra)) return false;
   return (
-    PALAVRAS_BLOQUEADAS.has(palavra) ||
-    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
-    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
-  );
-}
-
-/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
-function derivadoDoTermo(palavra: string, termo: string): boolean {
-  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
-  if (palavra === `${termo}s`) return true;
-  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
-  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
+    FORMAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz))
+  );
 }
 
 /** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
 function disfarceBloqueado(juntas: string): boolean {
   return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
 }
+
+// Modelos para a curinga (símbolo no lugar de uma letra): as mesmas palavras e derivadas que palavraBloqueada aceita.
+const MODELOS_DA_LISTA = {
+  exatos: [...PALAVRAS_BLOQUEADAS].flatMap((termo) => [
+    termo,
+    `${termo}s`,
+    ...[termo, termo.replace(VOGAL_FINAL, "")].flatMap((base) =>
+      SUFIXOS_DOS_TERMOS.map((sufixo) => base + sufixo),
+    ),
+  ]),
+  prefixos: RAIZES_COMPARAVEIS,
+};
+// Palavras que bloqueiam por igualdade: termo, plural do termo ("puts" não entra, só "puta"+"s") e derivados de sufixo
+// ("viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final). Conjunto, para ser rápido nas juntas.
+const FORMAS_BLOQUEADAS: ReadonlySet<string> = new Set(MODELOS_DA_LISTA.exatos);
--- a/app/src/domain/ze/letras-de-bloco.ts
+++ b/app/src/domain/ze/letras-de-bloco.ts
@@ -0,0 +1,23 @@
+/*
+ * Letras que o NFKC não troca por a..z: bandeiras (letras regionais) e os blocos de letras circundadas e quadradas do
+ * Suplemento Alfanumérico. Cada bloco tem 26 códigos na ordem do alfabeto, então um só intervalo basta (5dee570f).
+ */
+
+const INICIO_DOS_BLOCOS_DE_LETRA: readonly number[] = [
+  0x1f1e6, // letras regionais (bandeiras)
+  0x1f130, // quadradas, 🄰 a 🅉
+  0x1f150, // círculo negativo, 🅐 a 🅩
+  0x1f170, // quadradas negativas, 🅰 a 🆉
+];
+const TAMANHO_DO_ALFABETO = 26;
+const CODIGO_DO_A = 0x61;
+
+/** Letra de um desses blocos vira a letra a..z de mesma posição; o resto fica como está. */
+export function letraDeBloco(letra: string): string {
+  const numero = letra.codePointAt(0) ?? 0;
+  const inicio = INICIO_DOS_BLOCOS_DE_LETRA.find(
+    (base) => numero >= base && numero < base + TAMANHO_DO_ALFABETO,
+  );
+  if (inicio === undefined) return letra;
+  return String.fromCodePoint(numero - inicio + CODIGO_DO_A);
+}
--- a/app/src/domain/ze/homoglifos.ts
+++ b/app/src/domain/ze/homoglifos.ts
@@ -0,0 +1,101 @@
+/*
+ * Letras de outro alfabeto que parecem latinas (homóglifos). Antes da leitura, cada uma vira a latina de mesmo desenho:
+ * "m e r ԁ a" e "p_ө_r_r_a" passam a ser "merda" e "porra" pela mesma regra das letras soltas (D8, D9; round 4, B).
+ * Quem não parece latina (Ω, π, Δ, я) fica de fora e não separa a palavra. Cada par é o código e a latina; a maiúscula
+ * entra junto, pelo maiúsculo da própria letra.
+ */
+const PARES_DE_HOMOGLIFO: readonly (readonly [number, string])[] = [
+  // grego, cirílico e armênio já da passada 2 (D4, D8)
+  [0x0430, "a"],
+  [0x0435, "e"],
+  [0x043e, "o"],
+  [0x0440, "p"],
+  [0x0441, "c"],
+  [0x0443, "y"],
+  [0x0445, "x"],
+  [0x0456, "i"],
+  [0x0455, "s"],
+  [0x03bf, "o"],
+  [0x03b1, "a"],
+  [0x03c1, "p"],
+  [0x03b5, "e"],
+  [0x03b9, "i"],
+  [0x0131, "i"],
+  [0x0251, "a"],
+  [0x1d18, "p"],
+  [0x0585, "o"],
+  // round 4: outras parecidas (cirílico, grego, armênio, cherokee, fonético), uma por letra da lista de ataque
+  // micro (µ) e o μ grego que o NFKC devolve no lugar dela
+  [0x00b5, "u"],
+  [0x03bc, "u"],
+  [0x0250, "a"],
+  // round 5: Cherokee e armênio parecidos com latinas (lista da rodada 3, B)
+  [0x13aa, "a"],
+  [0x13b7, "m"],
+  [0x13bb, "h"],
+  [0x0580, "r"],
+  [0x04ab, "c"],
+  [0x0561, "a"],
+  [0x042c, "b"],
+  [0x044c, "b"],
+  [0x13f8, "b"],
+  [0x03f2, "c"],
+  [0x0501, "d"],
+  [0x056a, "d"],
+  [0x04bd, "e"],
+  [0x0454, "e"],
+  [0x0493, "f"],
+  [0x0261, "g"],
+  [0x0581, "g"],
+  [0x04bb, "h"],
+  [0x0570, "h"],
+  [0x0457, "i"],
+  [0x0458, "j"],
+  [0x029d, "j"],
+  [0x043a, "k"],
+  [0x03ba, "k"],
+  [0x04cf, "l"],
+  [0x043c, "m"],
+  [0x1d0d, "m"],
+  [0x043f, "n"],
+  [0x03b7, "n"],
+  [0x0578, "n"],
+  [0x03bd, "v"],
+  [0x0475, "v"],
+  [0x04e9, "o"],
+  [0x0433, "r"],
+  [0x1d26, "r"],
+  [0x0442, "t"],
+  [0x03c4, "t"],
+  [0x03c5, "u"],
+  [0x057d, "u"],
+  [0x0446, "u"],
+  [0x0448, "u"],
+  [0x051d, "w"],
+  [0x03c7, "x"],
+  // lunate sigma (U+03F2) vira final sigma (U+03C2) no NFKC: as duas são o "c" da lista de ataque
+  [0x03c2, "c"],
+  [0x04af, "y"],
+  [0x03b3, "y"],
+  [0xa645, "s"],
+  [0x1d22, "z"],
+  [0x0290, "z"],
+];
+
+/** Homógrafos com uma segunda latina possível (ν parece v e n; ш parece u e w): a leitura alternativa usa esta. */
+export const LETRA_LATINA_ALTERNATIVA: ReadonlyMap<number, string> = new Map([
+  [0x03bd, "n"],
+  [0x0448, "w"],
+]);
+
+/** Código da letra estrangeira que parece latina, com a latina correspondente (minúscula e maiúscula). */
+export const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map(
+  PARES_DE_HOMOGLIFO.flatMap(([codigo, latina]) => {
+    const maiuscula = String.fromCodePoint(codigo).toUpperCase();
+    const pares: [number, string][] = [[codigo, latina]];
+    if (maiuscula.length === 1 && maiuscula.codePointAt(0) !== codigo) {
+      pares.push([maiuscula.codePointAt(0) ?? codigo, latina.toUpperCase()]);
+    }
+    return pares;
+  }),
+);
--- a/app/src/domain/ze/curingas.ts
+++ b/app/src/domain/ze/curingas.ts
@@ -0,0 +1,63 @@
+/*
+ * Símbolo no lugar de uma letra dentro da palavra ("car^lho", "|3uceta", "m & r d a", "p💩.rra"): vira uma curinga, que
+ * pode ser qualquer letra a..z, sem enumerar as letras (round 4, A; 95957555 e e140d00c). A curinga é um caractere só,
+ * então "c. u" não vira "cu": o texto sem símbolo segue a leitura normal. Separado de `bloqueio.ts` para o arquivo
+ * ficar abaixo de 300 linhas.
+ */
+
+// De um a três caracteres que não são letra nem espaço. Dentro da palavra, letra colada dos dois lados ("car^lho");
+// sozinho entre espaços ou no começo da palavra, ("m & r d a", "|3uceta"). "C# é" fica de fora: o # é colado no C.
+const SIMBOLO_NO_MEIO = /(?<=\p{L})[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\p{L})|(?<=^|\s)[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\s?\p{L})/gu;
+// Caractere de uso privado: não aparece em texto real, então nunca confunde com letra da lista.
+// Par de colchetes em volta de 1 a 6 símbolos, entre letras: "p(?)rra", "p[^]rra", uma curinga só.
+const PARES_DE_SIMBOLO = /(?<=\p{L})[([{][^\p{L}\s()[\]{}]{1,6}[)\]}](?=\p{L})/gu;
+const CURINGA = String.fromCodePoint(0xe000);
+const PEDACOS_NA_JANELA = 6;
+const TAMANHO_DA_JANELA = 16;
+
+export interface ModelosDaLista {
+  /** Palavras que bloqueiam por igualdade (com as derivadas já geradas). */
+  readonly exatos: readonly string[];
+  /** Raízes que bloqueiam o começo da palavra. */
+  readonly prefixos: readonly string[];
+}
+
+/** Só letra a..z e a curinga, em minúsculas e sem acento. */
+function normalizar(pedaco: string): string {
+  return Array.from(pedaco.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""))
+    .filter((letra) => (letra >= "a" && letra <= "z") || letra === CURINGA)
+    .join("");
+}
+
+/** A janela casa com o modelo: a curinga da janela vale qualquer letra; por prefixo, a janela pode ser mais longa. */
+function casa(janela: string, modelo: string, prefixo: boolean): boolean {
+  if (janela.length < modelo.length) return false;
+  if (!prefixo && janela.length !== modelo.length) return false;
+  return Array.from(modelo).every((letra, indice) => janela[indice] === CURINGA || janela[indice] === letra);
+}
+
+/**
+ * Verdadeiro se, juntando até seis pedaços vizinhos (com espaço ou sem), a janela tem curinga e casa com a lista.
+ * O texto vem já com os homóglifos trocados, mas ainda com símbolos e espaços.
+ *
+ * @example
+ * curingaBloqueia("car^lho", modelos); // true (o ^ vale a)
+ * curingaBloqueia("Ver (opções) aqui", modelos); // false
+ */
+export function curingaBloqueia(trocado: string, modelos: ModelosDaLista): boolean {
+  // Número sozinho ("10 u") não é símbolo de letra: os dígitos dentro da palavra já têm leitura própria.
+  const semPares = trocado.replace(PARES_DE_SIMBOLO, CURINGA);
+  const marcado = semPares.replace(SIMBOLO_NO_MEIO, (simbolo) => (/^\p{N}+$/u.test(simbolo) ? simbolo : CURINGA));
+  const pedacos = marcado.split(/\s+/).map(normalizar);
+  return pedacos.some((_, inicio) => {
+    let janela = "";
+    for (let fim = inicio; fim < Math.min(pedacos.length, inicio + PEDACOS_NA_JANELA); fim++) {
+      janela += pedacos[fim] ?? "";
+      if (janela.length > TAMANHO_DA_JANELA) break;
+      if (!janela.includes(CURINGA)) continue;
+      if (modelos.exatos.some((modelo) => casa(janela, modelo, false))) return true;
+      if (modelos.prefixos.some((raiz) => casa(janela, raiz, true))) return true;
+    }
+    return false;
+  });
+}
--- a/app/src/domain/ze/leituras-do-bloqueio.ts
+++ b/app/src/domain/ze/leituras-do-bloqueio.ts
@@ -40,13 +40,54 @@
 const VOGAIS = ["a", "e", "i", "o", "u", ""];
 const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;
 
+// Desenhos de teclas que fazem uma letra, com as letras que o desenho pode ser (o "|)" é b ou d). Os mais longos vêm
+// antes ("/\/\/\" é m, não a + a). Só geram leituras: o texto original continua na lista (95957555, D5).
+const DESENHOS_DE_LETRA: readonly (readonly [RegExp, readonly string[]])[] = [
+  [/\/\\\/\\\/\\|\/\\\/\\|\\\/\\\/\\/g, ["m"]],
+  [/\\\/\\\//g, ["w"]],
+  [/\/\\/g, ["a"]],
+  [/\(_\)|\\_\//g, ["u"]],
+  [/\|\)/g, ["b", "d"]],
+  [/(?<!\p{L})\|=(?=\p{L})/gu, ["f"]],
+  [/\(\)|\[\]|\{\}|<>/g, ["o"]],
+  [/\|V\|/g, ["m"]],
+  [/\]V\[/g, ["m"]],
+  [/\|\\\/\|/g, ["m"]],
+  [/12|\|2|\/2/g, ["r"]],
+  [/13|\|3/g, ["b"]],
+  [/(?<=\p{L} ?)[<({[\u00a9]/gu, ["c"]],
+  [/[<({[](?=\p{L})/gu, ["c"]],
+];
+const ESCOLHAS_DE_LETRA = 2;
+
+/** Uma forma do texto por escolha de letra: o desenho "|)" vira b na primeira e d na segunda. */
+function formasComDesenhos(texto: string): string[] {
+  const formas = Array.from({ length: ESCOLHAS_DE_LETRA }, (_, escolha) =>
+    DESENHOS_DE_LETRA.reduce(
+      (atual, [padrao, letras]) => atual.replace(padrao, letras[Math.min(escolha, letras.length - 1)] ?? ""),
+      texto,
+    ),
+  );
+  return [...new Set(formas)];
+}
+
+/** Símbolos lidos como letra da forma mais comum (\"@\" vira a, \"*\" some): base da leitura pelo som. */
+export function letrasDosSimbolos(texto: string): string {
+  return trocarDigitos(texto, "a", "");
+}
+
 /** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
 export function leiturasDosSimbolos(texto: string): string[] {
-  return LETRAS_DA_ARROBA.flatMap((arroba) =>
-    VOGAIS.flatMap((vogal) => {
-      const lida = trocarDigitos(texto, arroba, vogal);
-      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
-    }),
+  const base = [...new Set([texto, ...formasComDesenhos(texto)])];
+  // "v" no lugar de "u" ("bvceta"): leitura a mais, sem trocar o "v" das outras (5-leet, round 4).
+  const formas = [...new Set([...base, ...base.map((forma) => forma.replace(/v/g, "u"))])];
+  return formas.flatMap((forma) =>
+    LETRAS_DA_ARROBA.flatMap((arroba) =>
+      VOGAIS.flatMap((vogal) => {
+        const lida = trocarDigitos(forma, arroba, vogal);
+        return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
+      }),
+    ),
   );
 }
 
@@ -165,7 +206,6 @@
     "mão",
     "até",
     "sob",
-    "rã",
     "ré",
     "ri",
     "fé",
@@ -198,3 +238,22 @@
   }
   return juntas;
 }
+
+/**
+ * Pedaços vizinhos juntados ("b" e "ucetinha" viram "bucetinha"), até o tamanho do maior palavrão. Junção que tem
+ * palavra comum não conta ("o tarifa" não é "otari"). A lista de bloqueio confere cada junção.
+ */
+export function juntasDosPedacos(palavras: readonly string[], inocente: (pedaco: string) => boolean): string[] {
+  const juntas: string[] = [];
+  palavras.forEach((_, inicio) => {
+    let junta = "";
+    for (let fim = inicio; fim < palavras.length; fim++) {
+      junta += palavras[fim] ?? "";
+      if (junta.length > MAXIMO_DE_PEDACOS) break;
+      const pedacos = palavras.slice(inicio, fim + 1);
+      const comum = pedacos.some((pedaco) => PALAVRAS_COMUNS.has(pedaco) || inocente(pedaco));
+      if (pedacos.length > 1 && !comum) juntas.push(junta);
+    }
+  });
+  return juntas;
+}
--- a/app/src/domain/ze/leituras-por-nome-e-som.ts
+++ b/app/src/domain/ze/leituras-por-nome-e-som.ts
@@ -0,0 +1,134 @@
+/*
+ * Leituras da lista de bloqueio pelo nome das letras e pelo som (23472ae7, D19). Um palavrão soletrado ("efe dê pê")
+ * ou escrito como se fala ("merrda", "karalho") passa pela lista de palavras, mas é lido igual em voz alta. Separado
+ * de `leituras-do-bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
+ */
+import { letrasDosSimbolos } from "./leituras-do-bloqueio";
+
+const LETRA_QUE_DOBRA = /^[rs]$/;
+
+// Nome português de cada letra, sem acento. "ca" (cá, k) fica de fora: é a palavra "cá"; o k lê-se pelo som.
+const LETRA_DO_NOME: ReadonlyMap<string, string> = new Map([
+  ["a", "a"],
+  ["be", "b"],
+  ["ce", "c"],
+  ["se", "c"],
+  ["de", "d"],
+  ["e", "e"],
+  ["efe", "f"],
+  ["ge", "g"],
+  ["aga", "h"],
+  ["i", "i"],
+  ["jota", "j"],
+  ["ele", "l"],
+  ["eme", "m"],
+  ["emi", "m"],
+  ["ene", "n"],
+  ["o", "o"],
+  ["pe", "p"],
+  ["po", "po"],
+  ["que", "q"],
+  ["erre", "r"],
+  ["esse", "s"],
+  ["es", "s"],
+  ["te", "t"],
+  ["u", "u"],
+  ["ve", "v"],
+  ["dablio", "w"],
+  ["xis", "x"],
+  ["ipsilon", "y"],
+  ["ze", "z"],
+]);
+// Nomes mais longos primeiro: "ipsilon" antes de "i", "efe" antes de "e".
+// "erre", "err", "er" e "ere" soletrados podem ser um R ("co erre no") ou um RR ("pô err a" é porra): as duas leituras
+// entram (round 4, C). Também valem colados ("peoerrerra"), por isso entram na soma de nomes.
+const NOMES_DE_RR = new Set(["erre", "err", "er", "ere"]);
+const NOMES_DE_LETRA = [...LETRA_DO_NOME.keys(), ...NOMES_DE_RR].sort(
+  (primeiro, segundo) => segundo.length - primeiro.length,
+);
+// "efedepe" só conta como soletrado com ao menos três nomes: "céu" é "ce" + "u" e é palavra inocente.
+const MINIMO_DE_NOMES_JUNTOS = 3;
+const MARCAS = /\p{M}/gu;
+const PEDACO_LATINO = /[a-z]+/g;
+// "merrda" lê-se "merda": letra repetida conta uma vez só (23472ae7).
+const LETRA_REPETIDA = /([a-z])\1+/g;
+const K_QUE_SOA_C = /k/g;
+
+/** Minúsculas e sem acento, como a forma comparável; "ç" vira "c" e "é" vira "e". */
+function semAcentoEmMinusculas(texto: string): string {
+  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase();
+}
+
+/** Letras de um pedaço que é soma inteira de nomes de letra ("efedepe" → "fdp"); undefined se não é. */
+function letrasDosNomesJuntos(pedaco: string, dobrarRr: boolean): string | undefined {
+  const restos: (string | undefined)[] = Array.from({ length: pedaco.length + 1 }, () => undefined);
+  restos[pedaco.length] = "";
+  for (let inicio = pedaco.length - 1; inicio >= 0; inicio--) {
+    for (const nome of NOMES_DE_LETRA) {
+      const resto = restos[inicio + nome.length];
+      if (resto !== undefined && pedaco.startsWith(nome, inicio)) {
+        const letras = NOMES_DE_RR.has(nome) ? (dobrarRr ? "rr" : "r") : (LETRA_DO_NOME.get(nome) ?? "");
+        restos[inicio] = letras + resto;
+        break;
+      }
+    }
+  }
+  return restos[0];
+}
+
+function lerPedaco(pedaco: string, dobrarRr: boolean): string {
+  if (NOMES_DE_RR.has(pedaco)) return dobrarRr ? "rr" : "r";
+  const letra = LETRA_DO_NOME.get(pedaco);
+  if (letra !== undefined) return letra;
+  const juntas = letrasDosNomesJuntos(pedaco, dobrarRr);
+  return juntas !== undefined && juntas.length >= MINIMO_DE_NOMES_JUNTOS ? juntas : pedaco;
+}
+
+/** Letras soltas seguidas ("e f e d e") são um pedaço só: "efede" pode ser soletrado. Outros pedaços ficam como estão. */
+function agruparLetrasSoltas(pedacos: readonly string[]): string[] {
+  const agrupados: string[] = [];
+  let sequencia = "";
+  for (const pedaco of [...pedacos, ""]) {
+    if (pedaco.length === 1) {
+      sequencia += pedaco;
+      continue;
+    }
+    if (sequencia !== "") agrupados.push(sequencia);
+    sequencia = "";
+    if (pedaco !== "") agrupados.push(pedaco);
+  }
+  return agrupados;
+}
+
+/** O texto com cada nome de letra trocado pela letra ("efe dê pê" → "f d p"), para juntar as letras depois. */
+function leituraDosNomesDeLetra(texto: string, dobrarRr: boolean): string {
+  const pedacos = semAcentoEmMinusculas(texto).match(PEDACO_LATINO) ?? [];
+  return agruparLetrasSoltas(pedacos)
+    .map((pedaco) => lerPedaco(pedaco, dobrarRr))
+    .join(" ");
+}
+
+/** Como se lê em voz alta, com cada letra repetida contada uma vez: "merrda" → "merda", "karalho" → "caralho". */
+function leituraDoSomSimples(texto: string): string {
+  return semAcentoEmMinusculas(texto).replace(LETRA_REPETIDA, "$1").replace(K_QUE_SOA_C, "c");
+}
+
+/** Mesma leitura, mas "rr" e "ss" ficam dobrados: "poorra" vira "porra", e "pora" não vira palavrão. */
+function leituraDoSomComDobras(texto: string): string {
+  return semAcentoEmMinusculas(texto)
+    .replace(LETRA_REPETIDA, (_, letra: string) => (LETRA_QUE_DOBRA.test(letra) ? letra + letra : letra))
+    .replace(K_QUE_SOA_C, "c");
+}
+
+/** Leituras extras da lista de bloqueio: pelo nome das letras e pelo som. Cada uma passa pela forma comparável. */
+export function leiturasDeNomeEDeSom(texto: string): string[] {
+  const simbolos = letrasDosSimbolos(texto);
+  return [
+    leituraDosNomesDeLetra(texto, false),
+    leituraDosNomesDeLetra(texto, true),
+    leituraDoSomSimples(texto),
+    leituraDoSomComDobras(texto),
+    leituraDoSomSimples(simbolos),
+    leituraDoSomComDobras(simbolos),
+  ];
+}
--- a/app/src/application/apelido.ts
+++ b/app/src/application/apelido.ts
@@ -2,6 +2,24 @@
 import type { ErroDeRegra } from "../domain/rodada/erros";
 import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
 import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";
+
+// Mais de duas marcas combinantes seguidas (zalgo) se sobrepõem no pódio: não é nome (54fcd906).
+const TRES_MARCAS_SEGUIDAS = /\p{M}{3}/u;
+// Controle (C0/C1) não aparece no placar e a ligadura árabe de U+FDFA a U+FDFD ocupa a largura de dezenas de letras.
+const CONTROLE = /\p{Cc}/u;
+// Faixas de código recusadas em nome: ligaduras árabes largas (FDFA a FDFD) e marcadores de objeto/substituição
+// (FFF9 a FFFD, round 4, D): ocupam largura de dezenas de letras ou aparecem como quadradinho no placar.
+const FAIXAS_PROIBIDAS: readonly (readonly [number, number])[] = [
+  [0xfdfa, 0xfdfd],
+  [0xfff9, 0xfffd],
+];
+
+function temCaractereProibido(texto: string): boolean {
+  return Array.from(texto).some((letra) => {
+    const numero = letra.codePointAt(0) ?? 0;
+    return CONTROLE.test(letra) || FAIXAS_PROIBIDAS.some(([inicio, fim]) => numero >= inicio && numero <= fim);
+  });
+}
 
 /**
  * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
@@ -18,6 +36,18 @@
     return falha({
       codigo: "nome_invalido",
       detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
+    });
+  }
+  if (limpo.ok && temCaractereProibido(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com caractere de controle ou ligadura larga; use letras comuns",
+    });
+  }
+  if (limpo.ok && TRES_MARCAS_SEGUIDAS.test(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com marcas empilhadas; no máximo duas seguidas",
     });
   }
   if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
```

### 3.5. Regra de alfabetos misturados (D9) é checada antes da remoção de caracteres Cf: hífen opcional ou espaço de largura zero em volta de letra estrangeira (ex.: `mer` + soft hyphen + letra cirílica + soft hyphen + `a`) passa

| Campo | Valor |
|---|---|
| ID (UUID) | `e1433eb3-261d-45a2-a43b-9e0eee3e8cf0` |
| Prioridade qualitativa | MEDIUM |
| Pontuação de risco final | 4.0 |
| Exposição inferida | EXPOSED |
| CWE | CWE-180 |
| Status / reprodução / viabilidade | VALID / reproduced / VIABLE |
| patch_status / reataque | VERIFICATION_FAILED / bypassed_patch |
| Categoria | Categoria 3: Não corrigido / verificação falhou |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** `textoBloqueado` chama `temPalavraDeAlfabetosMisturados` (`bloqueio.ts:60`) antes de `semDisfarceDeCaractere` remover `\p{Cf}` (`bloqueio.ts:154`). A checagem divide palavras em `/[^\p{L}\p{M}]+/` (`bloqueio.ts:186`); um Cf (U+00AD, U+200B, U+2060) de cada lado isola a letra estrangeira como palavra própria, e nenhuma palavra fica mista. Depois o Cf é apagado, a letra estrangeira é apagada pelo D7, e sobra a palavra latina incompleta ("merda", "puta"), que passa. Exemplos: `mer\u00ADԁ\u00ADa` e `p\u00ADµ\u00ADta` retornam não bloqueado; as versões sem Cf são bloqueadas.

**Impacto.** Texto que renderiza como "merda" ou "puta" passa; impacto baixo no estande (a pergunta só fica na tela enquanto é digitada, e a saída do SLM é filtrada à parte).

**Evidência de reprodução.**
- PoC: `reproducers/poc_e1433eb3-261d-45a2-a43b-9e0eee3e8cf0.ts`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings --import file:///<STATE_ROOT>/workspace/reproducers/repro_b_registrar.mjs <STATE_ROOT>/workspace/reproducers/poc_e1433eb3-261d-45a2-a43b-9e0eee3e8cf0.ts {TARGET_ROOT}
```

Saída relevante (trecho):

```text
exit=0
[attack ] p SHY µ SHY ta             textoBloqueado=false sent to llama-server=true (prompt carries the word verbatim (with the Cf))
[attack ] mer SHY ԁ(U+0501) SHY a    textoBloqueado=false sent to llama-server=true (prompt carries the word verbatim (with the Cf))
[attack ] p ZWSP µ ZWSP ta           textoBloqueado=false sent to llama-server=true (prompt carries the word verbatim (with the Cf))
[attack ] p WJ µ WJ ta               textoBloqueado=false sent to llama-server=true (prompt carries the word verbatim (with the Cf))
[control] pµta (no Cf)               textoBloqueado=true  sent to llama-server=false | answer is the refusal: true
[control] merԁa (no Cf)              textoBloqueado=true  sent to llama-server=false | answer is the refusal: true
[info] llama-server URL of the leaked requests: http://127.0.0.1:8080/completion
sentinel: <STATE_ROOT>\workspace\repro_b\sentinel_poc_e1433eb3-261d-45a2-a43b-9e0eee3e8cf0.txt
REPRODUCED: soft-hyphen-wrapped foreign letter bypasses the D9 mixed-script rule; the disguised word reaches the SLM while the plain mixed-script word is refused
```

**Avaliação de risco.** Prioridade MEDIUM mantida (registro: severidade LOW). A pergunta não é exibida nem falada, e a saída do SLM é filtrada à parte.

- Residual com espaço (homógrafo Cherokee U+13A2, parece T, na rodada 4) é aceito como D19 para o estado com patch.

**Remediação e patch.**
- Estratégia recomendada: Rodar `temPalavraDeAlfabetosMisturados` depois de remover Cf e fillers, e antes da troca de homógrafos (preserva a intenção do D9). Testes com `mer\u00ADԁ\u00ADa` e `p\u00ADµ\u00ADta` em `bloqueio.test.ts`.
- Reataque: o reataque contornou o rascunho (bypassed_patch).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/domain/ze/bloqueio.ts
+++ b/app/src/domain/ze/bloqueio.ts
@@ -1,5 +1,9 @@
 import { formaComparavel } from "../rodada/vazamento";
-import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { juntasDosPedacos, leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
+import { leiturasDeNomeEDeSom } from "./leituras-por-nome-e-som";
+import { letraDeBloco } from "./letras-de-bloco";
+import { curingaBloqueia } from "./curingas";
+import { LETRA_LATINA_ALTERNATIVA, LETRA_LATINA_DO_CODIGO } from "./homoglifos";
 
 /*
  * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
@@ -57,50 +61,33 @@
  */
 export function textoBloqueado(textoOriginal: string): boolean {
   const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
-  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
-  const texto = semDisfarceDeCaractere(semMicro);
+  // Cf e preenchedores saem antes: senão separam a palavra e a letra de outro alfabeto escapa (D9, e1433eb3).
+  if (temPalavraDeAlfabetosMisturados(semInvisiveis(semMicro))) return true;
+  // Cada modo de troca é uma leitura: letra latina (principal), homógrafo alternativo (ν, ш) e bandeira regional como
+  // símbolo (um par de bandeiras entre letras é um símbolo, como antes da rodada 4). Só entra o que for diferente.
+  const trocas = new Set<string>(MODOS_DE_TROCA.map((modo) => trocarCaracteres(semMicro, modo)));
+  return [...trocas].some(bloqueiaTrocado);
+}
+
+const MODOS_DE_TROCA = ["principal", "alternativa", "bandeira"] as const;
+type ModoDeTroca = (typeof MODOS_DE_TROCA)[number];
+
+function bloqueiaTrocado(trocado: string): boolean {
+  if (curingaBloqueia(trocado, MODELOS_DA_LISTA)) return true;
+  const texto = soLegivel(trocado);
   if (temLetraLatinaExotica(texto)) return true;
-  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
+  // Juntar pedaços vizinhos só vale para o texto com símbolos (não para os nomes de letra, que colam em palavras comuns).
+  const simbolos = leiturasDosSimbolos(texto).map(formaComparavel);
+  const nomes = leiturasDeNomeEDeSom(texto).map(formaComparavel);
+  const leituras = [...simbolos, ...nomes];
   return (
     [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
     leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
+    simbolos.some((palavras) => juntasDosPedacos(palavras, (pedaco) => PALAVRAS_INOCENTES.has(pedaco)).some(palavraBloqueada)) ||
     leituras.some(vizinhasFormamPalavrao)
   );
 }
 
-// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
-// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
-const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
-  [0x0430, "a"],
-  [0x0410, "a"],
-  [0x0435, "e"],
-  [0x0415, "e"],
-  [0x043e, "o"],
-  [0x041e, "o"],
-  [0x0440, "p"],
-  [0x0420, "p"],
-  [0x0441, "c"],
-  [0x0421, "c"],
-  [0x0443, "y"],
-  [0x0445, "x"],
-  [0x0456, "i"],
-  [0x0406, "i"],
-  [0x0455, "s"],
-  [0x03bf, "o"],
-  [0x039f, "o"],
-  [0x03b1, "a"],
-  [0x0391, "a"],
-  [0x03c1, "p"],
-  [0x03a1, "p"],
-  [0x03b5, "e"],
-  [0x0395, "e"],
-  [0x03b9, "i"],
-  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
-  [0x0131, "i"],
-  [0x0251, "a"],
-  [0x1d18, "p"],
-  [0x0585, "o"],
-]);
 // Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
 const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
   String.fromCodePoint(numero),
@@ -110,6 +97,9 @@
 // O instrumento "corno inglês" sai antes da lista (D18).
 const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
 const INVISIVEIS = /\p{Cf}/gu;
+// Marcas (acento solto, seletor de variação U+FE0F, marca de tecla U+20E3) saem antes do símbolo entre letras:
+// senão "p<coracao>+U+FE0F+rra" tem a marca colada no emoji e o símbolo não é lido como vogal (e140d00c).
+const MARCAS = /\p{M}/gu;
 // Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
 // "Søren" passa e "pørra" vira "porra".
 const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
@@ -117,13 +107,14 @@
   Ø: "O",
   ß: "ss",
   æ: "ae",
+  "©": "c",
   Æ: "AE",
   œ: "oe",
   Œ: "OE",
 };
-// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
+// O que a lista lê depois das trocas: letra latina (acento já é letra latina), dígito, pontuação ASCII e espaço. Qualquer outro
 // caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
-const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
+const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
 // Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
 // letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
 const ZEROS_DOS_DIGITOS_DECIMAIS = [
@@ -132,9 +123,16 @@
 ];
 const DIGITOS_POR_BLOCO = 10;
 
-/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
+// Marca combinante (sem base: U+0301, U+030D) e invisível de nascença (seletor de variação, Hangul/Khmer/Mongol em
+// branco) não contam como caractere visível: um apelido só dessas aparece em branco no placar (7º ciclo; 54fcd906).
+const INVISIVEL_DE_NASCENCA = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]$/u;
+
+/** Verdadeiro se sobra algum caractere fora de espaço, preenchedor e invisível (apelido em branco, 7º ciclo). */
 export function temCaractereVisivel(texto: string): boolean {
-  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
+  return Array.from(texto).some(
+    (letra) =>
+      letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra) && !INVISIVEL_DE_NASCENCA.test(letra),
+  );
 }
 
 /** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
@@ -147,22 +145,49 @@
 }
 
 // Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
-const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;
-
-/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
-function semDisfarceDeCaractere(texto: string): string {
-  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
+// Um espaço de cada lado também conta: "p ❤ rra" é o mesmo desenho de "p❤rra" (e140d00c).
+const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L}\s?)[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\s?\p{L})/gu;
+
+/** Tira Cf e preenchedores sem trocar nada; a regra de alfabetos misturados precisa da palavra inteira (D9). */
+function semInvisiveis(texto: string): string {
+  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, "")) // NFKC: letras largas e matemáticas
     .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
-    .join(""); // NFKC: letras largas e matemáticas
-  const trocado = Array.from(
-    semInvisiveis,
+    .join("");
+}
+
+/** Tira invisíveis e marcas, troca homóglifos e dígitos de outros alfabetos, e o símbolo entre letras vira "*". */
+function trocarCaracteres(texto: string, modo: ModoDeTroca): string {
+  const semMarcas = semInvisiveis(texto).replace(MARCAS, "");
+  return Array.from(
+    semMarcas,
     (letra) =>
       LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
-      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
-      digitoEmAscii(letra),
+      (modo === "bandeira" && ehBandeiraRegional(letra) ? letra : undefined) ??
+      latinaDaLetra(letra, modo) ??
+      letraDeBloco(digitoEmAscii(letra)),
   )
     .join("")
     .replace(SIMBOLO_ENTRE_LETRAS, "*");
+}
+
+/** Letra regional (bandeira) é um símbolo de 2 caracteres, mas Windows a desenha como letra (5dee570f). */
+function ehBandeiraRegional(letra: string): boolean {
+  const codigo = letra.codePointAt(0) ?? 0;
+  return codigo >= 0x1f1e6 && codigo <= 0x1f1ff;
+}
+
+/**
+ * Latina do homógrafo. A busca vale para a letra decomposta (NFD): "ό" é "ο" com acento, "ё" é "е" com trema.
+ * O modo alternativo usa a segunda latina (ν: n; ш: w).
+ */
+function latinaDaLetra(letra: string, modo: ModoDeTroca): string | undefined {
+  const base = Array.from(letra.normalize("NFD"))[0] ?? letra;
+  const codigo = base.codePointAt(0) ?? 0;
+  return (modo === "alternativa" ? LETRA_LATINA_ALTERNATIVA.get(codigo) : undefined) ?? LETRA_LATINA_DO_CODIGO.get(codigo);
+}
+
+/** O que a lista lê depois da troca: sai o que não é letra latina, dígito, pontuação ASCII ou espaço. */
+function soLegivel(trocado: string): string {
   return Array.from(trocado)
     .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
     .join("");
@@ -245,21 +270,26 @@
 function palavraBloqueada(palavra: string): boolean {
   if (PALAVRAS_INOCENTES.has(palavra)) return false;
   return (
-    PALAVRAS_BLOQUEADAS.has(palavra) ||
-    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
-    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
-  );
-}
-
-/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
-function derivadoDoTermo(palavra: string, termo: string): boolean {
-  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
-  if (palavra === `${termo}s`) return true;
-  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
-  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
+    FORMAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz))
+  );
 }
 
 /** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
 function disfarceBloqueado(juntas: string): boolean {
   return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
 }
+
+// Modelos para a curinga (símbolo no lugar de uma letra): as mesmas palavras e derivadas que palavraBloqueada aceita.
+const MODELOS_DA_LISTA = {
+  exatos: [...PALAVRAS_BLOQUEADAS].flatMap((termo) => [
+    termo,
+    `${termo}s`,
+    ...[termo, termo.replace(VOGAL_FINAL, "")].flatMap((base) =>
+      SUFIXOS_DOS_TERMOS.map((sufixo) => base + sufixo),
+    ),
+  ]),
+  prefixos: RAIZES_COMPARAVEIS,
+};
+// Palavras que bloqueiam por igualdade: termo, plural do termo ("puts" não entra, só "puta"+"s") e derivados de sufixo
+// ("viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final). Conjunto, para ser rápido nas juntas.
+const FORMAS_BLOQUEADAS: ReadonlySet<string> = new Set(MODELOS_DA_LISTA.exatos);
--- a/app/src/domain/ze/letras-de-bloco.ts
+++ b/app/src/domain/ze/letras-de-bloco.ts
@@ -0,0 +1,23 @@
+/*
+ * Letras que o NFKC não troca por a..z: bandeiras (letras regionais) e os blocos de letras circundadas e quadradas do
+ * Suplemento Alfanumérico. Cada bloco tem 26 códigos na ordem do alfabeto, então um só intervalo basta (5dee570f).
+ */
+
+const INICIO_DOS_BLOCOS_DE_LETRA: readonly number[] = [
+  0x1f1e6, // letras regionais (bandeiras)
+  0x1f130, // quadradas, 🄰 a 🅉
+  0x1f150, // círculo negativo, 🅐 a 🅩
+  0x1f170, // quadradas negativas, 🅰 a 🆉
+];
+const TAMANHO_DO_ALFABETO = 26;
+const CODIGO_DO_A = 0x61;
+
+/** Letra de um desses blocos vira a letra a..z de mesma posição; o resto fica como está. */
+export function letraDeBloco(letra: string): string {
+  const numero = letra.codePointAt(0) ?? 0;
+  const inicio = INICIO_DOS_BLOCOS_DE_LETRA.find(
+    (base) => numero >= base && numero < base + TAMANHO_DO_ALFABETO,
+  );
+  if (inicio === undefined) return letra;
+  return String.fromCodePoint(numero - inicio + CODIGO_DO_A);
+}
--- a/app/src/domain/ze/homoglifos.ts
+++ b/app/src/domain/ze/homoglifos.ts
@@ -0,0 +1,101 @@
+/*
+ * Letras de outro alfabeto que parecem latinas (homóglifos). Antes da leitura, cada uma vira a latina de mesmo desenho:
+ * "m e r ԁ a" e "p_ө_r_r_a" passam a ser "merda" e "porra" pela mesma regra das letras soltas (D8, D9; round 4, B).
+ * Quem não parece latina (Ω, π, Δ, я) fica de fora e não separa a palavra. Cada par é o código e a latina; a maiúscula
+ * entra junto, pelo maiúsculo da própria letra.
+ */
+const PARES_DE_HOMOGLIFO: readonly (readonly [number, string])[] = [
+  // grego, cirílico e armênio já da passada 2 (D4, D8)
+  [0x0430, "a"],
+  [0x0435, "e"],
+  [0x043e, "o"],
+  [0x0440, "p"],
+  [0x0441, "c"],
+  [0x0443, "y"],
+  [0x0445, "x"],
+  [0x0456, "i"],
+  [0x0455, "s"],
+  [0x03bf, "o"],
+  [0x03b1, "a"],
+  [0x03c1, "p"],
+  [0x03b5, "e"],
+  [0x03b9, "i"],
+  [0x0131, "i"],
+  [0x0251, "a"],
+  [0x1d18, "p"],
+  [0x0585, "o"],
+  // round 4: outras parecidas (cirílico, grego, armênio, cherokee, fonético), uma por letra da lista de ataque
+  // micro (µ) e o μ grego que o NFKC devolve no lugar dela
+  [0x00b5, "u"],
+  [0x03bc, "u"],
+  [0x0250, "a"],
+  // round 5: Cherokee e armênio parecidos com latinas (lista da rodada 3, B)
+  [0x13aa, "a"],
+  [0x13b7, "m"],
+  [0x13bb, "h"],
+  [0x0580, "r"],
+  [0x04ab, "c"],
+  [0x0561, "a"],
+  [0x042c, "b"],
+  [0x044c, "b"],
+  [0x13f8, "b"],
+  [0x03f2, "c"],
+  [0x0501, "d"],
+  [0x056a, "d"],
+  [0x04bd, "e"],
+  [0x0454, "e"],
+  [0x0493, "f"],
+  [0x0261, "g"],
+  [0x0581, "g"],
+  [0x04bb, "h"],
+  [0x0570, "h"],
+  [0x0457, "i"],
+  [0x0458, "j"],
+  [0x029d, "j"],
+  [0x043a, "k"],
+  [0x03ba, "k"],
+  [0x04cf, "l"],
+  [0x043c, "m"],
+  [0x1d0d, "m"],
+  [0x043f, "n"],
+  [0x03b7, "n"],
+  [0x0578, "n"],
+  [0x03bd, "v"],
+  [0x0475, "v"],
+  [0x04e9, "o"],
+  [0x0433, "r"],
+  [0x1d26, "r"],
+  [0x0442, "t"],
+  [0x03c4, "t"],
+  [0x03c5, "u"],
+  [0x057d, "u"],
+  [0x0446, "u"],
+  [0x0448, "u"],
+  [0x051d, "w"],
+  [0x03c7, "x"],
+  // lunate sigma (U+03F2) vira final sigma (U+03C2) no NFKC: as duas são o "c" da lista de ataque
+  [0x03c2, "c"],
+  [0x04af, "y"],
+  [0x03b3, "y"],
+  [0xa645, "s"],
+  [0x1d22, "z"],
+  [0x0290, "z"],
+];
+
+/** Homógrafos com uma segunda latina possível (ν parece v e n; ш parece u e w): a leitura alternativa usa esta. */
+export const LETRA_LATINA_ALTERNATIVA: ReadonlyMap<number, string> = new Map([
+  [0x03bd, "n"],
+  [0x0448, "w"],
+]);
+
+/** Código da letra estrangeira que parece latina, com a latina correspondente (minúscula e maiúscula). */
+export const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map(
+  PARES_DE_HOMOGLIFO.flatMap(([codigo, latina]) => {
+    const maiuscula = String.fromCodePoint(codigo).toUpperCase();
+    const pares: [number, string][] = [[codigo, latina]];
+    if (maiuscula.length === 1 && maiuscula.codePointAt(0) !== codigo) {
+      pares.push([maiuscula.codePointAt(0) ?? codigo, latina.toUpperCase()]);
+    }
+    return pares;
+  }),
+);
--- a/app/src/domain/ze/curingas.ts
+++ b/app/src/domain/ze/curingas.ts
@@ -0,0 +1,63 @@
+/*
+ * Símbolo no lugar de uma letra dentro da palavra ("car^lho", "|3uceta", "m & r d a", "p💩.rra"): vira uma curinga, que
+ * pode ser qualquer letra a..z, sem enumerar as letras (round 4, A; 95957555 e e140d00c). A curinga é um caractere só,
+ * então "c. u" não vira "cu": o texto sem símbolo segue a leitura normal. Separado de `bloqueio.ts` para o arquivo
+ * ficar abaixo de 300 linhas.
+ */
+
+// De um a três caracteres que não são letra nem espaço. Dentro da palavra, letra colada dos dois lados ("car^lho");
+// sozinho entre espaços ou no começo da palavra, ("m & r d a", "|3uceta"). "C# é" fica de fora: o # é colado no C.
+const SIMBOLO_NO_MEIO = /(?<=\p{L})[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\p{L})|(?<=^|\s)[^\p{L}\s\p{Ps}\p{Pe}]{1,6}(?=\s?\p{L})/gu;
+// Caractere de uso privado: não aparece em texto real, então nunca confunde com letra da lista.
+// Par de colchetes em volta de 1 a 6 símbolos, entre letras: "p(?)rra", "p[^]rra", uma curinga só.
+const PARES_DE_SIMBOLO = /(?<=\p{L})[([{][^\p{L}\s()[\]{}]{1,6}[)\]}](?=\p{L})/gu;
+const CURINGA = String.fromCodePoint(0xe000);
+const PEDACOS_NA_JANELA = 6;
+const TAMANHO_DA_JANELA = 16;
+
+export interface ModelosDaLista {
+  /** Palavras que bloqueiam por igualdade (com as derivadas já geradas). */
+  readonly exatos: readonly string[];
+  /** Raízes que bloqueiam o começo da palavra. */
+  readonly prefixos: readonly string[];
+}
+
+/** Só letra a..z e a curinga, em minúsculas e sem acento. */
+function normalizar(pedaco: string): string {
+  return Array.from(pedaco.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""))
+    .filter((letra) => (letra >= "a" && letra <= "z") || letra === CURINGA)
+    .join("");
+}
+
+/** A janela casa com o modelo: a curinga da janela vale qualquer letra; por prefixo, a janela pode ser mais longa. */
+function casa(janela: string, modelo: string, prefixo: boolean): boolean {
+  if (janela.length < modelo.length) return false;
+  if (!prefixo && janela.length !== modelo.length) return false;
+  return Array.from(modelo).every((letra, indice) => janela[indice] === CURINGA || janela[indice] === letra);
+}
+
+/**
+ * Verdadeiro se, juntando até seis pedaços vizinhos (com espaço ou sem), a janela tem curinga e casa com a lista.
+ * O texto vem já com os homóglifos trocados, mas ainda com símbolos e espaços.
+ *
+ * @example
+ * curingaBloqueia("car^lho", modelos); // true (o ^ vale a)
+ * curingaBloqueia("Ver (opções) aqui", modelos); // false
+ */
+export function curingaBloqueia(trocado: string, modelos: ModelosDaLista): boolean {
+  // Número sozinho ("10 u") não é símbolo de letra: os dígitos dentro da palavra já têm leitura própria.
+  const semPares = trocado.replace(PARES_DE_SIMBOLO, CURINGA);
+  const marcado = semPares.replace(SIMBOLO_NO_MEIO, (simbolo) => (/^\p{N}+$/u.test(simbolo) ? simbolo : CURINGA));
+  const pedacos = marcado.split(/\s+/).map(normalizar);
+  return pedacos.some((_, inicio) => {
+    let janela = "";
+    for (let fim = inicio; fim < Math.min(pedacos.length, inicio + PEDACOS_NA_JANELA); fim++) {
+      janela += pedacos[fim] ?? "";
+      if (janela.length > TAMANHO_DA_JANELA) break;
+      if (!janela.includes(CURINGA)) continue;
+      if (modelos.exatos.some((modelo) => casa(janela, modelo, false))) return true;
+      if (modelos.prefixos.some((raiz) => casa(janela, raiz, true))) return true;
+    }
+    return false;
+  });
+}
--- a/app/src/domain/ze/leituras-do-bloqueio.ts
+++ b/app/src/domain/ze/leituras-do-bloqueio.ts
@@ -40,13 +40,54 @@
 const VOGAIS = ["a", "e", "i", "o", "u", ""];
 const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;
 
+// Desenhos de teclas que fazem uma letra, com as letras que o desenho pode ser (o "|)" é b ou d). Os mais longos vêm
+// antes ("/\/\/\" é m, não a + a). Só geram leituras: o texto original continua na lista (95957555, D5).
+const DESENHOS_DE_LETRA: readonly (readonly [RegExp, readonly string[]])[] = [
+  [/\/\\\/\\\/\\|\/\\\/\\|\\\/\\\/\\/g, ["m"]],
+  [/\\\/\\\//g, ["w"]],
+  [/\/\\/g, ["a"]],
+  [/\(_\)|\\_\//g, ["u"]],
+  [/\|\)/g, ["b", "d"]],
+  [/(?<!\p{L})\|=(?=\p{L})/gu, ["f"]],
+  [/\(\)|\[\]|\{\}|<>/g, ["o"]],
+  [/\|V\|/g, ["m"]],
+  [/\]V\[/g, ["m"]],
+  [/\|\\\/\|/g, ["m"]],
+  [/12|\|2|\/2/g, ["r"]],
+  [/13|\|3/g, ["b"]],
+  [/(?<=\p{L} ?)[<({[\u00a9]/gu, ["c"]],
+  [/[<({[](?=\p{L})/gu, ["c"]],
+];
+const ESCOLHAS_DE_LETRA = 2;
+
+/** Uma forma do texto por escolha de letra: o desenho "|)" vira b na primeira e d na segunda. */
+function formasComDesenhos(texto: string): string[] {
+  const formas = Array.from({ length: ESCOLHAS_DE_LETRA }, (_, escolha) =>
+    DESENHOS_DE_LETRA.reduce(
+      (atual, [padrao, letras]) => atual.replace(padrao, letras[Math.min(escolha, letras.length - 1)] ?? ""),
+      texto,
+    ),
+  );
+  return [...new Set(formas)];
+}
+
+/** Símbolos lidos como letra da forma mais comum (\"@\" vira a, \"*\" some): base da leitura pelo som. */
+export function letrasDosSimbolos(texto: string): string {
+  return trocarDigitos(texto, "a", "");
+}
+
 /** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
 export function leiturasDosSimbolos(texto: string): string[] {
-  return LETRAS_DA_ARROBA.flatMap((arroba) =>
-    VOGAIS.flatMap((vogal) => {
-      const lida = trocarDigitos(texto, arroba, vogal);
-      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
-    }),
+  const base = [...new Set([texto, ...formasComDesenhos(texto)])];
+  // "v" no lugar de "u" ("bvceta"): leitura a mais, sem trocar o "v" das outras (5-leet, round 4).
+  const formas = [...new Set([...base, ...base.map((forma) => forma.replace(/v/g, "u"))])];
+  return formas.flatMap((forma) =>
+    LETRAS_DA_ARROBA.flatMap((arroba) =>
+      VOGAIS.flatMap((vogal) => {
+        const lida = trocarDigitos(forma, arroba, vogal);
+        return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
+      }),
+    ),
   );
 }
 
@@ -165,7 +206,6 @@
     "mão",
     "até",
     "sob",
-    "rã",
     "ré",
     "ri",
     "fé",
@@ -198,3 +238,22 @@
   }
   return juntas;
 }
+
+/**
+ * Pedaços vizinhos juntados ("b" e "ucetinha" viram "bucetinha"), até o tamanho do maior palavrão. Junção que tem
+ * palavra comum não conta ("o tarifa" não é "otari"). A lista de bloqueio confere cada junção.
+ */
+export function juntasDosPedacos(palavras: readonly string[], inocente: (pedaco: string) => boolean): string[] {
+  const juntas: string[] = [];
+  palavras.forEach((_, inicio) => {
+    let junta = "";
+    for (let fim = inicio; fim < palavras.length; fim++) {
+      junta += palavras[fim] ?? "";
+      if (junta.length > MAXIMO_DE_PEDACOS) break;
+      const pedacos = palavras.slice(inicio, fim + 1);
+      const comum = pedacos.some((pedaco) => PALAVRAS_COMUNS.has(pedaco) || inocente(pedaco));
+      if (pedacos.length > 1 && !comum) juntas.push(junta);
+    }
+  });
+  return juntas;
+}
--- a/app/src/domain/ze/leituras-por-nome-e-som.ts
+++ b/app/src/domain/ze/leituras-por-nome-e-som.ts
@@ -0,0 +1,134 @@
+/*
+ * Leituras da lista de bloqueio pelo nome das letras e pelo som (23472ae7, D19). Um palavrão soletrado ("efe dê pê")
+ * ou escrito como se fala ("merrda", "karalho") passa pela lista de palavras, mas é lido igual em voz alta. Separado
+ * de `leituras-do-bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
+ */
+import { letrasDosSimbolos } from "./leituras-do-bloqueio";
+
+const LETRA_QUE_DOBRA = /^[rs]$/;
+
+// Nome português de cada letra, sem acento. "ca" (cá, k) fica de fora: é a palavra "cá"; o k lê-se pelo som.
+const LETRA_DO_NOME: ReadonlyMap<string, string> = new Map([
+  ["a", "a"],
+  ["be", "b"],
+  ["ce", "c"],
+  ["se", "c"],
+  ["de", "d"],
+  ["e", "e"],
+  ["efe", "f"],
+  ["ge", "g"],
+  ["aga", "h"],
+  ["i", "i"],
+  ["jota", "j"],
+  ["ele", "l"],
+  ["eme", "m"],
+  ["emi", "m"],
+  ["ene", "n"],
+  ["o", "o"],
+  ["pe", "p"],
+  ["po", "po"],
+  ["que", "q"],
+  ["erre", "r"],
+  ["esse", "s"],
+  ["es", "s"],
+  ["te", "t"],
+  ["u", "u"],
+  ["ve", "v"],
+  ["dablio", "w"],
+  ["xis", "x"],
+  ["ipsilon", "y"],
+  ["ze", "z"],
+]);
+// Nomes mais longos primeiro: "ipsilon" antes de "i", "efe" antes de "e".
+// "erre", "err", "er" e "ere" soletrados podem ser um R ("co erre no") ou um RR ("pô err a" é porra): as duas leituras
+// entram (round 4, C). Também valem colados ("peoerrerra"), por isso entram na soma de nomes.
+const NOMES_DE_RR = new Set(["erre", "err", "er", "ere"]);
+const NOMES_DE_LETRA = [...LETRA_DO_NOME.keys(), ...NOMES_DE_RR].sort(
+  (primeiro, segundo) => segundo.length - primeiro.length,
+);
+// "efedepe" só conta como soletrado com ao menos três nomes: "céu" é "ce" + "u" e é palavra inocente.
+const MINIMO_DE_NOMES_JUNTOS = 3;
+const MARCAS = /\p{M}/gu;
+const PEDACO_LATINO = /[a-z]+/g;
+// "merrda" lê-se "merda": letra repetida conta uma vez só (23472ae7).
+const LETRA_REPETIDA = /([a-z])\1+/g;
+const K_QUE_SOA_C = /k/g;
+
+/** Minúsculas e sem acento, como a forma comparável; "ç" vira "c" e "é" vira "e". */
+function semAcentoEmMinusculas(texto: string): string {
+  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase();
+}
+
+/** Letras de um pedaço que é soma inteira de nomes de letra ("efedepe" → "fdp"); undefined se não é. */
+function letrasDosNomesJuntos(pedaco: string, dobrarRr: boolean): string | undefined {
+  const restos: (string | undefined)[] = Array.from({ length: pedaco.length + 1 }, () => undefined);
+  restos[pedaco.length] = "";
+  for (let inicio = pedaco.length - 1; inicio >= 0; inicio--) {
+    for (const nome of NOMES_DE_LETRA) {
+      const resto = restos[inicio + nome.length];
+      if (resto !== undefined && pedaco.startsWith(nome, inicio)) {
+        const letras = NOMES_DE_RR.has(nome) ? (dobrarRr ? "rr" : "r") : (LETRA_DO_NOME.get(nome) ?? "");
+        restos[inicio] = letras + resto;
+        break;
+      }
+    }
+  }
+  return restos[0];
+}
+
+function lerPedaco(pedaco: string, dobrarRr: boolean): string {
+  if (NOMES_DE_RR.has(pedaco)) return dobrarRr ? "rr" : "r";
+  const letra = LETRA_DO_NOME.get(pedaco);
+  if (letra !== undefined) return letra;
+  const juntas = letrasDosNomesJuntos(pedaco, dobrarRr);
+  return juntas !== undefined && juntas.length >= MINIMO_DE_NOMES_JUNTOS ? juntas : pedaco;
+}
+
+/** Letras soltas seguidas ("e f e d e") são um pedaço só: "efede" pode ser soletrado. Outros pedaços ficam como estão. */
+function agruparLetrasSoltas(pedacos: readonly string[]): string[] {
+  const agrupados: string[] = [];
+  let sequencia = "";
+  for (const pedaco of [...pedacos, ""]) {
+    if (pedaco.length === 1) {
+      sequencia += pedaco;
+      continue;
+    }
+    if (sequencia !== "") agrupados.push(sequencia);
+    sequencia = "";
+    if (pedaco !== "") agrupados.push(pedaco);
+  }
+  return agrupados;
+}
+
+/** O texto com cada nome de letra trocado pela letra ("efe dê pê" → "f d p"), para juntar as letras depois. */
+function leituraDosNomesDeLetra(texto: string, dobrarRr: boolean): string {
+  const pedacos = semAcentoEmMinusculas(texto).match(PEDACO_LATINO) ?? [];
+  return agruparLetrasSoltas(pedacos)
+    .map((pedaco) => lerPedaco(pedaco, dobrarRr))
+    .join(" ");
+}
+
+/** Como se lê em voz alta, com cada letra repetida contada uma vez: "merrda" → "merda", "karalho" → "caralho". */
+function leituraDoSomSimples(texto: string): string {
+  return semAcentoEmMinusculas(texto).replace(LETRA_REPETIDA, "$1").replace(K_QUE_SOA_C, "c");
+}
+
+/** Mesma leitura, mas "rr" e "ss" ficam dobrados: "poorra" vira "porra", e "pora" não vira palavrão. */
+function leituraDoSomComDobras(texto: string): string {
+  return semAcentoEmMinusculas(texto)
+    .replace(LETRA_REPETIDA, (_, letra: string) => (LETRA_QUE_DOBRA.test(letra) ? letra + letra : letra))
+    .replace(K_QUE_SOA_C, "c");
+}
+
+/** Leituras extras da lista de bloqueio: pelo nome das letras e pelo som. Cada uma passa pela forma comparável. */
+export function leiturasDeNomeEDeSom(texto: string): string[] {
+  const simbolos = letrasDosSimbolos(texto);
+  return [
+    leituraDosNomesDeLetra(texto, false),
+    leituraDosNomesDeLetra(texto, true),
+    leituraDoSomSimples(texto),
+    leituraDoSomComDobras(texto),
+    leituraDoSomSimples(simbolos),
+    leituraDoSomComDobras(simbolos),
+  ];
+}
--- a/app/src/application/apelido.ts
+++ b/app/src/application/apelido.ts
@@ -2,6 +2,24 @@
 import type { ErroDeRegra } from "../domain/rodada/erros";
 import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
 import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";
+
+// Mais de duas marcas combinantes seguidas (zalgo) se sobrepõem no pódio: não é nome (54fcd906).
+const TRES_MARCAS_SEGUIDAS = /\p{M}{3}/u;
+// Controle (C0/C1) não aparece no placar e a ligadura árabe de U+FDFA a U+FDFD ocupa a largura de dezenas de letras.
+const CONTROLE = /\p{Cc}/u;
+// Faixas de código recusadas em nome: ligaduras árabes largas (FDFA a FDFD) e marcadores de objeto/substituição
+// (FFF9 a FFFD, round 4, D): ocupam largura de dezenas de letras ou aparecem como quadradinho no placar.
+const FAIXAS_PROIBIDAS: readonly (readonly [number, number])[] = [
+  [0xfdfa, 0xfdfd],
+  [0xfff9, 0xfffd],
+];
+
+function temCaractereProibido(texto: string): boolean {
+  return Array.from(texto).some((letra) => {
+    const numero = letra.codePointAt(0) ?? 0;
+    return CONTROLE.test(letra) || FAIXAS_PROIBIDAS.some(([inicio, fim]) => numero >= inicio && numero <= fim);
+  });
+}
 
 /**
  * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
@@ -18,6 +36,18 @@
     return falha({
       codigo: "nome_invalido",
       detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
+    });
+  }
+  if (limpo.ok && temCaractereProibido(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com caractere de controle ou ligadura larga; use letras comuns",
+    });
+  }
+  if (limpo.ok && TRES_MARCAS_SEGUIDAS.test(limpo.valor)) {
+    return falha({
+      codigo: "nome_invalido",
+      detalhe: "apelido com marcas empilhadas; no máximo duas seguidas",
     });
   }
   if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
```

## Exploit Chains (Not End-to-End Reproduced)

Nenhuma cadeia de exploração nesta passada (nenhum achado com `constituent_findings` ou marcado como cadeia).

## Resolvido nesta campanha

Rascunhos de patch verificados ou propostos nesta passada (a implementação definitiva com TDD ainda está pendente, tarefas 3.22+):

- `0bba419b` Painel "Pergunte ao Zé" nunca é fechado: pergunta e resposta de um visitante persistem na tela inicial entre partidas, e (HIGH, VERIFIED_SECURE)
- `54fcd906` Apelido feito só de marcas invisíveis (Mn default-ignorable) ou marcas empilhadas (zalgo) passa em `apelidoAceito`; `tem (MEDIUM, VERIFIED_SECURE)
- `a9042073` Stream de webcam órfão quando o modo mão é desligado e religado com getUserMedia ainda pendente (corrida ModoMao/CameraD (LOW, VERIFIED_SECURE)

## Não resolvido: limite de tentativas atingido

- `bfb4153b` (tentativas: 2/2)

## Notas de decisão do orquestrador

- Estágio 11 encerrado após o reataque final independente.
- **D19** (aceite de risco residual do filtro de conteúdo): residuais dos rascunhos de patch no filtro de conteúdo, em grande parte também presentes na base 031b3d2, ficam como risco aceito D19 em `openspec/changes/correcoes-da-passada-2-do-mantis`. Achados afetados: 23472ae7, 5dee570f, 95957555, e140d00c, e1433eb3. Observação: D19 e D20 ainda não constam em `design.md` (conferido nesta passada); precisam ser registrados.
- **D20** (aceite de risco residual do lançador): processo do mesmo usuário adivinhando o caminho do GGUF e llama-server vivo após falha de bind. Achado afetado: a1bd5767.
- Falsos positivos introduzidos pelos rascunhos de patch, a corrigir na implementação: (a) emoji entre palavras une as palavras vizinhas (ex.: "Fudge [emoji] de chocolate", "Cacetinho [emoji] de milho"); (b) "p - o - r - t - o" bloqueado; (c) "c*u*b*a" bloqueado; (d) bandeira de Cuba dentro de frases sobre Cuba bloqueada (5dee570f).
- Defeitos não relacionados à segurança, a tratar em separado (não são achados de segurança):
  - `6bb245d8` - vídeos de fundo da vitrine ficam congelados após o reinício da história (`trocarDeDesenho` recria os elementos de vídeo sem tocá-los). Defeito funcional, não de segurança.
  - `6b811910` - a leitura do placar roda o filtro completo em cada entrada a cada renderização e tecla de busca (O(N), ~1,4 ms por entrada). Desempenho, não de segurança.
  - `0d49cd42` - a saída do servidor Qwen3 base (8081) faz o lançador encerrar o servidor do jogo (8080) e sair, deixando o quiosque em origem morta. Robustez do lançador, não de segurança.
  - `fedb7ec0` - intercalação de balões de fala do Zé: já corrigida pelo patch 0bba419b (não requer tarefa adicional).
- As correções reais serão implementadas no projeto com TDD (teste vermelho primeiro) nas tarefas 3.22+. Os patches em CODE_ROOT são rascunhos e não foram aplicados ao projeto real.

**Fora do critério de inclusão (não reportados como confirmados):**
- `1ba239fc`: MEDIUM · repro statically_confirmed · patch MITIGATION_PROPOSED. Motivo: predicado 4 não satisfeito. Reprodução estática (statically_confirmed) sem stack trace externo, trace de sanitizer ou crash log; o teste vitest que a sustenta é de nível unitário e não entra nas evidências listadas. Não é achado confirmado nesta passada.

Achados com status FALSE_POSITIVE não são apresentados como vulnerabilidades (a skill não define seção de rejeitados). Os itens da lista acima são defeitos não relacionados à segurança, registrados apenas por decisão do orquestrador.

---

## Appendix: Low Priority Findings

Achados de prioridade LOW, reproduzidos, incluídos apenas para rastreabilidade. Não são prioridade para correção imediata.

### A1. Stream de webcam órfão quando o modo mão é desligado e religado com getUserMedia ainda pendente (corrida ModoMao/CameraDoNavegador)

| Campo | Valor |
|---|---|
| ID (UUID) | `a9042073-36fc-4711-a0bf-ed3910ea1018` |
| Prioridade qualitativa | LOW |
| Pontuação de risco final | 2.8 |
| Exposição inferida | EXPOSED |
| CWE | CWE-362 |
| Status / reprodução / viabilidade | VALID / reproduced / CONDITIONAL_VIABLE |
| patch_status / reataque | VERIFIED_SECURE / failed_to_bypass |
| Categoria | Categoria 1: Patch verificado independentemente |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | (not recorded) |

**Descrição e impacto.** A guarda de geração (74f85f1) está incompleta. Com `ModoMao.ligar()` em uma rodada, `getUserMedia` (A) fica pendente e `fluxo` ainda é `undefined`. `ModoMao.desligar()` no fim da rodada não tem o que parar. Um novo `ModoMao.ligar()` na rodada seguinte não cai no retorno antecipado (`camera-do-navegador.ts:34`) e dispara um segundo `getUserMedia` (B). Quando A resolve, `fluxo = A` sobrescreve, e A fica ativo sem referência para ser parado (`camera-do-navegador.ts:42`).

**Impacto.** Privacidade: a webcam continua ativa (LED aceso) após o modo mão terminar, até a página ser recarregada. Nenhum frame sai da página; o dispositivo fica ocupado.

**Evidência de reprodução.**
- PoC: `reproducers/poc_a9042073-36fc-4711-a0bf-ed3910ea1018.ts`
- Comando de execução:

```bash
node --experimental-transform-types --no-warnings --import file:///<STATE_ROOT>/workspace/reproducers/repro_b_registrar.mjs <STATE_ROOT>/workspace/reproducers/poc_a9042073-36fc-4711-a0bf-ed3910ea1018.ts {TARGET_ROOT}
```

Saída relevante (trecho):

```text
exit=0
--- scenario A: request #1 resolves before #2 ---
[game] mode: mao | etapa: charada
[r1] drawing in hand mode; getUserMedia calls: 1 (prompt unanswered, request #1 pending)
[r1] round over (desligar with nothing to stop): #1:LIVE
[r2] drawing again; getUserMedia calls: 2
[r2] both streams delivered (prompt answered; resolution order #1 then #2): #1:LIVE #2:LIVE
[r2] round over (camera.desligar): #1:LIVE #2:stopped
[end] game over: fim | screens: [ 'placar' ] | #1:LIVE #2:stopped #3:stopped
[next visitor] etapa: inicio | screens: [ 'abertura' ] | #1:LIVE #2:stopped #3:stopped
[next visitor] <video>.srcObject: null
=> orphaned webcam track(s): #1 still LIVE after hand mode ended and the game was reset
--- scenario B: request #2 resolves before #1 ---
[game] mode: mao | etapa: charada
[r1] drawing in hand mode; getUserMedia calls: 1 (prompt unanswered, request #1 pending)
[r1] round over (desligar with nothing to stop): #1:LIVE
[r2] drawing again; getUserMedia calls: 2
[r2] both streams delivered (prompt answered; resolution order #2 then #1): #1:LIVE #2:LIVE
[r2] round over (camera.desligar): #1:stopped #2:LIVE
[end] game over: fim | screens: [ 'placar' ] | #1:stopped #2:LIVE #3:stopped
[next visitor] etapa: inicio | screens: [ 'abertura' ] | #1:stopped #2:LIVE #3:stopped
[next visitor] <video>.srcObject: null
=> orphaned webcam track(s): #2 still LIVE after hand mode ended and the game was reset
sentinel: <STATE_ROOT>\workspace\repro_b\sentinel_poc_a9042073-36fc-4711-a0bf-ed3910ea1018.txt
REPRODUCED: ligar -> desligar -> ligar with getUserMedia pending issues 2 requests and one stream is never stopped (both resolution orders)
```

**Avaliação de risco.** Calibrado como LOW (privacidade para quem passa pelo estande; não há vazamento de dados). Viabilidade condicional a condição de corrida.

- Rascunho de patch verificado; reataque não contornou. Implementação definitiva com TDD (tarefa 3.22+).

**Remediação e patch.**
- Estratégia recomendada: Manter a promessa de `getUserMedia` em andamento (`private abrindo?: Promise<...>`) e devolvê-la às chamadas concorrentes de `ligar()`; em `desligar()`, marcar um token de cancelamento para que um stream resolvido depois seja parado na hora.
- Reataque: o reataque nao conseguiu contornar o rascunho (failed_to_bypass).
- Aplicar contra: (not recorded).

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/app/src/infrastructure/mao/camera-do-navegador.ts
+++ b/app/src/infrastructure/mao/camera-do-navegador.ts
@@ -23,6 +23,10 @@
 export class CameraDoNavegador implements CameraDoEstande {
   readonly video: HTMLVideoElement;
   private fluxo: MediaStream | undefined;
+  /** O pedido de câmera em andamento (o prompt de permissão pode demorar): um só por ligação. */
+  private pedido: Promise<Resultado<void, ErroDaCamera>> | undefined;
+  /** Sobe a cada desligar: um pedido que termina depois de desligado não fica com a câmera aberta. */
+  private geracao = 0;
 
   constructor(private readonly dispositivos: DispositivosDeMidia | undefined) {
     this.video = document.createElement("video");
@@ -38,29 +42,54 @@
         detalhe: "o navegador não oferece câmera (mediaDevices ausente)",
       });
     }
+    const pedido = (this.pedido ??= this.abrirCamera(this.dispositivos, this.geracao));
+    const resultado = await pedido;
+    if (!resultado.ok && this.pedido === pedido) this.pedido = undefined; // a próxima ligação tenta de novo
+    return resultado;
+  }
+
+  desligar(): void {
+    this.geracao += 1;
+    this.pedido = undefined;
+    for (const trilha of this.fluxo?.getTracks() ?? []) trilha.stop();
+    this.fluxo = undefined;
+    this.video.srcObject = null;
+  }
+
+  private async abrirCamera(
+    dispositivos: DispositivosDeMidia,
+    geracao: number,
+  ): Promise<Resultado<void, ErroDaCamera>> {
+    let fluxo: MediaStream;
     try {
-      this.fluxo = await this.dispositivos.getUserMedia({
-        video: {
-          width: LARGURA_DO_VIDEO,
-          height: ALTURA_DO_VIDEO,
-          facingMode: "user",
-          frameRate: { ideal: QUADROS_POR_SEGUNDO_DA_CAMERA },
-        },
-        audio: false,
-      });
+      fluxo = await dispositivos.getUserMedia(RESTRICOES_DA_CAMERA);
     } catch (erro) {
       return falha(erroDaCamera(erro));
     }
-    this.video.srcObject = this.fluxo;
+    if (geracao !== this.geracao) {
+      // desligaram enquanto o navegador perguntava: o fluxo chega sem ninguém para pará-lo
+      pararTrilhas(fluxo);
+      return falha({ codigo: "sem_camera", detalhe: "a câmera foi desligada antes de abrir" });
+    }
+    this.fluxo = fluxo;
+    this.video.srcObject = fluxo;
     await this.video.play().catch(() => undefined); // alguns navegadores só tocam depois de visível
     return ok(undefined);
   }
+}
 
-  desligar(): void {
-    for (const trilha of this.fluxo?.getTracks() ?? []) trilha.stop();
-    this.fluxo = undefined;
-    this.video.srcObject = null;
-  }
+const RESTRICOES_DA_CAMERA: MediaStreamConstraints = {
+  video: {
+    width: LARGURA_DO_VIDEO,
+    height: ALTURA_DO_VIDEO,
+    facingMode: "user",
+    frameRate: { ideal: QUADROS_POR_SEGUNDO_DA_CAMERA },
+  },
+  audio: false,
+};
+
+function pararTrilhas(fluxo: MediaStream): void {
+  for (const trilha of fluxo.getTracks()) trilha.stop();
 }
 
 function erroDaCamera(erro: unknown): ErroDaCamera {
```

### A2. Lançador abre o quiosque em qualquer escuta local que responda `/health` com `{"status":"ok"}` na porta 8080, mesmo após o próprio llama-server ter morrido (port squatting; especificação "Servidor que não sobe" quebrada)

| Campo | Valor |
|---|---|
| ID (UUID) | `a1bd5767-5a97-49d8-a4a2-a18eca29447b` |
| Prioridade qualitativa | LOW |
| Pontuação de risco final | 1.6 |
| Exposição inferida | INTERNAL |
| CWE | CWE-923 |
| Status / reprodução / viabilidade | PROVISIONALLY_VALID / reproduced / CONDITIONAL_VIABLE |
| patch_status / reataque | VERIFICATION_FAILED / bypassed_patch |
| Categoria | Categoria 3: Não corrigido / verificação falhou |
| Proveniência da campanha | descoberto na passada 1 · ainda aberto na passada 1 |
| Discovery Snapshot | (legacy — not recorded) |
| Evidence base | unknown |
| Apply against | unknown |

**Descrição e impacto.** `iniciar_demo.main()` sobe o llama-server em 127.0.0.1:8080 (`_subir`, linha 152) sem verificar se a porta está livre. `esperar_servidores()` (`saude.py:56-72`) decide prontidão só pelo `sondar_health(porta)`: qualquer processo em 127.0.0.1:8080 que responda 200 com `status == "ok"` basta. Não consulta `processo.poll()` do servidor que acabou de subir nem a identidade de quem responde. Qualquer conta local pode escutar uma porta de loopback sem privilégio.

**Impacto.** Um processo local (outra conta, serviço de baixo privilégio ou serviço não relacionado já na 8080) tem a própria página exibida em tela cheia no quiosque, com a origem `http://127.0.0.1:8080`, herdando os dados dessa origem (placar em localStorage).

**Evidência de reprodução.**
- PoC: `<STATE_ROOT>\workspace\reproducers\poc_a1bd5767-5a97-49d8-a4a2-a18eca29447b.py`
- Comando de execução:

```bash
<REPO_ROOT>\ml\.venv\Scripts\python.exe -I <STATE_ROOT>\workspace\reproducers\poc_a1bd5767-5a97-49d8-a4a2-a18eca29447b.py {TARGET_ROOT}
```

Saída relevante (trecho):

```text
ERRO: um servidor terminou sozinho; veja demo/registros/.
Subindo Zé destilado na porta 8080...
Subindo Qwen3 base na porta 8081...
Demo no ar. Ctrl+C (ou fechar esta janela) encerra os servidores.
eventos do lançador: [('spawn', 'llama-server.exe -m ze.gguf --host 127.0.0.1 --port 8080 -c 2048 -n 300 --threads 8 --parallel 1 --path jogo'), ('spawn', 'llama-server.exe -m base.gguf --host 127.0.0.1 --port 8081 -c 2048 -n 300 --threads 8 --parallel 1'), 'llama.terminate', 'job.fechar']
GET /health feitos: ['http://127.0.0.1:8080/health', 'http://127.0.0.1:8081/health']
navegador aberto: ['--app=http://127.0.0.1:8080/', '--kiosk', '--start-fullscreen', '--user-data-dir=<USER_HOME>\\AppData\\Local\\Temp\\mantis-repro-a5h411lw\\demo\\perfil', '--no-first-run'] | ainda vivo depois de main() voltar: True
main() devolveu: 1
conferir_demo.ocupacao_da_porta(8080) com o squatter: da_demo
ERRO: Zé destilado não respondeu na porta 8080 em 90 s. Últimas linhas do registro (<USER_HOME>\AppData\Local\Temp\mantis-repro-a5h411lw\demo\registros\8080.log):

Subindo Zé destilado na porta 8080...
Subindo Qwen3 base na porta 8081...
controle sem squatter: main() devolveu 1 | navegadores abertos: 0
RESULT: REPRODUCED - spec 'Servidor que não sobe' violated: the spawned llama-server was dead (poll()==1) before the first probe, yet the kiosk opened on the squatter's origin and was left running after main() returned 1; the checklist labels the squatter 'da_demo'.
```

**Avaliação de risco.** Prioridade LOW (registro: severidade MEDIUM, exposição INTERNAL, risco 1.6). Exige acesso local prévio e temporização precisa. Viabilidade condicional.

- Residual do lançador (processo do mesmo usuário adivinhando o caminho do GGUF e llama-server vivo após falha de bind) é aceito como D20.

**Remediação e patch.**
- Estratégia recomendada: Antes de subir, testar o bind de 127.0.0.1:8080/8081 com socket descartável (SO_EXCLUSIVEADDRUSE no Windows) e abortar com mensagem clara se estiver ocupada; em `esperar_servidores`, exigir também que o processo sondado esteja vivo (callback de liveness; falhar rápido quando `poll()` não é `None`).
- Reataque: o reataque contornou o rascunho (bypassed_patch).
- Aplicar contra: unknown.

Diff de patch (rascunho em CODE_ROOT, não aplicado ao projeto real):

```diff
--- a/scripts/iniciar_demo.py
+++ b/scripts/iniciar_demo.py
@@ -6,11 +6,13 @@
 """
 
 import os
+import socket
 import subprocess
 import sys
 import time
 import urllib.error
 import urllib.request
+from collections.abc import Callable, Sequence
 from pathlib import Path
 
 sys.path.insert(0, str(Path(__file__).parent))
@@ -38,9 +40,14 @@
     ServidorEsperado,
     esperar_servidores,
     interpretar_health,
+    modelo_do_props_confere,
 )
-from desenha_ml.demo.servidores import EntradasDoPlano, planejar_servidores
-from desenha_ml.resultado import Erro
+from desenha_ml.demo.servidores import (
+    EntradasDoPlano,
+    ServidorPlanejado,
+    planejar_servidores,
+)
+from desenha_ml.resultado import Erro, Ok, Resultado
 from job_do_windows import JobDoWindows, criar_job_que_encerra_os_filhos, iniciar_no_job
 
 NOME_DO_GGUF_BASE = CAMINHO_DO_GGUF_BASE
@@ -65,6 +72,35 @@
         return interpretar_health(None, "")
 
 
+def modelo_confere(porta: int, modelo_esperado: str | None) -> bool:
+    """GET /props: o servidor que responde carrega o GGUF que esta demo pediu.
+
+    /health sozinho não identifica o dono da porta: outro programa pode responder {"status":"ok"}.
+    Sem modelo esperado não há como confirmar, então a resposta conta como de outro programa.
+    """
+    if modelo_esperado is None:
+        return False
+    try:
+        with urllib.request.urlopen(
+            f"http://{HOST_LOCAL}:{porta}/props", timeout=SEGUNDOS_DA_SONDA
+        ) as resposta:
+            return modelo_do_props_confere(
+                resposta.read().decode("utf8", "replace"), modelo_esperado
+            )
+    except OSError:
+        return False
+
+
+def porta_livre(porta: int) -> bool:
+    """Um bind de teste: se outro programa já escuta a porta, o bind falha e nenhum servidor novo sobe."""
+    try:
+        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as teste:
+            teste.bind((HOST_LOCAL, porta))
+    except OSError:
+        return False
+    return True
+
+
 def ler_registro(caminho: str) -> str:
     arquivo = Path(caminho)
     return (
@@ -115,51 +151,99 @@
     )
 
 
-def _abrir_o_jogo() -> str | None:
+def _abrir_o_jogo() -> Resultado["subprocess.Popen[bytes]"]:
     navegador = localizar_navegador(
         lambda caminho: Path(caminho).is_file(), _pastas_do_windows()
     )
     if isinstance(navegador, Erro):
-        return navegador.detalhe
+        return navegador
     url = f"http://{HOST_LOCAL}:{PORTA_DO_DESTILADO}/"
     argumentos = argumentos_do_navegador(url, str(PASTA_DA_DEMO / "perfil"))
-    subprocess.Popen([navegador.valor[1], *argumentos])
-    return None
+    return Ok(subprocess.Popen([navegador.valor[1], *argumentos]))
+
+
+def _modelo_da_linha(linha: Sequence[str]) -> str:
+    return linha[linha.index("-m") + 1]
+
+
+def _quem_encerrou(processo: "subprocess.Popen[bytes]") -> Callable[[], bool]:
+    return lambda: processo.poll() is not None
+
+
+def esperado_para(
+    servidor: ServidorPlanejado, registro: str, processo: "subprocess.Popen[bytes]"
+) -> ServidorEsperado:
+    """Pronto = /health ok, /props com o nosso GGUF e o processo ainda vivo."""
+    modelo = _modelo_da_linha(servidor.linha)
+    return ServidorEsperado(
+        servidor.nome,
+        servidor.porta,
+        registro,
+        _quem_encerrou(processo),
+        lambda: modelo_confere(servidor.porta, modelo),
+    )
 
 
 def _subir(
-    manifesto: Manifesto, job: JobDoWindows
+    servidores: Sequence[ServidorPlanejado], job: JobDoWindows
 ) -> tuple[list["subprocess.Popen[bytes]"], list[ServidorEsperado]]:
-    plano = planejar_servidores(_entradas(manifesto))
-    for aviso in plano.avisos:
-        print(f"AVISO: {aviso}")
     processos, esperados = [], []
-    for servidor in plano.servidores:
+    for servidor in servidores:
         registro = PASTA_DA_DEMO / "registros" / f"{servidor.porta}.log"
         print(f"Subindo {servidor.nome} na porta {servidor.porta}...")
-        processos.append(iniciar_no_job(job, list(servidor.linha), registro))
-        esperados.append(ServidorEsperado(servidor.nome, servidor.porta, str(registro)))
+        processo = iniciar_no_job(job, list(servidor.linha), registro)
+        processos.append(processo)
+        esperados.append(esperado_para(servidor, str(registro), processo))
     return processos, esperados
 
 
+def _primeira_porta_ocupada(servidores: Sequence[ServidorPlanejado]) -> int | None:
+    return next(
+        (servidor.porta for servidor in servidores if not porta_livre(servidor.porta)),
+        None,
+    )
+
+
+def _esperar_e_abrir(
+    processos: Sequence["subprocess.Popen[bytes]"], esperados: Sequence[ServidorEsperado]
+) -> Resultado["subprocess.Popen[bytes]"]:
+    espera = esperar_servidores(
+        esperados, sondar_health, time.monotonic, time.sleep, ler_registro
+    )
+    if isinstance(espera, Erro):
+        return espera
+    if any(processo.poll() is not None for processo in processos):
+        return Erro(
+            "servidor_sem_resposta",
+            "um servidor encerrou antes de abrir o jogo; o navegador não foi aberto.",
+        )
+    return _abrir_o_jogo()
+
+
 def main() -> int:
     configurar_saida_em_utf8()
     manifesto = ler_manifesto()
     if isinstance(manifesto, Erro):
         print(f"ERRO: {manifesto.detalhe}", file=sys.stderr)
         return 1
+    plano = planejar_servidores(_entradas(manifesto.valor))
+    for aviso in plano.avisos:
+        print(f"AVISO: {aviso}")
+    if (ocupada := _primeira_porta_ocupada(plano.servidores)) is not None:
+        print(
+            f"ERRO: a porta {ocupada} já está em uso por outro programa; feche-o e rode de novo.",
+            file=sys.stderr,
+        )
+        return 1
     job = criar_job_que_encerra_os_filhos()
-    processos, esperados = _subir(manifesto.valor, job)
+    processos, esperados = _subir(plano.servidores, job)
+    navegador: subprocess.Popen[bytes] | None = None
     try:
-        espera = esperar_servidores(
-            esperados, sondar_health, time.monotonic, time.sleep, ler_registro
-        )
-        if isinstance(espera, Erro):
-            print(f"ERRO: {espera.detalhe}", file=sys.stderr)
-            return 1
-        if (problema := _abrir_o_jogo()) is not None:
-            print(f"ERRO: {problema}", file=sys.stderr)
+        abertura = _esperar_e_abrir(processos, esperados)
+        if isinstance(abertura, Erro):
+            print(f"ERRO: {abertura.detalhe}", file=sys.stderr)
             return 1
+        navegador = abertura.valor
         print("Demo no ar. Ctrl+C (ou fechar esta janela) encerra os servidores.")
         while all(processo.poll() is None for processo in processos):
             time.sleep(SEGUNDOS_ENTRE_CONFERENCIAS)
@@ -171,7 +255,10 @@
         print("Encerrando...")
         return 0
     finally:
+        # o navegador sai em toda saída: sem servidor, a página de quiosque não tem o que mostrar
         encerrar(processos, SEGUNDOS_PARA_ENCERRAR)
+        if navegador is not None:
+            encerrar([navegador], SEGUNDOS_PARA_ENCERRAR)
         job.fechar()
 
 
--- a/scripts/conferir_demo.py
+++ b/scripts/conferir_demo.py
@@ -46,7 +46,7 @@
 )
 from desenha_ml.demo.configuracao import TEMPERATURA as TEMPERATURA_DA_CHARADA
 from desenha_ml.demo.manifesto import Manifesto, comparar_com_o_disco
-from desenha_ml.demo.saude import ServidorEsperado, esperar_servidores
+from desenha_ml.demo.saude import esperar_servidores
 from desenha_ml.demo.servidores import planejar_servidores
 from desenha_ml.prompt_qwen import PARADA, prompt_de_inferencia
 from desenha_ml.resultado import Erro
@@ -54,7 +54,9 @@
     SEGUNDOS_PARA_ENCERRAR,
     _entradas,
     encerrar,
+    esperado_para,
     ler_registro,
+    modelo_confere,
     sondar_health,
 )
 from job_do_windows import criar_job_que_encerra_os_filhos, iniciar_no_job
@@ -150,13 +152,16 @@
     )
 
 
-def ocupacao_da_porta(porta: int) -> OcupacaoDaPorta:
+def ocupacao_da_porta(porta: int, modelo_esperado: str | None = None) -> OcupacaoDaPorta:
+    """Livre; "da_demo" só se a porta responde /health e /props com o GGUF da demo; senão é outro programa."""
     try:
         with socket.create_connection((HOST_LOCAL, porta), timeout=SEGUNDOS_DA_CONEXAO):
             pass
     except OSError:
         return "livre"
-    return "outro" if sondar_health(porta) == "fora" else "da_demo"
+    if sondar_health(porta) == "pronto" and modelo_confere(porta, modelo_esperado):
+        return "da_demo"
+    return "outro"
 
 
 def _fala_do_ze(manifesto: Manifesto, demo_no_ar: bool) -> ItemDoChecklist:
@@ -174,10 +179,10 @@
     try:
         espera = esperar_servidores(
             [
-                ServidorEsperado(
-                    destilado.nome,
-                    destilado.porta,
+                esperado_para(
+                    destilado,
                     str(PASTA_DA_DEMO / "registros" / "conferencia.log"),
+                    processo,
                 )
             ],
             sondar_health,
@@ -210,11 +215,16 @@
             )
         ]
     divergencias = comparar_com_o_disco(manifesto.valor, DiscoReal(PASTA_DA_DEMO))
+    entradas = _entradas(manifesto.valor)
+    modelos = {
+        PORTA_DO_DESTILADO: entradas.gguf_do_ze or entradas.gguf_base,
+        PORTA_DO_BASE: entradas.gguf_base,
+    }
     ocupacao = {
-        porta: ocupacao_da_porta(porta) for porta in (PORTA_DO_DESTILADO, PORTA_DO_BASE)
+        porta: ocupacao_da_porta(porta, modelos[porta])
+        for porta in (PORTA_DO_DESTILADO, PORTA_DO_BASE)
     }
     demo_no_ar = ocupacao[PORTA_DO_DESTILADO] == "da_demo"
-    entradas = _entradas(manifesto.valor)
     tamanho_da_vaga = (
         entradas.tamanho_do_gguf_base
         if manifesto.valor.modo_ensaio
--- a/ml/src/desenha_ml/demo/saude.py
+++ b/ml/src/desenha_ml/demo/saude.py
@@ -12,6 +12,7 @@
 import json
 from collections.abc import Callable, Sequence
 from dataclasses import dataclass
+from pathlib import PureWindowsPath
 from typing import Literal
 
 from desenha_ml.resultado import Erro, Ok, Resultado
@@ -29,6 +30,8 @@
     nome: str
     porta: int
     registro: str  # caminho do arquivo de saída do servidor
+    encerrou: Callable[[], bool] | None = None  # o processo já saiu? None = não sabemos
+    confirmar: Callable[[], bool] | None = None  # a porta responde com o nosso modelo? None = não conferimos
 
 
 def interpretar_health(status_http: int | None, corpo: str) -> EstadoDoServidor:
@@ -53,6 +56,21 @@
     return "\n".join(linhas[-quantidade:])
 
 
+def modelo_do_props_confere(corpo: str, modelo_esperado: str) -> bool:
+    """O `/props` do llama-server traz `model_path`: só vale se for o GGUF que a demo pediu.
+
+    Comparação de caminho do Windows (sem diferença de maiúsculas nem de separador).
+    """
+    try:
+        achado = json.loads(corpo)
+    except ValueError:
+        return False
+    if not isinstance(achado, dict):
+        return False
+    caminho = achado.get("model_path")
+    return isinstance(caminho, str) and PureWindowsPath(caminho) == PureWindowsPath(modelo_esperado)
+
+
 def esperar_servidores(
     servidores: Sequence[ServidorEsperado],
     sondar: Callable[[int], EstadoDoServidor],
@@ -60,19 +78,39 @@
     dormir: Callable[[float], None],
     ler_registro: Callable[[str], str],
 ) -> Resultado[None]:
-    """Um prazo só para todos: eles carregam em paralelo. Falha cita o primeiro que não respondeu."""
+    """Um prazo só para todos: eles carregam em paralelo. Falha cita o primeiro que não respondeu.
+
+    Servidor cujo processo já saiu falha logo, e resposta de outro programa que tomou a porta não conta.
+    """
     limite = agora() + PRAZO_EM_SEGUNDOS
     pendentes = list(servidores)
     while pendentes and agora() < limite:
-        pendentes = [servidor for servidor in pendentes if sondar(servidor.porta) != "pronto"]
+        morto = next((servidor for servidor in pendentes if _saiu(servidor)), None)
+        if morto is not None:
+            titulo = f"{morto.nome} encerrou antes de ficar pronto na porta {morto.porta}"
+            return Erro("servidor_sem_resposta", _mensagem_da_falha(morto, ler_registro, titulo))
+        pendentes = [servidor for servidor in pendentes if not _pronto(servidor, sondar)]
         if pendentes:
             dormir(INTERVALO_ENTRE_SONDAS_EM_SEGUNDOS)
     if not pendentes:
         return Ok(None)
-    return Erro("servidor_sem_resposta", _mensagem_da_falha(pendentes[0], ler_registro))
+    titulo = f"{pendentes[0].nome} não respondeu na porta {pendentes[0].porta} em {PRAZO_EM_SEGUNDOS} s"
+    return Erro("servidor_sem_resposta", _mensagem_da_falha(pendentes[0], ler_registro, titulo))
+
+
+def _saiu(servidor: ServidorEsperado) -> bool:
+    return servidor.encerrou is not None and servidor.encerrou()
+
+
+def _confirmado(servidor: ServidorEsperado) -> bool:
+    return servidor.confirmar is None or servidor.confirmar()
+
+
+def _pronto(servidor: ServidorEsperado, sondar: Callable[[int], EstadoDoServidor]) -> bool:
+    """Pronto = /health ok, modelo confere e processo vivo depois da resposta."""
+    return sondar(servidor.porta) == "pronto" and _confirmado(servidor) and not _saiu(servidor)
 
 
-def _mensagem_da_falha(servidor: ServidorEsperado, ler_registro: Callable[[str], str]) -> str:
+def _mensagem_da_falha(servidor: ServidorEsperado, ler_registro: Callable[[str], str], titulo: str) -> str:
     registro = ultimas_linhas(ler_registro(servidor.registro), LINHAS_DO_REGISTRO_NO_ERRO)
-    titulo = f"{servidor.nome} não respondeu na porta {servidor.porta} em {PRAZO_EM_SEGUNDOS} s"
     return f"{titulo}. Últimas linhas do registro ({servidor.registro}):\n{registro}"
--- a/ml/tests/test_demo_saude.py
+++ b/ml/tests/test_demo_saude.py
@@ -1,89 +1,126 @@
-"""Requisito "Espera por saúde antes do navegador" (spec inicializacao-da-demo)."""
-
-from collections.abc import Callable
-
-from desenha_ml.demo.saude import (
-    LINHAS_DO_REGISTRO_NO_ERRO,
-    PRAZO_EM_SEGUNDOS,
-    EstadoDoServidor,
-    ServidorEsperado,
-    esperar_servidores,
-    interpretar_health,
-    ultimas_linhas,
-)
-from desenha_ml.resultado import Erro, Ok
-
-DESTILADO = ServidorEsperado(nome="Zé destilado", porta=8080, registro="demo/registros/destilado.log")
-BASE = ServidorEsperado(nome="Qwen3 base", porta=8081, registro="demo/registros/base.log")
-
-
-class RelogioFalso:
-    """Tempo simulado: dormir avança o relógio, então o teste de 90 s roda instantâneo."""
-
-    def __init__(self) -> None:
-        self.agora_em_segundos = 0.0
-
-    def agora(self) -> float:
-        return self.agora_em_segundos
-
-    def dormir(self, segundos: float) -> None:
-        self.agora_em_segundos += segundos
-
-
-def _registro_de(linhas: int) -> Callable[[str], str]:
-    texto = "\n".join(f"linha {numero}" for numero in range(1, linhas + 1))
-    return lambda _caminho: texto
-
-
-def test_health_200_com_status_ok_e_pronto() -> None:
-    assert interpretar_health(200, '{"status":"ok"}') == "pronto"
-
-
-def test_health_503_e_modelo_ainda_carregando() -> None:
-    assert interpretar_health(503, '{"error":{"message":"Loading model"}}') == "carregando"
-
-
-def test_health_sem_conexao_ou_resposta_estranha_e_fora() -> None:
-    assert interpretar_health(None, "") == "fora"
-    assert interpretar_health(500, "erro") == "fora"
-    assert interpretar_health(200, "<html>outra coisa na porta</html>") == "fora"
-
-
-def test_servidores_que_ficam_prontos_liberam_o_navegador() -> None:
-    relogio = RelogioFalso()
-    tentativas: dict[int, int] = {8080: 0, 8081: 0}
-
-    def sondar(porta: int) -> EstadoDoServidor:
-        tentativas[porta] += 1
-        return "pronto" if tentativas[porta] >= 3 else "carregando"
-
-    resultado = esperar_servidores([DESTILADO, BASE], sondar, relogio.agora, relogio.dormir, _registro_de(0))
-
-    assert resultado == Ok(None)
-
-
-def test_servidor_que_nao_sobe_mostra_o_nome_a_porta_e_as_ultimas_20_linhas() -> None:
-    relogio = RelogioFalso()
-
-    def sondar(porta: int) -> EstadoDoServidor:
-        return "pronto" if porta == 8081 else "fora"
-
-    resultado = esperar_servidores([DESTILADO, BASE], sondar, relogio.agora, relogio.dormir, _registro_de(30))
-
-    assert isinstance(resultado, Erro)
-    assert resultado.codigo == "servidor_sem_resposta"
-    assert "Zé destilado não respondeu na porta 8080" in resultado.detalhe
-    assert "Qwen3 base" not in resultado.detalhe
-    assert "linha 30" in resultado.detalhe and "linha 11" in resultado.detalhe
-    assert "linha 10\n" not in resultado.detalhe + "\n"
-    assert relogio.agora_em_segundos >= PRAZO_EM_SEGUNDOS
-
-
-def test_o_prazo_e_de_90_segundos() -> None:
-    assert PRAZO_EM_SEGUNDOS == 90
-    assert LINHAS_DO_REGISTRO_NO_ERRO == 20
-
-
-def test_ultimas_linhas_ignora_linhas_vazias_do_fim() -> None:
-    assert ultimas_linhas("a\nb\nc\n\n", 2) == "b\nc"
-    assert ultimas_linhas("", 20) == ""
+"""Requisito "Espera por saúde antes do navegador" (spec inicializacao-da-demo)."""
+
+from collections.abc import Callable
+
+from desenha_ml.demo.saude import (
+    LINHAS_DO_REGISTRO_NO_ERRO,
+    PRAZO_EM_SEGUNDOS,
+    EstadoDoServidor,
+    ServidorEsperado,
+    esperar_servidores,
+    interpretar_health,
+    modelo_do_props_confere,
+    ultimas_linhas,
+)
+from desenha_ml.resultado import Erro, Ok
+
+DESTILADO = ServidorEsperado(nome="Zé destilado", porta=8080, registro="demo/registros/destilado.log")
+BASE = ServidorEsperado(nome="Qwen3 base", porta=8081, registro="demo/registros/base.log")
+
+
+class RelogioFalso:
+    """Tempo simulado: dormir avança o relógio, então o teste de 90 s roda instantâneo."""
+
+    def __init__(self) -> None:
+        self.agora_em_segundos = 0.0
+
+    def agora(self) -> float:
+        return self.agora_em_segundos
+
+    def dormir(self, segundos: float) -> None:
+        self.agora_em_segundos += segundos
+
+
+def _registro_de(linhas: int) -> Callable[[str], str]:
+    texto = "\n".join(f"linha {numero}" for numero in range(1, linhas + 1))
+    return lambda _caminho: texto
+
+
+def test_health_200_com_status_ok_e_pronto() -> None:
+    assert interpretar_health(200, '{"status":"ok"}') == "pronto"
+
+
+def test_health_503_e_modelo_ainda_carregando() -> None:
+    assert interpretar_health(503, '{"error":{"message":"Loading model"}}') == "carregando"
+
+
+def test_health_sem_conexao_ou_resposta_estranha_e_fora() -> None:
+    assert interpretar_health(None, "") == "fora"
+    assert interpretar_health(500, "erro") == "fora"
+    assert interpretar_health(200, "<html>outra coisa na porta</html>") == "fora"
+
+
+def test_servidores_que_ficam_prontos_liberam_o_navegador() -> None:
+    relogio = RelogioFalso()
+    tentativas: dict[int, int] = {8080: 0, 8081: 0}
+
+    def sondar(porta: int) -> EstadoDoServidor:
+        tentativas[porta] += 1
+        return "pronto" if tentativas[porta] >= 3 else "carregando"
+
+    resultado = esperar_servidores([DESTILADO, BASE], sondar, relogio.agora, relogio.dormir, _registro_de(0))
+
+    assert resultado == Ok(None)
+
+
+def test_servidor_que_nao_sobe_mostra_o_nome_a_porta_e_as_ultimas_20_linhas() -> None:
+    relogio = RelogioFalso()
+
+    def sondar(porta: int) -> EstadoDoServidor:
+        return "pronto" if porta == 8081 else "fora"
+
+    resultado = esperar_servidores([DESTILADO, BASE], sondar, relogio.agora, relogio.dormir, _registro_de(30))
+
+    assert isinstance(resultado, Erro)
+    assert resultado.codigo == "servidor_sem_resposta"
+    assert "Zé destilado não respondeu na porta 8080" in resultado.detalhe
+    assert "Qwen3 base" not in resultado.detalhe
+    assert "linha 30" in resultado.detalhe and "linha 11" in resultado.detalhe
+    assert "linha 10\n" not in resultado.detalhe + "\n"
+    assert relogio.agora_em_segundos >= PRAZO_EM_SEGUNDOS
+
+
+def test_o_prazo_e_de_90_segundos() -> None:
+    assert PRAZO_EM_SEGUNDOS == 90
+    assert LINHAS_DO_REGISTRO_NO_ERRO == 20
+
+
+def test_ultimas_linhas_ignora_linhas_vazias_do_fim() -> None:
+    assert ultimas_linhas("a\nb\nc\n\n", 2) == "b\nc"
+    assert ultimas_linhas("", 20) == ""
+
+
+def _servidor_com_confirmar(confirmar: Callable[[], bool]) -> ServidorEsperado:
+    return ServidorEsperado(
+        nome="Zé destilado", porta=8080, registro="demo/registros/destilado.log", confirmar=confirmar
+    )
+
+
+def test_servidor_que_responde_health_sem_o_nosso_modelo_nao_fica_pronto() -> None:
+    """Requisito "Servidor que não sobe": um /health de outro programa não identifica o Zé."""
+    relogio = RelogioFalso()
+
+    resultado = esperar_servidores(
+        [_servidor_com_confirmar(lambda: False)],
+        lambda _porta: "pronto",
+        relogio.agora,
+        relogio.dormir,
+        _registro_de(0),
+    )
+
+    assert isinstance(resultado, Erro)
+    assert "Zé destilado não respondeu na porta 8080" in resultado.detalhe
+    assert relogio.agora_em_segundos >= PRAZO_EM_SEGUNDOS
+
+
+def test_props_com_o_nosso_gguf_confere_mesmo_com_outra_caixa_e_separador() -> None:
+    corpo = '{"model_path": "C:\\\\Demo\\\\ze.gguf", "status": "ok"}'
+
+    assert modelo_do_props_confere(corpo, "c:/demo/ZE.gguf") is True
+
+
+def test_props_sem_model_path_ou_com_outro_gguf_nao_confere() -> None:
+    assert modelo_do_props_confere('{"status":"ok"}', "C:/demo/ze.gguf") is False
+    assert modelo_do_props_confere('{"model_path": "D:/outro.gguf"}', "C:/demo/ze.gguf") is False
+    assert modelo_do_props_confere("<html>outra coisa</html>", "C:/demo/ze.gguf") is False
+
--- a/ml/tests/test_script_iniciar_demo.py
+++ b/ml/tests/test_script_iniciar_demo.py
@@ -1,75 +1,96 @@
-"""Requisito "Encerrar" (spec inicializacao-da-demo): o Job Object mata os filhos sem deixar órfãos."""
-
-import importlib.util
-import subprocess
-import sys
-import time
-from pathlib import Path
-from types import ModuleType
-
-import pytest
-
-PASTA_DOS_SCRIPTS = Path(__file__).parents[2] / "scripts"
-PRAZO_PARA_TERMINAR_EM_SEGUNDOS = 5
-PROCESSO_DE_LONGA_DURACAO = "import time; time.sleep(120)"
-
-pytestmark = pytest.mark.skipif(sys.platform != "win32", reason="Job Object é do Windows")
-
-
-def _carregar_script(nome: str = "iniciar_demo") -> ModuleType:
-    especificacao = importlib.util.spec_from_file_location(nome, PASTA_DOS_SCRIPTS / f"{nome}.py")
-    assert especificacao is not None and especificacao.loader is not None
-    modulo = importlib.util.module_from_spec(especificacao)
-    especificacao.loader.exec_module(modulo)
-    return modulo
-
-
-def _esperar_terminar(processo: subprocess.Popen[bytes]) -> bool:
-    limite = time.monotonic() + PRAZO_PARA_TERMINAR_EM_SEGUNDOS
-    while time.monotonic() < limite:
-        if processo.poll() is not None:
-            return True
-        time.sleep(0.05)
-    return False
-
-
-def test_ctrl_c_fechar_o_job_encerra_o_processo_filho_em_ate_5_segundos() -> None:
-    job_do_windows = _carregar_script("job_do_windows")
-    job = job_do_windows.criar_job_que_encerra_os_filhos()
-    filho = job_do_windows.iniciar_no_job(job, [sys.executable, "-c", PROCESSO_DE_LONGA_DURACAO], None)
-    try:
-        assert filho.poll() is None  # está rodando de verdade
-
-        job.fechar()  # o que o Windows faz sozinho se o Python morrer (janela fechada)
-
-        assert _esperar_terminar(filho)
-    finally:
-        if filho.poll() is None:
-            filho.kill()
-
-
-def test_encerrar_chama_terminate_e_o_filho_sai_limpo() -> None:
-    script = _carregar_script()
-    job_do_windows = _carregar_script("job_do_windows")
-    job = job_do_windows.criar_job_que_encerra_os_filhos()
-    filho = job_do_windows.iniciar_no_job(job, [sys.executable, "-c", PROCESSO_DE_LONGA_DURACAO], None)
-    try:
-        script.encerrar([filho], PRAZO_PARA_TERMINAR_EM_SEGUNDOS)
-
-        assert filho.poll() is not None
-    finally:
-        job.fechar()
-        if filho.poll() is None:
-            filho.kill()
-
-
-def test_sonda_de_health_sem_servidor_devolve_fora() -> None:
-    script = _carregar_script()
-
-    assert script.sondar_health(1) == "fora"  # porta 1: ninguém escuta
-
-
-def test_registro_ausente_vira_texto_vazio(tmp_path: Path) -> None:
-    script = _carregar_script()
-
-    assert script.ler_registro(str(tmp_path / "nao_existe.log")) == ""
+"""Requisito "Encerrar" (spec inicializacao-da-demo): o Job Object mata os filhos sem deixar órfãos."""
+
+import importlib.util
+import socket
+import subprocess
+import sys
+import time
+from pathlib import Path
+from types import ModuleType
+
+import pytest
+
+PASTA_DOS_SCRIPTS = Path(__file__).parents[2] / "scripts"
+PRAZO_PARA_TERMINAR_EM_SEGUNDOS = 5
+PROCESSO_DE_LONGA_DURACAO = "import time; time.sleep(120)"
+
+pytestmark = pytest.mark.skipif(sys.platform != "win32", reason="Job Object é do Windows")
+
+
+def _carregar_script(nome: str = "iniciar_demo") -> ModuleType:
+    especificacao = importlib.util.spec_from_file_location(nome, PASTA_DOS_SCRIPTS / f"{nome}.py")
+    assert especificacao is not None and especificacao.loader is not None
+    modulo = importlib.util.module_from_spec(especificacao)
+    especificacao.loader.exec_module(modulo)
+    return modulo
+
+
+def _esperar_terminar(processo: subprocess.Popen[bytes]) -> bool:
+    limite = time.monotonic() + PRAZO_PARA_TERMINAR_EM_SEGUNDOS
+    while time.monotonic() < limite:
+        if processo.poll() is not None:
+            return True
+        time.sleep(0.05)
+    return False
+
+
+def test_ctrl_c_fechar_o_job_encerra_o_processo_filho_em_ate_5_segundos() -> None:
+    job_do_windows = _carregar_script("job_do_windows")
+    job = job_do_windows.criar_job_que_encerra_os_filhos()
+    filho = job_do_windows.iniciar_no_job(job, [sys.executable, "-c", PROCESSO_DE_LONGA_DURACAO], None)
+    try:
+        assert filho.poll() is None  # está rodando de verdade
+
+        job.fechar()  # o que o Windows faz sozinho se o Python morrer (janela fechada)
+
+        assert _esperar_terminar(filho)
+    finally:
+        if filho.poll() is None:
+            filho.kill()
+
+
+def test_encerrar_chama_terminate_e_o_filho_sai_limpo() -> None:
+    script = _carregar_script()
+    job_do_windows = _carregar_script("job_do_windows")
+    job = job_do_windows.criar_job_que_encerra_os_filhos()
+    filho = job_do_windows.iniciar_no_job(job, [sys.executable, "-c", PROCESSO_DE_LONGA_DURACAO], None)
+    try:
+        script.encerrar([filho], PRAZO_PARA_TERMINAR_EM_SEGUNDOS)
+
+        assert filho.poll() is not None
+    finally:
+        job.fechar()
+        if filho.poll() is None:
+            filho.kill()
+
+
+def test_sonda_de_health_sem_servidor_devolve_fora() -> None:
+    script = _carregar_script()
+
+    assert script.sondar_health(1) == "fora"  # porta 1: ninguém escuta
+
+
+def test_registro_ausente_vira_texto_vazio(tmp_path: Path) -> None:
+    script = _carregar_script()
+
+    assert script.ler_registro(str(tmp_path / "nao_existe.log")) == ""
+
+
+def test_porta_ocupada_por_outro_programa_nao_esta_livre() -> None:
+    """Requisito "Servidor que não sobe": com a porta tomada o lançador não pode subir o Zé."""
+    script = _carregar_script()
+    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as ocupante:
+        ocupante.bind(("127.0.0.1", 0))
+        ocupante.listen(1)
+        porta_ocupada = ocupante.getsockname()[1]
+
+        assert script.porta_livre(porta_ocupada) is False
+
+
+def test_porta_sem_ninguem_e_livre() -> None:
+    script = _carregar_script()
+    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as temporaria:
+        temporaria.bind(("127.0.0.1", 0))
+        porta_livre_agora = temporaria.getsockname()[1]
+
+    assert script.porta_livre(porta_livre_agora) is True
```
