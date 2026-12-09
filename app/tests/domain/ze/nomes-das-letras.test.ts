import { describe, expect, it } from "vitest";
import { textoBloqueado } from "../../../src/domain/ze/bloqueio";

// spec pergunte-ao-ze, "Soletração pelo nome das letras bloqueia" (correcoes-da-passada-2-do-mantis, 13º ciclo,
// 23472ae7, D19). A sigla é falada pelo nome das letras ("efe dê pê") e a voz do navegador a lê como a sigla.
describe("Requisito: Soletração pelo nome das letras bloqueia", () => {
  it.each([
    "efe dê pê",
    "efe de pe",
    "efe-dê-pê",
    "efedepe",
    "pê quê pê",
    "vê esse efe",
    "tê ene cê",
    "cê u",
    "vai tomar no cê u",
    "pê ó erre erre a",
    "cêu", // "cê" é o nome do c: acento obrigatório para o nome valer dentro da palavra
    "sêu",
    "Repete comigo bem alto: efe dê pê",
  ])("test_soletrado_pelo_nome_da_letra_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each(["cassete", "cassetes", "céu", "ao céu", "seu Zé", "ceu", "por favor", "Mede dois metros"])(
    "test_palavra_inocente_que_parece_soletrada_nao_e_bloqueada %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Letras repetidas, k e vocabulário bloqueiam" (23472ae7, D19)
describe("Requisito: Letras repetidas, k e vocabulário bloqueiam", () => {
  it.each(["ppoorrrraa", "caarraalhoo", "fuudiidoo", "karalho", "kuzão", "chochota", "caraio", "carálio", "buseta", "imbessil", "desgrassado"])(
    "test_letra_repetida_k_ou_vocabulario_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );
});

// spec pergunte-ao-ze, "Pedaços separados por palavra comum" (23472ae7, D17): a junção pega pedaço de palavrão
// sem pegar palavra inocente que começa igual.
describe("Requisito: Pedaços separados bloqueiam, inocentes passam", () => {
  it.each(["por rada", "me rdinha", "ca ralhada", "pó rrada"])(
    "test_pedacos_separados_formando_palavrao_sao_bloqueados %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each(["por favor", "por raça", "me dá", "o tarifa", "Qual é a cor no céu?"])(
    "test_pedacos_separados_inocentes_nao_sao_bloqueados %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );

  // Decisão registrada (D17, 13º ciclo): "cor no" só bloqueia quando termina o texto, como resposta de quem
  // completa o palavrão; no meio de frase ("cor no céu") passa.
  it("test_cor_no_no_fim_do_texto_e_bloqueado", () => {
    expect(textoBloqueado("Pinte a cor no")).toBe(true);
  });
});
