import { criar } from "../dom";
import type { Humor } from "./controle-de-humor";
import { DESENHO_DO_ZE } from "./desenho-do-ze";

/** Intervalo entre letras quando o Zé "digita" a fala. */
const MS_POR_LETRA = 22;
const TEXTO_PENSANDO = "Pensando…";

/** Classe CSS de cada humor (ASCII para o seletor; o nome do humor segue a spec). */
const CLASSE_DO_HUMOR: Readonly<Record<Humor, string>> = {
  neutro: "humor-neutro",
  falando: "humor-falando",
  pensando: "humor-pensando",
  torcendo: "humor-torcendo",
  assustado: "humor-assustado",
  comemorando: "humor-comemorando",
  "coçando-a-cabeça": "humor-cocando",
  bravo: "humor-bravo",
  entediado: "humor-entediado",
};

export interface OpcoesDoPersonagem {
  /** Espera entre letras da fala; os testes passam uma espera instantânea. */
  readonly esperar?: (ms: number) => Promise<void>;
}

let instancias = 0;

/**
 * O Zé desenhado com balão de fala (spec `personagem-do-ze`). O humor da partida é o "humor de base";
 * a fala e o tédio se sobrepõem a ele e, ao acabarem, o Zé volta ao humor de base.
 *
 * @example
 * const ze = new PersonagemDoZe();
 * ze.mudarHumor("torcendo");
 * await ze.falar("Bora, sô!");
 */
export class PersonagemDoZe {
  readonly raiz: HTMLElement;
  private readonly svg: SVGSVGElement;
  private readonly balao = criar("p", { classe: "balao", dados: { texto: "fala-do-ze" } });
  private readonly esperar: (ms: number) => Promise<void>;
  private humorDeBase: Humor = "neutro";
  private falando = false;
  /** Cada fala, pensamento ou texto novo sobe a geração: o laço de digitação antigo para na próxima letra. */
  private geracaoDoBalao = 0;
  private entediado = false;

  constructor(opcoes: OpcoesDoPersonagem = {}) {
    this.esperar = opcoes.esperar ?? ((ms) => new Promise((resolver) => setTimeout(resolver, ms)));
    this.svg = criarSvg();
    this.raiz = criar("div", { classe: "ze", dados: { parte: "ze" } }, [this.svg, this.balao]);
    this.aplicar();
  }

  get humor(): Humor {
    if (this.entediado) return "entediado";
    return this.falando ? "falando" : this.humorDeBase;
  }

  mudarHumor(humor: Humor): void {
    this.humorDeBase = humor;
    this.aplicar();
  }

  /** "Pensando…" no balão, sem nada do que o SLM está gerando (spec `interface-do-jogo`). */
  pensar(): void {
    this.interromperFala();
    this.balao.textContent = TEXTO_PENSANDO;
    this.mudarHumor("pensando");
  }

  /**
   * Digita a fala letra a letra com a boca mexendo; ao terminar volta ao humor de base. Uma fala nova, um
   * `calar()` ou um `mostrarTexto()` que chegue antes interrompe esta: o laço antigo não escreve mais nada.
   * Resolve `true` se a fala terminou e `false` se foi interrompida (quem espera depois não age sobre o balão novo).
   */
  async falar(texto: string): Promise<boolean> {
    const geracao = this.interromperFala();
    this.falando = true;
    this.aplicar();
    this.balao.textContent = "";
    for (const letra of texto) {
      if (geracao !== this.geracaoDoBalao) return false;
      this.balao.textContent += letra;
      await this.esperar(MS_POR_LETRA);
    }
    if (geracao !== this.geracaoDoBalao) return false;
    this.falando = false;
    this.aplicar();
    return true;
  }

  /** Para a fala em andamento e devolve o balão ao texto dado (a saudação ao fechar a conversa; vazio por padrão). */
  calar(textoDoBalao = ""): void {
    this.interromperFala();
    this.balao.textContent = textoDoBalao;
  }

  /** Mostra o texto de uma vez, sem animação de fala; interrompe a fala em andamento. */
  mostrarTexto(texto: string): void {
    this.interromperFala();
    this.balao.textContent = texto;
  }

  /** Cancela o laço de digitação e devolve a nova geração, que é a da fala que começa agora. */
  private interromperFala(): number {
    this.geracaoDoBalao += 1;
    this.falando = false;
    this.aplicar();
    return this.geracaoDoBalao;
  }

  entediar(): void {
    this.entediado = true;
    this.aplicar();
  }

  acordar(): void {
    this.entediado = false;
    this.aplicar();
  }

  private aplicar(): void {
    for (const classe of Object.values(CLASSE_DO_HUMOR)) this.svg.classList.remove(classe);
    this.svg.classList.add(CLASSE_DO_HUMOR[this.humor]);
    this.svg.dataset["humor"] = this.humor;
  }
}

/** Monta o SVG pelo leitor de HTML (que já põe o namespace do SVG), sem endereço no código do jogo. */
function criarSvg(): SVGSVGElement {
  instancias += 1;
  const modelo = document.createElement("template");
  const desenho = DESENHO_DO_ZE.replaceAll("ID_DO_XADREZ", `xadrez-do-ze-${String(instancias)}`);
  modelo.innerHTML = `<svg class="ze-svg" viewBox="0 0 200 230" aria-hidden="true">${desenho}</svg>`;
  const svg = modelo.content.firstElementChild;
  if (!(svg instanceof SVGSVGElement)) throw new Error("desenho do Zé sem <svg> na raiz; esperado um SVG");
  return svg;
}
