import type { DuracaoDaRodada } from "../domain/rodada/duracao";
import { SEGUNDOS_DE_REFERENCIA_DO_BONUS } from "../domain/rodada/pontuacao";

/** O cronômetro confere o tempo 10 vezes por segundo: precisão suficiente para os pontos e a tela. */
export const INTERVALO_DO_CRONOMETRO_MS = 100;
const MILISSEGUNDOS_POR_SEGUNDO = 1000;

/**
 * Segundos que faltam, contados do primeiro traço (spec `partida`); sem traço, o relógio não começou. Só vale
 * para duração limitada: a ilimitada não tem "restante" (spec `duracao-da-rodada`).
 *
 * @example
 * segundosRestantes(1000, 7000, 20); // 14
 */
export function segundosRestantes(
  primeiroTracoMs: number | undefined,
  agoraMs: number,
  limiteEmSegundos: number,
): number {
  if (primeiroTracoMs === undefined) return limiteEmSegundos;
  return Math.max(0, limiteEmSegundos - segundosDecorridos(primeiroTracoMs, agoraMs));
}

export function segundosDecorridos(primeiroTracoMs: number, agoraMs: number): number {
  return (agoraMs - primeiroTracoMs) / MILISSEGUNDOS_POR_SEGUNDO;
}

/**
 * Rodada limitada sem nenhum traço até a duração inteira depois do início da etapa: é encerrada (e julgada como
 * ERROU). A ilimitada nunca se encerra sozinha (D3).
 */
export function esperaEsgotada(inicioDaEtapaMs: number, agoraMs: number, duracao: DuracaoDaRodada): boolean {
  if (duracao.tipo === "ilimitada") return false;
  return agoraMs - inicioDaEtapaMs >= duracao.segundos * MILISSEGUNDOS_POR_SEGUNDO;
}

/**
 * Parte do tempo já usada (0 a 1), que o Zé recebe na vitória antecipada. Na ilimitada, conta sobre os 20 s de
 * referência do bônus, porque não há duração para dividir.
 */
export function fracaoDoTempo(primeiroTracoMs: number, agoraMs: number, duracao: DuracaoDaRodada): number {
  const total = duracao.tipo === "ilimitada" ? SEGUNDOS_DE_REFERENCIA_DO_BONUS : duracao.segundos;
  return Math.min(1, segundosDecorridos(primeiroTracoMs, agoraMs) / total);
}
