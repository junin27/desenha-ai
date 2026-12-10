/**
 * Raízes do .dic do VERO e a lista regional do jogo. Espelha `ler_raizes` e `ler_regionais` do Python.
 */
import { normalizar } from "./normalizar";

/** Palavra sem acento → bandeiras de afixo que ela aceita. */
export type Raizes = ReadonlyMap<string, ReadonlySet<string>>;

const COMENTARIO = "#";
const PRIMEIRA_LINHA = 0;

/** Lê o .dic: uma palavra por linha, bandeiras depois de "/". Colisões sem acento juntam as bandeiras. */
export function lerRaizes(textoDic: string): Raizes {
  const raizes = new Map<string, Set<string>>();
  textoDic.split(/\r?\n/).forEach((linha, indice) => {
    const campos = linha.split(/\s+/).filter((campo) => campo !== "");
    const primeiro = campos[0];
    if (primeiro === undefined || (indice === PRIMEIRA_LINHA && /^\d+$/.test(primeiro))) return;
    const barra = primeiro.indexOf("/");
    const palavra = barra === -1 ? primeiro : primeiro.slice(0, barra);
    const bandeiras = barra === -1 ? "" : primeiro.slice(barra + 1);
    const chave = normalizar(palavra);
    const existentes = raizes.get(chave) ?? new Set<string>();
    for (const bandeira of bandeiras) existentes.add(bandeira);
    raizes.set(chave, existentes);
  });
  return raizes;
}

/** Lista regional do jogo: uma palavra por linha; "#" começa comentário. A consulta ignora acento e maiúsculas. */
export function lerRegionais(texto: string): ReadonlySet<string> {
  const palavras = texto.split(/\r?\n/).map((linha) => (linha.split(COMENTARIO, 1)[0] ?? "").trim());
  return new Set(palavras.filter((palavra) => palavra !== "").map(normalizar));
}
