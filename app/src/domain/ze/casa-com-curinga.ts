/*
 * Comparação de palavra com curinga (13º ciclo do Mantis, D19). O curinga "0" da leitura de símbolos e de letras de
 * outro alfabeto casa com qualquer letra da lista ("p()rra" lido como "p0rra" casa com "porra"). Os termos da lista
 * nunca têm "0", então sem curinga a comparação é a igualdade de sempre.
 */
// "?" e não um dígito: a forma comparável da leitura antiga apaga "?", então o curinga nunca vaza para ela, e um
// dígito digitado pela pessoa ("10 anos") não pareceria curinga.
export const CARACTERE_CURINGA = "?";
// Curinga em termo curto fura palavra inocente ("c?e" casaria com "cu"): só termo com pelo menos isto de tamanho.
const TAMANHO_MINIMO_DO_TERMO_COM_CURINGA = 4;

// Um símbolo ou letra de outro alfabeto vale uma letra por casamento. Dois curingas no mesmo trecho deixariam
// "p - o - r - t - o" casar com "porr" (o espaço e o hífen virariam letras), e o soletrado de Porto passa.
const MAXIMO_DE_CURINGAS_POR_CASAMENTO = 1;

/** Mesmo tamanho e cada letra igual, ou o curinga da palavra (no máximo um por casamento). */
export function casaComCuringa(palavra: string, termo: string): boolean {
  const curingas = [...palavra].filter((letra) => letra === CARACTERE_CURINGA).length;
  return (
    palavra.length === termo.length &&
    curingas <= MAXIMO_DE_CURINGAS_POR_CASAMENTO &&
    [...palavra].every((letra, posicao) => letra === termo[posicao] || letra === CARACTERE_CURINGA)
  );
}

/** A palavra começa pela raiz, com curinga contando como letra. */
export function comecaComCuringa(palavra: string, raiz: string): boolean {
  return palavra.length >= raiz.length && casaComCuringa(palavra.slice(0, raiz.length), raiz);
}

/** O termo aparece dentro do texto colado ("o" + "porra" + "s"), com curinga contando como letra. */
export function contemComCuringa(texto: string, termo: string): boolean {
  if (!texto.includes(CARACTERE_CURINGA)) return texto.includes(termo);
  if (termo.length < TAMANHO_MINIMO_DO_TERMO_COM_CURINGA) return false;
  for (let inicio = 0; inicio + termo.length <= texto.length; inicio += 1) {
    if (casaComCuringa(texto.slice(inicio, inicio + termo.length), termo)) return true;
  }
  return false;
}

/** A palavra está no conjunto, com curinga contando como letra. */
export function pertenceComCuringa(palavra: string, conjunto: ReadonlySet<string>): boolean {
  if (conjunto.has(palavra)) return true;
  return palavra.includes(CARACTERE_CURINGA) && [...conjunto].some((termo) => casaComCuringa(palavra, termo));
}
