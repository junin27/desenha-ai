import "./abertura.css";
import type { DesenhoDaVitrine } from "../../application/desenhos-da-vitrine";
import type { PalpitesNaFracao } from "../../application/palpites-da-vitrine";
import type { Desenho } from "../../domain/desenho/desenho";
import { criar } from "../dom";
import { criarIcone } from "../icones";
import { PersonagemDoZe, type OpcoesDoPersonagem } from "../ze/personagem";
import { criarCena, svgDoDesenho } from "./cenas-da-historia";
import { CLASSES_DA_VITRINE as CLASSES } from "./classes-da-vitrine";
import { criarMaterialDeDesenho } from "./material-de-desenho";
import { svgDeTexto } from "./svg-de-texto";

/** Quantos desenhos reais ficam em volta do título (spec "Abertura com o jogo à vista"). */
export const DESENHOS_NA_ABERTURA = 3;
/** Escala final da mancha de tinta na abertura (a mesma do fim da entrada animada); menor desde D1g, para abrir as laterais. */
export const ESCALA_DA_MANCHA = 1.55;
/** Boas-vindas do Zé: texto fixo, como a fala gravada do capítulo do SLM (a vitrine não roda o llama.cpp). */
const BOAS_VINDAS = "Ô trem bão! Chega mais e desenha um trem pra mim, sô!";

/** Um desenho da abertura com o que as redes acharam dele ("vaca 97%"; sem as redes, só "vaca"). */
export interface DesenhoRotulado {
  readonly desenho: Desenho;
  readonly rotulo: string;
}

export interface OpcoesDaAbertura {
  readonly desenhos: readonly DesenhoRotulado[];
  /** Crédito do dataset, mostrado só quando há desenhos. */
  readonly fonte: string | undefined;
  readonly opcoesDoZe: OpcoesDoPersonagem;
  readonly aoJogar: (botao: HTMLElement) => void;
  /** "Ver tutorial": começa a história, como a Seta para baixo (D1h). */
  readonly aoVerTutorial: () => void;
}

/**
 * Até 3 desenhos da lista para a abertura, sem o da volta (que fica para os capítulos do desenho, da CNN e da
 * LSTM) e sem repetir categoria.
 */
export function escolherDesenhosDaAbertura(
  lista: readonly DesenhoDaVitrine[],
  daVolta: number | undefined,
): DesenhoDaVitrine[] {
  const escolhidos: DesenhoDaVitrine[] = [];
  lista.forEach((item, indice) => {
    const repetido = escolhidos.some((e) => e.categoria === item.categoria);
    if (indice !== daVolta && !repetido && escolhidos.length < DESENHOS_NA_ABERTURA) escolhidos.push(item);
  });
  return escolhidos;
}

/** Palpite do ensemble com o desenho completo ("vaca 97%"); sem as redes, só a categoria, nunca um número. */
export function rotuloDoPalpite(
  palpites: readonly PalpitesNaFracao[] | undefined,
  categoria: string,
  nomesDasCategorias: readonly string[],
): string {
  const [indice, probabilidade] = palpites?.at(-1)?.ensemble[0] ?? [-1, 0];
  const nome = nomesDasCategorias[indice];
  return nome === undefined ? categoria : `${nome} ${String(Math.round(probabilidade * 100))}%`;
}

export function cenaAbertura(opcoes: OpcoesDaAbertura): { cena: HTMLElement; ze: PersonagemDoZe } {
  const ze = new PersonagemDoZe(opcoes.opcoesDoZe);
  ze.mudarHumor("comemorando");
  const cena = criarCena("abertura", [
    criarMaterialDeDesenho(),
    criarMancha(),
    criarTitulo(),
    criar("div", { classe: "acoes-da-abertura" }, [
      criarJogar(opcoes.aoJogar),
      criarVerTutorial(opcoes.aoVerTutorial),
    ]),
    ...opcoes.desenhos.map(criarDesenhoDaAbertura),
    ...(opcoes.desenhos.length > 0 && opcoes.fonte !== undefined ? [criarCreditoDaAbertura()] : []),
    criar("div", { classe: "ze-na-abertura", dados: { parte: "ze-na-abertura" } }, [
      criar("p", { classe: "balao-da-abertura", texto: BOAS_VINDAS, dados: { parte: "boas-vindas" } }),
      ze.raiz,
    ]),
  ]);
  return { cena, ze };
}

