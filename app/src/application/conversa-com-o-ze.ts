import { textoBloqueado } from "../domain/ze/bloqueio";
import { aparar } from "../domain/texto";
import { entradaPergunta, lerFala, type ErroDeConversa, type LeituraParcial } from "../domain/ze/conversa";
import type { OrigemDaFala } from "./estado-da-partida";
import type { Cancelamento, ModeloDoZe, NarradorDoJogo, ReservaDoZe } from "./portas";

export interface RespostaDoZe {
  readonly texto: string;
  readonly origem: OrigemDaFala;
  readonly modelo?: ModeloDoZe | undefined;
}

export interface EstadoDaConversa {
  readonly aberta: boolean;
  readonly respondendo: boolean;
  readonly falaAoVivo: LeituraParcial | undefined;
  readonly resposta: RespostaDoZe | undefined;
  readonly erro: ErroDeConversa | undefined;
}

export type OuvinteDaConversa = (estado: EstadoDaConversa) => void;

const CONVERSA_FECHADA: EstadoDaConversa = {
  aberta: false,
  respondendo: false,
  falaAoVivo: undefined,
  resposta: undefined,
  erro: undefined,
};

/**
 * "Pergunte ao Zé" (D4 do design da bancada-do-ze): conversa fora da partida, com a tarefa PERGUNTA,
 * bloqueio de ofensas e resposta de reserva. Só abre quando a partida está no início.
 *
 * @example
 * conversa.abrir();
 * await conversa.perguntar("O que é uma CNN?");
 */
export class ConversaComOZe {
  private atual: EstadoDaConversa = CONVERSA_FECHADA;
  private readonly ouvintes = new Set<OuvinteDaConversa>();
  /** Liga quando a fala ao vivo da pergunta atual teve palavra bloqueada (D2 da correcoes-da-revisao-de-codigo). */
  private falaAoVivoBloqueada = false;
  /** Sobe a cada abrir/voltar: a resposta de uma conversa já fechada que chega depois não entra na atual. */
  private geracao = 0;

  constructor(
    private readonly narrador: NarradorDoJogo,
    private readonly reserva: ReservaDoZe,
    private readonly podeAbrir: () => boolean,
  ) {}

  get estado(): EstadoDaConversa {
    return this.atual;
  }

  aoMudar(ouvinte: OuvinteDaConversa): Cancelamento {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  }

  abrir(): void {
    if (this.podeAbrir()) this.recomecar({ ...CONVERSA_FECHADA, aberta: true });
  }

  /** Fechar descarta a pergunta e a resposta em andamento: o que chegar depois é de outra conversa. */
  voltar(): void {
    this.recomecar(CONVERSA_FECHADA);
  }

  async perguntar(pergunta: string): Promise<void> {
    if (!this.atual.aberta || this.atual.respondendo) return;
    const entrada = entradaPergunta(pergunta);
    if (!entrada.ok) {
      this.mudar({ erro: entrada.erro, resposta: undefined });
      return;
    }
    // a limpa é a que o Zé recebe: "p<think></think>orra" vira "porra" (correcoes-da-passada-2-do-mantis, F-4)
    if (textoBloqueado(pergunta) || textoBloqueado(entrada.valor)) {
      this.mudar({
        erro: undefined,
        resposta: { texto: this.reserva.respostaBloqueada(), origem: "reserva" },
      });
      return;
    }
    this.falaAoVivoBloqueada = false;
    const geracaoDaPergunta = this.geracao;
    this.mudar({ respondendo: true, erro: undefined, resposta: undefined });
    const resposta = await this.respostaDoZe(entrada.valor, geracaoDaPergunta);
    if (geracaoDaPergunta !== this.geracao) return; // o visitante saiu da conversa antes da resposta
    this.mudar({ respondendo: false, falaAoVivo: undefined, resposta });
  }

  private async respostaDoZe(entrada: string, geracaoDaPergunta: number): Promise<RespostaDoZe> {
    const fala = await this.narrador.falar(entrada, (falaAoVivo) => {
      if (geracaoDaPergunta === this.geracao) this.mostrarAoVivo(falaAoVivo);
    });
    const lida = fala.ok ? lerFala(fala.valor.texto) : fala;
    const texto = lida.ok ? aparar(lida.valor.resposta) : "";
    if (!fala.ok || texto === "") return { texto: this.reserva.resposta(), origem: "reserva" };
    // o modelo também pode ofender: a tela e a voz recebem a resposta-modelo (spec pergunte-ao-ze, D2)
    if (textoBloqueado(texto)) return { texto: this.reserva.respostaBloqueada(), origem: "reserva" };
    return { texto, origem: "ze", modelo: fala.valor.modelo };
  }

  /** Fala ao vivo com palavra bloqueada some e não volta: o resto do streaming é ignorado. */
  private mostrarAoVivo(falaAoVivo: LeituraParcial): void {
    if (this.falaAoVivoBloqueada) return;
    this.falaAoVivoBloqueada = textoBloqueado(`${falaAoVivo.pensamento} ${falaAoVivo.resposta}`);
    this.mudar({ falaAoVivo: this.falaAoVivoBloqueada ? undefined : falaAoVivo });
  }

  private recomecar(estado: EstadoDaConversa): void {
    this.geracao += 1;
    this.falaAoVivoBloqueada = false;
    this.mudar(estado);
  }

  private mudar(alteracao: Partial<EstadoDaConversa>): void {
    this.atual = { ...this.atual, ...alteracao };
    for (const ouvinte of this.ouvintes) ouvinte(this.atual);
  }
}
