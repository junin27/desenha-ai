import { describe, expect, it } from "vitest";
import { PERGUNTAS_PRONTAS } from "../../../src/domain/ze/perguntas-prontas";
import { entradaPergunta } from "../../../src/domain/ze/conversa";
import { textoBloqueado } from "../../../src/domain/ze/bloqueio";

// Spec pergunte-ao-ze, "Perguntas prontas para o Zé" (13º ciclo do Mantis, D22).

describe("Requisito: Perguntas prontas para o Zé (perguntas da lista são válidas)", () => {
  it("test_cada_pergunta_pronta_vira_entrada_de_pergunta_sem_erro", () => {
    for (const pergunta of PERGUNTAS_PRONTAS) {
      expect(entradaPergunta(pergunta).ok, pergunta).toBe(true);
    }
  });

  it("test_cada_pergunta_pronta_tem_ate_200_caracteres", () => {
    for (const pergunta of PERGUNTAS_PRONTAS) {
      expect(pergunta.length, pergunta).toBeLessThanOrEqual(200);
    }
  });

  it("test_nenhuma_pergunta_pronta_e_bloqueada", () => {
    for (const pergunta of PERGUNTAS_PRONTAS) {
      expect(textoBloqueado(pergunta), pergunta).toBe(false);
    }
  });

  it("test_ha_perguntas_suficientes_para_o_painel", () => {
    expect(PERGUNTAS_PRONTAS.length).toBeGreaterThanOrEqual(6);
    expect(PERGUNTAS_PRONTAS.length).toBeLessThanOrEqual(10);
  });

  it("test_perguntas_sao_as_do_dataset_do_slm", () => {
    expect(PERGUNTAS_PRONTAS).toContain("Quem fez esse projeto?");
  });
});
