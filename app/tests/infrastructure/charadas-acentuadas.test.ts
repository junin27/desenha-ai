import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Spec `interface-do-jogo`, "Charadas de reserva acentuadas" (achado 01 da auditoria de UX de 02/12/2026):
// 62 das 161 charadas de reserva estavam sem acento nenhum, e elas são o texto que o público mais lê.
const ARQUIVO = new URL("../../public/modelos/charadas_reserva.json", import.meta.url);

/**
 * Palavras que, em português correto, nunca aparecem sem acento (nem como outra palavra válida). Palavras
 * ambíguas sem o acento ("e"/"é", "la"/"lá", "esta"/"está") ficam fora: foram revisadas à mão.
 */
const SEMPRE_COM_ACENTO = [
  "nao",
  "voce",
  "voces",
  "tambem",
  "mae",
  "maes",
  "peao",
  "cabeca",
  "agua",
  "chao",
  "coracao",
  "aviao",
  "feijao",
  "leao",
  "cafe",
  "ja",
  "sao",
  "entao",
  "tres",
  "facil",
  "rapido",
  "musica",
  "arvore",
  "onibus",
  "passaro",
  "lampada",
  "ninguem",
  "alguem",
  "porem",
  "vovo",
  "cerebro",
  "balao",
  "mao",
  "maos",
  "pao",
  "paes",
  "limao",
  "violao",
  "sabao",
  "fogao",
  "chapeu",
  "ceu",
  "trovao",
  "sertao",
  "pescoco",
  "acucar",
  "unico",
  "numero",
  "historia",
];

function charadas(): string[] {
  const conteudo = JSON.parse(readFileSync(ARQUIVO, "utf8")) as Record<string, string[]>;
  return Object.values(conteudo).flat();
}

describe("Requisito: Charadas de reserva acentuadas (spec interface-do-jogo)", () => {
  it("test_arquivo_de_reserva_sem_palavra_que_exige_acento", () => {
    const lista = new Set(SEMPRE_COM_ACENTO);
    const problemas = charadas().flatMap((charada) =>
      (charada.toLowerCase().match(/[a-zà-ú]+/g) ?? [])
        .filter((palavra) => lista.has(palavra))
        .map((palavra) => `${palavra}: ${charada.slice(0, 60)}`),
    );
    expect(problemas).toEqual([]);
  });

  it("test_arquivo_de_reserva_com_o_que_e_o_que_e_acentuado", () => {
    // Visto na remedição de UX de 03/12: "O que e o que é" na charada da fogueira. A fórmula da adivinha é sempre
    // "o que é, o que é"; o "e" sem acento ali nunca é a conjunção.
    const semAcento = charadas().filter((charada) => /(^|[^a-zà-ú])que e( |,)/i.test(charada));
    expect(semAcento).toEqual([]);
  });

  it("test_arquivo_de_reserva_sem_maiusculas_no_meio_da_palavra", () => {
    // "mUGidos": letra maiúscula depois de minúscula na mesma palavra
    const estranhas = charadas().filter((charada) => /[a-zà-ú][A-ZÀ-Ú]/.test(charada));
    expect(estranhas).toEqual([]);
  });
});
