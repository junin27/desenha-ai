import { falha, ok, type Resultado } from "../resultado";
import type { ErroDeRegra } from "./erros";

/**
 * Duração da etapa de desenho, escolhida na tela do apelido (spec `duracao-da-rodada`, D1 da change
 * duracao-modo-e-rankings). "Ilimitada" é um caso explícito, e não `Infinity`: `JSON.stringify(Infinity)` dá
 * `null` e cada conta com o tempo teria de lembrar do caso.
 */
export type DuracaoDaRodada =
  { readonly tipo: "limitada"; readonly segundos: number } | { readonly tipo: "ilimitada" };

export const DURACAO_PADRAO_S = 20;
export const DURACAO_MINIMA_S = 5;
export const DURACAO_MAXIMA_S = 300;
export const ATALHOS_DE_DURACAO: readonly number[] = [10, 20, 30, 60];
export const DURACAO_PADRAO: DuracaoDaRodada = { tipo: "limitada", segundos: DURACAO_PADRAO_S };
export const DURACAO_ILIMITADA: DuracaoDaRodada = { tipo: "ilimitada" };

/**
 * Duração limitada de 5 a 300 segundos inteiros.
 *
 * @example
 * criarDuracao(45); // ok({ tipo: "limitada", segundos: 45 })
 */
export function criarDuracao(segundos: number): Resultado<DuracaoDaRodada, ErroDeRegra> {
  if (!Number.isInteger(segundos) || segundos < DURACAO_MINIMA_S || segundos > DURACAO_MAXIMA_S) {
    const detalhe = `duração ${String(segundos)} s; esperado um inteiro de ${String(DURACAO_MINIMA_S)} a ${String(DURACAO_MAXIMA_S)}`;
    return falha({ codigo: "duracao_invalida", detalhe });
  }
  return ok({ tipo: "limitada", segundos });
}
