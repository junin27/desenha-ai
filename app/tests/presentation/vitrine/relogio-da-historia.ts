import type { ControleDaHistoria } from "../../../src/presentation/vitrine/controle-da-historia";

// Relógio manual e passo de quadros, comuns aos testes do controle da história.

export class RelogioFalso {
  ms = 0;
  readonly agora = (): number => this.ms;
}

/** Roda quadros de 16 ms por `ms` milissegundos. */
export function rodar(controle: ControleDaHistoria, relogio: RelogioFalso, ms: number): number {
  let tempo = controle.segundos;
  for (let decorrido = 0; decorrido < ms; decorrido += 16) {
    relogio.ms += 16;
    tempo = controle.passo();
  }
  return tempo;
}
