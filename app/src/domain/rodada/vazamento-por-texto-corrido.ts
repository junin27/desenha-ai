/**
 * Forma de texto corrido e hífen inteiro do vazamento (spec vazamento-da-palavra-secreta, D30, rodada 8 do 14º ciclo,
 * 2d632162). Espelha `desenha_ml.vazamento_por_texto_corrido`: pontuação só onde o texto corrido a escreve, e palavra
 * com hífen que existe inteira no dicionário (ou é verbo com pronome oblíquo). As duas regras valem com e sem a
 * consulta do dicionário; sem ela, cada parte do hífen precisa de duas letras ou mais.
 */
import type { ConsultaDoDicionario } from "../dicionario/consulta";
import { normalizar } from "../dicionario/normalizar";

const TAMANHO_MINIMO_DA_PARTE_DO_HIFEN = 2;
// Pronomes oblíquos que se prendem ao verbo com hífen ("dá-lo", "vê-se"); o dicionário não lista essas formas.
const PRONOMES_OBLIQUOS: ReadonlySet<string> = new Set([
  "o",
  "a",
  "os",
  "as",
  "lo",
  "la",
  "los",
  "las",
  "no",
  "na",
  "nos",
  "nas",
  "me",
  "te",
  "se",
  "lhe",
  "lhes",
  "vos",
]);
const PALAVRA_COM_HIFEN = /\p{L}+(?:-\p{L}+)+/gu;
const HIFEN = "-";
const BARRA = "/";
// A barra só vale como "e/ou" inteiro; "e" e "ou" são a palavra que a barra separa (D27).
const E_OU = "e/ou";
// Caracteres montados por code point, para o arquivo não levar o caractere cru (como no alfabeto do D27).
const TRAVESSAO_EM = String.fromCodePoint(0x2014);
const TRAVESSAO_EN = String.fromCodePoint(0x2013);
const TRACOS_LONGOS: ReadonlySet<string> = new Set([TRAVESSAO_EM, TRAVESSAO_EN]);
const TRACOS_DO_VERSO: ReadonlySet<string> = new Set([HIFEN, TRAVESSAO_EM, TRAVESSAO_EN]);
// Aberturas: aspas (reta, curvas e francesas), parêntese e colchete.
const ABERTURAS: ReadonlySet<string> = new Set([
  "(",
  '"',
  "[",
  String.fromCodePoint(0x201c),
  String.fromCodePoint(0x2018),
  String.fromCodePoint(0x00ab),
]);
// Fechamentos de fim de frase: pontuação, parêntese, aspas fechadas e reticências (U+2026).
const FECHAMENTOS: ReadonlySet<string> = new Set([
  ".",
  ",",
  "!",
  "?",
  ";",
  ":",
  ")",
  '"',
  "]",
  String.fromCodePoint(0x2026),
  String.fromCodePoint(0x201d),
  String.fromCodePoint(0x00bb),
]);
// Apóstrofo reto e fecha aspas simples: entram entre letras ("d'água") ou depois de letra.
const APOSTROFOS: ReadonlySet<string> = new Set(["'", String.fromCodePoint(0x2019)]);

type Caractere = string | undefined;

/**
 * Verdadeiro quando cada pontuação da charada está na posição que o texto corrido usa (D30). Pontuação solta entre
 * espaços só pode ser traço ou barra de verso.
 */
export function formaDeTextoCorrido(texto: string): boolean {
  const normal = texto.normalize("NFC");
  const caracteres = Array.from(normal);
  return tokensAceitos(normal) && caracteres.every((_, indice) => caractereAceito(caracteres, indice));
}

/** Verdadeiro quando uma palavra com hífen da charada não é aceita (D30). */
export function hifenVaza(texto: string, consulta: ConsultaDoDicionario | undefined): boolean {
  const palavras = Array.from(
    texto.normalize("NFC").matchAll(PALAVRA_COM_HIFEN),
    (encontrado) => encontrado[0],
  );
  return palavras.some((palavra) => !hifenAceito(palavra, consulta));
}

/** Pontuação fora do texto corrido ou palavra com hífen inválida: a charada vaza, com e sem a consulta (D30). */
export function vazaPorTextoCorrido(texto: string, consulta: ConsultaDoDicionario | undefined): boolean {
  return !formaDeTextoCorrido(texto) || hifenVaza(texto, consulta);
}

function tokensAceitos(texto: string): boolean {
  return texto.split(/\s+/).every((token) => tokenAceito(token));
}

function tokenAceito(token: string): boolean {
  const caracteres = Array.from(token);
  return (
    caracteres.some((caractere) => ehLetra(caractere)) ||
    caracteres.every((caractere) => TRACOS_DO_VERSO.has(caractere) || caractere === BARRA)
  );
}

function caractereAceito(caracteres: readonly string[], indice: number): boolean {
  const caractere = caracteres[indice];
  if (ehLetra(caractere) || (caractere !== undefined && /\s/.test(caractere))) return true;
  return pontuacaoAceita(caracteres, indice);
}

