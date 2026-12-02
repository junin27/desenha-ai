import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { SplitText } from "gsap/SplitText";
import type { IdDoCapitulo } from "../../domain/vitrine/capitulos";
import {
  geometriaDoPortal,
  quadroDoPortal,
  suavizar,
  type ObjetoDoPortal,
} from "../../domain/vitrine/portal";
import { INICIO_DAS_ENTRADAS, INICIO_DOS_CAPITULOS as INICIO } from "./controle-da-historia";
import { entradasDosCapitulos, nascerDaTela, type Cenas } from "./entradas-dos-capitulos";
import { CongeladorDeVideo } from "./congelador-de-video";
import { aplicarQuadro, medirNaCena } from "./motor-do-portal";
import { despintar } from "./despintar-tinta";
import { entradaDaAbertura } from "./entrada-da-abertura";

gsap.registerPlugin(DrawSVGPlugin, MorphSVGPlugin, SplitText);

export const DURACAO_DO_PORTAL = 1.7;
/** Cada metade do "mergulha e volta" (Engenharia → Sua vez): ida até tudo marrom e volta pela janela. */
export const DURACAO_DA_METADE = 1.3;
/**
 * A cena seguinte fica escondida no objeto (spec "Transição por portal"): parada, opacidade 0; no zoom ela
 * surge de dentro do objeto e já está inteira na metade dele.
 */
const INICIO_DO_SURGIMENTO = 0.85;
const FIM_DO_SURGIMENTO = 1;

/** Cena nova: invisível até o objeto cobrir a tela com a sua cor; aí surge em tela cheia (corte pela cor). */
export function opacidadeDaCenaNova(progressoDoZoom: number): number {
  const fracao = (progressoDoZoom - INICIO_DO_SURGIMENTO) / (FIM_DO_SURGIMENTO - INICIO_DO_SURGIMENTO);
  return Math.min(1, Math.max(0, fracao));
}

interface Portal {
  readonly fora: IdDoCapitulo;
  readonly dentro: IdDoCapitulo;
  readonly objeto: string;
  readonly forma?: "circulo";
  readonly canto?: number;
  /** Elemento principal da cena seguinte: é ele que aparece dentro do objeto, e não a cena inteira encolhida. */
  readonly foco?: string;
  /** Pedaço da cena seguinte (frações da tela) por onde a câmera entra, em vez de um elemento. */
  readonly focoNaTela?: {
    readonly x: number;
    readonly y: number;
    readonly largura: number;
    readonly altura: number;
  };
  /** O objeto é o buraco do "ô" (o miolo da letra), e não a letra inteira. */
  readonly buraco?: true;
  readonly t: number;
  /** Mergulha no objeto até a cor dele cobrir a tela e volta afastando a câmera a partir de um objeto da cena seguinte. */
  readonly volta?: { readonly objeto: string; readonly canto: number };
}

/** O roteiro de transições: cada objeto esconde o capítulo seguinte até o gesto. */
export const PORTAIS: readonly Portal[] = [
  {
    fora: "abertura",
    dentro: "jogo",
    objeto: "so",
    forma: "circulo",
    buraco: true,
    t: 4.5,
  },
  { fora: "jogo", dentro: "desenho", objeto: "janela", canto: 2, foco: ".folha-vitrine", t: 11.3 },
  { fora: "desenho", dentro: "cnn", objeto: "desenho", foco: ".grade-caixa", t: 18.6 },
  { fora: "cnn", dentro: "lstm", objeto: "grade", foco: ".trilha-vitrine", t: 25.6 },
  {
    fora: "lstm",
    dentro: "ze",
    objeto: "saida",
    canto: 24,
    foco: ".lugar-do-ze",
    t: 32.6,
  },
  { fora: "ze", dentro: "destilacao", objeto: "cabeca", canto: 0, foco: ".jarro", t: 39.6 },
  {
    fora: "destilacao",
    dentro: "qlora",
    objeto: "jarro",
    canto: 40,
    foco: ".pesos",
    t: 46.6,
  },
  { fora: "qlora", dentro: "quantizacao", objeto: "peso", canto: 6, foco: ".arquivo", t: 53.6 },
  { fora: "quantizacao", dentro: "engenharia", objeto: "miolo-do-arquivo", canto: 6, t: 60.6 },
  {
    fora: "engenharia",
    dentro: "convite",
    objeto: "miolo-do-hex",
    canto: 4,
    t: 67.6,
    // o inverso de O jogo → O desenho: a câmera sai de dentro da janela marrom da casa
    volta: { objeto: "janela", canto: 2 },
  },
];

/** Quando a história sai do capítulo: no começo do portal que parte dele. */
export function saidaDoCapitulo(id: IdDoCapitulo): number {
  return PORTAIS.find((p) => p.fora === id)?.t ?? INICIO[id] + 6;
}

/**
 * O cartão de texto só sai quando o portal começa: a parada fica 0,05 s antes do portal, e um cartão que saía
 * 0,3 s antes deixava o capítulo parado sem texto nenhum.
 */
export function inicioDaSaidaDoCartao(id: IdDoCapitulo): number {
  return saidaDoCapitulo(id);
}

