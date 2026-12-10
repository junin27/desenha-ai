import type { EstadoDaConversa } from "../../application/conversa-com-o-ze";
import { PERGUNTAS_PRONTAS } from "../../domain/ze/perguntas-prontas";
import { comIcone } from "../icones";
import { botao, criar, mostrarSelo } from "../dom";
import { falaAoVivoNaTela, seloDaFala } from "../textos";
import { PersonagemDoZe, type OpcoesDoPersonagem } from "../ze/personagem";
import type { ComandosDaConversa } from "./tela";

const MENSAGEM_DE_PERGUNTA_INVALIDA = "Pergunta de 1 a 200 letras, sô! Escolha outra da lista.";
const SAUDACAO_DO_ZE = "Ô de casa! Pergunta o que quiser sobre como eu e as redes funcionamos.";

/**
 * "Pergunte ao Zé" como painel da tela de apelido: perguntas prontas em botões, raciocínio ao vivo e resposta,
 * com o Zé pensando enquanto o SLM gera (specs `pergunte-ao-ze` e `personagem-do-ze`). Sem campo de texto (D22 do
 * 13º ciclo do Mantis): o visitante toca numa pergunta da lista e a resposta continua pela lista de bloqueio.
 */
export class TelaPergunta {
  readonly raiz: HTMLElement;
  private readonly aoVivo = criar("p", { classe: "ze-ao-vivo", dados: { texto: "ze-pergunta-ao-vivo" } });
  /** Texto da resposta (oculto: quem mostra é o balão do Zé). */
  private readonly resposta = criar("p", { classe: "resposta", dados: { texto: "resposta" } });
  private readonly erro = criar("p", { classe: "erro", dados: { texto: "erro-pergunta" } });
  private readonly selo = criar("p", { classe: "selo", dados: { texto: "selo" } });
  private readonly ze: PersonagemDoZe;
  private readonly prontas: HTMLButtonElement[];

  constructor(
    private readonly conversa: ComandosDaConversa,
    opcoesDoZe: OpcoesDoPersonagem = {},
  ) {
    this.ze = new PersonagemDoZe(opcoesDoZe);
    this.resposta.hidden = true;
    this.ze.mostrarTexto(SAUDACAO_DO_ZE);
    this.prontas = PERGUNTAS_PRONTAS.map((pergunta) =>
      botao(pergunta, "pergunta-pronta", () => {
        this.enviar(pergunta);
      }),
    );
    for (const pronta of this.prontas) pronta.classList.add("chip");
    const opcoes = criar("div", { classe: "sugestoes" }, this.prontas);
    this.raiz = criar("div", { classe: "cartao conversa", dados: { parte: "pergunte-ao-ze" } }, [
      comIcone("balao", criar("h2", { texto: "Pergunte ao Zé" })),
      this.ze.raiz,
      this.aoVivo,
      this.resposta,
      this.selo,
      opcoes,
      this.erro,
    ]);
  }

  /** O Zé deste painel, para o vigia do tédio. */
  get personagem(): PersonagemDoZe {
    return this.ze;
  }

  atualizar(estado: EstadoDaConversa): void {
    for (const pronta of this.prontas) pronta.disabled = estado.respondendo;
    this.aoVivo.hidden = !estado.respondendo;
    this.aoVivo.textContent = falaAoVivoNaTela(estado.falaAoVivo) || "Pensando…";
    this.falarResposta(estado.resposta?.texto ?? "");
    mostrarSelo(this.selo, estado.resposta && seloDaFala(estado.resposta.origem, estado.resposta.modelo));
    this.erro.textContent = estado.erro === undefined ? "" : MENSAGEM_DE_PERGUNTA_INVALIDA;
    if (estado.respondendo) this.ze.mudarHumor("pensando");
    else this.ze.mudarHumor("neutro");
    if (!estado.aberta) this.fechar();
  }

  /** Ao fechar, a saudação volta ao balão: a fala de quem saiu não fica para o próximo. */
  private fechar(): void {
    this.ze.calar(SAUDACAO_DO_ZE);
  }

  /** A resposta nova sai no balão do Zé, falando; o parágrafo guarda o texto para a voz e os testes. */
  private falarResposta(texto: string): void {
    if (texto === this.resposta.textContent) return;
    this.resposta.textContent = texto;
    if (texto !== "") void this.ze.falar(texto);
  }

  private enviar(pergunta: string): void {
    void this.conversa.perguntar(pergunta);
  }
}
