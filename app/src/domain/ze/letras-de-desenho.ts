/*
 * Letras desenhadas que o Windows mostra como letras (13º ciclo do Mantis, 5dee570f e e140d00c, D19): indicador
 * regional (a bandeira 🇨🇺 aparece como "CU", porque o Windows não tem glifo de bandeira), letra em quadrado
 * (U+1F130), em círculo negativo (U+1F150) e em quadrado negativo (U+1F170). Cada bloco tem 26 símbolos na ordem
 * do alfabeto, então a leitura é exata.
 */
const BLOCOS_DE_LETRA_DESENHADA = [0x1f1e6, 0x1f130, 0x1f150, 0x1f170];
const TAMANHO_DO_ALFABETO = 26;
const CODIGO_DA_LETRA_A = 0x61;
const PAR_DE_BANDEIRA = /[\u{1f1e6}-\u{1f1ff}]{2}/gu;
// Um par de indicadores é também um símbolo só: "p🇧🇷rra" lê "p*rra", com a vogal (D18). Esta é a outra leitura.
const SIMBOLO_DA_BANDEIRA = String.fromCodePoint(0x25cf);

/** A letra minúscula que o símbolo desenhado mostra, ou undefined se o caractere não é letra desenhada. */
export function letraDoDesenho(caractere: string): string | undefined {
  const numero = caractere.codePointAt(0) ?? 0;
  const bloco = BLOCOS_DE_LETRA_DESENHADA.find(
    (inicio) => numero >= inicio && numero < inicio + TAMANHO_DO_ALFABETO,
  );
  return bloco === undefined ? undefined : String.fromCharCode(CODIGO_DA_LETRA_A + numero - bloco);
}

/** Leitura em que cada par de bandeira é um símbolo, e não duas letras (5dee570f). */
export function paresDeBandeiraViramSimbolo(texto: string): string {
  return texto.replace(PAR_DE_BANDEIRA, SIMBOLO_DA_BANDEIRA);
}
