const TAMANHO_MINIMO_DA_PALAVRA = 3;
const LETRAS_SOLTAS_MINIMAS = 3;
/** Pedaço de até duas letras conta para a junção de soletração (D24 do 14º ciclo): "va", "c", "a", "ca". */
const TAMANHO_MAXIMO_DO_PEDACO = 2;
const PREPOSICOES_IGNORADAS = new Set(["de", "da", "do"]);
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

/**
 * NFKC antes de tudo, para a largura total ("ｖａｃａ") virar letra comum; depois as letras cirílicas e gregas
 * de mesmo desenho viram latinas (a tabela é lida depois do minúsculo, então as maiúsculas também entram) e só
 * então sai a acentuação. Ordem fixa: trocar antes do NFD deixaria a letra cirílica sem a chance de casar.
 */
function semAcentoEMinusculas(texto: string): string {
  const compativel = texto.normalize("NFKC").toLowerCase();
  return Array.from(compativel, (letra) => LETRAS_PARECIDAS_COM_LATINAS.get(letra) ?? letra)
    .join("")
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "");
}

function palavrasDo(texto: string): string[] {
  return semAcentoEMinusculas(texto).match(/[a-z0-9]+/g) ?? [];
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
  const pedacos = letrasDo(texto);
  const juntadas: string[] = [];
  let inicio = 0;
  while (inicio < pedacos.length) {
    if (!ehPedacoCurto(pedacos[inicio])) {
      inicio++;
      continue;
    }
    let fim = inicio;
    while (fim < pedacos.length && ehPedacoCurto(pedacos[fim])) fim++;
    // a palavra longa de cada lado entra na junção: "v aca" vira "vaca", e a palavra secreta pode começar nela
    const esquerda = pedacos[inicio - 1] ?? "";
    const direita = pedacos[fim] ?? "";
    juntadas.push(`${esquerda}${pedacos.slice(inicio, fim).join("")}${direita}`);
    inicio = fim;
  }
  return juntadas.map(formaDaPalavra);
}

function ehPedacoCurto(pedaco: string | undefined): boolean {
  return pedaco !== undefined && pedaco.length <= TAMANHO_MAXIMO_DO_PEDACO;
}

/** Pedaços só de letras: qualquer não-letra separa, como `_`, `/` e `.` (sem acento, minúsculas). */
function letrasDo(texto: string): string[] {
  return semAcentoEMinusculas(texto).match(/[a-z]+/g) ?? [];
}

function raiz(palavra: string): string {
  return palavra.slice(0, Math.max(TAMANHO_MINIMO_DA_PALAVRA, palavra.length - 1));
}

function trocarTerminacao(palavra: string): string {
  const regra = TERMINACOES.find(([terminacao]) => palavra.endsWith(terminacao));
  return regra === undefined ? palavra : palavra.slice(0, -regra[0].length) + regra[1];
}
