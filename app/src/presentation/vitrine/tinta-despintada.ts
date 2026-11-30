import { svgDeTexto } from "./svg-de-texto";

/** Espessura de cada pincelada, em unidades do viewBox 1600×900 (as faixas se sobrepõem: nenhuma fresta). */
export const LARGURA_DA_PINCELADA = 230;
const FAIXAS = 7;
const PRIMEIRA_FAIXA = 65;
const ENTRE_FAIXAS = 130;
/** Ondulação da pincelada: o pincel não anda em linha reta. */
const ONDA = 18;
const PONTOS_POR_PINCELADA = 6;

/**
 * Pinceladas que pintam a tela de marrom, de cima para baixo, uma em cada sentido (como quem pinta uma parede).
 * Saem da tela pelos dois lados para as pontas redondas não deixarem canto sem tinta.
 */
export const PINCELADAS: readonly (readonly (readonly [number, number])[])[] = Array.from(
  { length: FAIXAS },
  (_, faixa) => {
    const y = PRIMEIRA_FAIXA + faixa * ENTRE_FAIXAS;
    const pontos = Array.from({ length: PONTOS_POR_PINCELADA }, (_, i): readonly [number, number] => [
      -120 + (i * 1840) / (PONTOS_POR_PINCELADA - 1),
      y + (i % 2 === 0 ? -ONDA : ONDA) * (faixa % 2 === 0 ? 1 : -1),
    ]);
    return faixa % 2 === 0 ? pontos : pontos.reverse();
  },
);

/** Cada pincelada some em 0,45 s, uma depois da outra: tudo cabe no segundo de tela vazia (ATRASO_DA_CARGA). */
export const DURACAO_DA_PINCELADA = 0.45;
export const ENTRE_PINCELADAS = 0.075;
export const DURACAO_DO_DESPINTAR = DURACAO_DA_PINCELADA + ENTRE_PINCELADAS * (FAIXAS - 1);

function caminho(pontos: readonly (readonly [number, number])[]): string {
  return pontos.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
}

/** Camada de tinta marrom da cor do "ô", por cima da roça, escondida fora do portal (CSS). */
export function criarTintaDespintada(): SVGSVGElement {
  const tracos = PINCELADAS.map(
    (p) => `<path data-parte="pincelada" stroke-width="${LARGURA_DA_PINCELADA}" d="${caminho(p)}"/>`,
  ).join("");
  return svgDeTexto(
    `<svg class="tinta-despintada" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${tracos}</svg>`,
  );
}
