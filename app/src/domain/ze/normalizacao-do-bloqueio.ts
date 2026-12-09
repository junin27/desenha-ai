import { letraDoDesenho } from "./letras-de-desenho";

/*
 * Normalização do texto da lista de bloqueio: tira invisíveis, troca homóglifos e dígitos de outros alfabetos por
 * letras latinas e lê letras desenhadas como letras. Fica fora de `bloqueio.ts` para os arquivos ficarem abaixo de
 * 300 linhas (D4, D6, D8, D13 e D19 da change correcoes-da-passada-2-do-mantis).
 */

const INVISIVEIS = /\p{Cf}/gu;

// Letras cirílicas e gregas iguais às latinas, por código (fonte sem caractere ambíguo): D4 da change
// correcoes-da-passada-2-do-mantis. Minúsculas e maiúsculas.
const LETRA_LATINA_DO_CODIGO: ReadonlyMap<number, string> = new Map([
  [0x0430, "a"],
  [0x0410, "a"],
  [0x0435, "e"],
  [0x0415, "e"],
  [0x043e, "o"],
  [0x041e, "o"],
  [0x0440, "p"],
  [0x0420, "p"],
  [0x0441, "c"],
  [0x0421, "c"],
  [0x0443, "y"],
  [0x0445, "x"],
  [0x0456, "i"],
  [0x0406, "i"],
  [0x0455, "s"],
  [0x03bf, "o"],
  [0x039f, "o"],
  [0x03b1, "a"],
  [0x0391, "a"],
  [0x03c1, "p"],
  [0x03a1, "p"],
  [0x03b5, "e"],
  [0x0395, "e"],
  [0x03b9, "i"],
  // latinas e armênia parecidas, fora do NFKC: ı, ɑ, ᴘ, օ (4º ciclo do Mantis, D6)
  [0x0131, "i"],
  [0x0251, "a"],
  [0x1d18, "p"],
  [0x0585, "o"],
]);
// Preenchedores de largura zero que não são Cf (Hangul e Braille em branco) cortariam a palavra (D6).
export const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
  String.fromCodePoint(numero),
);
// Letras latinas de outras línguas lidas como as do português, antes da regra da letra exótica (9º ciclo, D13):
// "Søren" passa e "pørra" vira "porra".
const LEITURA_DA_LETRA_ESTRANGEIRA: Readonly<Record<string, string>> = {
  ø: "o",
  Ø: "O",
  ß: "ss",
  æ: "ae",
  Æ: "AE",
  œ: "oe",
  Œ: "OE",
};
// Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
// letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
const ZEROS_DOS_DIGITOS_DECIMAIS = [
  0x0660, 0x06f0, 0x07c0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0e50,
  0x0ed0, 0x0f20, 0x1040,
];
const DIGITOS_POR_BLOCO = 10;

/** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
function digitoEmAscii(letra: string): string {
  const numero = letra.codePointAt(0) ?? 0;
  const zero = ZEROS_DOS_DIGITOS_DECIMAIS.find(
    (inicio) => numero >= inicio && numero < inicio + DIGITOS_POR_BLOCO,
  );
  return zero === undefined ? letra : String(numero - zero);
}

/** NFKC (letras largas e matemáticas) sem Cf e sem preenchedores: o que sobra é o que a lista lê. */
export function semInvisiveisNFKC(texto: string): string {
  return Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
    .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
    .join("");
}

/**
 * Troca cada homóglifo, dígito de outro alfabeto e letra desenhada pela letra latina que mostra. O que não tem
 * troca (símbolo, letra de outro alfabeto) fica como está: quem decide o que fazer com ele é a leitura da lista.
 */
export function trocaDeLetras(texto: string): string {
  return Array.from(
    texto,
    (letra) =>
      LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
      letraDoDesenho(letra) ??
      digitoEmAscii(letra),
  ).join("");
}
