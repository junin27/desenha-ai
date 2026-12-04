import { falha, ok, type Resultado } from "../resultado";
import { normalizarEspacos } from "../texto";
import type { ErroDeRegra } from "./erros";
import type { ModoDeDesenho } from "./modo-de-desenho";
import type { Veredito } from "./veredito";

export const SEGUNDOS_DA_RODADA = 20;
/** O bônus conta sobre 20 s em qualquer duração da rodada: escolher mais tempo não dá mais pontos (D2). */
export const SEGUNDOS_DE_REFERENCIA_DO_BONUS = 20;
export const RODADAS_POR_PARTIDA = 3;
const PONTOS_ACERTOU = 100;
const PONTOS_QUASE = 30;
const BONUS_MAXIMO = 50;
export const TAMANHO_DO_PLACAR = 10;
const TAMANHO_MAXIMO_DO_NOME = 16;

export interface PartidaNoPlacar {
  readonly nome: string;
  readonly pontos: number;
  readonly terminadaEmMs: number;
  /** Cada modo tem o seu ranking (change duracao-modo-e-rankings, D5). */
  readonly modo: ModoDeDesenho;
}

/**
 * 100 + ⌊50 × (20 − gastos) ÷ 20⌋ se acertou, com os gastos (desde o primeiro traço) limitados a [0, 20];
 * 30 se quase, 0 se errou. Piso porque `Math.round` e o `round()` do Python divergem em empates (D3 do design
 * de jogo-web).
 *
 * @example
 * pontosDaRodada("ACERTOU", 10); // 125
 */
export function pontosDaRodada(veredito: Veredito, segundosGastos: number): number {
  if (veredito === "QUASE") return PONTOS_QUASE;
  if (veredito === "ERROU") return 0;
  const gastos = Math.min(Math.max(segundosGastos, 0), SEGUNDOS_DE_REFERENCIA_DO_BONUS);
  const sobra = SEGUNDOS_DE_REFERENCIA_DO_BONUS - gastos;
  return PONTOS_ACERTOU + Math.floor((BONUS_MAXIMO * sobra) / SEGUNDOS_DE_REFERENCIA_DO_BONUS);
}

export function pontosDaPartida(pontosDasRodadas: readonly number[]): number {
  return pontosDasRodadas.reduce((a, b) => a + b, 0);
}

/** Caracteres Unicode Cf (U+200B, U+202E...): escondem ou invertem o apelido no placar público. */
const INVISIVEIS = /\p{Cf}/gu;

/**
 * Tira os invisíveis e os espaços das pontas e repetidos; conta pontos de código (um emoji vale 1, como no
 * Python). Os invisíveis saem como em `desenha_ml.pontuacao.sem_invisiveis` (change
 * correcoes-da-revisao-de-codigo).
 */
export function limparNome(nome: string): Resultado<string, ErroDeRegra> {
  const limpo = normalizarEspacos(nome.replace(INVISIVEIS, ""));
  const tamanho = Array.from(limpo).length; // pontos de código, como len() no Python (D7)
  if (tamanho < 1 || tamanho > TAMANHO_MAXIMO_DO_NOME) {
    const detalhe = `nome "${limpo}" com ${tamanho} caracteres; esperado de 1 a ${TAMANHO_MAXIMO_DO_NOME}`;
    return falha({ codigo: "nome_invalido", detalhe });
  }
  return ok(limpo);
}

/** Ordem oficial, sem corte: mais pontos primeiro; empate fica com quem terminou antes. */
export function ordemOficialDoPlacar(partidas: readonly PartidaNoPlacar[]): PartidaNoPlacar[] {
  return [...partidas].sort((a, b) => b.pontos - a.pontos || a.terminadaEmMs - b.terminadaEmMs);
}

/** A ordem oficial cortada nas 10 melhores (o mesmo contrato do `ordenar_placar` do Python). */
export function ordenarPlacar(partidas: readonly PartidaNoPlacar[]): PartidaNoPlacar[] {
  return ordemOficialDoPlacar(partidas).slice(0, TAMANHO_DO_PLACAR);
}
