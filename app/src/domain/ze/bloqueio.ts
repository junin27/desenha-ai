import { formaComparavel } from "../rodada/vazamento";
import { casaComCuringa, comecaComCuringa, contemComCuringa, pertenceComCuringa } from "./casa-com-curinga";
import { leituraComCuringa, palavrasComCuringa } from "./curinga";
import { leiturasDosSimbolos, letrasSoltasJuntas, vizinhasFormamPalavrao } from "./leituras-do-bloqueio";
import { paresDeBandeiraViramSimbolo } from "./letras-de-desenho";
import { PREENCHEDORES_SEM_CF, semInvisiveisNFKC, trocaDeLetras } from "./normalizacao-do-bloqueio";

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
  // Sem invisíveis antes da regra de alfabetos misturados: um Cf entre duas letras as separava (e1433eb3, D9)
  const semInvisiveis = semInvisiveisNFKC(semMicro);
  if (temPalavraDeAlfabetosMisturados(semInvisiveis)) return true;
  return [semInvisiveis, paresDeBandeiraViramSimbolo(semInvisiveis)].some(bloqueiaLeitura);
}

/** Uma leitura do texto (bandeira como letras, ou como símbolo): a leitura antiga e a leitura com curinga. */
function bloqueiaLeitura(texto: string): boolean {
  const trocado = trocaDeLetras(texto);
  const legivel = legivelPelaLista(trocado);
  if (temLetraLatinaExotica(legivel)) return true;
  const leituras = leiturasDosSimbolos(legivel).map(formaComparavel);
  return (
    [formaComparavel(legivel), ...leituras].some((palavras) => palavras.some(palavraBloqueada)) ||
    leituras.some((palavras) => letrasSoltasJuntas(palavras).some(disfarceBloqueado)) ||
    leituras.some(vizinhasFormamPalavrao) ||
    bloqueiaPeloCuringa(trocado)
  );
}

/**
 * Grupo de símbolos ou letra de outro alfabeto entre letras lido como uma letra qualquer (D19): "p()rra" e
 * "b o s Ꭲ a". Cada palavra e cada junção de pedaços passa pela comparação com curinga.
 */
function bloqueiaPeloCuringa(trocado: string): boolean {
  const palavras = palavrasComCuringa(leituraComCuringa(trocado));
  return (
    palavras.some(palavraBloqueada) ||
    vizinhasFormamPalavrao(palavras) ||
    letrasSoltasJuntas(palavras).some(disfarceBloqueado)
  );
}

// "μ" de micro antes de unidade ("10 μg") não é letra grega misturada; vira "u" para a lista (D17).
const MICRO_ANTES_DE_UNIDADE = /(?<!\p{L})[\xb5\u{3bc}](?=(?:g|mg|m|l|L|s|A|V|W|F|Hz|mol)(?!\p{L}))/gu;
// O instrumento "corno inglês" sai antes da lista (D18).
const CORNO_INGLES = /(?<!\p{L})cornos? ingl[eê]s(?:es)?(?!\p{L})/giu;
// O que a lista lê depois das trocas: letra latina, acento, dígito, pontuação ASCII e espaço. Qualquer outro
// caractere (outro alfabeto, emoji, símbolo raro) sai, em vez de separar a palavra (decisão do usuário, D7).
const LEGIVEL_PELA_LISTA = /[\p{Script=Latin}\p{M}0-9\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/u;

/** Verdadeiro se sobra algum caractere fora de espaço e preenchedor invisível (apelido em branco, 7º ciclo). */
export function temCaractereVisivel(texto: string): boolean {
  return Array.from(texto).some((letra) => letra.trim() !== "" && !PREENCHEDORES_SEM_CF.includes(letra));
}

// Emoji ou símbolo entre duas letras ocupa o lugar de uma letra ("p💩rra"): vira "*", lido como cada vogal (D18).
const SIMBOLO_ENTRE_LETRAS = /(?<=\p{L})[^\p{L}\p{M}\p{N}\s\x21-\x7e]+(?=\p{L})/gu;

/** Símbolo entre letras vira "*" e o que a lista não lê sai (D7, D18). */
function legivelPelaLista(trocado: string): string {
  const comSimbolos = trocado.replace(SIMBOLO_ENTRE_LETRAS, "*");
  return Array.from(comSimbolos)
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
  if (pertenceComCuringa(palavra, PALAVRAS_INOCENTES)) return false;
  return (
    pertenceComCuringa(palavra, PALAVRAS_BLOQUEADAS) ||
    RAIZES_COMPARAVEIS.some((raiz) => comecaComCuringa(palavra, raiz)) ||
    [...PALAVRAS_BLOQUEADAS].some((termo) => derivadoDoTermo(palavra, termo))
  );
}

/** "viadinho" é "viad" + "inho"; "cuzao" é "cu" + "zao": a base perde a vogal final antes do sufixo. */
function derivadoDoTermo(palavra: string, termo: string): boolean {
  // O plural só vale sobre o termo inteiro: "put" + "s" daria "puts", interjeição inocente (D13).
  if (casaComCuringa(palavra, `${termo}s`)) return true;
  const bases = new Set([termo, termo.replace(VOGAL_FINAL, "")]);
  return [...bases].some((base) => SUFIXOS_DOS_TERMOS.some((sufixo) => casaComCuringa(palavra, base + sufixo)));
}

/** Nas letras juntadas a palavra pode estar no meio: "Ô P-O-R-R-A" vira "oporra". */
function disfarceBloqueado(juntas: string): boolean {
  return [...PALAVRAS_BLOQUEADAS, ...RAIZES_COMPARAVEIS].some((termo) => contemComCuringa(juntas, termo));
}
