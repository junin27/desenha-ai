import { CLASSES_DA_VITRINE as CLASSES } from "./classes-da-vitrine";
import { medirNaCena } from "./motor-do-portal";
import { svgDeTexto } from "./svg-de-texto";

/**
 * Pedido do usuário (30/11): depois do segundo de tela vazia, cada elemento surge como se fosse desenhado naquele
 * momento — contorno a lápis, depois a cor passada da esquerda para a direita, depois os traços de dentro (D1f).
 */
const CONTORNO = { inicio: 0, duracao: 0.4 };
const COR = { inicio: 0.25, duracao: 0.45 };
const TRACOS = { inicio: 0.45, duracao: 0.55 };
const APAGAR_O_ESBOCO = { inicio: 0.75, duracao: 0.25 };
const DURACAO_DE_UM_ELEMENTO = 1;
/** Tempo máximo entre um elemento e o seguinte: com muitos, o espaço encolhe para tudo caber nas entradas. */
const MAIOR_ESPACO = 0.35;
/** Tudo termina antes do fim das entradas do capítulo (3 s depois de elas começarem). */
export const DURACAO_DO_DESENHO_AO_VIVO = 2.8;

export interface EtapasDoDesenho {
  readonly contorno: number;
  readonly cor: number;
  readonly tracos: number;
  readonly apagarOEsboco: number;
  readonly fim: number;
}

/** Quando cada etapa de cada elemento começa, em segundos depois do início das entradas. */
export function roteiroDoDesenho(quantos: number): EtapasDoDesenho[] {
  const espaco = Math.min(
    MAIOR_ESPACO,
    (DURACAO_DO_DESENHO_AO_VIVO - DURACAO_DE_UM_ELEMENTO) / Math.max(1, quantos - 1),
  );
  return Array.from({ length: quantos }, (_, i) => {
    const s = i * espaco;
    return {
      contorno: s + CONTORNO.inicio,
      cor: s + COR.inicio,
      tracos: s + TRACOS.inicio,
      apagarOEsboco: s + APAGAR_O_ESBOCO.inicio,
      fim: s + DURACAO_DE_UM_ELEMENTO,
    };
  });
}

/** Recorte da cor: fechado (tudo à direita escondido) e aberto (com folga para a sombra do elemento). */
const SEM_COR = "inset(-30% 130% -30% -30%)";
const COM_COR = "inset(-30% -30% -30% -30%)";
/** Folga do esboço em volta da caixa do elemento, em px: o lápis passa um pouco por fora. */
const FOLGA_DO_ESBOCO = 6;

/** Fundo do capítulo e elementos que não "nascem" (o vídeo é a própria tela; as marcas são invisíveis). */
const NAO_NASCEM = `.fundo-video, .${CLASSES.detalhesDoFundo}, .objeto-do-portal, .tinta-despintada, .esboco-ao-vivo`;
const TRACOS_DE_DENTRO = "path, line, polyline, circle, ellipse, rect";

/** Esconde os elementos durante o portal e desenha cada um ao vivo a partir de `inicio`. */
export function desenharAoVivo(
  tl: gsap.core.Timeline,
  cena: HTMLElement,
  inicioDoPortal: number,
  inicio: number,
): void {
  const elementos = [...cena.children].filter((filho) => !filho.matches(NAO_NASCEM));
  tl.set(elementos, { visibility: "hidden", clipPath: SEM_COR }, inicioDoPortal).set(
    elementos,
    { visibility: "inherit" },
    inicio,
  );
  const roteiro = roteiroDoDesenho(elementos.length);
  elementos.forEach((elemento, i) => {
    const etapas = roteiro[i];
    if (etapas === undefined) return;
    if (temContorno(elemento)) esbocar(tl, cena, elemento, inicio, etapas);
    tl.fromTo(
      elemento,
      { clipPath: SEM_COR },
      { clipPath: COM_COR, duration: COR.duracao, ease: "power1.inOut", immediateRender: false },
      inicio + etapas.cor,
    );
    // A cor passou: o recorte sai (e volta o da folha de estilo). A folga de 30% é da caixa do elemento, e quem
    // desenha para fora dela (a pilha de filtros da CNN) ficava com a parte de baixo cortada para sempre.
    tl.set(elemento, { clearProps: "clipPath" }, inicio + etapas.cor + COR.duracao);
    tracarPorDentro(tl, elemento, inicioDoPortal, inicio + etapas.tracos);
  });
}

