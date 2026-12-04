import {
  ATALHOS_DE_DURACAO,
  criarDuracao,
  DURACAO_ILIMITADA,
  DURACAO_MAXIMA_S,
  DURACAO_MINIMA_S,
  DURACAO_PADRAO,
  type DuracaoDaRodada,
} from "../../domain/rodada/duracao";
import { criar } from "../dom";

const MENSAGEM_DE_DURACAO_INVALIDA = `Escolha de ${String(DURACAO_MINIMA_S)} a ${String(DURACAO_MAXIMA_S)} segundos`;
const ILIMITADA = "ilimitada";

/** O que a tela do apelido recebe: a duração lembrada no navegador e onde gravar a nova escolha. */
export interface OpcoesDaDuracao {
  readonly inicial?: DuracaoDaRodada;
  readonly aoEscolher?: (duracao: DuracaoDaRodada) => void;
}

/**
 * "Duração:" com os atalhos 10/20/30/60 s e "Ilimitado" e um campo livre de 5 a 300 s (spec `duracao-da-rodada`,
 * D8 da change duracao-modo-e-rankings). O valor inválido fica sem duração, e a tela desabilita "Começar partida".
 *
 * @example
 * const seletor = new SeletorDeDuracao({ inicial: DURACAO_PADRAO }, () => tela.liberarComecar());
 * seletor.valor; // { tipo: "limitada", segundos: 20 }
 */
export class SeletorDeDuracao {
  readonly raiz: HTMLElement;
  readonly erro = criar("p", { classe: "erro", dados: { texto: "erro-duracao" } });
  private readonly campo = criar("input", { classe: "campo campo-da-duracao", dados: { campo: "duracao" } });
  private readonly atalhos: HTMLButtonElement[];
  private atual: DuracaoDaRodada | undefined;
  private readonly gravar: (duracao: DuracaoDaRodada) => void;

  constructor(
    opcoes: OpcoesDaDuracao,
    private readonly aoMudar: () => void,
  ) {
    const titulo = criar("span", { classe: "dica", texto: "Duração:" });
    titulo.id = "titulo-da-duracao";
    this.prepararCampo(titulo.id);
    this.atalhos = [...ATALHOS_DE_DURACAO.map(String), ILIMITADA].map((chave) => this.criarAtalho(chave));
    this.raiz = criar("div", { classe: "linha escolha-da-duracao", dados: { parte: "seletor-de-duracao" } }, [
      titulo,
      ...this.atalhos,
      this.campo,
    ]);
    this.mostrar(opcoes.inicial ?? DURACAO_PADRAO);
    this.gravar = opcoes.aoEscolher ?? (() => undefined);
  }

  /** Duração escolhida, ou `undefined` se o campo tem um valor fora de 5 a 300. */
  get valor(): DuracaoDaRodada | undefined {
    return this.atual;
  }

  /** Grava a escolha no navegador; chamado ao começar a partida, para não gravar cada tecla digitada. */
  lembrar(): void {
    if (this.atual !== undefined) this.gravar(this.atual);
  }

  private prepararCampo(idDoTitulo: string): void {
    this.campo.type = "number";
    this.campo.inputMode = "numeric";
    this.campo.min = String(DURACAO_MINIMA_S);
    this.campo.max = String(DURACAO_MAXIMA_S);
    this.campo.step = "1";
    this.campo.setAttribute("aria-labelledby", idDoTitulo);
    this.campo.setAttribute("aria-describedby", "erro-da-duracao");
    this.erro.id = "erro-da-duracao";
    this.campo.addEventListener("input", () => {
      this.escolherDoCampo();
    });
  }

  private criarAtalho(chave: string): HTMLButtonElement {
    const texto = chave === ILIMITADA ? "Ilimitado" : `${chave} s`;
    const atalho = criar("button", { classe: "chip atalho-de-duracao", texto, dados: { duracao: chave } });
    atalho.type = "button";
    atalho.addEventListener("click", () => {
      this.mostrar(chave === ILIMITADA ? DURACAO_ILIMITADA : { tipo: "limitada", segundos: Number(chave) });
      this.aoMudar();
    });
    return atalho;
  }

  private escolherDoCampo(): void {
    const segundos = this.campo.value.trim() === "" ? Number.NaN : Number(this.campo.value);
    const duracao = criarDuracao(segundos);
    this.atual = duracao.ok ? duracao.valor : undefined;
    this.marcarAtalhos();
    this.aoMudar();
  }

  private mostrar(duracao: DuracaoDaRodada): void {
    this.atual = duracao;
    this.campo.value = duracao.tipo === "limitada" ? String(duracao.segundos) : "";
    this.marcarAtalhos();
  }

  private marcarAtalhos(): void {
    const chave = this.atual === undefined ? "" : chaveDa(this.atual);
    for (const atalho of this.atalhos) {
      atalho.setAttribute("aria-pressed", String(atalho.dataset["duracao"] === chave));
    }
    this.erro.textContent = this.atual === undefined ? MENSAGEM_DE_DURACAO_INVALIDA : "";
    this.erro.hidden = this.atual !== undefined;
  }
}

function chaveDa(duracao: DuracaoDaRodada): string {
  return duracao.tipo === "ilimitada" ? ILIMITADA : String(duracao.segundos);
}
