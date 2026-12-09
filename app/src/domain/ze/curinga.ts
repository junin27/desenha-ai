import { letraDoDigito } from "./leituras-do-bloqueio";
import { CARACTERE_CURINGA } from "./casa-com-curinga";

/*
 * Leitura com curinga da lista de bloqueio (13º ciclo do Mantis, D19). Um grupo de até seis símbolos, emoji ou
 * pontuação entre letras, e uma letra de outro alfabeto entre letras latinas, ocupam o lugar de uma letra qualquer:
 * "p()rra", "p 💩 rra", "b o s Ꭲ a" (95957555, e1433eb3, 23472ae7). A leitura antiga (símbolo vira vogal ou some)
 * continua ao lado desta; a lista confere as duas.
 */

// "●": marca, como símbolo, a letra de outro alfabeto e o "?" digitado; o grupo de símbolos vira curinga, e o
// símbolo que sobra vira espaço (não é letra). Assim o "?" digitado nunca se confunde com o curinga.
const SIMBOLO_DE_SUBSTITUICAO = String.fromCodePoint(0x25cf);
// "até seis símbolos" (D19): um grupo maior que isso é frase, não uma letra desenhada.
const MAXIMO_DE_SIMBOLOS_DO_GRUPO = 6;
// Separadores (não letras) que podem ficar entre a letra de outro alfabeto e a latina da mesma palavra.
const MAXIMO_DE_SEPARADORES = 6;
const LATINA = /\p{Script=Latin}/u;
const LETRA = /\p{L}/u;
const SIMBOLO = String.raw`[^\p{L}\p{N}\p{M}\s]\p{M}*`;
// Grupo entre letras, com ou sem espaços ao redor ("p ( ) rra", "po💩💩rra"). Com espaço, vira uma palavra à parte.
const GRUPO_ENTRE_LETRAS = new RegExp(String.raw`(?<=\p{L})\s*(?:${SIMBOLO}\s*){1,${MAXIMO_DE_SIMBOLOS_DO_GRUPO}}(?=\p{L})`, "gu");
// Grupo no começo de uma palavra, colado na letra ("<aralho"). No fim não: "Boston?" lido como "bostona" bloquearia
// a pontuação de fim de frase; o "c*" de fim de palavra já é lido pela leitura antiga.
const GRUPO_NO_INICIO = new RegExp(String.raw`(?<=^|\s)(?:${SIMBOLO}){1,${MAXIMO_DE_SIMBOLOS_DO_GRUPO}}(?=\p{L})`, "gu");

function ehLetraEstrangeira(letra: string): boolean {
  return LETRA.test(letra) && !LATINA.test(letra);
}

/** Uma letra latina aparece antes (passo -1) ou depois (passo 1) sem mais que o máximo de separadores. */
function latinaAVista(letras: readonly string[], inicio: number, passo: 1 | -1): boolean {
  let separadores = 0;
  for (let posicao = inicio + passo; posicao >= 0 && posicao < letras.length; posicao += passo) {
    const letra = letras[posicao] ?? "";
    if (LATINA.test(letra)) return true;
    if (!LETRA.test(letra)) separadores += 1;
    if (separadores > MAXIMO_DE_SEPARADORES) return false;
  }
  return false;
}

/** Letra de outro alfabeto entre letras latinas vira símbolo ("b o s Ꭲ a" → "b o s ● a"; D19, e1433eb3). */
export function letrasDeOutroAlfabetoViramSimbolo(texto: string): string {
  const letras = Array.from(texto);
  return letras
    .map((letra, posicao) =>
      ehLetraEstrangeira(letra) && latinaAVista(letras, posicao, -1) && latinaAVista(letras, posicao, 1)
        ? SIMBOLO_DE_SUBSTITUICAO
        : letra,
    )
    .join("");
}

/**
 * O texto da lista com curinga: cada grupo de símbolos entre letras vira "0" (com espaço em volta, uma palavra à
 * parte). Os dígitos viram letras antes, então "0" só aparece como curinga.
 */
export function leituraComCuringa(trocado: string): string {
  const semCuringaDigitado = trocado.replaceAll(CARACTERE_CURINGA, SIMBOLO_DE_SUBSTITUICAO);
  const comDigitos = Array.from(letrasDeOutroAlfabetoViramSimbolo(semCuringaDigitado), letraDoDigito).join("");
  return comDigitos
    .replace(GRUPO_ENTRE_LETRAS, (grupo) => (/\s/.test(grupo) ? ` ${CARACTERE_CURINGA} ` : CARACTERE_CURINGA))
    .replace(GRUPO_NO_INICIO, CARACTERE_CURINGA)
    .replaceAll(SIMBOLO_DE_SUBSTITUICAO, " ");
}

/** Palavras minúsculas, sem acento, com qu→c e gu→g; o curinga conta como letra da palavra. */
export function palavrasComCuringa(texto: string): string[] {
  const semAcento = texto.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "");
  const palavras = semAcento.match(new RegExp(`[a-z0-9${CARACTERE_CURINGA}]+`, "g")) ?? [];
  return palavras.map((palavra) => palavra.replaceAll("qu", "c").replaceAll("gu", "g"));
}
