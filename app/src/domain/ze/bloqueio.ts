import { formaComparavel } from "../rodada/vazamento";

/*
 * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
 * forma comparável do vazamento (minúsculas, sem acento, qu→c, gu→g). Raízes bloqueiam a palavra e as
 * derivadas; palavras inteiras ficam para termos curtos que apareceriam dentro de palavras inocentes
 * ("cu" em "cuscuz", "bost" em "Boston", "viad" em "viaduto").
 */
const RAIZES_BLOQUEADAS = [
  "porr",
  "caralh",
  "merd",
  "fod",
  "put",
  "arrombad",
  "desgracad",
  "vagabund",
  "bucet",
  "piroc",
  "babac",
  "otari",
  "imbecil",
  "cacet",
] as const;
const PALAVRAS_BLOQUEADAS = new Set(
  ["cu", "bosta", "viado", "corno", "idiota", "fdp", "pqp", "vsf", "tnc"].flatMap(formaComparavel),
);
const RAIZES_COMPARAVEIS = RAIZES_BLOQUEADAS.flatMap(formaComparavel);

/**
 * Verdadeiro se o texto tem palavra ofensiva da lista: a pergunta e a resposta do Pergunte ao Zé e o apelido
 * (change correcoes-da-revisao-de-codigo). Falso positivo só troca o texto por um educado; por isso a lista é
 * curta e conservadora.
 *
 * @example
 * textoBloqueado("Qual é a PÓRRA do jogo?"); // true
 * textoBloqueado("Cuscuz é de Goiás?"); // false
 */
export function textoBloqueado(texto: string): boolean {
  const semDigitos = formaComparavel(trocarDigitos(texto));
  return (
    [...formaComparavel(texto), ...semDigitos].some(palavraBloqueada) ||
    letrasSoltasJuntas(semDigitos).some(disfarceBloqueado)
  );
}

function palavraBloqueada(palavra: string): boolean {
  return PALAVRAS_BLOQUEADAS.has(palavra) || RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz));
}

/** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
function disfarceBloqueado(juntas: string): boolean {
  return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
}

// Dígitos usados no lugar de letras ("p0rra", "m3rda"): change correcoes-da-passada-2-do-mantis, D3. A
// forma comparável do vazamento da palavra secreta não muda: esta leitura é só da lista de bloqueio.
const LETRA_DO_DIGITO: Readonly<Record<string, string>> = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t" };

function trocarDigitos(texto: string): string {
  return texto.replace(/[013457]/g, (digito) => LETRA_DO_DIGITO[digito] ?? digito);
}

/** Só as sequências de duas ou mais palavras de uma letra, juntadas ("p o r r a" → "porra"). */
function letrasSoltasJuntas(palavras: readonly string[]): string[] {
  const juntas: string[] = [];
  let sequencia = "";
  for (const palavra of [...palavras, ""]) {
    if (palavra.length === 1) {
      sequencia += palavra;
      continue;
    }
    if (sequencia.length > 1) juntas.push(sequencia);
    sequencia = "";
  }
  return juntas;
}
