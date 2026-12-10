/**
 * Raízes do .dic do VERO e a lista regional do jogo. Espelha `ler_raizes` e `ler_regionais` do Python.
 */
import { normalizar } from "./normalizar";

/**
 * Palavra sem acento → bandeiras de afixo que ela aceita, como uma string de caracteres (cada bandeira do VERO é um
 * caractere). String em vez de Set: são 307 mil palavras, e um Set por palavra custa o tempo do carregamento.
 */
export type Raizes = ReadonlyMap<string, string>;

const COMENTARIO = "#";
const PRIMEIRA_LINHA = 0;
const SO_DIGITOS = /^\d+$/;
const SEPARADOR_DE_CAMPOS = /\s+/;

/** Lê o .dic: uma palavra por linha, bandeiras depois de "/". Colisões sem acento juntam as bandeiras. */
export function lerRaizes(textoDic: string): Raizes {
  const raizes = new Map<string, string>();
  const linhas = textoDic.split("\n");
  for (let indice = 0; indice < linhas.length; indice++) {
    const primeiro = (linhas[indice] ?? "").trim().split(SEPARADOR_DE_CAMPOS, 1)[0] ?? "";
    if (primeiro === "" || (indice === PRIMEIRA_LINHA && SO_DIGITOS.test(primeiro))) continue;
    const barra = primeiro.indexOf("/");
    const palavra = barra === -1 ? primeiro : primeiro.slice(0, barra);
    const bandeiras = barra === -1 ? "" : primeiro.slice(barra + 1);
    const chave = normalizar(palavra);
    raizes.set(chave, (raizes.get(chave) ?? "") + bandeiras);
  }
  return raizes;
}

/** Lista regional do jogo: uma palavra por linha; "#" começa comentário. A consulta ignora acento e maiúsculas. */
export function lerRegionais(texto: string): ReadonlySet<string> {
  const palavras = texto.split(/\r?\n/).map((linha) => (linha.split(COMENTARIO, 1)[0] ?? "").trim());
  return new Set(palavras.filter((palavra) => palavra !== "").map(normalizar));
}
