/*
 * Leitura tolerante de JSON gerado pelo treino: valor fora do formato vira `undefined`, e a tela omite o número
 * (D5 da bancada-do-ze). Uma regra só para o painel técnico e a vitrine (change limpeza-da-revisao-de-codigo, D3).
 */

export type Objeto = Readonly<Record<string, unknown>>;

export function objeto(valor: unknown): Objeto | undefined {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Objeto) : undefined;
}

export function numero(valor: unknown): number | undefined {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : undefined;
}

/** Acurácias, top-3 e formato são frações: fora de 0..1 é arquivo errado, não número a mostrar. */
export function fracao(valor: unknown): number | undefined {
  return typeof valor === "number" && valor >= 0 && valor <= 1 ? valor : undefined;
}

export function positivo(valor: unknown): number | undefined {
  return typeof valor === "number" && Number.isFinite(valor) && valor > 0 ? valor : undefined;
}

export function inteiroPositivo(valor: unknown): number | undefined {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0 ? valor : undefined;
}

/** Desce pelas chaves; qualquer degrau que não seja objeto dá `undefined`. */
export function caminho(valor: unknown, chaves: readonly string[]): unknown {
  let atual = valor;
  for (const chave of chaves) {
    if (typeof atual !== "object" || atual === null) return undefined;
    atual = (atual as Record<string, unknown>)[chave];
  }
  return atual;
}
