/**
 * Minúscula e sem acento: a chave com que as raízes e as regras são comparadas. Espelha `normalizar` do Python
 * (desenha_ml.dicionario): as marcas combinantes saem depois da decomposição NFD.
 *
 * O caminho sem acento não passa pela troca de marcas: é a maior parte das 307 mil palavras do VERO e poupa o
 * tempo de carregamento (meta: menos de 2 s, D28).
 *
 * @example
 * normalizar("Cabeça"); // "cabeca"
 */
const SO_ASCII_IMPRIMIVEL = /^[ -~]*$/;

export function normalizar(texto: string): string {
  const minusculo = texto.toLowerCase();
  if (SO_ASCII_IMPRIMIVEL.test(minusculo)) return minusculo;
  return minusculo.normalize("NFD").replace(/\p{Mn}/gu, "");
}
