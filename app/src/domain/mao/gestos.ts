import { distanciaEntre, PUNHO, TOTAL_DE_PONTOS_DA_MAO, type PontosDaMao } from "./pontos";

/** Gesto reconhecido (spec `desenho-com-a-mao`, "Gestos da mão"). */
export type Gesto = "lapis" | "mao_fechada" | "borracha" | "joinha" | "nenhum";
export type Dedo = "polegar" | "indicador" | "medio" | "anelar" | "minimo";

/** Um gesto novo só vale depois de aparecer neste tanto de quadros seguidos. */
export const QUADROS_PARA_TROCAR = 3;
/**
 * Folga para dizer que um dedo está esticado: a ponta 10% mais longe do punho que a articulação do meio.
 * É a regra que o usuário aprovou com a webcam em 25/11; a retidão com histerese (30/11) deixou a detecção
 * pior no teste real e foi revertida.
 */
const FOLGA_DO_DEDO_ESTICADO = 1.1;

/** Ponta e articulação do meio de cada dedo. */
const DEDOS: Readonly<Record<Dedo, { readonly ponta: number; readonly meio: number }>> = {
  polegar: { ponta: 4, meio: 2 },
  indicador: { ponta: 8, meio: 6 },
  medio: { ponta: 12, meio: 10 },
  anelar: { ponta: 16, meio: 14 },
  minimo: { ponta: 20, meio: 18 },
};
const QUATRO_DEDOS = ["indicador", "medio", "anelar", "minimo"] as const;
const BASE_DO_INDICADOR = 5;

export function dedoEsticado(pontos: PontosDaMao, dedo: Dedo): boolean {
  const punho = pontos[PUNHO];
  const ponta = pontos[DEDOS[dedo].ponta];
  const meio = pontos[DEDOS[dedo].meio];
  if (punho === undefined || ponta === undefined || meio === undefined) return false;
  return distanciaEntre(ponta, punho) > distanciaEntre(meio, punho) * FOLGA_DO_DEDO_ESTICADO;
}

/**
 * Classifica o gesto por geometria (D3 do design): dedo esticado = ponta mais longe do punho que a
 * articulação do meio. O polegar só conta no joinha. A classe existe para o controle poder reiniciar.
 *
 * @example
 * new ClassificadorDeGesto().classificar(pontosDoMediaPipe); // "lapis"
 */
export class ClassificadorDeGesto {
  classificar(pontos: PontosDaMao | undefined): Gesto {
    if (pontos === undefined || pontos.length < TOTAL_DE_PONTOS_DA_MAO) return "nenhum";
    const [indicador, ...outros] = QUATRO_DEDOS.map((dedo) => dedoEsticado(pontos, dedo));
    if (indicador === true && outros.every(Boolean)) return "borracha";
    if (outros.some(Boolean)) return "nenhum";
    if (indicador === true) return "lapis";
    return dedoEsticado(pontos, "polegar") && polegarParaCima(pontos) ? "joinha" : "mao_fechada";
  }

  reiniciar(): void {
    // sem estado: a regra do punho não precisa de histórico
  }
}

/** Classificação de um quadro só, sem histórico (para testes e usos pontuais). */
export function classificarGesto(pontos: PontosDaMao | undefined): Gesto {
  return new ClassificadorDeGesto().classificar(pontos);
}

/** Polegar apontando para cima: a ponta acima da base do indicador e o polegar mais vertical que horizontal. */
function polegarParaCima(pontos: PontosDaMao): boolean {
  const base = pontos[DEDOS.polegar.meio];
  const ponta = pontos[DEDOS.polegar.ponta];
  const baseDoIndicador = pontos[BASE_DO_INDICADOR];
  if (base === undefined || ponta === undefined || baseDoIndicador === undefined) return false;
  const subida = base.y - ponta.y;
  return ponta.y < baseDoIndicador.y && subida > Math.abs(ponta.x - base.x);
}

/**
 * Filtro contra quadro ruidoso: o gesto em vigor só muda quando o novo aparece `QUADROS_PARA_TROCAR`
 * vezes seguidas.
 */
export class EstabilizadorDeGesto {
  private vigente: Gesto = "nenhum";
  private candidato: Gesto = "nenhum";
  private repeticoes = 0;

  registrar(gesto: Gesto): Gesto {
    if (gesto === this.vigente) {
      this.repeticoes = 0;
      return this.vigente;
    }
    this.repeticoes = gesto === this.candidato ? this.repeticoes + 1 : 1;
    this.candidato = gesto;
    if (this.repeticoes >= QUADROS_PARA_TROCAR) {
      this.vigente = gesto;
      this.repeticoes = 0;
    }
    return this.vigente;
  }

  reiniciar(): void {
    this.vigente = "nenhum";
    this.candidato = "nenhum";
    this.repeticoes = 0;
  }
}
