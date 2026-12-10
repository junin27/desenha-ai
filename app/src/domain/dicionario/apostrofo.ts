/**
 * Apóstrofo da elisão ("d'água", "n\u2019água"): o reto e o tipográfico separam as duas palavras. Montado por
 * código de caractere, para o arquivo não levar o caractere cru (espelha `PADRAO_DO_APOSTROFO` do Python).
 */
const APOSTROFO_TIPOGRAFICO = 0x2019;

/** Conteúdo de uma classe de caracteres de regex: o apóstrofo reto e o tipográfico. */
export const CLASSE_DO_APOSTROFO = `'${String.fromCodePoint(APOSTROFO_TIPOGRAFICO)}`;
