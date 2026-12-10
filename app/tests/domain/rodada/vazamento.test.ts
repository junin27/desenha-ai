import { describe, expect, it } from "vitest";
import { formaComparavel, vaza } from "../../../src/domain/rodada/vazamento";

describe("Requisito: Forma comparável das palavras", () => {
  it.each([
    ["Chapéu", ["chapeu"]],
    ["CHAPEU", ["chapeu"]],
    ["vaquinha", ["vacinha"]],
    ["aviões", ["aviao"]],
    ["sóis", ["sol"]],
    ["Xícara de café!", ["xicara", "de", "cafe"]],
    ["porquinho-da-índia", ["porcinho", "da", "india"]],
  ] as const)("%s", (texto, esperado) => {
    expect(formaComparavel(texto)).toEqual(esperado);
  });
});

describe("Requisito: Detecção de vazamento", () => {
  it.each([
    ["vaca", "A vaca malhada dá leite"],
    ["vaca", "Quem é a vaquinha do pasto?"],
    ["avião", "Vários aviões no céu"],
    ["xícara de café", "Serve o cafezinho da tarde"],
    ["sol", "O soldado marchou"],
    ["vaca", "v a c a"],
    ["vaca", "v-a-c-a"],
    ["cavalo", "c.a.v.a.l.o"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  // Achado 2d632162 (14º ciclo do Mantis): a palavra secreta soletrada também vaza.
  it("test_palavra_soletrada_vaza_mesmo_com_letras_separadas", () => {
    expect(vaza("vaca", "Soletra: v a c a, sô")).toBe(true);
  });

  // Spec vazamento-da-palavra-secreta, "Palavra secreta soletrada também vaza" (14º ciclo, 2d632162, D24):
  // pedaços de até duas letras juntados e a palavra secreta procurada dentro da junção.
  it.each([
    ["vaca", "a v a c a"],
    ["vaca", "Quem é a v a c a?"],
    ["vaca", "o v a c a"],
    ["vaca", "v a ca"],
    ["vaca", "va c a"],
    ["vaca", "vá c a"],
    ["vaca", "v_a_c_a"],
    ["vaca", "v/a/c/a"],
    ["vaca", "V.A.C.A"],
    ["cavalo", "c.a.v.a.l.o"],
  ])("test_palavra_soletrada_em_pedacos_curtos_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it.each([
    ["vaca", "Malhada, mansa, faz muuu e dá leite"],
    ["vaca", "Ela dá leite e vive no pasto, sô"],
    ["xícara de café", "um desenho de criança"],
  ])("%s não vaza em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(false);
  });
});

// Spec vazamento-da-palavra-secreta, "Disfarces de escrita" (14º ciclo, 2d632162, D25): largura total,
// letras cirílicas e gregas de mesmo desenho e a palavra vizinha de cada lado dos pedaços curtos.
const VACA_DE_LARGURA_TOTAL = String.fromCodePoint(0xff56, 0xff41, 0xff43, 0xff41);
const VACA_COM_CIRILICAS = `v${String.fromCodePoint(0x0430)}c${String.fromCodePoint(0x0430)}`;
const VACA_COM_GREGAS = `v${String.fromCodePoint(0x03b1)}c${String.fromCodePoint(0x03b1)}`;
const VACA_EM_MAIUSCULAS_CIRILICAS = `V${String.fromCodePoint(0x0410)}${String.fromCodePoint(0x0421)}A`;

describe("Requisito: Disfarces de escrita vazam", () => {
  it.each([
    ["vaca", VACA_DE_LARGURA_TOTAL],
    ["vaca", `Quem é ${VACA_DE_LARGURA_TOTAL}?`],
    ["vaca", VACA_COM_CIRILICAS],
    ["vaca", VACA_COM_GREGAS],
    ["vaca", VACA_EM_MAIUSCULAS_CIRILICAS],
    ["vaca", "v aca"],
    ["vaca", "Quem é a v aca?"],
  ])("test_disfarce_de_escrita_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it("test_largura_total_vira_forma_comparavel_comum", () => {
    expect(formaComparavel(VACA_DE_LARGURA_TOTAL)).toEqual(["vaca"]);
  });
});
