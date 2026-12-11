/**
 * As cinco regras de disfarce do vazamento (spec vazamento-da-palavra-secreta, D29, rodada 7 do 14º ciclo,
 * 2d632162). Espelha `desenha_ml.vazamento_por_disfarce`: máscara ("va!a"), inversão ("los"), composto
 * ("girassol"), diminutivo ("luinha") e sinônimo ("luna"). Máscara, inversão, composto e diminutivo valem com e
 * sem o dicionário. O sinônimo usa a raiz do dicionário quando ele existe; sem o dicionário, vale a forma igual e
 * o diminutivo.
 */
import type { ConsultaDoDicionario } from "../dicionario/consulta";
import { sinonimosDe } from "./sinonimos-da-categoria";
import { PREPOSICOES_IGNORADAS, palavrasDaCharada } from "./vazamento-do-dicionario";
import {
  formaDaPalavra,
  juntadasDePalavrasSeguidas,
  minusculasTrocadas,
  semAcento,
  tirarMarcas,
} from "./vazamento-normalizacao";

const TAMANHO_MINIMO_DO_COMPOSTO = 3;
// Pontuação de fim de frase: depois de palavra acentuada ("sô?") é dialeto, não máscara (D29).
const PONTUACAO_DE_FIM_DE_FRASE = `.,!?;:${String.fromCodePoint(0x2026)}`;
const PONTUACAO_NO_FIM = new RegExp(`[${PONTUACAO_DE_FIM_DE_FRASE}]+$`, "u");
// Sufixos de diminutivo e aumentativo, já sem acento (o "ão" da lista do protótipo vira "ao").
const SUFIXOS_DE_DIMINUTIVO: readonly string[] = [
  "inho",
  "inha",
  "inhos",
  "inhas",
  "zinho",
  "zinha",
  "zinhos",
  "zinhas",
  "ao",
  "oes",
  "ona",
  "onas",
  "ito",
  "ita",
  "ico",
  "ica",
  "ote",
  "ota",
  "aco",
  "aca",
];
const VOGAIS_FINAIS = "aeo";
// Palavra de letras com hífen interno ("vira-lata") é uma só, como no dicionário.
const PALAVRA_DE_LETRAS = /[a-z]+(?:-[a-z]+)*/g;
const LETRA = /\p{L}/u;

/** Verdadeiro quando alguma das cinco regras de disfarce pega a charada. */
export function vazaPorDisfarce(
  palavraSecreta: string,
  texto: string,
  consulta: ConsultaDoDicionario | undefined,
): boolean {
  return (
    mascaraVaza(palavraSecreta, texto) ||
    inversaoVaza(palavraSecreta, texto) ||
    compostoVaza(palavraSecreta, texto) ||
    diminutivoVaza(palavraSecreta, texto) ||
    sinonimoVaza(palavraSecreta, texto, consulta)
  );
}

/** Uma palavra, ou palavras seguidas juntadas, do tamanho da secreta com pontuação no lugar de letras. */
export function mascaraVaza(palavraSecreta: string, texto: string): boolean {
  const palavras = minusculasTrocadas(texto)
    .split(/\s+/)
    .filter((token) => token.length > 0);
  // duas leituras: a pontuação final como máscara ("so!") e sem ela, para a colada não esconder a máscara
  // do meio ("cava/o,")
  const leituras = [
    palavras.map(tokenDaMascara),
    palavras.map((palavra) => tirarMarcas(palavra).replace(PONTUACAO_NO_FIM, "")),
  ];
  return leituras.some((tokens) => mascaraNaLeitura(tokens, palavraSecreta));
}

function mascaraNaLeitura(tokens: string[], palavraSecreta: string): boolean {
  return palavrasDaSecreta(palavraSecreta).some((secreta) =>
    juntadasDePalavrasSeguidas(tokens, secreta.length).some(
      (juntada) => juntada.length === secreta.length && mascaraCasa(juntada, secreta),
    ),
  );
}

