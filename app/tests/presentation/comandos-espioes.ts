import type { Desenho } from "../../src/domain/desenho/desenho";
import type { EscolhaDaPartida } from "../../src/application/partida";
import type { ModoDeDesenho } from "../../src/domain/rodada/modo-de-desenho";
import type { ComandosDoJogo } from "../../src/presentation/interface-do-jogo";

/** Registra os comandos que a tela chamou, na ordem. */
export class ComandosEspioes implements ComandosDoJogo {
  readonly chamadas: string[] = [];
  readonly desenhos: Desenho[] = [];
  /** Duração e modo de cada "Começar partida", na ordem. */
  readonly escolhas: EscolhaDaPartida[] = [];

  comecar(nome: string, escolha: EscolhaDaPartida = {}): Promise<void> {
    this.chamadas.push(`comecar:${nome}`);
    this.escolhas.push(escolha);
    return Promise.resolve();
  }
  registrarModo(modo: ModoDeDesenho): void {
    this.chamadas.push(`modo:${modo}`);
  }
  desenhar(): void {
    this.chamadas.push("desenhar");
  }
  registrarTraco(desenho: Desenho, tracoTerminado: boolean): Promise<void> {
    this.desenhos.push(desenho);
    this.chamadas.push(`traco:${tracoTerminado}`);
    return Promise.resolve();
  }
  limparDesenho(): void {
    this.chamadas.push("limpar");
  }
  pronto(): Promise<void> {
    this.chamadas.push("pronto");
    return Promise.resolve();
  }
  proximaRodada(): Promise<void> {
    this.chamadas.push("proxima");
    return Promise.resolve();
  }
  novaPartida(): void {
    this.chamadas.push("nova");
  }
}
