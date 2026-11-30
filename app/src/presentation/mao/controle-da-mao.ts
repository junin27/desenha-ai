import type { DetectorDeMao } from "../../application/portas";
import type { Ponto } from "../../domain/desenho/desenho";
import { centroDaPalma, FiltroDoDedo, noQuadro } from "../../domain/mao/coordenadas";
import { ClassificadorDeGesto, EstabilizadorDeGesto, type Gesto } from "../../domain/mao/gestos";
import { ContagemDaLimpeza } from "../../domain/mao/limpeza";
import type { PontosDaMao } from "../../domain/mao/pontos";
import type { Ferramenta } from "../captura-do-desenho";

/** Ponta do indicador nos 21 pontos da mão. */
const PONTA_DO_INDICADOR = 8;
const LADO_PADRAO = 560;
/** Spec "Tolerância a falhas da detecção": mão perdida ou gesto ambíguo por até isso não corta o traço. */
export const TOLERANCIA_DA_DETECCAO_MS = 300;

/** O que o controle precisa do quadro: os mesmos passos do mouse (D5 do design). */
export interface QuadroParaAMao {
  usar(ferramenta: Ferramenta): void;
  comecarEm(ponto: Ponto): void;
  continuarEm(ponto: Ponto): void;
  terminar(): void;
  apontar(ponto: Ponto | undefined): void;
}

/** O que a miniatura mostra a cada quadro. */
export interface EstadoDaMao {
  readonly gesto: Gesto;
  readonly pontos: PontosDaMao | undefined;
  /** De 0 a 1: anel do "limpar tudo". */
  readonly fracaoDaLimpeza: number;
}

/**
 * Transforma cada quadro da câmera em passos no quadro de desenho (spec `desenho-com-a-mao`): indicador =
 * lápis pela ponta do dedo; mão fechada = só mover; mão aberta = borracha pela palma; joinha parado 3 s =
 * limpar tudo. Uma falha curta da detecção não interrompe o traço.
 *
 * @example
 * const controle = new ControleDaMao(quadro, detector, () => tela.limpar());
 * requestAnimationFrame((agora) => miniatura.mostrar(controle.quadroNovo(agora)));
 */
export class ControleDaMao {
  private readonly classificador = new ClassificadorDeGesto();
  private readonly estabilizador = new EstabilizadorDeGesto();
  private readonly filtro = new FiltroDoDedo();
  private readonly contagem = new ContagemDaLimpeza();
  private gestoAnterior: Gesto = "nenhum";
  private emAndamento = false;
  private ultimoValidoMs = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly quadro: QuadroParaAMao,
    private readonly detector: DetectorDeMao,
    private readonly aoLimpar: () => void,
    private readonly lado = LADO_PADRAO,
  ) {}

  quadroNovo(instanteMs: number): EstadoDaMao {
    const pontos = this.detector.detectar(instanteMs);
    const bruto = this.classificador.classificar(pontos);
    const estavel = this.estabilizador.registrar(bruto);
    const confirma = pontos !== undefined && (estavel !== "nenhum" || bruto === this.gestoAnterior);
    if (confirma) this.ultimoValidoMs = instanteMs;
    if (this.segurando(estavel, bruto, pontos, instanteMs)) {
      if (pontos !== undefined && bruto === this.gestoAnterior)
        this.agir(this.gestoAnterior, pontos, instanteMs);
      return { gesto: this.gestoAnterior, pontos, fracaoDaLimpeza: 0 };
    }
    if (estavel !== this.gestoAnterior) this.levantar();
    this.gestoAnterior = estavel;
    const palma = pontos === undefined ? undefined : centroDaPalma(pontos);
    const limpeza = this.contagem.registrar(estavel, palma, instanteMs);
    if (limpeza.limpar) this.aoLimpar();
    this.agir(estavel, pontos, instanteMs);
    return { gesto: estavel, pontos, fracaoDaLimpeza: limpeza.fracao };
  }

  /** Troca de modo ou fim do desenho: termina o traço em andamento e esconde o lápis. */
  parar(): void {
    this.levantar();
    this.classificador.reiniciar();
    this.estabilizador.reiniciar();
    this.filtro.reiniciar();
    this.gestoAnterior = "nenhum";
    this.quadro.apontar(undefined);
  }

  /** Durante um traço, uma falha curta (mão sumiu ou gesto ambíguo) mantém a ação em vez de terminá-la. */
  private segurando(estavel: Gesto, bruto: Gesto, pontos: PontosDaMao | undefined, agoraMs: number): boolean {
    if (!this.emAndamento) return false;
    const falhou = pontos === undefined || estavel !== this.gestoAnterior || bruto === "nenhum";
    const dentroDaTolerancia = agoraMs - this.ultimoValidoMs <= TOLERANCIA_DA_DETECCAO_MS;
    return falhou && dentroDaTolerancia && (estavel === "nenhum" || estavel === this.gestoAnterior);
  }

  private agir(gesto: Gesto, pontos: PontosDaMao | undefined, instanteMs: number): void {
    const dedo = pontos?.[PONTA_DO_INDICADOR];
    const palma = pontos === undefined ? undefined : centroDaPalma(pontos);
    const pontoDoDedo =
      dedo === undefined ? undefined : this.filtro.suavizar(noQuadro(dedo, this.lado), instanteMs);
    if (gesto === "lapis" && pontoDoDedo !== undefined) {
      this.tocar("lapis", pontoDoDedo);
    } else if (gesto === "borracha" && palma !== undefined) {
      this.tocar("borracha", noQuadro(palma, this.lado));
    } else {
      this.levantar();
      const referencia = gesto === "joinha" ? palma && noQuadro(palma, this.lado) : pontoDoDedo;
      this.quadro.apontar(referencia);
    }
  }

  private tocar(ferramenta: "lapis" | "borracha", ponto: Ponto): void {
    if (this.emAndamento) {
      this.quadro.continuarEm(ponto);
      return;
    }
    this.quadro.usar(ferramenta);
    this.quadro.comecarEm(ponto);
    this.emAndamento = true;
  }

  private levantar(): void {
    if (this.emAndamento) this.quadro.terminar();
    this.emAndamento = false;
  }
}
