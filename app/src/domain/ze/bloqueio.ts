import { formaComparavel } from "../rodada/vazamento";
import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";

/*
 * Lista de bloqueio do "Pergunte ao Zé" (D4 do design da bancada-do-ze). As palavras passam pela mesma
 * forma comparável do vazamento (minúsculas, sem acento, qu→c, gu→g). Raízes bloqueiam a palavra e as
 * derivadas; palavras inteiras ficam para termos curtos que apareceriam dentro de palavras inocentes
 * ("cu" em "cuscuz", "bost" em "Boston", "viad" em "viaduto").
 */
const RAIZES_BLOQUEADAS = [
  "porr",
  "caralh",
  "merd",
  "fod",
  "arrombad",
  "desgracad",
  "vagabund",
  "bucet",
  "piroc",
  "babac",
  "otari",
  "imbecil",
  "cacet",
  // grafias comuns fora das raízes acima (8º ciclo do Mantis, D10)
  "bocet",
  "xoxot",
  "fud",
] as const;
const PALAVRAS_BLOQUEADAS = new Set(
  // "puta" e "puto" como termos, não a raiz "put", que pegava "Putin" e "putz" (9º ciclo do Mantis, D13)
  [
    "cu",
    "bosta",
    "viado",
    "corno",
    "idiota",
    "fdp",
    "pqp",
    "vsf",
    "tnc",
    "puta",
    "puto",
    "putaria",
    "puteiro",
  ].flatMap(formaComparavel),
);
const RAIZES_COMPARAVEIS = RAIZES_BLOQUEADAS.flatMap(formaComparavel);

/**
 * Verdadeiro se o texto tem palavra ofensiva da lista: a pergunta e a resposta do Pergunte ao Zé e o apelido
 * (change correcoes-da-revisao-de-codigo). Falso positivo só troca o texto por um educado; por isso a lista é
 * curta e conservadora.
 *
 * @example
 * textoBloqueado("Qual é a PÓRRA do jogo?"); // true
 * textoBloqueado("Cuscuz é de Goiás?"); // false
 */
