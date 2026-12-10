import type { EstadoDaPartida } from "../../application/estado-da-partida";
import type { OrdemDaLista } from "../../domain/rodada/listagem-do-placar";
import type { PartidaNoPlacar } from "../../domain/rodada/pontuacao";
import { botao, criar } from "../dom";
import { botaoComIcone, comIcone } from "../icones";
import { NOME_DO_MODO, RankingDoPlacar } from "./ranking-do-placar";
import type { ComandosDoJogo, InformacoesDoJogo, Tela } from "./tela";

const LIMITE_DA_BUSCA = 16;
const ORDENS: readonly { readonly ordem: OrdemDaLista; readonly texto: string }[] = [
  { ordem: "pontos", texto: "Pontos" },
  { ordem: "nome", texto: "A–Z" },
  { ordem: "recentes", texto: "Recentes" },
];

/**
 * Placar: no topo, o resumo da partida, a pesquisa e a ordem; embaixo, os rankings "Mouse" e "Mão", cada um com
 * pódio e lista (change duracao-modo-e-rankings, D9; spec `placar-com-busca`). No fim da partida destaca a linha
 * de quem acabou de jogar, no ranking do seu modo.
 */
export class TelaPlacar implements Tela {
  readonly raiz: HTMLElement;
  private readonly resumo = criar("div", { classe: "resumo-da-partida" });
  private readonly total = criar("p", { classe: "total", dados: { texto: "total" } });
  private readonly posicao = criar("p", { classe: "posicao", dados: { texto: "posicao" } });
  private readonly busca = criar("input", { classe: "campo", dados: { campo: "busca" } });
  private readonly rankings = { mouse: new RankingDoPlacar("mouse"), mao: new RankingDoPlacar("mao") };
  private readonly colunas = criar("div", { classe: "rankings" }, [
    this.rankings.mouse.raiz,
    this.rankings.mao.raiz,
  ]);
  private readonly botoesDeOrdem: HTMLButtonElement[];
  private readonly jogarDeNovo: HTMLButtonElement;
  private ordem: OrdemDaLista = "pontos";
  private recemJogada: PartidaNoPlacar | undefined;
  /** O que foi lido do placar na última atualização: a busca e a ordem filtram isto, sem reler o armazenamento. */
  private partidas: readonly PartidaNoPlacar[] = [];

  constructor(
    comandos: ComandosDoJogo,
    private readonly informacoes: InformacoesDoJogo,
    aoVoltar: () => void,
  ) {
    this.prepararBusca();
    this.botoesDeOrdem = ORDENS.map(({ ordem, texto }) => this.botaoDeOrdem(ordem, texto));
    this.jogarDeNovo = botaoComIcone("estrela", "Jogar de novo", "nova-partida", () => {
      comandos.novaPartida();
    });
    this.jogarDeNovo.classList.add("principal");
    const voltar = botaoComIcone("casinha", "Início", "voltar-do-placar", aoVoltar);
    voltar.classList.add("secundario");
    this.resumo.append(this.total, this.posicao);
    const topo = criar("div", { classe: "cartao topo-do-placar" }, [
      comIcone("trofeu", criar("h2", { texto: "Placar" })),
      this.resumo,
      criar("div", { classe: "controles" }, [this.busca, ...this.botoesDeOrdem]),
      criar("div", { classe: "linha" }, [this.jogarDeNovo, voltar]),
    ]);
    this.raiz = criar("section", { classe: "tela tela-placar", dados: { tela: "placar" } }, [
      topo,
      this.colunas,
    ]);
  }

  /** Ao sair do placar a busca volta vazia (D22 do 13º ciclo): a lista inteira volta a aparecer da próxima vez. */
  sair(): void {
    this.busca.value = "";
    this.listar();
  }

  atualizar(estado: EstadoDaPartida): void {
    const partidas = this.informacoes.lerPlacar();
    this.partidas = partidas;
    const noFim = estado.etapa === "fim";
    this.recemJogada = noFim ? partidaRecemJogada(partidas, estado) : undefined;
    this.resumo.hidden = !noFim;
    this.jogarDeNovo.hidden = !noFim;
    // no celular os rankings empilham, e o do modo da partida vem primeiro (spec interface-do-jogo)
    this.colunas.dataset["primeiro"] = estado.modo;
    if (noFim) this.mostrarResumo(estado, partidas);
    this.busca.value = "";
    this.ordem = "pontos";
    this.listar();
  }

  private prepararBusca(): void {
    this.busca.placeholder = "Pesquisar apelido";
    // o limite cobre o maior apelido da lista (D23 do 14º ciclo): busca longa não vira eco nem tela cheia
    this.busca.maxLength = LIMITE_DA_BUSCA;
    // o exemplo some ao digitar: o nome acessível fica (achado 04 da auditoria, WCAG 4.1.2)
    this.busca.setAttribute("aria-label", "Pesquisar apelido no placar");
    this.busca.autocomplete = "off";
    this.busca.addEventListener("input", () => {
      this.listar();
    });
  }

  private botaoDeOrdem(ordem: OrdemDaLista, texto: string): HTMLButtonElement {
    const elemento = botao(texto, "ordenar", () => {
      this.ordem = ordem;
      this.listar();
    });
    elemento.classList.add("ordem");
    elemento.dataset["ordem"] = ordem;
    return elemento;
  }

  private mostrarResumo(estado: EstadoDaPartida, partidas: readonly PartidaNoPlacar[]): void {
    this.total.textContent = `${estado.nome}, você fez ${String(estado.total)} pontos`;
    const recente = this.recemJogada;
    const posicao =
      recente === undefined ? undefined : this.rankings[recente.modo].posicaoDe(partidas, recente);
    this.posicao.textContent =
      recente === undefined || posicao === undefined
        ? ""
        : `${String(posicao)}º lugar no ranking ${NOME_DO_MODO[recente.modo]}`;
  }

  /** Mostra a lista com a busca e a ordem atuais, sobre o que a última atualização leu do placar. */
  private listar(): void {
    const filtro = { busca: this.busca.value, ordem: this.ordem, recemJogada: this.recemJogada };
    this.rankings.mouse.mostrar(this.partidas, filtro);
    this.rankings.mao.mostrar(this.partidas, filtro);
    for (const elemento of this.botoesDeOrdem) {
      elemento.setAttribute("aria-pressed", String(elemento.dataset["ordem"] === this.ordem));
    }
  }
}

/** A partida que acabou de terminar: mesmo nome, total e modo, a de término mais recente. */
function partidaRecemJogada(
  partidas: readonly PartidaNoPlacar[],
  estado: EstadoDaPartida,
): PartidaNoPlacar | undefined {
  return partidas
    .filter(
      (partida) =>
        partida.nome === estado.nome && partida.pontos === estado.total && partida.modo === estado.modo,
    )
    .reduce<PartidaNoPlacar | undefined>(
      (recente, partida) =>
        recente === undefined || partida.terminadaEmMs > recente.terminadaEmMs ? partida : recente,
      undefined,
    );
}
