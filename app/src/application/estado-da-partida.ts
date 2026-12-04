import { DURACAO_PADRAO, DURACAO_PADRAO_S, type DuracaoDaRodada } from "../domain/rodada/duracao";
import type { ErroDeRegra } from "../domain/rodada/erros";
import type { ModoDeDesenho } from "../domain/rodada/modo-de-desenho";
import type { Veredito } from "../domain/rodada/veredito";
import type { LeituraParcial } from "../domain/ze/conversa";
import type { ModeloDoZe } from "./portas";

/** Etapas da spec `partida`, na ordem em que acontecem. */
export type Etapa = "inicio" | "charada" | "desenhando" | "julgando" | "resultado" | "fim";

/** De onde veio a fala mostrada: do Zé (SLM) ou da reserva (quando ele falha ou sai da regra). */
export type OrigemDaFala = "ze" | "reserva";

export interface CharadaDaRodada {
  readonly texto: string;
  readonly origem: OrigemDaFala;
  /** Modelo que gerou a charada (só quando a origem é o Zé), para o selo da tela. */
  readonly modelo?: ModeloDoZe | undefined;
}

/** Probabilidades das 30 categorias por rede e do ensemble, na ordem de `classes.json`. */
export interface PalpiteDaRodada {
  readonly cnn: readonly number[];
  readonly lstm: readonly number[];
  readonly ensemble: readonly number[];
}

export interface ResultadoDaRodada {
  readonly categoria: number;
  readonly veredito: Veredito;
  readonly pontos: number;
  readonly segundosRestantes: number;
  readonly narracao: string;
  readonly origemDaNarracao: OrigemDaFala;
  /** Modelo que gerou a narração (só quando a origem é o Zé). */
  readonly modeloDaNarracao?: ModeloDoZe | undefined;
  /** O Zé respondeu no formato, mas com um veredito diferente do da regra (métrica do SLM, D-08). */
  readonly discordanciaDoZe: boolean;
}

/** Retrato imutável da partida; cada comando produz um novo. */
export interface EstadoDaPartida {
  readonly etapa: Etapa;
  readonly nome: string;
  readonly erro: ErroDeRegra | undefined;
  /** Índices das categorias das 3 rodadas, sem repetição. */
  readonly categorias: readonly number[];
  /** Rodada atual, a partir de 0. */
  readonly rodada: number;
  readonly charada: CharadaDaRodada | undefined;
  /** O que o Zé está gerando agora (charada ou narração), para a tela mostrá-lo "pensando". */
  readonly falaAoVivo: LeituraParcial | undefined;
  /** "mao" só enquanto todas as rodadas forem com a mão; a falta de câmera o rebaixa para "mouse" (D5). */
  readonly modo: ModoDeDesenho;
  /** Duração escolhida na tela do apelido, a mesma nas 3 rodadas (spec `duracao-da-rodada`). */
  readonly duracao: DuracaoDaRodada;
  /** Só tem sentido na duração limitada; na ilimitada a tela mostra `segundosDecorridos`. */
  readonly segundosRestantes: number;
  /** Segundos desde o primeiro traço (0 antes dele); base do bônus e do relógio da rodada ilimitada. */
  readonly segundosDecorridos: number;
  readonly palpite: PalpiteDaRodada | undefined;
  readonly resultados: readonly ResultadoDaRodada[];
  /** Soma das rodadas, preenchida no fim. */
  readonly total: number;
}

export const ESTADO_INICIAL: EstadoDaPartida = {
  etapa: "inicio",
  nome: "",
  erro: undefined,
  categorias: [],
  rodada: 0,
  charada: undefined,
  falaAoVivo: undefined,
  modo: "mouse",
  duracao: DURACAO_PADRAO,
  segundosRestantes: DURACAO_PADRAO_S,
  segundosDecorridos: 0,
  palpite: undefined,
  resultados: [],
  total: 0,
};
