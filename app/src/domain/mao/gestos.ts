import { distanciaEntre, TOTAL_DE_PONTOS_DA_MAO, type PontosDaMao } from "./pontos";

/** Gesto reconhecido (spec `desenho-com-a-mao`, "Gestos da mão"). */
export type Gesto = "lapis" | "mao_fechada" | "borracha" | "joinha" | "nenhum";
export type Dedo = "polegar" | "indicador" | "medio" | "anelar" | "minimo";

/** Um gesto novo só vale depois de aparecer neste tanto de quadros seguidos. */
export const QUADROS_PARA_TROCAR = 3;
/** Histerese da retidão (spec "Dedo esticado sem oscilar"): estica acima de 0,9, só dobra abaixo de 0,75. */
export const ESTICA_ACIMA = 0.9;
export const DOBRA_ABAIXO = 0.75;

/**
 * Articulações de cada dedo, da base à ponta, nos 21 pontos do MediaPipe. No polegar, a base é a MCP (2),
 * porque a CMC (1) fica dentro da palma e entortaria a conta mesmo com o polegar reto.
 */
const ARTICULACOES: Readonly<Record<Dedo, readonly number[]>> = {
  polegar: [2, 3, 4],
  indicador: [5, 6, 7, 8],
  medio: [9, 10, 11, 12],
  anelar: [13, 14, 15, 16],
  minimo: [17, 18, 19, 20],
};
const QUATRO_DEDOS = ["indicador", "medio", "anelar", "minimo"] as const;
const BASE_DO_INDICADOR = 5;

/**
 * Retidão do dedo: distância da base à ponta dividida pelo comprimento das falanges. Reto = 1; enrolado fica
 * bem abaixo. Independe do tamanho da mão e da distância à câmera, e uma escala diferente em X e Y (o vídeo
 * 4:3) não tira um dedo reto de 1.
 *
 * @example
 * retidaoDoDedo(pontos, "indicador"); // 0.98 com o indicador esticado
 */
export function retidaoDoDedo(pontos: PontosDaMao, dedo: Dedo): number {
  const articulacoes = ARTICULACOES[dedo].map((indice) => pontos[indice]);
  let caminho = 0;
  for (let i = 1; i < articulacoes.length; i++) {
    const de = articulacoes[i - 1];
    const ate = articulacoes[i];
    if (de === undefined || ate === undefined) return 0;
    caminho += distanciaEntre(de, ate);
  }
  const base = articulacoes[0];
  const ponta = articulacoes.at(-1);
  if (base === undefined || ponta === undefined || caminho === 0) return 0;
  return distanciaEntre(base, ponta) / caminho;
}

/**
 * Classifica o gesto por geometria, com histerese por dedo (D3 do design): cada dedo guarda se estava
 * esticado e só troca quando a retidão passa do limite do outro lado. O polegar só conta no joinha.
 *
 * @example
 * const classificador = new ClassificadorDeGesto();
 * classificador.classificar(pontosDoMediaPipe); // "lapis"
 */
export class ClassificadorDeGesto {
  private esticado: Record<Dedo, boolean> = semDedosEsticados();

  classificar(pontos: PontosDaMao | undefined): Gesto {
    if (pontos === undefined || pontos.length < TOTAL_DE_PONTOS_DA_MAO) return "nenhum";
    for (const dedo of Object.keys(ARTICULACOES) as Dedo[]) this.atualizar(dedo, retidaoDoDedo(pontos, dedo));
    const [indicador, ...outros] = QUATRO_DEDOS.map((dedo) => this.esticado[dedo]);
    if (indicador && outros.every(Boolean)) return "borracha";
    if (outros.some(Boolean)) return "nenhum";
    if (indicador) return "lapis";
    return this.esticado.polegar && polegarParaCima(pontos) ? "joinha" : "mao_fechada";
  }

  reiniciar(): void {
    this.esticado = semDedosEsticados();
  }

  private atualizar(dedo: Dedo, retidao: number): void {
    if (retidao > ESTICA_ACIMA) this.esticado[dedo] = true;
    else if (retidao < DOBRA_ABAIXO) this.esticado[dedo] = false;
  }
}

/** Classificação de um quadro só, sem histórico (para testes e usos pontuais). */
export function classificarGesto(pontos: PontosDaMao | undefined): Gesto {
  return new ClassificadorDeGesto().classificar(pontos);
}

function semDedosEsticados(): Record<Dedo, boolean> {
  return { polegar: false, indicador: false, medio: false, anelar: false, minimo: false };
}

/** Polegar apontando para cima: a ponta acima da base do indicador e o polegar mais vertical que horizontal. */
function polegarParaCima(pontos: PontosDaMao): boolean {
  const base = pontos[ARTICULACOES.polegar[0] ?? 0];
  const ponta = pontos[ARTICULACOES.polegar.at(-1) ?? 0];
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
