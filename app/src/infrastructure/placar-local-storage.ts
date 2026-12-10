import type { RepositorioDePlacar } from "../application/portas";
import type { ModoDeDesenho } from "../domain/rodada/modo-de-desenho";
import type { PartidaNoPlacar } from "../domain/rodada/pontuacao";

/** Versão na chave: se o formato mudar, o placar antigo é ignorado em vez de quebrar a leitura. */
export const CHAVE_DO_PLACAR = "desenha-ai-so:placar:v2";
/** Formato anterior, sem o modo (change duracao-modo-e-rankings, D6): é migrado e fica intacto. */
export const CHAVE_DO_PLACAR_V1 = "desenha-ai-so:placar:v1";
/** As partidas antigas vão para o ranking da mão (decisão do usuário em 04/12/2026). */
const MODO_DAS_PARTIDAS_V1: ModoDeDesenho = "mao";
const MODOS_VALIDOS: readonly unknown[] = ["mouse", "mao"] satisfies ModoDeDesenho[];

/** Parte do `Storage` do navegador que o placar usa (o `localStorage` satisfaz). */
export type ArmazenamentoDoNavegador = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type PartidaSemModo = Omit<PartidaNoPlacar, "modo">;

/**
 * Placar no `localStorage` (spec `placar-local`). Guarda uma cópia em memória: se o navegador recusar a
 * gravação (modo privado, sem espaço), o placar segue funcionando até a página fechar.
 *
 * @example
 * const placar = new PlacarLocalStorage(window.localStorage);
 * placar.gravar({ nome: "Ana", pontos: 165, terminadaEmMs: Date.now(), modo: "mouse" });
 */
export class PlacarLocalStorage implements RepositorioDePlacar {
  private partidas: PartidaNoPlacar[];

  constructor(private readonly armazenamento: ArmazenamentoDoNavegador) {
    const atual = armazenamento.getItem(CHAVE_DO_PLACAR);
    this.partidas = atual === null ? this.migrarDaV1() : lerPartidas(atual);
  }

  ler(): readonly PartidaNoPlacar[] {
    return this.partidas;
  }

  gravar(partida: PartidaNoPlacar): void {
    this.partidas = [...this.partidas, partida];
    this.persistir();
  }

  /** Apaga as duas versões: sem isso, a v1 voltaria a ser migrada na próxima leitura (D6). */
  zerar(): void {
    this.partidas = [];
    this.armazenamento.removeItem(CHAVE_DO_PLACAR);
    this.armazenamento.removeItem(CHAVE_DO_PLACAR_V1);
  }

  /** Sem v2 gravada: lê a v1, se houver, como partidas de mão e grava na v2, deixando a v1 como estava. */
  private migrarDaV1(): PartidaNoPlacar[] {
    const antigas = lerPartidasSemModo(this.armazenamento.getItem(CHAVE_DO_PLACAR_V1));
    if (antigas.length === 0) return [];
    this.partidas = antigas.map((partida) => ({ ...partida, modo: MODO_DAS_PARTIDAS_V1 }));
    this.persistir();
    return this.partidas;
  }

  private persistir(): void {
    try {
      this.armazenamento.setItem(CHAVE_DO_PLACAR, JSON.stringify(this.partidas));
    } catch (erro) {
      // Não trava o jogo no fim da partida; o aviso fica no console para a organização ver.
      console.warn("Placar não gravado no navegador; segue só em memória.", erro);
    }
  }
}

/** Uma partida inválida sai sozinha; as válidas seguem no placar e na próxima gravação (achado a58a62f2). */
function lerPartidas(valor: string): PartidaNoPlacar[] {
  const lido = jsonOuNada(valor);
  if (!Array.isArray(lido)) return [];
  return (lido as unknown[]).filter(ehPartidaNoPlacar);
}

function lerPartidasSemModo(valor: string | null): PartidaSemModo[] {
  if (valor === null) return [];
  const lido = jsonOuNada(valor);
  if (!Array.isArray(lido) || !lido.every(ehPartidaSemModo)) return [];
  return lido;
}

function jsonOuNada(valor: string): unknown {
  try {
    return JSON.parse(valor);
  } catch {
    return undefined; // JSON corrompido vale placar vazio (spec "Dados corrompidos")
  }
}

function ehPartidaSemModo(item: unknown): item is PartidaSemModo {
  if (typeof item !== "object" || item === null) return false;
  const campos = item as Record<string, unknown>;
  return (
    typeof campos["nome"] === "string" &&
    Number.isFinite(campos["pontos"]) &&
    Number.isFinite(campos["terminadaEmMs"])
  );
}

function ehPartidaNoPlacar(item: unknown): item is PartidaNoPlacar {
  return ehPartidaSemModo(item) && MODOS_VALIDOS.includes((item as Record<string, unknown>)["modo"]);
}
