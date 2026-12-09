import { describe, expect, it } from "vitest";
import { textoBloqueado } from "../../../src/domain/ze/bloqueio";

const cp = (numero: number): string => String.fromCodePoint(numero);
const INDICADOR_A = 0x1f1e6; // 🇦: indicador regional, um símbolo por letra
const QUADRADO_A = 0x1f130; // 🄰 letra em quadrado
const CIRCULO_NEGATIVO_A = 0x1f150; // 🅐 letra em círculo negativo
const QUADRADO_NEGATIVO_A = 0x1f170; // 🅰 letra em quadrado negativo

// Cada letra da sigla vira o símbolo `base + posição`: "CU" com INDICADOR_A vira a bandeira de Cuba.
const desenhada = (sigla: string, base: number): string =>
  Array.from(sigla.toUpperCase(), (letra) => cp(base + letra.charCodeAt(0) - 65)).join("");

// spec pergunte-ao-ze, "Letras desenhadas bloqueiam como letra" (correcoes-da-passada-2-do-mantis, 13º ciclo,
// 5dee570f, e140d00c, 95957555, D19). Bandeira e letra em quadrado aparecem como letras no Windows.
describe("Requisito: Letras desenhadas e símbolos no lugar de letra", () => {
  it.each([
    desenhada("cu", INDICADOR_A) + "zão", // 🇨🇺zão: bandeira lida como CU
    desenhada("me", INDICADOR_A) + "rda",
    desenhada("ca", INDICADOR_A) + "ralho",
    desenhada("bo", INDICADOR_A) + "sta",
    desenhada("co", INDICADOR_A) + "rno",
    desenhada("fo", INDICADOR_A) + "da",
    "p" + desenhada("br", INDICADOR_A) + "rra", // par de bandeira entre letras: também lido como símbolo
    desenhada("cu", INDICADOR_A), // decisão 13º: bandeira de Cuba isolada bloqueia (no Windows mostra "CU")
    "Cuba " + desenhada("cu", INDICADOR_A) + " é uma ilha", // idem, dentro de frase
  ])("test_bandeira_no_lugar_de_letra_e_bloqueada %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each([
    desenhada("porra", QUADRADO_A),
    desenhada("caralho", CIRCULO_NEGATIVO_A),
    desenhada("merda", QUADRADO_NEGATIVO_A),
    "p" + desenhada("orra", QUADRADO_A), // letra em quadrado no meio de palavra
  ])("test_letra_em_quadrado_ou_circulo_e_bloqueada %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each([
    "p()rra",
    "c()rno",
    "b()sta",
    "p[]rra",
    "<aralho", // símbolo no lugar da primeira letra
    "p ( ) rra", // grupo entre letras com espaços em volta
    "fd|p", // barra em sigla
    "p 💩 rra", // emoji com espaços em volta
    "p ❤️ rra", // emoji com seletor de variação (marca Mn)
    "po💩💩rra", // dois símbolos seguidos contam como uma letra
    "me⃣rda", // marca de tecla (Me) no lugar de letra
    "p@rra", // arroba
  ])("test_grupo_de_simbolos_no_lugar_de_letra_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each([
    "Cacetinho 🥖 de milho", // símbolo entre duas palavras inteiras não junta as palavras
    "Porto",
    "p - o - r - t - o", // soletrado de Porto: passa
    "c*u*b*a", // soletrado de Cuba: passa
    "Cuba é uma ilha",
    "e-mail",
    "guarda-chuva",
    "Nota* de rodapé",
    "bolo💩gostoso",
  ])("test_grupo_de_simbolos_em_frase_inocente_nao_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(false);
  });
});

// spec pergunte-ao-ze, "Curinga de símbolos no lugar de letra" (13º ciclo, 95957555, D19): a leitura antiga
// continua valendo ao lado do curinga.
describe("Requisito: Curinga de símbolos continua lendo a leitura antiga", () => {
  it.each(["p.o.r.r.a", "bo$ta", "8ost4", "p*rra"])(
    "test_leitura_antiga_de_simbolo_continua_bloqueando %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );
});