/** Monta a linha do tempo pausada da história inteira; quem a dirige é o `ControleDaHistoria`. */
export function montarAnimacao(cenas: Cenas): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  gsap.set(Object.values(cenas), { autoAlpha: 0 });
  gsap.set(cenas.abertura, { autoAlpha: 1 });
  entradaDaAbertura(tl, cenas.abertura);
  for (const id of [
    "jogo",
    "desenho",
    "cnn",
    "lstm",
    "ze",
    "destilacao",
    "qlora",
    "quantizacao",
    "engenharia",
  ] as const) {
    cartao(tl, cenas[id], INICIO_DAS_ENTRADAS[id] + 0.1, inicioDaSaidaDoCartao(id));
  }
  entradasDosCapitulos(tl, cenas);
  for (const portal of PORTAIS) adicionarPortal(tl, cenas, portal);
  for (const portal of PORTAIS) {
    // no "mergulha e volta" a cena seguinte não nasce do vazio: a câmera a revela ao se afastar
    if (portal.volta === undefined)
      nascerDaTela(tl, cenas[portal.dentro], portal.t, INICIO_DAS_ENTRADAS[portal.dentro]);
  }
  tl.to({}, { duration: 1 }, INICIO.convite + 4.7);
  return tl;
}

function adicionarPortal(tl: gsap.core.Timeline, cenas: Cenas, portal: Portal): void {
  if (portal.volta === undefined) adicionarEntrada(tl, cenas, portal);
  else adicionarMergulhoEVolta(tl, cenas, portal, portal.volta);
}

/**
 * Mergulho no objeto: a cena seguinte só aparece quando a câmera anda e surge de dentro do objeto. A geometria
 * é medida no primeiro quadro do zoom, com as entradas do capítulo já terminadas (D3).
 */
function adicionarEntrada(tl: gsap.core.Timeline, cenas: Cenas, portal: Portal): void {
  const fora = cenas[portal.fora],
    dentro = cenas[portal.dentro];
  let geometria: ReturnType<typeof geometriaDoPortal> | undefined;
  const zoom = { r: 0 };
  const congelar = congeladorDoPortal(fora, dentro);
  tl.set(dentro, { autoAlpha: 1, zIndex: 2 }, portal.t).set(fora, { zIndex: 1 }, portal.t);
  tl.fromTo(
    zoom,
    { r: 0 },
    {
      r: 1,
      duration: DURACAO_DO_PORTAL,
      ease: "none",
      immediateRender: false,
      onUpdate: () => {
        geometria ??= geometriaDoPortal(
          objetoDoPortal(fora, portal),
          telaAtual(),
          focoDoPortal(dentro, portal),
        );
        congelar(zoom.r);
        aplicarQuadro(fora, dentro, quadroDoPortal(geometria, suavizar(zoom.r)));
        // a cena nova não é recortada nem ampliada: o mergulho é na cena atual, e a nova surge da cor do objeto
        if (zoom.r < 1)
          Object.assign(dentro.style, {
            transform: "",
            clipPath: "",
            opacity: String(opacidadeDaCenaNova(zoom.r)),
          });
      },
    },
    portal.t,
  );
  tl.set(fora, { autoAlpha: 0 }, portal.t + DURACAO_DO_PORTAL);
  // no "ô" a roça fica sob a tinta marrom, que é despintada no segundo de tela vazia (D1f)
  if (portal.objeto === "so") despintar(tl, dentro, portal.t, portal.t + DURACAO_DO_PORTAL);
}

function telaAtual(): { largura: number; altura: number } {
  return { largura: window.innerWidth, altura: window.innerHeight };
}

export interface FasesDoMergulhoEVolta {
  /** Quanto a câmera já mergulhou no objeto da cena atual (0 a 1). */
  readonly ida: number;
  /** Quanto a câmera ainda está dentro do objeto da cena seguinte (1 = só a cor dele; 0 = tela inteira). */
  readonly volta: number;
  readonly opacidadeDaVolta: number;
  /** A cena atual já ficou para trás. */
  readonly saiu: boolean;
}

/** Primeira metade: mergulho até tudo ficar da cor; segunda: a câmera se afasta dentro da cena seguinte. */
export function fasesDoMergulhoEVolta(progresso: number): FasesDoMergulhoEVolta {
  if (progresso < 0.5) {
    const ida = progresso * 2;
    return { ida: suavizar(ida), volta: 1, opacidadeDaVolta: opacidadeDaCenaNova(ida), saiu: false };
  }
  return { ida: 1, volta: 1 - suavizar((progresso - 0.5) * 2), opacidadeDaVolta: 1, saiu: true };
}

