/**
 * Normalização compartilhada da conferência de vazamento. Espelha `desenha_ml.vazamento_normalizacao`: a ordem é
 * fixa e igual nas duas linguagens (D5 do design). NFKC e minúsculas; as letras cirílicas e gregas de mesmo
 * desenho viram latinas; só então sai o acento. Trocar antes do NFD deixaria a letra parecida sem chance de casar.
 */

// Letras cirílicas e gregas de mesmo desenho que as latinas, por code point: o código não leva o caractere cru.
// Maiúsculas não precisam de linha própria, porque o minúsculo acontece antes da troca.
const TABELA_DE_LETRAS_PARECIDAS: readonly (readonly [number, string])[] = [
  [0x0430, "a"],
  [0x0441, "c"],
  [0x0435, "e"],
  [0x043e, "o"],
  [0x0440, "p"],
  [0x0445, "x"],
  [0x0443, "y"],
  [0x043a, "k"],
  [0x043c, "m"],
  [0x0442, "t"],
  [0x0432, "b"],
  [0x043d, "h"],
  [0x0456, "i"],
  [0x0458, "j"],
  [0x0455, "s"],
  [0x03b1, "a"],
  [0x03bf, "o"],
  [0x03c1, "p"],
  [0x03bd, "v"],
  [0x03ba, "k"],
  [0x03c4, "t"],
  [0x03b9, "i"],
  [0x03b5, "e"],
];
const LETRAS_PARECIDAS_COM_LATINAS: ReadonlyMap<string, string> = new Map(
  TABELA_DE_LETRAS_PARECIDAS.map(([codigo, latina]): [string, string] => [
    String.fromCodePoint(codigo),
    latina,
  ]),
);
// Plurais irregulares do português que não começam pela raiz do singular (aviões, sóis).
const TERMINACOES: readonly (readonly [string, string])[] = [
  ["oes", "ao"],
  ["aes", "ao"],
  ["aos", "ao"],
  ["ois", "ol"],
];

/** NFKC para a largura total virar letra comum, minúsculas e letras parecidas viradas latinas; ainda com acento. */
export function minusculasTrocadas(texto: string): string {
  const compativel = texto.normalize("NFKC").toLowerCase();
  return Array.from(compativel, (letra) => LETRAS_PARECIDAS_COM_LATINAS.get(letra) ?? letra).join("");
}

/** Tira as marcas de acento (categoria Mn), depois de decompor em NFD. */
export function tirarMarcas(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Mn}/gu, "");
}

export function semAcento(texto: string): string {
  return tirarMarcas(minusculasTrocadas(texto));
}

/** qu→c, gu→g e as terminações irregulares; a palavra já tem de estar sem acento. */
export function formaDaPalavra(palavra: string): string {
  return trocarTerminacao(palavra.replaceAll("qu", "c").replaceAll("gu", "g"));
}

/**
 * Juntadas de palavras seguidas (a partir de cada uma) de até `comprimento` letras; quem chama confere a igualdade.
 * Para ao passar do comprimento, porque palavras só crescem a juntada.
 */
export function juntadasDePalavrasSeguidas(palavras: readonly string[], comprimento: number): string[] {
  const juntadas: string[] = [];
  for (let inicio = 0; inicio < palavras.length; inicio++) {
    let juntada = "";
    for (const palavra of palavras.slice(inicio)) {
      juntada += palavra;
      if (juntada.length > comprimento) break;
      juntadas.push(juntada);
    }
  }
  return juntadas;
}

function trocarTerminacao(palavra: string): string {
  const regra = TERMINACOES.find(([terminacao]) => palavra.endsWith(terminacao));
  return regra === undefined ? palavra : palavra.slice(0, -regra[0].length) + regra[1];
}
