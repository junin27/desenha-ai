import { formaComparavel } from "../rodada/vazamento";
import { pertenceComCuringa } from "./casa-com-curinga";

/*
 * Leituras do texto que a lista de bloqueio compara: símbolos no lugar de letras, pontuação entre letras e
 * pedaços de palavra separados (changes correcoes-da-passada-2-do-mantis, D3, D5 e D12). Separado de
 * `bloqueio.ts` para os dois arquivos ficarem abaixo de 300 linhas.
 */

// Dígitos e símbolos usados no lugar de letras ("p0rra", "bo$ta"; D3 e D5): change correcoes-da-passada-2-do-mantis, D3. A
// forma comparável do vazamento da palavra secreta não muda: esta leitura é só da lista de bloqueio.
const LETRA_DO_SIMBOLO: Readonly<Record<string, string>> = {
  0: "o",
  1: "i",
  2: "z",
  3: "e",
  4: "a",
  5: "s",
  6: "g",
  7: "t",
  8: "b",
  9: "g",
  $: "s",
  "!": "i",
  "|": "i",
  "+": "t",
  "#": "h",
};

/** Dígito vira a letra que ele imita ("8" → "b"); o resto fica como está. Também usado pela leitura com curinga. */
export function letraDoDigito(caractere: string): string {
  return /^[0-9]$/.test(caractere) ? (LETRA_DO_SIMBOLO[caractere] ?? caractere) : caractere;
}

function trocarDigitos(texto: string, letraDaArroba: string, letraDoAsterisco: string): string {
  return Array.from(texto, (simbolo) => {
    if (simbolo === "@") return letraDaArroba;
    if (simbolo === "*") return letraDoAsterisco;
    return LETRA_DO_SIMBOLO[simbolo] ?? simbolo;
  }).join("");
}

// "@" ora é "a", ora "o" ("p@rra"); "*" pode ser qualquer vogal ("p*rra", "c*"; 9º ciclo, D12).
const LETRAS_DA_ARROBA = ["a", "o"];
// "" também: o "*" de um emoji pode estar sobrando entre letras ("po💩rra"; D18).
const VOGAIS = ["a", "e", "i", "o", "u", ""];
const PONTUACAO_ENTRE_LETRAS = /(?<=\p{L})[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]+(?=\p{L})/gu;

/** Cada leitura dos símbolos, com e sem a pontuação entre letras ("po.rra" → "porra"; D12). */
export function leiturasDosSimbolos(texto: string): string[] {
  const lidas = LETRAS_DA_ARROBA.flatMap((arroba) =>
    VOGAIS.flatMap((vogal) => {
      const lida = trocarDigitos(texto, arroba, vogal);
      return [lida, lida.replace(PONTUACAO_ENTRE_LETRAS, "")];
    }),
  );
  // Pontuação que também é dígito de leet ("|" vira "i" acima): sem ela, "fd|p" nunca vira "fdp" (95957555).
  return [...lidas, trocarDigitos(texto.replace(PONTUACAO_ENTRE_LETRAS, ""), "a", "")];
}

// Palavrões inteiros para juntar palavras vizinhas ("po rra"). Só igualdade exata: por raiz, "o tarifa"
// começaria com "otari" (D12).
const PALAVROES_INTEIROS = new Set(
  [
    "porra",
    "caralho",
    "merda",
    "foda",
    "fodase",
    "puta",
    "puto",
    "idiota",
    "bosta",
    "buceta",
    "boceta",
    "viado",
    "corno",
    "cacete",
    "piroca",
    "babaca",
    "otario",
    "imbecil",
    "arrombado",
    "vagabundo",
    "desgracado",
    "xoxota",
    "fudido",
    "fodeu",
    "fudeu",
    "fode",
    "foder",
  ]
    .flatMap(formaComparavel)
    .flatMap((palavrao) => [palavrao, `${palavrao}s`]),
);
// Cada pedaço tem ao menos uma letra: o maior palavrão limita quantos pedaços juntar (12º ciclo, D17).
const MAXIMO_DE_PEDACOS = Math.max(...Array.from(PALAVROES_INTEIROS, (palavrao) => palavrao.length));
// Palavras comuns: quando todos os pedaços são palavras de verdade ("cor no"), a junção não é disfarce (D17).
const PALAVRAS_COMUNS = new Set(
  [
    "a",
    "o",
    "e",
    "é",
    "de",
    "da",
    "do",
    "das",
    "dos",
    "no",
    "na",
    "nos",
    "nas",
    "em",
    "um",
    "uma",
    "uns",
    "os",
    "as",
    "ao",
    "aos",
    "com",
    "sem",
    "por",
    "pra",
    "pro",
    "que",
    "se",
    "me",
    "te",
    "lhe",
    "eu",
    "tu",
    "ele",
    "ela",
    "cor",
    "sol",
    "mar",
    "lua",
    "dia",
    "pé",
    "pó",
    "só",
    "já",
    "lá",
    "cá",
    "tá",
    "mas",
    "mais",
    "meu",
    "teu",
    "seu",
    "sua",
    "ou",
    "nem",
    "tem",
    "vai",
    "vou",
    "foi",
    "ser",
    "ter",
    "ver",
    "dar",
    "faz",
    "bom",
    "boa",
    "mal",
    "sim",
    "não",
    "rio",
    "pão",
    "cão",
    "mão",
    "até",
    "sob",
    "rã",
    "ré",
    "ri",
    "fé",
  ].flatMap(formaComparavel),
);

/** Palavras vizinhas (de 2 até o tamanho do maior palavrão) que juntas são um palavrão ("p o rr a"; D12, D17). */
export function vizinhasFormamPalavrao(palavras: readonly string[]): boolean {
  return palavras.some((_, inicio) =>
    Array.from({ length: MAXIMO_DE_PEDACOS - 1 }, (_, extra) =>
      palavras.slice(inicio, inicio + extra + 2),
    ).some(
      (pedacos) =>
        pertenceComCuringa(pedacos.join(""), PALAVROES_INTEIROS) &&!pedacos.every((pedaco) => PALAVRAS_COMUNS.has(pedaco)),
    ),
  );
}

/** Só as sequências de duas ou mais palavras de uma letra, juntadas ("p o r r a" → "porra"). */
export function letrasSoltasJuntas(palavras: readonly string[]): string[] {
  const juntas: string[] = [];
  let sequencia = "";
  for (const palavra of [...palavras, ""]) {
    if (palavra.length === 1) {
      sequencia += palavra;
      continue;
    }
    if (sequencia.length > 1) juntas.push(sequencia);
    sequencia = "";
  }
  return juntas;
}
