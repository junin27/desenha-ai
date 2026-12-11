/**
 * Regra do dicionário no vazamento (requisitos "Charada só com palavras do dicionário" e "Flexão da palavra
 * secreta vaza", D28). Espelha `desenha_ml.vazamento_do_dicionario`.
 *
 * Duas perguntas, nesta ordem: toda palavra da charada existe no dicionário (ou na lista regional, ou é elisão); e
 * nenhuma palavra tem raiz em comum com a palavra secreta. A raiz pega a flexão ("vacas" tem a raiz "vacar", que é
 * a de "vaca"), e a forma exata pega a palavra secreta sem acento.
 */
import type { ConsultaDoDicionario } from "../dicionario/consulta";
import { CLASSE_DO_APOSTROFO } from "../dicionario/apostrofo";
import { normalizar } from "../dicionario/normalizar";

export const PREPOSICOES_IGNORADAS: ReadonlySet<string> = new Set(["de", "da", "do"]);
// Palavra com hífen ou apóstrofo interno ("vaca-brava", "d'água") é uma só; hífen solto (" - ") separa.
const PALAVRA_DA_CHARADA = new RegExp(`[\\p{L}\\p{N}]+(?:[${CLASSE_DO_APOSTROFO}-][\\p{L}\\p{N}]+)*`, "gu");

/** Verdadeiro quando uma palavra da charada não existe ou tem raiz em comum com a secreta. */
export function vazaPeloDicionario(
  palavraSecreta: string,
  texto: string,
  consulta: ConsultaDoDicionario,
): boolean {
  const palavras = palavrasDaCharada(texto);
  if (palavras.some((palavra) => !consulta.existe(palavra))) return true;
  const conteudo = palavrasDeConteudo(palavraSecreta);
  const formasDaSecreta = new Set(conteudo.map(normalizar));
  const raizesDaSecreta = new Set(conteudo.flatMap((palavra) => [...consulta.raizesDa(palavra)]));
  return palavras.some(
    (palavra) =>
      formasDaSecreta.has(normalizar(palavra)) ||
      [...consulta.raizesDa(palavra)].some((raiz) => raizesDaSecreta.has(raiz)),
  );
}

/** Palavras como aparecem na charada, com acento e maiúscula: a consulta do dicionário cuida disso. */
export function palavrasDaCharada(texto: string): string[] {
  return Array.from(texto.matchAll(PALAVRA_DA_CHARADA), (encontrado) => encontrado[0]);
}

function palavrasDeConteudo(texto: string): string[] {
  return palavrasDaCharada(texto).filter((palavra) => !PREPOSICOES_IGNORADAS.has(normalizar(palavra)));
}
