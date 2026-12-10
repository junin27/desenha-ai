const TAMANHO_MINIMO_DA_PALAVRA = 3;
const LETRAS_SOLTAS_MINIMAS = 3;
/** Pedaço de até duas letras conta para a junção de soletração (D24 do 14º ciclo): "va", "c", "a", "ca". */
const TAMANHO_MAXIMO_DO_PEDACO = 2;
const PREPOSICOES_IGNORADAS = new Set(["de", "da", "do"]);
// Plurais irregulares do português que não começam pela raiz do singular (aviões, sóis).
const TERMINACOES: readonly (readonly [string, string])[] = [
  ["oes", "ao"],
  ["aes", "ao"],
  ["aos", "ao"],
  ["ois", "ol"],
];

/**
 * Minúsculas, sem acento (marcas Mn, como `unicodedata` no Python), palavras [a-z0-9]+, qu→c, gu→g e
 * terminações. Espelha `desenha_ml.vazamento.forma_comparavel`.
 *
 * @example
 * formaComparavel("Vaquinha e aviões"); // ["vacinha", "e", "aviao"]
 */
export function formaComparavel(texto: string): string[] {
  return palavrasDo(texto).map(formaDaPalavra);
}

/** Conservadora: falso positivo só troca a charada; falso negativo entrega a resposta. */
export function vaza(palavraSecreta: string, texto: string): boolean {
  // a soletração ("v a c a") também conta: as letras soltas juntadas entram como mais palavras do texto
  const palavrasDoTexto = [...formaComparavel(texto), ...juntadasDeLetrasSoltas(texto)];
  const juntadas = juntadasDePedacosCurtos(texto);
  return palavrasRelevantes(palavraSecreta).some(
    (secreta) =>
      palavrasDoTexto.some((palavra) => palavra === secreta || palavra.startsWith(raiz(secreta))) ||
      juntadas.some((juntada) => juntada.includes(secreta)),
  );
}

function palavrasRelevantes(palavraSecreta: string): string[] {
  return formaComparavel(palavraSecreta).filter(
    (p) => p.length >= TAMANHO_MINIMO_DA_PALAVRA && !PREPOSICOES_IGNORADAS.has(p),
  );
}

function palavrasDo(texto: string): string[] {
  const semAcento = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "");
  return semAcento.match(/[a-z0-9]+/g) ?? [];
}

function formaDaPalavra(palavra: string): string {
  return trocarTerminacao(palavra.replaceAll("qu", "c").replaceAll("gu", "g"));
}

/**
 * Corridas de letras soltas com pelo menos três ("v a c a", "c.a.v.a.l.o") viram uma palavra só. Duas letras
 * soltas não contam: "a" e "e" de frase são comuns demais para serem soletração.
 */
function juntadasDeLetrasSoltas(texto: string): string[] {
  const juntadas: string[] = [];
  let corrida: string[] = [];
  for (const palavra of [...palavrasDo(texto), ""]) {
    if (palavra.length === 1 && /[a-z]/.test(palavra)) {
      corrida.push(palavra);
      continue;
    }
    if (corrida.length >= LETRAS_SOLTAS_MINIMAS) juntadas.push(corrida.join(""));
    corrida = [];
  }
  return juntadas.map(formaDaPalavra);
}

/**
 * Corridas de palavras de até duas letras seguidas ("v", "a", "ca", "e") viram uma palavra só, sem espaço: a
 * soletração em pedaços ("va c a", "a v a c a") fica inteira. Palavra longa separa as corridas; ninguém escreve
 * frase com a soletração sem pedaço de duas letras, então o custo é só a junção extra (14º ciclo, 2d632162, D24).
 */
function juntadasDePedacosCurtos(texto: string): string[] {
  const juntadas: string[] = [];
  let corrida: string[] = [];
  const fechar = (): void => {
    if (corrida.length > 0) juntadas.push(corrida.join(""));
    corrida = [];
  };
  for (const palavra of letrasDo(texto)) {
    if (palavra.length <= TAMANHO_MAXIMO_DO_PEDACO) corrida.push(palavra);
    else fechar();
  }
  fechar();
  return juntadas.map(formaDaPalavra);
}

/** Pedaços só de letras: qualquer não-letra separa, como `_`, `/` e `.` (sem acento, minúsculas). */
function letrasDo(texto: string): string[] {
  const semAcento = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "");
  return semAcento.match(/[a-z]+/g) ?? [];
}

function raiz(palavra: string): string {
  return palavra.slice(0, Math.max(TAMANHO_MINIMO_DA_PALAVRA, palavra.length - 1));
}

function trocarTerminacao(palavra: string): string {
  const regra = TERMINACOES.find(([terminacao]) => palavra.endsWith(terminacao));
  return regra === undefined ? palavra : palavra.slice(0, -regra[0].length) + regra[1];
}
