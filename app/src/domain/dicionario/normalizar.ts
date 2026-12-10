/**
 * Minúscula e sem acento: a chave com que as raízes e as regras são comparadas. Espelha `normalizar` do Python
 * (desenha_ml.dicionario): as marcas combinantes saem depois da decomposição NFD.
 *
 * @example
 * normalizar("Cabeça"); // "cabeca"
 */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "");
}
