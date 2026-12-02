import {
  geometriaDoPortal,
  quadroDoPortal,
  suavizar,
  type GeometriaDoPortal,
} from "../../domain/vitrine/portal";
import { criar } from "../dom";
import { opacidadeDaCenaNova } from "./animacao-da-vitrine";
import { medirNaCena } from "./motor-do-portal";

/** "Jogar" ou "Jogar agora" abrem o apelido por um portal a partir do botão (spec: em até 2,2 s). */
export const DURACAO_DO_PORTAL_DO_APELIDO_MS = 2000;
/** Fração do tempo em que a câmera mergulha no botão; no resto, o apelido nasce da cor dele. */
const FIM_DO_MERGULHO = 0.65;
/** Nascimento dos elementos do apelido: um depois do outro (frações da segunda parte). */
const ESPACO_ENTRE_ELEMENTOS = 0.15;
const DURACAO_DE_UM_ELEMENTO = 0.55;
/** O véu da cor do botão some na primeira metade do nascimento. */
const FIM_DO_VEU = 0.5;
const ESCALA_DE_NASCIMENTO = 0.6;
/** Margem esquerda lisa do botão (entre a borda e o ícone), em frações da caixa: a câmera só vê a cor dele. */
export const FAIXA_LISA = { x: 0.035, y: 0.3, largura: 0.05, altura: 0.4 };

export interface FasesDoPortalDoApelido {
  /** Quanto a câmera já mergulhou no botão (0 a 1). */
  readonly mergulho: number;
  /** Opacidade da cor do botão cobrindo a tela. */
  readonly veu: number;
  /** Quanto o apelido já nasceu dessa cor (0 a 1). */
  readonly nascimento: number;
}

/** O mesmo desenho das passagens do tutorial: mergulha até tudo ficar da cor e os elementos nascem dela. */
export function fasesDoPortalDoApelido(progresso: number): FasesDoPortalDoApelido {
  if (progresso < FIM_DO_MERGULHO) {
    const mergulho = suavizar(progresso / FIM_DO_MERGULHO);
    return { mergulho, veu: opacidadeDaCenaNova(mergulho), nascimento: 0 };
  }
  const nascimento = Math.min(1, (progresso - FIM_DO_MERGULHO) / (1 - FIM_DO_MERGULHO));
  return { mergulho: 1, veu: 1 - Math.min(1, nascimento / FIM_DO_VEU), nascimento };
}

interface Aberto {
  readonly fora: HTMLElement;
  readonly dentro: HTMLElement;
  readonly geometria: GeometriaDoPortal;
  readonly cor: string;
}

/**
 * Portal entre a vitrine e a tela de apelido, e o caminho de volta ("Voltar à história"), que é o mesmo ao
 * contrário. Sem animação (movimento reduzido, notebook lento, testes), a troca é um corte direto.
 */
export class PortalDoApelido {
  private aberto: Aberto | undefined;
  private veu: HTMLElement | undefined;

  constructor(
    private readonly animado: () => boolean,
    private readonly pedirQuadro: (passo: (agora: number) => void) => void = (passo) =>
      requestAnimationFrame(passo),
  ) {}

  /** Sem animação, `abrir` e `voltar` terminam na hora (o quadro final já foi aplicado ao retornar). */
  get anima(): boolean {
    return this.animado();
  }

  abrir(fora: HTMLElement, dentro: HTMLElement, origem: HTMLElement): Promise<void> {
    const r = medirNaCena(origem);
    const geometria = geometriaDoPortal(
      {
        x: r.x + r.largura * FAIXA_LISA.x,
        y: r.y + r.altura * FAIXA_LISA.y,
        largura: r.largura * FAIXA_LISA.largura,
        altura: r.altura * FAIXA_LISA.altura,
        forma: "retangulo",
        canto: 2,
      },
      { largura: window.innerWidth, altura: window.innerHeight },
    );
    const cor = getComputedStyle(origem).backgroundColor || "var(--terracota)";
    this.aberto = { fora, dentro, geometria, cor };
    return this.animar((p) => p);
  }

  voltar(): Promise<void> {
    return this.animar((p) => 1 - p);
  }

  private animar(progressoDe: (p: number) => number): Promise<void> {
    const aberto = this.aberto;
    if (aberto === undefined) return Promise.resolve();
    if (!this.animado()) {
      this.limpar(aberto);
      return Promise.resolve();
    }
    return new Promise((terminar) => {
      let inicio: number | undefined;
      const quadro = (agora: number): void => {
        inicio ??= agora;
        const p = Math.min(1, (agora - inicio) / DURACAO_DO_PORTAL_DO_APELIDO_MS);
        if (p < 1) {
          this.desenhar(aberto, progressoDe(p));
          this.pedirQuadro(quadro);
          return;
        }
        this.limpar(aberto);
        terminar();
      };
      this.pedirQuadro(quadro);
    });
  }

  private desenhar(aberto: Aberto, progresso: number): void {
    const fases = fasesDoPortalDoApelido(progresso);
    aberto.fora.style.transformOrigin = "0 0";
    aberto.fora.style.transform =
      fases.mergulho > 0 ? `matrix(${quadroDoPortal(aberto.geometria, fases.mergulho).fora.join(",")})` : "";
    aberto.dentro.style.opacity = progresso < FIM_DO_MERGULHO ? "0" : "1";
    this.cobrir(aberto.cor).style.opacity = String(fases.veu);
    nascerElementos(aberto.dentro, fases.nascimento);
  }

  private cobrir(cor: string): HTMLElement {
    if (this.veu === undefined) {
      this.veu = criar("div", { classe: "veu-do-portal" });
      this.veu.style.backgroundColor = cor;
      document.body.append(this.veu);
    }
    return this.veu;
  }

  private limpar(aberto: Aberto): void {
    this.veu?.remove();
    this.veu = undefined;
    Object.assign(aberto.fora.style, { transform: "", transformOrigin: "" });
    aberto.dentro.style.opacity = "";
    nascerElementos(aberto.dentro, 1);
  }
}

/** Cada elemento do apelido cresce da cor, um depois do outro, como os capítulos do tutorial. */
function nascerElementos(tela: HTMLElement, nascimento: number): void {
  [...tela.children].forEach((filho, ordem) => {
    if (!(filho instanceof HTMLElement)) return;
    const parte = (nascimento - ordem * ESPACO_ENTRE_ELEMENTOS) / DURACAO_DE_UM_ELEMENTO;
    const pronto = nascimento >= 1 || parte >= 1;
    const quanto = suavizar(parte);
    filho.style.opacity = pronto ? "" : String(quanto);
    filho.style.scale = pronto ? "" : String(ESCALA_DE_NASCIMENTO + (1 - ESCALA_DE_NASCIMENTO) * quanto);
  });
}
