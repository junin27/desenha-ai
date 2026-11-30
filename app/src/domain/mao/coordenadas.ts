import type { Ponto } from "../desenho/desenho";
import type { PontoDaMao, PontosDaMao } from "./pontos";

/** Borda da imagem da câmera que fica fora do quadro: o dedo alcança os cantos sem sair do vídeo (D4). */
export const MARGEM_DA_CAMERA = 0.15;
/** Punho e bases dos quatro dedos: a média deles é o centro da palma. */
const PONTOS_DA_PALMA = [0, 5, 9, 13, 17] as const;

/**
 * Converte um ponto da câmera para o quadro de desenho: espelha o X (o visitante se vê como num espelho) e
 * estica a área central da câmera para o quadro inteiro, prendendo nas bordas.
 *
 * @example
 * noQuadro({ x: 0.5, y: 0.5 }, 560); // [280, 280]
 */
export function noQuadro(ponto: PontoDaMao, lado: number): Ponto {
  const util = 1 - 2 * MARGEM_DA_CAMERA;
  const converter = (valor: number): number => {
    const fracao = Math.min(1, Math.max(0, (valor - MARGEM_DA_CAMERA) / util));
    return Math.round(fracao * lado * 100) / 100;
  };
  return [converter(1 - ponto.x), converter(ponto.y)];
}

export function centroDaPalma(pontos: PontosDaMao): PontoDaMao | undefined {
  let x = 0;
  let y = 0;
  for (const indice of PONTOS_DA_PALMA) {
    const ponto = pontos[indice];
    if (ponto === undefined) return undefined;
    x += ponto.x;
    y += ponto.y;
  }
  return { x: x / PONTOS_DA_PALMA.length, y: y / PONTOS_DA_PALMA.length };
}

/**
 * Filtro "1 Euro" da ponta do dedo (Casiez et al., 2012), na spec "Tolerância a falhas da detecção": com a
 * mão quase parada o corte é baixo e some o tremor; quanto mais rápida a mão, mais alto o corte, e o lápis
 * acompanha sem atraso visível. Trocou a média exponencial fixa (α = 0,5), que tremia parada e atrasava rápida.
 */
export class FiltroDoDedo {
  private anterior: { ponto: Ponto; velocidade: Ponto; ms: number } | undefined;

  suavizar(ponto: Ponto, instanteMs: number): Ponto {
    const anterior = this.anterior;
    if (anterior === undefined || instanteMs <= anterior.ms) {
      this.anterior = { ponto, velocidade: [0, 0], ms: instanteMs };
      return ponto;
    }
    const dt = (instanteMs - anterior.ms) / 1000;
    const velocidade = porEixo((eixo) => {
      const bruta = (ponto[eixo] - anterior.ponto[eixo]) / dt;
      return misturar(anterior.velocidade[eixo], bruta, fatorDeMistura(CORTE_DA_VELOCIDADE_HZ, dt));
    });
    const novo = porEixo((eixo) => {
      const corte = CORTE_MINIMO_HZ + RESPOSTA_A_VELOCIDADE * Math.abs(velocidade[eixo]);
      return misturar(anterior.ponto[eixo], ponto[eixo], fatorDeMistura(corte, dt));
    });
    this.anterior = { ponto: novo, velocidade, ms: instanteMs };
    return novo;
  }

  reiniciar(): void {
    this.anterior = undefined;
  }
}

/** Corte com a mão parada (Hz): baixo, para sumir o tremor. */
const CORTE_MINIMO_HZ = 1;
/** Quanto o corte sobe por pixel por segundo de velocidade. */
const RESPOSTA_A_VELOCIDADE = 0.05;
/** Corte do filtro da velocidade (Hz). */
const CORTE_DA_VELOCIDADE_HZ = 1;

function porEixo(calcular: (eixo: 0 | 1) => number): Ponto {
  return [calcular(0), calcular(1)];
}

function fatorDeMistura(corteHz: number, dt: number): number {
  const tau = 1 / (2 * Math.PI * corteHz);
  return 1 / (1 + tau / dt);
}

function misturar(anterior: number, novo: number, fator: number): number {
  return anterior + fator * (novo - anterior);
}
