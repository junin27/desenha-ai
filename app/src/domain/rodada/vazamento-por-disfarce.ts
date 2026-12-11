/**
 * As cinco regras de disfarce do vazamento (spec vazamento-da-palavra-secreta, D29, rodada 7 do 14º ciclo,
 * 2d632162). Espelha `desenha_ml.vazamento_por_disfarce`: máscara ("va!a"), inversão ("los"), composto
 * ("girassol"), diminutivo ("luinha") e sinônimo ("luna"). Máscara, inversão, composto e diminutivo valem com e
 * sem o dicionário. O sinônimo usa a raiz do dicionário quando ele existe; sem o dicionário, vale a forma igual e
 * o diminutivo.
 */
import type { ConsultaDoDicionario } from "../dicionario/consulta";
import { normalizar } from "../dicionario/normalizar";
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
// Sinônimo com três letras ou mais entra na máscara; abaixo disso, a máscara acharia palavras curtas demais (D30).
const TAMANHO_MINIMO_DO_SINONIMO_DA_MASCARA = 3;
// Pontuação de fim de frase: depois de palavra acentuada ("sô?") é dialeto, não máscara (D29).
const PONTUACAO_DE_FIM_DE_FRASE = `.,!?;:${String.fromCodePoint(0x2026)}`;
const PONTUACAO_NO_FIM = new RegExp(`[${PONTUACAO_DE_FIM_DE_FRASE}]+$`, "u");
// Uma corrida de pontuação ("...", "!?") vira uma posição só da máscara (D30). Mesma regra do Python.
const PONTUACAO_CORRIDA = /[^\p{L}\p{N}\s]+|_+/gu;
// Terminações de plural e diminutivo que saem antes de conferir o composto (D30): "minicasas" é "minicasa" + "s".
const FLEXOES_DO_COMPOSTO: readonly string[] = [
  "s",
  "es",
  "inho",
  "inha",
  "inhos",
  "inhas",
  "zinho",
  "zinha",
  "zinhos",
  "zinhas",
];
// Terminações que saem antes de conferir a inversão de derivado (D30): "losinho" é "los" + "inho" ao contrário.
const SUFIXOS_DA_INVERSAO: readonly string[] = [
  "s",
  "inho",
  "inha",
  "zinho",
  "zinha",
  "eco",
  "eca",
  "ucho",
  "ucha",
];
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
  // D30: "-eco" e "-ucho" com as flexões ("lareco", "larucho")
  "eco",
  "eca",
  "ecos",
  "ecas",
  "ucho",
  "ucha",
  "uchos",
  "uchas",
];
const VOGAIS_FINAIS = "aeo";
// Palavra de letras com hífen interno ("vira-lata") é uma só, como no dicionário.
const PALAVRA_DE_LETRAS = /[a-z]+(?:-[a-z]+)*/g;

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
  const colapsados = tokens.map((token) => token.replace(PONTUACAO_CORRIDA, "*"));
  return alvosDaMascara(palavraSecreta).some((alvo) =>
    juntadasDePalavrasSeguidas(colapsados, alvo.length).some(
      (juntada) => juntada.length === alvo.length && mascaraCasa(juntada, alvo),
    ),
  );
}

/** As palavras da secreta e os sinônimos com três letras ou mais: a máscara vale para os dois (D30). */
function alvosDaMascara(palavraSecreta: string): string[] {
  const longos = sinonimosDe(palavraSecreta)
    .map((sinonimo) => semAcento(sinonimo))
    .filter((sinonimo) => sinonimo.length >= TAMANHO_MINIMO_DO_SINONIMO_DA_MASCARA);
  return [...palavrasDaSecreta(palavraSecreta), ...longos];
}

/** Uma palavra, ou palavras seguidas juntadas, lida de trás para frente é a secreta; ou uma palavra com terminação de
 * plural ou diminutivo que, sem ela, lida de trás para frente é a secreta ("losinho", D30). */
export function inversaoVaza(palavraSecreta: string, texto: string): boolean {
  const palavras = formasDeLetras(texto);
  const inverteJuntada = formasDaSecreta(palavraSecreta).some((secreta) =>
    juntadasDePalavrasSeguidas(palavras, secreta.length).some(
      (juntada) => juntada.length === secreta.length && Array.from(juntada).reverse().join("") === secreta,
    ),
  );
  return (
    inverteJuntada ||
    formasDaSecreta(palavraSecreta).some((secreta) =>
      palavras.some((palavra) => invertidaSemDerivado(palavra, secreta)),
    )
  );
}

function invertidaSemDerivado(palavra: string, secreta: string): boolean {
  return SUFIXOS_DA_INVERSAO.some(
    (sufixo) =>
      palavra.endsWith(sufixo) && Array.from(palavra.slice(0, -sufixo.length)).reverse().join("") === secreta,
  );
}

/**
 * Uma palavra que termina com a secreta inteira, com pelo menos três letras ("girassol"), também sem a terminação de
 * plural ou diminutivo ("minicasas", D30).
 */
export function compostoVaza(palavraSecreta: string, texto: string): boolean {
  const palavras = formasDeLetras(texto);
  return formasDaSecreta(palavraSecreta).some(
    (secreta) =>
      secreta.length >= TAMANHO_MINIMO_DO_COMPOSTO &&
      palavras.some((palavra) => compostoDe(palavra, secreta)),
  );
}

function compostoDe(palavra: string, secreta: string): boolean {
  return basesSemFlexao(palavra).some((base) => base !== secreta && base.endsWith(secreta));
}

function basesSemFlexao(palavra: string): string[] {
  const semFlexao = FLEXOES_DO_COMPOSTO.filter((flexao) => palavra.endsWith(flexao)).map((flexao) =>
    palavra.slice(0, -flexao.length),
  );
  return [palavra, ...semFlexao];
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
  // só a raiz que é o próprio sinônimo: "mora" divide com "morada" a raiz "morar" e não entrega a casa
  const raizesDosSinonimos = new Set(
    sinonimos.flatMap((sinonimo) =>
      [...consulta.raizesDa(sinonimo)].filter((raiz) => raiz === normalizar(sinonimo)),
    ),
  );
  return palavrasDaCharada(texto).some((palavra) =>
    [...consulta.raizesDa(palavra)].some((raiz) => raizesDosSinonimos.has(raiz)),
  );
}

/** Corrida de pontuação ("*") no lugar de algumas letras, as demais iguais às do alvo, e mais letras que pontuação. */
function mascaraCasa(juntada: string, alvo: string): boolean {
  const caracteres = Array.from(juntada);
  const pontuacao = caracteres.filter((caractere) => caractere === "*").length;
  const letras = caracteres.length - pontuacao;
  const esperados = Array.from(alvo);
  return (
    pontuacao > 0 &&
    pontuacao < letras &&
    caracteres.every((caractere, indice) => caractere === "*" || caractere === esperados[indice])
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
