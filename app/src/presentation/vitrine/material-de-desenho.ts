import { criar } from "../dom";
import { svgDeTexto } from "./svg-de-texto";

/**
 * Material de desenho nas bordas da abertura (D1g): lápis, giz de cera e respingos de tinta, desenhados à mão no
 * traço do jogo. Só enfeite: nada aqui é clicável, e cada peça fica nas faixas de creme em volta da mancha.
 */
const PECAS: readonly { readonly nome: string; readonly viewBox: string; readonly corpo: string }[] = [
  {
    nome: "lapis",
    viewBox: "-4 -4 208 48",
    corpo:
      '<path class="madeira" d="M34 6 L0 20 L34 34 Z"/><path class="grafite" d="M10 16 L0 20 L10 24 Z"/>' +
      '<path class="corpo-amarelo" d="M34 6 H170 V34 H34 Z"/><path class="ponteira" d="M170 6 H200 V34 H170 Z"/>' +
      '<path class="risco" d="M40 20 H164"/>',
  },
  {
    nome: "giz",
    viewBox: "-4 -4 138 48",
    corpo:
      '<path class="ponta-do-giz" d="M22 8 L2 16 Q0 20 2 24 L22 32 Z"/>' +
      '<path class="corpo-do-giz" d="M22 6 H126 Q130 20 126 34 H22 Z"/><path class="rotulo-do-giz" d="M48 6 H100 V34 H48 Z"/>',
  },
  {
    nome: "respingo-terracota",
    viewBox: "-60 -60 120 120",
    corpo:
      '<path class="respingo" d="M-30 -8 C-34 -30 -6 -40 8 -30 C26 -40 40 -16 30 0 C42 18 18 36 2 26 C-14 40 -38 24 -30 -8 Z"/>' +
      '<circle class="respingo" cx="44" cy="-34" r="7"/><circle class="respingo" cx="-46" cy="30" r="5"/>',
  },
  {
    nome: "respingo-mostarda",
    viewBox: "-60 -60 120 120",
    corpo:
      '<path class="respingo" d="M-24 -18 C-10 -36 22 -30 26 -10 C40 4 26 30 4 24 C-16 34 -36 14 -28 -2 C-34 -8 -30 -14 -24 -18 Z"/>' +
      '<circle class="respingo" cx="-40" cy="-36" r="6"/><circle class="respingo" cx="38" cy="36" r="8"/>',
  },
  {
    nome: "respingo-azul",
    viewBox: "-60 -60 120 120",
    corpo:
      '<path class="respingo" d="M-20 -24 C0 -34 30 -20 24 0 C30 20 4 32 -12 22 C-32 20 -36 -6 -20 -24 Z"/>' +
      '<circle class="respingo" cx="40" cy="-20" r="5"/>',
  },
];

/** Uma camada com as peças, cada uma num `<svg>` posicionado pelo CSS (`.material-<nome>`). */
export function criarMaterialDeDesenho(): HTMLElement {
  const pecas = PECAS.map(({ nome, viewBox, corpo }) =>
    svgDeTexto(
      `<svg class="peca-de-material material-${nome}" viewBox="${viewBox}" aria-hidden="true">${corpo}</svg>`,
    ),
  );
  return criar("div", { classe: "material-da-abertura", dados: { parte: "material" } }, pecas);
}