function criarMancha(): SVGSVGElement {
  return svgDeTexto(
    '<svg class="tinta-abertura" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g data-parte="mancha" transform="translate(800 450)"><path data-parte="gota" d="M0 -60 C12 -40 20 -28 20 -16 C20 -2 11 8 0 8 C-11 8 -20 -2 -20 -16 C-20 -28 -12 -40 0 -60 Z"/></g>' +
      '<path data-parte="forma-da-mancha" visibility="hidden" d="M0 -300 C90 -290 110 -190 200 -210 C310 -230 350 -130 300 -50 C260 20 380 50 360 140 C340 240 230 230 180 290 C120 360 40 340 -10 300 C-80 250 -170 330 -240 260 C-310 190 -250 110 -300 50 C-360 -20 -330 -120 -240 -140 C-160 -160 -140 -250 -70 -280 C-50 -290 -25 -300 0 -300 Z"/>' +
      "</svg>",
  );
}

function criarTitulo(): HTMLElement {
  return criar("h1", { classe: "titulo-vitrine", texto: "Desenha aí, " }, [
    criar("span", { classe: "destaque", texto: "sô!", dados: { objeto: "so" } }),
    criar("small", { texto: "um jogo de desenho que conversa com a IA" }),
  ]);
}

/** "Jogar!" grande logo abaixo do título (spec "Jogar direto da abertura"): o mesmo portal do convite. */
function criarJogar(aoJogar: (botao: HTMLElement) => void): HTMLButtonElement {
  const jogar = criar("button", {
    classe: `${CLASSES.jogarVitrine} jogar-da-abertura`,
    texto: "Jogar",
    dados: { acao: "jogar-abertura" },
  });
  jogar.type = "button";
  jogar.prepend(criarIcone("jogar"));
  jogar.addEventListener("click", () => {
    aoJogar(jogar);
  });
  return jogar;
}

/** "Ver tutorial" ao lado do "Jogar!" (spec "Ver tutorial na abertura"): a história em capítulos é o tutorial. */
function criarVerTutorial(aoVerTutorial: () => void): HTMLButtonElement {
  const botao = criar("button", {
    classe: `${CLASSES.jogarVitrine} ver-tutorial`,
    texto: "Ver tutorial",
    dados: { acao: "ver-tutorial" },
  });
  botao.type = "button";
  botao.prepend(criarIcone("livro"));
  botao.addEventListener("click", aoVerTutorial);
  return botao;
}

function criarDesenhoDaAbertura({ desenho, rotulo }: DesenhoRotulado, posicao: number): HTMLElement {
  return criar(
    "figure",
    { classe: `desenho-da-abertura posicao-${String(posicao + 1)}`, dados: { parte: "desenho-da-abertura" } },
    [svgDoDesenho(desenho, "desenho-real"), criar("figcaption", { texto: rotulo })],
  );
}

/** Crédito curto (o `fonte` do arquivo é longo demais para o canto da tela): o que a spec exige é este texto. */
function criarCreditoDaAbertura(): HTMLElement {
  return criar("p", {
    classe: "credito-vitrine credito-da-abertura",
    texto: "Quick, Draw! · CC BY 4.0",
    dados: { parte: "credito" },
  });
}

/** Depois da entrada, "Jogar" e "Ver tutorial" passam a responder ao mouse com a transição de transform do CSS. */
export function liberarOHover(cena: HTMLElement): void {
  cena.querySelectorAll(".acoes-da-abertura > button").forEach((botao) => {
    botao.classList.add("entrou");
  });
}

/**
 * A abertura em repouso, sem animação (movimento reduzido ou abaixo de 30 fps): a gota já virou mancha e está no
 * tamanho final, para o título creme ter o fundo escuro por trás.
 */
export function pousarAbertura(cena: HTMLElement): void {
  liberarOHover(cena);
  const gota = cena.querySelector('[data-parte="gota"]');
  const forma = cena.querySelector('[data-parte="forma-da-mancha"]')?.getAttribute("d");
  if (gota && forma) gota.setAttribute("d", forma);
  cena
    .querySelector('[data-parte="mancha"]')
    ?.setAttribute("transform", `translate(800 450) scale(${String(ESCALA_DA_MANCHA)})`);
}
