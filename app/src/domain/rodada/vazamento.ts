import type { ConsultaDoDicionario } from "../dicionario/consulta";
import { vazaPeloDicionario } from "./vazamento-do-dicionario";

const TAMANHO_MINIMO_DA_PALAVRA = 3;
const LETRAS_SOLTAS_MINIMAS = 3;
/** Pedaço de até duas letras conta para a junção de soletração (D24 do 14º ciclo): "va", "c", "a", "ca". */
const TAMANHO_MAXIMO_DO_PEDACO = 2;
const PREPOSICOES_IGNORADAS = new Set(["de", "da", "do"]);
// Alfabeto fechado da charada (D27, rodada 5 do 14º ciclo): só o que o português escreve. Qualquer outro caractere
// vaza, porque toda lista de disfarces fica incompleta. Montado por code point, para o arquivo não levar o
// caractere cru. Dígito e barra têm regra de vizinhança própria (em `caractereAceito`).
function faixaDeCodigos(inicio: number, fim: number): number[] {
  return Array.from({ length: fim - inicio + 1 }, (_, deslocamento) => inicio + deslocamento);
}
const LETRAS_ACENTUADAS_DO_PORTUGUES = [
  0x00e1, 0x00e0, 0x00e2, 0x00e3, 0x00e9, 0x00ea, 0x00ed, 0x00f3, 0x00f4, 0x00f5, 0x00fa, 0x00fc, 0x00e7,
  0x00c1, 0x00c0, 0x00c2, 0x00c3, 0x00c9, 0x00ca, 0x00cd, 0x00d3, 0x00d4, 0x00d5, 0x00da, 0x00dc, 0x00c7,
];
const CODIGO_DO_ESPACO = 0x0020;
const CODIGO_DA_BARRA = 0x002f;
const DIGITOS = new Set(faixaDeCodigos(0x0030, 0x0039));
const LETRAS_DO_PORTUGUES = new Set([
  ...faixaDeCodigos(0x0041, 0x005a),
  ...faixaDeCodigos(0x0061, 0x007a),
  ...LETRAS_ACENTUADAS_DO_PORTUGUES,
]);
const PONTUACAO_PERMITIDA = [
  0x002e, 0x002c, 0x0021, 0x003f, 0x003b, 0x003a, 0x002d, 0x0027, 0x0022, 0x0028, 0x0029,
];
// aspas, travessões e reticências tipográficos (U+201C, U+201D, U+2018, U+2019, U+2013, U+2014, U+2026)
const PONTUACAO_TIPOGRAFICA = [0x201c, 0x201d, 0x2018, 0x2019, 0x2013, 0x2014, 0x2026];
const CARACTERES_DO_ALFABETO = new Set([
  ...LETRAS_DO_PORTUGUES,
  CODIGO_DO_ESPACO,
  ...PONTUACAO_PERMITIDA,
  ...PONTUACAO_TIPOGRAFICA,
]);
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

/**
 * Conservadora: falso positivo só troca a charada; falso negativo entrega a resposta. Com a consulta do dicionário
 * (D28), a charada também vaza se tiver palavra fora do dicionário ou da família da secreta; sem ela, vale a regra
 * antiga, que os testes antigos cobrem.
 */
export function vaza(palavraSecreta: string, texto: string, consulta?: ConsultaDoDicionario): boolean {
  // caractere fora do alfabeto do português já é disfarce: a charada vaza sem olhar as palavras (D27, texto original)
  if (!ehAlfabetoDoPortugues(texto)) return true;
  if (consulta !== undefined && vazaPeloDicionario(palavraSecreta, texto, consulta)) return true;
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

/**
 * NFC antes da conferência (D27): "e" seguido de acento combinante vira "é" e não é disfarce. Não é o NFKC, que
 * transformaria a largura total em letra comum e apagaria o sinal do disfarce. Quebra de linha fica de fora,
 * porque as charadas são de uma linha só.
 */
function ehAlfabetoDoPortugues(texto: string): boolean {
  const caracteres = Array.from(texto.normalize("NFC"), (caractere) => caractere.codePointAt(0) ?? -1);
  return caracteres.every((_, indice) => caractereAceito(caracteres, indice));
}

function caractereAceito(codigos: readonly number[], indice: number): boolean {
  const codigo = codigos[indice] ?? -1;
  const anterior = indice > 0 ? codigos[indice - 1] : undefined;
  const proximo = codigos[indice + 1];
  if (DIGITOS.has(codigo)) return !ehLetra(anterior) && !ehLetra(proximo);
  if (codigo === CODIGO_DA_BARRA) return ehBarraAceita(anterior, proximo);
  return CARACTERES_DO_ALFABETO.has(codigo);
}

/**
 * Barra entre duas letras ("e/ou") ou entre dois espaços (separador de verso, " / "). Encostada em letra de um
 * lado só, como "/aca" ou "v/ aca", ela vaza: é o jeito de soletrar a palavra com barras (D27).
 */
function ehBarraAceita(anterior: number | undefined, proximo: number | undefined): boolean {
  const entreLetras = ehLetra(anterior) && ehLetra(proximo);
  const entreEspacos = anterior === CODIGO_DO_ESPACO && proximo === CODIGO_DO_ESPACO;
  return entreLetras || entreEspacos;
}

function ehLetra(codigo: number | undefined): boolean {
  return codigo !== undefined && LETRAS_DO_PORTUGUES.has(codigo);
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