function pontuacaoAceita(caracteres: readonly string[], indice: number): boolean {
  const caractere = caracteres[indice];
  const anterior = vizinho(caracteres, indice - 1);
  const proximo = vizinho(caracteres, indice + 1);
  if (caractere === undefined) return false;
  if (caractere === HIFEN) return hifenNoLugar(anterior, proximo);
  if (TRACOS_LONGOS.has(caractere)) return travessaoAceito(anterior, proximo);
  if (caractere === BARRA) return (anterior === " " && proximo === " ") || ehEOu(caracteres, indice);
  if (APOSTROFOS.has(caractere)) return apostrofoAceito(anterior, proximo);
  if (ABERTURAS.has(caractere) && abre(anterior, proximo)) return true;
  return FECHAMENTOS.has(caractere) && fecha(anterior, proximo);
}

/** Hífen entre letras (a palavra é conferida depois) ou traço solto entre espaços. */
function hifenNoLugar(anterior: Caractere, proximo: Caractere): boolean {
  return (ehLetra(anterior) && ehLetra(proximo)) || (limiteDeEspaco(anterior) && limiteDeEspaco(proximo));
}

/** Travessão depois de início, espaço ou fechamento, ou antes de espaço e fim. */
function travessaoAceito(anterior: Caractere, proximo: Caractere): boolean {
  return (
    limiteDeEspaco(anterior) ||
    (anterior !== undefined && FECHAMENTOS.has(anterior)) ||
    limiteDeEspaco(proximo)
  );
}

/** Apóstrofo colado em letra antes (elisão "d'água", ou fecha aspas simples), ou abre antes de letra. */
function apostrofoAceito(anterior: Caractere, proximo: Caractere): boolean {
  return ehLetra(anterior) || (limiteDeEspaco(anterior) && ehLetra(proximo));
}

/** Abertura depois de espaço, início, outra abertura ou travessão, e antes de letra ou de outra abertura. */
function abre(anterior: Caractere, proximo: Caractere): boolean {
  const depoisDeEspaco =
    limiteDeEspaco(anterior) ||
    (anterior !== undefined && (ABERTURAS.has(anterior) || TRACOS_LONGOS.has(anterior)));
  return depoisDeEspaco && proximo !== undefined && (ehLetra(proximo) || ABERTURAS.has(proximo));
}

/** Fechamento colado em letra ou em outro fechamento, e seguido de espaço, fim ou outra pontuação. */
function fecha(anterior: Caractere, proximo: Caractere): boolean {
  const colado = ehLetra(anterior) || (anterior !== undefined && FECHAMENTOS.has(anterior));
  return (
    colado &&
    (limiteDeEspaco(proximo) ||
      (proximo !== undefined && (FECHAMENTOS.has(proximo) || TRACOS_LONGOS.has(proximo))))
  );
}

/** Barra de "e/ou": "e" e "ou" soltos, sem letra antes do "e" nem depois do "ou" (D27, D30). */
function ehEOu(caracteres: readonly string[], indice: number): boolean {
  const inicio = indice - 1;
  const fim = inicio + E_OU.length;
  if (inicio < 0) return false;
  const antesDoE = vizinho(caracteres, inicio - 1);
  const depoisDoOu = vizinho(caracteres, fim);
  return (
    caracteres.slice(inicio, fim).join("").toLowerCase() === E_OU &&
    !ehLetra(antesDoE) &&
    !ehLetra(depoisDoOu)
  );
}

function hifenAceito(palavra: string, consulta: ConsultaDoDicionario | undefined): boolean {
  const partes = normalizar(palavra).split(HIFEN);
  if (consulta === undefined) {
    return partes.every((parte) => parte.length >= TAMANHO_MINIMO_DA_PARTE_DO_HIFEN);
  }
  return existeInteira(palavra, consulta) || verboComPronome(partes, consulta);
}

function existeInteira(palavra: string, consulta: ConsultaDoDicionario): boolean {
  return consulta.raizesDa(normalizar(palavra)).size > 0;
}

function verboComPronome(partes: readonly string[], consulta: ConsultaDoDicionario): boolean {
  const pronome = partes[partes.length - 1];
  const verbo = partes.slice(0, -1);
  return (
    pronome !== undefined &&
    PRONOMES_OBLIQUOS.has(pronome) &&
    verbo.every(
      (parte) => parte.length >= TAMANHO_MINIMO_DA_PARTE_DO_HIFEN && consulta.raizesDa(parte).size > 0,
    )
  );
}

function vizinho(caracteres: readonly string[], indice: number): Caractere {
  return indice >= 0 && indice < caracteres.length ? caracteres[indice] : undefined;
}

function ehLetra(caractere: Caractere): boolean {
  return caractere !== undefined && /[\p{L}\p{N}]/u.test(caractere);
}

function limiteDeEspaco(caractere: Caractere): boolean {
  return caractere === undefined || /\s/.test(caractere);
}
