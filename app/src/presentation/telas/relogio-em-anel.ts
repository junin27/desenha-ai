import type { EstadoDaPartida } from "../../application/estado-da-partida";
import { criar } from "../dom";
import { segundosNaTela } from "../textos";
import { SEGUNDOS_DE_SUSTO } from "../ze/controle-de-humor";

/** Comprimento do anel (2πr com r = 50), para o traço do tempo encolher. */
const COMPRIMENTO_DO_ANEL = 314;

/**
 * Cronômetro do desenho: número no centro e um anel que se esvazia na duração escolhida; treme nos últimos 5 s.
 * Na rodada ilimitada conta os segundos decorridos, com o anel cheio (spec `duracao-da-rodada`).
 */
export class RelogioEmAnel {
  readonly raiz: HTMLElement;
  private readonly numero = criar("b", { classe: "cronometro", dados: { texto: "cronometro" } });
  private readonly anel: SVGCircleElement | null;

  constructor() {
    const modelo = document.createElement("template");
    modelo.innerHTML =
      '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="fundo-do-anel" cx="60" cy="60" r="50"/>' +
      `<circle class="anel" cx="60" cy="60" r="50" stroke-dasharray="${String(COMPRIMENTO_DO_ANEL)}"/></svg>`;
    this.anel = modelo.content.querySelector<SVGCircleElement>("circle.anel");
    this.raiz = criar("div", { classe: "relogio" }, [...modelo.content.childNodes, this.numero]);
    // role="timer" não anuncia cada segundo, mas diz ao leitor de tela o que é o número (achado 05)
    this.raiz.setAttribute("role", "timer");
    this.raiz.setAttribute("aria-label", "Tempo restante");
  }

  mostrar(estado: Pick<EstadoDaPartida, "duracao" | "segundosRestantes" | "segundosDecorridos">): void {
    const { duracao, segundosRestantes } = estado;
    if (duracao.tipo === "ilimitada") {
      this.desenhar(estado.segundosDecorridos, 0, "Tempo decorrido", false);
      return;
    }
    const usado = 1 - Math.max(0, segundosRestantes) / duracao.segundos;
    const urgente = segundosRestantes > 0 && segundosRestantes <= SEGUNDOS_DE_SUSTO;
    this.desenhar(segundosRestantes, usado, "Tempo restante", urgente);
  }

  private desenhar(segundos: number, usado: number, rotulo: string, urgente: boolean): void {
    this.numero.textContent = segundosNaTela(segundos);
    this.anel?.setAttribute("stroke-dashoffset", String(COMPRIMENTO_DO_ANEL * usado));
    this.raiz.setAttribute("aria-label", rotulo);
    this.raiz.classList.toggle("urgente", urgente);
  }
}