function adicionarMergulhoEVolta(
  tl: gsap.core.Timeline,
  cenas: Cenas,
  portal: Portal,
  volta: NonNullable<Portal["volta"]>,
): void {
  const fora = cenas[portal.fora],
    dentro = cenas[portal.dentro];
  let ida: ReturnType<typeof geometriaDoPortal> | undefined;
  let retorno: ReturnType<typeof geometriaDoPortal> | undefined;
  const progresso = { r: 0 };
  const congelar = congeladorDoPortal(fora, dentro);
  const atualizar = (): void => {
    ida ??= geometriaDoPortal(objetoDoPortal(fora, portal), telaAtual());
    retorno ??= geometriaDoPortal(objetoDoPortal(dentro, { ...portal, ...volta }), telaAtual());
    congelar(progresso.r);
    const fases = fasesDoMergulhoEVolta(progresso.r);
    const andando = progresso.r > 0 && progresso.r < 1;
    fora.style.transform = andando ? matrizDoZoom(ida, fases.ida) : "";
    fora.style.opacity = andando && fases.saiu ? "0" : "";
    dentro.style.transform = andando ? matrizDoZoom(retorno, fases.volta) : "";
    dentro.style.opacity = andando ? String(fases.opacidadeDaVolta) : "";
  };
  const total = 2 * DURACAO_DA_METADE;
  tl.set(dentro, { autoAlpha: 1, zIndex: 2 }, portal.t).set(fora, { zIndex: 1 }, portal.t);
  tl.fromTo(
    progresso,
    { r: 0 },
    { r: 1, duration: total, ease: "none", immediateRender: false, onUpdate: atualizar },
    portal.t,
  );
  tl.set(fora, { autoAlpha: 0 }, portal.t + total);
}

/** Matriz CSS da câmera que olha para dentro do objeto: 0 = tela inteira, 1 = só o miolo dele. */
function matrizDoZoom(geometria: ReturnType<typeof geometriaDoPortal>, quanto: number): string {
  return `matrix(${quadroDoPortal(geometria, quanto).fora.join(",")})`;
}

/** Vídeo das duas cenas parado (imagem) enquanto o zoom anda; volta a tocar no começo e no fim do portal. */
function congeladorDoPortal(fora: HTMLElement, dentro: HTMLElement): (progresso: number) => void {
  const congeladores = [new CongeladorDeVideo(fora), new CongeladorDeVideo(dentro)];
  return (progresso) => {
    const andando = progresso > 0 && progresso < 1;
    for (const c of congeladores) {
      if (andando) c.congelar();
      else c.soltar();
    }
  };
}

function focoDoPortal(dentro: HTMLElement, portal: Portal): ReturnType<typeof medirNaCena> | undefined {
  if (portal.focoNaTela) {
    const { x, y, largura, altura } = portal.focoNaTela;
    const [w, h] = [window.innerWidth, window.innerHeight];
    return { x: x * w, y: y * h, largura: largura * w, altura: altura * h };
  }
  const elemento = portal.foco === undefined ? null : dentro.querySelector(portal.foco);
  return elemento === null ? undefined : medirNaCena(elemento);
}

function objetoDoPortal(cena: HTMLElement, portal: Portal): ObjetoDoPortal {
  const alvo = cena.querySelector(`[data-objeto="${portal.objeto}"]`) ?? cena;
  const r = medirNaCena(alvo === cena ? cena : alvo);
  if (portal.objeto === "so") return bolinhaDoO(alvo, r, portal.buraco ? RAIO_DO_BURACO_DO_O : 0.3);
  return { ...r, forma: portal.forma ?? "retangulo", canto: portal.canto ?? 18 };
}

/** A bolinha do "ô" (o SplitText separa as letras): a roça aparece dentro dela. */
/** Raio do buraco (miolo) do "ô", em frações da largura da letra. */
const RAIO_DO_BURACO_DO_O = 0.1; // ~0,14/raiz de 2: o quadrado cabe no buraco e a tela fica só escura

function bolinhaDoO(
  alvo: Element,
  palavra: ReturnType<typeof medirNaCena>,
  fracaoDoRaio: number,
): ObjetoDoPortal {
  const letra = [...alvo.querySelectorAll("div")].find((d) => d.textContent === "ô");
  const r = letra === undefined ? palavra : medirNaCena(letra);
  const raio = r.largura * fracaoDoRaio,
    cx = r.x + r.largura / 2,
    cy = r.y + r.altura * 0.62;
  return { x: cx - raio, y: cy - raio, largura: raio * 2, altura: raio * 2, forma: "circulo" };
}

function cartao(tl: gsap.core.Timeline, cena: HTMLElement, entra: number, sai: number): void {
  const c = cena.querySelector(".cartao-vitrine");
  const titulo = c?.querySelector("h2"),
    texto = c?.querySelector(".texto");
  if (!c || !titulo || !texto) return;
  tl.from(c, { x: -90, rotation: -4, opacity: 0, duration: 0.6, ease: "back.out(1.6)" }, entra)
    .from(
      new SplitText(titulo, { type: "chars,words" }).chars,
      { yPercent: 110, opacity: 0, duration: 0.5, ease: "back.out(2)", stagger: 0.02 },
      entra + 0.2,
    )
    .from(
      new SplitText(texto, { type: "words" }).words,
      { y: 16, opacity: 0, duration: 0.35, stagger: 0.012 },
      entra + 0.45,
    )
    .to(c, { x: -70, opacity: 0, duration: 0.4, ease: "power2.in" }, sai);
}
