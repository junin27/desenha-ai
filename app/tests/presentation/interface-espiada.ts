import { CATEGORIAS } from "../application/montagem";
import { ESTADO_INICIAL, type EstadoDaPartida } from "../../src/application/estado-da-partida";
import type { PartidaNoPlacar } from "../../src/domain/rodada/pontuacao";
import { InterfaceDoJogo } from "../../src/presentation/interface-do-jogo";
import { ComandosEspioes } from "./comandos-espioes";

// Montagem comum dos testes da `InterfaceDoJogo` (spec `interface-do-jogo`), dividida em dois arquivos
// para cada um ficar abaixo de 300 linhas.

export const RESULTADO_ACERTOU = {
  categoria: 0,
  veredito: "ACERTOU",
  pontos: 135,
  segundosRestantes: 14,
  narracao: "Ô trem bão! Era vaca!",
  origemDaNarracao: "ze",
  discordanciaDoZe: false,
} as const;

export function estado(alteracao: Partial<EstadoDaPartida>): EstadoDaPartida {
  return { ...ESTADO_INICIAL, nome: "Ana", categorias: [0, 1, 2], ...alteracao };
}

/** A interface montada num `<main>` novo, com comandos espiões e um placar que o teste pode trocar. */
export class InterfaceEspiada {
  readonly raiz: HTMLElement;
  readonly comandos = new ComandosEspioes();
  placar: PartidaNoPlacar[] = [];
  readonly tela: InterfaceDoJogo;

  constructor() {
    document.body.innerHTML = "<main></main>";
    this.raiz = document.querySelector("main") ?? document.body;
    const semConversa = {
      abrir: () => undefined,
      perguntar: () => Promise.resolve(),
      voltar: () => undefined,
    };
    this.tela = new InterfaceDoJogo(
      this.raiz,
      this.comandos,
      { nomesDasCategorias: CATEGORIAS, lerPlacar: () => this.placar },
      semConversa,
    );
  }

  visivel(): string[] {
    return [...this.raiz.querySelectorAll<HTMLElement>("[data-tela]")]
      .filter((secao) => !secao.hidden)
      .map((secao) => secao.dataset["tela"] ?? "");
  }

  texto(seletor: string): string {
    return this.raiz.querySelector(seletor)?.textContent ?? "";
  }

  clicar(seletor: string): void {
    this.raiz.querySelector<HTMLButtonElement>(seletor)?.click();
  }
}
