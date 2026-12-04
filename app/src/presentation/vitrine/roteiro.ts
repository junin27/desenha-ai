import { CAPITULOS, type IdDoCapitulo } from "../../domain/vitrine/capitulos";

/*
 * Roteiro da vitrine numa tabela só (change limpeza-da-revisao-de-codigo, D6). Antes, o início de cada capítulo,
 * as paradas e o tempo dos portais eram três cópias à mão da mesma linha do tempo (o roteiro aprovado no
 * protótipo 16). Agora só o tempo dos portais é escrito; o resto é derivado.
 */

/** O convite é o último capítulo: dele não parte portal nenhum. */
export type CapituloComPortal = Exclude<IdDoCapitulo, "convite">;

/** Quando o portal que sai de cada capítulo começa, em segundos de história. */
export const TEMPO_DOS_PORTAIS: Readonly<Record<CapituloComPortal, number>> = {
  abertura: 4.5,
  jogo: 11.3,
  desenho: 18.6,
  cnn: 25.6,
  lstm: 32.6,
  ze: 39.6,
  destilacao: 46.6,
  qlora: 53.6,
  quantizacao: 60.6,
  engenharia: 67.6,
};
/** O portal dura isto: o capítulo seguinte começa quando ele termina. */
export const DURACAO_DO_PORTAL = 1.7;
/** A parada fica logo antes do portal, para o gesto seguinte começar a passagem. */
export const FOLGA_DA_PARADA = 0.05;
/** Do início do convite até o fim da história (a entrada dele e o tempo parado no fim). */
const DURACAO_DO_CONVITE = 5.7;
/** Os tempos são de décimos e centésimos: arredondar tira o erro de ponto flutuante das somas. */
const CASAS_DO_ROTEIRO = 2;

function arredondar(segundos: number): number {
  return Number(segundos.toFixed(CASAS_DO_ROTEIRO));
}

function comPortal(id: IdDoCapitulo): id is CapituloComPortal {
  return id !== "convite";
}

/** Onde cada capítulo começa: a abertura em 0; os outros quando termina o portal do capítulo anterior. */
export function iniciosDosCapitulos(): Record<IdDoCapitulo, number> {
  const inicios = { abertura: 0 } as Record<IdDoCapitulo, number>;
  CAPITULOS.forEach(({ id }, indice) => {
    const anterior = CAPITULOS[indice - 1]?.id;
    if (anterior !== undefined && comPortal(anterior)) {
      inicios[id] = arredondar(TEMPO_DOS_PORTAIS[anterior] + DURACAO_DO_PORTAL);
    }
  });
  return inicios;
}

/** Uma parada por capítulo, logo antes do portal; a última é o fim da história. */
export function paradasDosCapitulos(duracaoDaHistoria: number): number[] {
  const antesDosPortais = CAPITULOS.map(({ id }) => id)
    .filter(comPortal)
    .map((id) => arredondar(TEMPO_DOS_PORTAIS[id] - FOLGA_DA_PARADA));
  return [...antesDosPortais, duracaoDaHistoria];
}

export function duracaoDaHistoria(inicioDoConvite: number): number {
  return arredondar(inicioDoConvite + DURACAO_DO_CONVITE);
}