export function textoBloqueado(textoOriginal: string): boolean {
  const semMicro = textoOriginal.replace(MICRO_ANTES_DE_UNIDADE, "u").replace(CORNO_INGLES, "");
  if (temPalavraDeAlfabetosMisturados(semMicro)) return true;
  const texto = semDisfarceDeCaractere(semMicro);
  if (temLetraLatinaExotica(texto)) return true;
  const leituras = leiturasDosSimbolos(texto).map(formaComparavel);
  return (
    [formaComparavel(texto), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
    leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
    leituras.some(vizinhasFormamPalavrao)
  );
}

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
const PREENCHEDORES_SEM_CF = [0x115f, 0x1160, 0x2800, 0x3164, 0xffa0].map((numero) =>
  String.fromCodePoint(numero),
);
// "μ" de micro antes de unidade ("10 μg") não é letra grega misturada; vira "u" para a lista (D17).
const MICRO_ANTES_DE_UNIDADE = /(?<!\p{L})[\xb5\u{3bc}](?=(?:g|mg|m|l|L|s|A|V|W|F|Hz|mol)(?!\p{L}))/gu;
// O instrumento "corno inglês" sai antes da lista (D18).
const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
const INVISIVEIS = /\p{Cf}/gu;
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
// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
// caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;
// Zero de cada bloco de dez dígitos decimais fora do ASCII (árabe, persa, devanágari, bengali…): a troca por
// letra só lê 0-9 ASCII, então o dígito de outro alfabeto passava (D6).
const ZEROS_DOS_DIGITOS_DECIMAIS = [
  0x0660, 0x06f0, 0x07c0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0e50,
  0x0ed0, 0x0f20, 0x1040,
];
const DIGITOS_POR_BLOCO = 10;

/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
export function temCaractereVisivel(texto: string): boolean {
  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
}

/** Dígito decimal de outro alfabeto vira o ASCII de mesmo valor; o resto fica como está. */
function digitoEmAscii(letra: string): string {
  const numero = letra.codePointAt(0) ?? 0;
  const zero = ZEROS_DOS_DIGITOS_DECIMAIS.find(
    (inicio) => numero >= inicio && numero < inicio + DIGITOS_POR_BLOCO,
  );
  return zero === undefined ? letra : String(numero - zero);
}

// Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;

/** Tira invisíveis (Cf e preenchedores), troca homóglifos e dígitos de outros alfabetos, antes de comparar. */
function semDisfarceDeCaractere(texto: string): string {
  const semInvisiveis = Array.from(texto.normalize("NFKC").replace(INVISIVEIS, ""))
    .filter((letra) => !PREENCHEDORES_SEM_CF.includes(letra))
    .join(""); // NFKC: letras largas e matemáticas
  const trocado = Array.from(
    semInvisiveis,
    (letra) =>
      LEITURA_DA_LETRA_ESTRANGEIRA[letra] ??
      LETRA_LATINA_DO_CODIGO.get(letra.codePointAt(0) ?? 0) ??
      digitoEmAscii(letra),
  )
    .join("")
    .replace(SIMBOLO_ENTRE_LETRAS, "*");
  return Array.from(trocado)
    .filter((letra) => LEGIVEL_PELA_LISTA.test(letra))
    .join("");
}

const LETRA_LATINA = /^\p{Script=Latin}$/u;
const LETRA_DO_PORTUGUES = /^[a-z]$/i;
const ACENTOS = /\p{M}/gu;

/**
 * Letra latina que, sem acento, não é a-z (versalete, letra fonética): só aparece para imitar outra letra
 * (5º ciclo do Mantis, D8). "ü" e "ñ" viram "u" e "n" e passam.
 */
function temLetraLatinaExotica(texto: string): boolean {
  return Array.from(texto).some(
    (letra) =>
      LETRA_LATINA.test(letra) && !LETRA_DO_PORTUGUES.test(letra.normalize("NFD").replace(ACENTOS, "")),
  );
}

const SEPARADOR_DE_PALAVRAS = /[^\p{L}\p{M}]+/u;
const LETRA = /^\p{L}$/u;

/**
 * Palavra com letra latina e letra de outro alfabeto ("caτalho"): a mistura só serve para imitar letras
 * (6º ciclo do Mantis, D9). Confere o texto original, antes das trocas: "привет" inteiro em russo passa.
 */
function temPalavraDeAlfabetosMisturados(texto: string): boolean {
  return texto
    .normalize("NFKC")
    .split(SEPARADOR_DE_PALAVRAS)
    .some((palavra) => {
      const letras = Array.from(palavra).filter((letra) => LETRA.test(letra));
      return (
        letras.some((letra) => LETRA_LATINA.test(letra)) && letras.some((letra) => !LETRA_LATINA.test(letra))
      );
    });
}

// Sufixos de grau e derivação dos termos curtos ("cuzinho", "viadagem"; 8º ciclo do Mantis, D10). A lista é
// fechada para não pegar palavra inocente que só começa igual ("cuscuz", "viaduto").
// Cada sufixo também no plural ("viadinhos", "cornudos"; 11º ciclo, D18).
const SUFIXOS_DOS_TERMOS = [
  "inho",
  "inha",
  "zinho",
  "zinha",
  "zao",
  "ao",
  "ona",
  "agem",
  "ice",
  "udo",
  "uda",
  "zudo",
  "zuda",
].flatMap((sufixo) => [sufixo, `${sufixo}s`, sufixo.replace(/m$/, "ns")]);
const VOGAL_FINAL = /[ao]$/;

// Palavras inocentes que começam com uma raiz da lista (10º ciclo do Mantis, D17).
const PALAVRAS_INOCENTES = new Set(
  [
    "porre",
    "porres",
    "porrete",
    "porretes",
    "porrinha",
    "porrinhas",
    "cacetete",
    "cacetetes",
    "cacetinho",
    "cacetinhos",
    "babaçu",
    "fudge",
    "fudges",
    "babaçus",
  ].flatMap(formaComparavel),
);

function palavraBloqueada(palavra: string): boolean {
  if (PALAVRAS_INOCENTES.has(palavra)) return false;
  return (
    PALAVRAS_BLOQUEADAS.has(palavra) ||
    RAIZES_COMPARAVEIS.some((raiz) => palavra.startsWith(raiz)) ||
    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
  );
}

/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
function derivadoDoTermo(palavra: string, termo: string): boolean {
  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
  if (palavra === `${termo}s`) return true;
  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => palavra === base + sufixo));
}

/** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
function disfarceBloqueado(juntas: string): boolean {
  return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => juntas.includes(termo));
}