function temContorno(elemento: Element): boolean {
  return Number.parseFloat(getComputedStyle(elemento).borderTopWidth) > 0;
}

/** Contorno a lápis por cima da caixa do elemento: traçado, e apagado quando a cor já cobriu o elemento. */
function esbocar(
  tl: gsap.core.Timeline,
  cena: HTMLElement,
  elemento: Element,
  inicio: number,
  etapas: EtapasDoDesenho,
): void {
  const esboco = criarEsboco();
  cena.append(esboco);
  const posicionar = (): void => {
    posicionarEsboco(esboco, elemento, cena);
  };
  posicionar();
  const traco = esboco.querySelector("path");
  tl.call(posicionar, [], inicio - 0.05)
    .set(esboco, { autoAlpha: 1 }, inicio + etapas.contorno)
    .fromTo(
      traco,
      { strokeDashoffset: 100 },
      { strokeDashoffset: 0, duration: CONTORNO.duracao, ease: "power1.inOut", immediateRender: false },
      inicio + etapas.contorno,
    )
    .to(esboco, { autoAlpha: 0, duration: APAGAR_O_ESBOCO.duracao }, inicio + etapas.apagarOEsboco);
}

function criarEsboco(): SVGSVGElement {
  // comprimento normalizado (pathLength): o traço anda de 100 a 0 qualquer que seja o tamanho da caixa
  return svgDeTexto('<svg class="esboco-ao-vivo" aria-hidden="true"><path pathLength="100"/></svg>');
}

/** Retângulo à mão, um pouco torto, que passa do ponto de partida no fim (como quem fecha um contorno). */
function posicionarEsboco(esboco: SVGSVGElement, elemento: Element, cena: HTMLElement): void {
  const caixa = medirNaCena(elemento);
  const base = medirNaCena(cena);
  const [l, a] = [caixa.largura + FOLGA_DO_ESBOCO * 2, caixa.altura + FOLGA_DO_ESBOCO * 2];
  Object.assign(esboco.style, {
    left: `${caixa.x - base.x - FOLGA_DO_ESBOCO}px`,
    top: `${caixa.y - base.y - FOLGA_DO_ESBOCO}px`,
    width: `${l}px`,
    height: `${a}px`,
  });
  esboco.setAttribute("viewBox", `0 0 ${l} ${a}`);
  esboco
    .querySelector("path")
    ?.setAttribute(
      "d",
      `M 10 4 L ${l - 4} 2 L ${l - 2} ${a - 5} L 4 ${a - 2} L 3 6 L ${Math.min(40, l / 3)} 3`,
    );
}

/** Traços SVG de dentro do elemento (o Zé, ícones) desenhados em seguida; os do desenho real já têm entrada. */
function tracarPorDentro(
  tl: gsap.core.Timeline,
  elemento: Element,
  inicioDoPortal: number,
  quando: number,
): void {
  const tracos = [...elemento.querySelectorAll<SVGGeometryElement>(TRACOS_DE_DENTRO)].filter(
    (traco) =>
      traco.closest("defs") === null &&
      !traco.classList.contains(CLASSES.tracoVitrine) &&
      typeof traco.getTotalLength === "function" &&
      getComputedStyle(traco).stroke !== "none" &&
      traco.getClientRects().length > 0,
  );
  if (tracos.length === 0) return;
  tl.set(tracos, { drawSVG: "0%" }, inicioDoPortal).fromTo(
    tracos,
    { drawSVG: "0%" },
    { drawSVG: "100%", duration: TRACOS.duracao, ease: "power1.inOut", immediateRender: false },
    quando,
  );
}
