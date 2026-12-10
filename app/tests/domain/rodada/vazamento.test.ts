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

  it.each([
    ["vaca", "Malhada, mansa, faz muuu e dá leite"],
    ["vaca", "Ela dá leite e vive no pasto, sô"],
    ["xícara de café", "um desenho de criança"],
  ])("%s não vaza em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(false);
  });
});
