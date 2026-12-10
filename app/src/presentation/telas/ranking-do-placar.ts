import {
  listarPlacar,
  partidasDoModo,
  type LinhaDoPlacar,
  type OrdemDaLista,
} from "../../domain/rodada/listagem-do-placar";
import type { ModoDeDesenho } from "../../domain/rodada/modo-de-desenho";
import { ordemOficialDoPlacar, type PartidaNoPlacar } from "../../domain/rodada/pontuacao";
import { criar } from "../dom";
import { comIcone } from "../icones";

const TAMANHO_DO_PODIO = 5;
/** Ordem visual do pódio: 4º, 2º, 1º (centro, mais alto), 3º, 5º. */
const ORDEM_DOS_DEGRAUS = [4, 2, 1, 3, 5];
export const NOME_DO_MODO: Record<ModoDeDesenho, string> = { mouse: "Mouse", mao: "Mão" };

/** O que a tela do placar repassa aos dois rankings a cada mudança de pesquisa, ordem ou partida. */
export interface FiltroDoRanking {
  readonly busca: string;
  readonly ordem: OrdemDaLista;
  readonly recemJogada: PartidaNoPlacar | undefined;
}

/**
 * Um ranking do placar (change duracao-modo-e-rankings, D9): título, pódio Top 5 e a lista das 10 primeiras daquele
 * modo, com a pesquisa, a ordem e o destaque da spec `placar-com-busca`.
 */
export class RankingDoPlacar {
  readonly raiz: HTMLElement;
  private readonly podio = criar("div", { classe: "podio", dados: { parte: "podio" } });
  private readonly lista = criar("ol", { classe: "lista-do-placar", dados: { lista: "placar" } });
  private readonly vazio = criar("p", { classe: "dica", dados: { texto: "placar-vazio" } });

  constructor(private readonly modo: ModoDeDesenho) {
    const titulo = comIcone(modo === "mouse" ? "lapis" : "mao", criar("h2", { texto: NOME_DO_MODO[modo] }));
    this.raiz = criar("section", { classe: "cartao ranking", dados: { ranking: modo } }, [
      titulo,
      this.podio,
      this.lista,
      this.vazio,
    ]);
  }

  /** Posição oficial da partida neste ranking (1 = primeiro), ou `undefined` se ela não for deste modo. */
  posicaoDe(partidas: readonly PartidaNoPlacar[], partida: PartidaNoPlacar): number | undefined {
    const posicao = ordemOficialDoPlacar(partidasDoModo(partidas, this.modo)).indexOf(partida) + 1;
    return posicao === 0 ? undefined : posicao;
  }

  mostrar(todas: readonly PartidaNoPlacar[], filtro: FiltroDoRanking): void {
    const partidas = partidasDoModo(todas, this.modo);
    this.desenharPodio(partidas);
    const recemJogada = filtro.recemJogada?.modo === this.modo ? filtro.recemJogada : undefined;
    const linhas = listarPlacar(partidas, {
      busca: filtro.busca,
      ordem: filtro.ordem,
      ...(recemJogada === undefined ? {} : { recemJogada }),
    });
    this.lista.replaceChildren(...linhas.map(itemDaLista));
    // pódio e lista vazios escondidos: senão ocupam a altura e o aviso cai no pé do cartão, atrás da barra do estande
    this.podio.hidden = partidas.length === 0;
    this.lista.hidden = linhas.length === 0;
    this.vazio.hidden = linhas.length > 0;
    // texto só quando vazio: o aviso escondido não deve aparecer para leitor de tela nem em textContent
    this.vazio.textContent = linhas.length > 0 ? "" : mensagemDoVazio(filtro.busca);
    this.lista.querySelector("li.destaque")?.scrollIntoView({ block: "nearest" });
  }

  private desenharPodio(partidas: readonly PartidaNoPlacar[]): void {
    const melhores = ordemOficialDoPlacar(partidas).slice(0, TAMANHO_DO_PODIO);
    const degraus = ORDEM_DOS_DEGRAUS.flatMap((posicao) => {
      const partida = melhores[posicao - 1];
      return partida === undefined ? [] : [degrau(posicao, partida)];
    });
    this.podio.replaceChildren(...degraus);
  }
}

/**
 * O aviso de busca sem resultado é fixo: não repete o texto digitado (D23 do 14º ciclo), para o placar não
 * ecoar o que o visitante escreveu.
 */
function mensagemDoVazio(busca: string): string {
  return busca.trim() === "" ? "Ninguém jogou neste modo ainda" : "Nenhum apelido com essa busca neste modo.";
}

function degrau(posicao: number, partida: PartidaNoPlacar): HTMLElement {
  const elemento = criar(
    "div",
    { classe: posicao === 1 ? "degrau mais-alto" : "degrau", dados: { posicao: String(posicao) } },
    [
      criar("span", { classe: "medalha", texto: String(posicao) }),
      criar("span", { classe: "nome", texto: partida.nome }),
      criar("span", { classe: "pts", texto: String(partida.pontos) }),
    ],
  );
  elemento.style.setProperty("--ordem", String(posicao));
  return elemento;
}

function itemDaLista(linha: LinhaDoPlacar): HTMLLIElement {
  return criar("li", { classe: linha.destaque ? "linha-do-placar destaque" : "linha-do-placar" }, [
    criar("b", { texto: `${String(linha.posicao)}º` }),
    document.createTextNode(" "),
    criar("span", { texto: linha.partida.nome }),
    document.createTextNode(" "),
    criar("b", { texto: `${String(linha.partida.pontos)} pts` }),
  ]);
}