/** Uma palavra, ou palavras seguidas juntadas, lida de trás para frente é a secreta. */
export function inversaoVaza(palavraSecreta: string, texto: string): boolean {
  const palavras = formasDeLetras(texto);
  return formasDaSecreta(palavraSecreta).some((secreta) =>
    juntadasDePalavrasSeguidas(palavras, secreta.length).some(
      (juntada) => juntada.length === secreta.length && Array.from(juntada).reverse().join("") === secreta,
    ),
  );
}

/** Uma palavra que termina com a secreta inteira, com pelo menos três letras ("girassol"). */
export function compostoVaza(palavraSecreta: string, texto: string): boolean {
  const palavras = formasDeLetras(texto);
  return formasDaSecreta(palavraSecreta).some(
    (secreta) =>
      secreta.length >= TAMANHO_MINIMO_DO_COMPOSTO &&
      palavras.some((palavra) => palavra !== secreta && palavra.endsWith(secreta)),
  );
}

/** A secreta, ou o tronco dela sem a vogal final, mais um sufixo de diminutivo ("luinha"). */
export function diminutivoVaza(palavraSecreta: string, texto: string): boolean {
  const palavras = formasDeLetras(texto);
  return formasDaSecreta(palavraSecreta).some((secreta) => {
    const diminutivos = diminutivosDe(secreta);
    return palavras.some((palavra) => diminutivos.has(palavra));
  });
}

/** Palavra igual a um sinônimo da categoria, ou da mesma raiz no dicionário, ou diminutivo dele. */
export function sinonimoVaza(
  palavraSecreta: string,
  texto: string,
  consulta: ConsultaDoDicionario | undefined,
): boolean {
  const sinonimos = sinonimosDe(palavraSecreta);
  const formas = new Set(sinonimos.map((sinonimo) => formaDaPalavra(semAcento(sinonimo))));
  const aceitas = new Set([...formas, ...[...formas].flatMap((forma) => [...diminutivosDe(forma)])]);
  if (formasDeLetras(texto).some((palavra) => aceitas.has(palavra))) return true;
  if (consulta === undefined) return false;
  const raizesDosSinonimos = new Set(sinonimos.flatMap((sinonimo) => [...consulta.raizesDa(sinonimo)]));
  return palavrasDaCharada(texto).some((palavra) =>
    [...consulta.raizesDa(palavra)].some((raiz) => raizesDosSinonimos.has(raiz)),
  );
}

function mascaraCasa(juntada: string, secreta: string): boolean {
  const caracteres = Array.from(juntada);
  const pontuacao = caracteres.filter((caractere) => !LETRA.test(caractere));
  const letras = caracteres.length - pontuacao.length;
  const esperados = Array.from(secreta);
  return (
    pontuacao.length > 0 &&
    pontuacao.length < letras &&
    caracteres.every((caractere, indice) => !LETRA.test(caractere) || caractere === esperados[indice])
  );
}

/** Palavra acentuada perde a pontuação de fim de frase; sem acento, a pontuação conta como máscara. */
function tokenDaMascara(token: string): string {
  const semMarcas = tirarMarcas(token);
  return semMarcas === token ? token : semMarcas.replace(PONTUACAO_NO_FIM, "");
}

function palavrasDaSecreta(palavraSecreta: string): string[] {
  return letrasSemMarcas(palavraSecreta).filter((palavra) => !PREPOSICOES_IGNORADAS.has(palavra));
}

function formasDaSecreta(palavraSecreta: string): string[] {
  return palavrasDaSecreta(palavraSecreta).map(formaDaPalavra);
}

function formasDeLetras(texto: string): string[] {
  return letrasSemMarcas(texto).map(formaDaPalavra);
}

function letrasSemMarcas(texto: string): string[] {
  return semAcento(texto).match(PALAVRA_DE_LETRAS) ?? [];
}

/** Base e tronco dela (sem a vogal final) com cada sufixo de diminutivo. */
function diminutivosDe(base: string): Set<string> {
  const ultima = base.slice(-1);
  const tronco = base.length > 0 && VOGAIS_FINAIS.includes(ultima) ? base.slice(0, -1) : base;
  return new Set(SUFIXOS_DE_DIMINUTIVO.flatMap((sufixo) => [base + sufixo, tronco + sufixo]));
}
