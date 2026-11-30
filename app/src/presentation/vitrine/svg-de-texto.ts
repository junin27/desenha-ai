/** Cria o SVG pelo parser do HTML (mesmo jeito dos ícones): o namespace vem sozinho, sem endereço no código. */
export function svgDeTexto(texto: string): SVGSVGElement {
  const modelo = document.createElement("template");
  modelo.innerHTML = texto;
  const svg = modelo.content.firstElementChild;
  if (!(svg instanceof SVGSVGElement)) throw new Error(`SVG da vitrine inválido: ${texto.slice(0, 40)}…`);
  return svg;
}
