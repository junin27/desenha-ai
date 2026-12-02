import { criar } from "../dom";

/** Objetos cujo centro tem traço, pixel ou letra: a câmera mira uma parte lisa deles (D1f do design). */
export type ObjetoComAlvoLiso =
  "desenho" | "grade" | "saida" | "cabeca" | "miolo-do-arquivo" | "miolo-do-hex";

/** Retângulo em % da caixa do objeto que o contém. */
export interface AlvoLiso {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

/**
 * Partes lisas, na cor do fundo do capítulo seguinte (spec "Corte numa parte lisa do objeto"):
 * - folha do desenho: margem de cima, acima de onde o desenho começa (8%) e abaixo da curva da borda (~3%);
 * - grade 28×28: canto de baixo à direita, células 25 a 27, vazias em todos os desenhos da vitrine;
 * - resposta da LSTM: faixa acima da palavra (que fica centrada, entre ~35% e 65% da altura);
 * - Zé (viewBox 200×230): testa entre os olhos, x 93–107 e y 93–103, abaixo do cabelo e acima do nariz;
 * - arquivo GGUF: canto de cima à direita, à direita do nome (o texto é alinhado à esquerda);
 * - hexágono do Zé: faixa de cima, acima do texto centrado.
 */
export const ALVOS_LISOS: Readonly<Record<ObjetoComAlvoLiso, AlvoLiso>> = {
  desenho: { x: 40, y: 3.6, largura: 20, altura: 3.4 },
  grade: { x: (25.3 / 28) * 100, y: (25.3 / 28) * 100, largura: (2.4 / 28) * 100, altura: (2.4 / 28) * 100 },
  saida: { x: 30, y: 12, largura: 40, altura: 14 },
  cabeca: { x: 46.5, y: (93 / 230) * 100, largura: 7, altura: (10 / 230) * 100 },
  "miolo-do-arquivo": { x: 76, y: 12, largura: 14, altura: 18 },
  "miolo-do-hex": { x: 40, y: 12, largura: 20, altura: 12 },
};

/** Marca invisível na parte lisa: é nela que a câmera do portal mergulha (`data-objeto` do roteiro). */
export function criarAlvoDoPortal(objeto: ObjetoComAlvoLiso): HTMLElement {
  const { x, y, largura, altura } = ALVOS_LISOS[objeto];
  const alvo = criar("i", { classe: "objeto-do-portal alvo-do-portal", dados: { objeto } });
  Object.assign(alvo.style, { left: `${x}%`, top: `${y}%`, width: `${largura}%`, height: `${altura}%` });
  return alvo;
}
