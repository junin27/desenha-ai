const TAMANHO_MINIMO_DA_PALAVRA = 3;
const LETRAS_SOLTAS_MINIMAS = 3;
/** Pedaço de até duas letras conta para a junção de soletração (D24 do 14º ciclo): "va", "c", "a", "ca". */
const TAMANHO_MAXIMO_DO_PEDACO = 2;
const PREPOSICOES_IGNORADAS = new Set(["de", "da", "do"]);
// Faixas de code point do alfabeto latino aceito depois do NFKC (D26): a-z, A-Z e as letras com diacrítico do
// Latin-1 Supplement, Latin Extended-A e Latin Extended-B. × e ÷ ficam de fora da faixa do Latin-1 por não
// serem letras. Por code point, para o arquivo não levar o caractere cru.
const FAIXAS_DO_ALFABETO_LATINO: readonly (readonly [number, number])[] = [
  [0x0041, 0x005a],
  [0x0061, 0x007a],
  [0x00c0, 0x00d6],
  [0x00d8, 0x00f6],
  [0x00f8, 0x024f],
];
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
  // letra de outro alfabeto já é sinal de disfarce: a charada vaza sem depender da tabela de letras parecidas (D26)
  if (temLetraForaDoLatim(texto)) return true;
  const formas = formaComparavel(texto);
  // palavras seguidas que se juntam na secreta ("gir afa") vazam; a igualdade exata deixa "nova casa" de fora (D26)
  if (ehJuntadaDePalavrasSeguidas(formas, formaComparavel(palavraSecreta).join(""))) return true;
  // a soletração ("v a c a") também conta: as letras soltas juntadas entram como mais palavras do texto
  const palavrasDoTexto = [...formas, ...juntadasDeLetrasSoltas(texto)];
  const juntadas = juntadasDePedacosCurtos(texto);
  return palavrasRelevantes(palavraSecreta).some(
    (secreta) =>
      palavrasDoTexto.some((palavra) => palavra === secreta || palavra.startsWith(raiz(secreta))) ||
      juntadas.some((juntada) => juntada.includes(secreta)),
  );
}

/** Letra (categoria L) depois do NFKC que não é do alfabeto latino: a charada é vazada (D26). */
function temLetraForaDoLatim(texto: string): boolean {
  return Array.from(texto.normalize("NFKC")).some(
    (caractere) => /\p{L}/u.test(caractere) && !ehLetraLatina(caractere),
  );
}

function ehLetraLatina(caractere: string): boolean {
  const codigo = caractere.codePointAt(0) ?? 0;
  return FAIXAS_DO_ALFABETO_LATINO.some(([inicio, fim]) => codigo >= inicio && codigo <= fim);
}

/**
 * Duas ou mais palavras seguidas, já na forma comparável, cuja junção é igual à secreta. A igualdade é exata:
 * "contém" daria falso positivo para palavras que só encostam ("nova casa" não vira "vaca").
 */
function ehJuntadaDePalavrasSeguidas(formas: readonly string[], alvo: string): boolean {
  for (let inicio = 0; inicio < formas.length; inicio++) {
    let junta = formas[inicio] ?? "";
    for (const forma of formas.slice(inicio + 1)) {
      junta += forma;
      if (junta === alvo) return true;
      if (junta.length >= alvo.length) break;
    }
  }
  return false;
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
