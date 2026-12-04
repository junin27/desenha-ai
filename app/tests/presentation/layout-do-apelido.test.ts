import { describe, expect, it } from "vitest";
import { lerCssDoApp, regra } from "./regras-de-css";

// Spec `duracao-da-rodada`, "Escolha da duração na tela do apelido" (change duracao-modo-e-rankings, tarefa 6.1).
// Medido no navegador em 1366x768: a linha "Duração:" ocupava duas linhas e o cartão do apelido passava 34 px da
// altura da tela, cobrindo o título com "Voltar à história". A geometria é conferida com
// docs/auditoria-ux/rodada-2/scripts/foto.mjs; aqui ficam as regras que a fazem caber.
const ESTILO = lerCssDoApp("estilo.css");

describe("Requisito: Escolha da duração na tela do apelido (cabe em 1366x768)", () => {
  it("test_cartao_do_apelido_mais_largo_que_o_pergunte_ao_ze", () => {
    expect(regra(ESTILO, ".tela-inicio").get("grid-template-columns")).toBe(
      "minmax(0, 1.5fr) minmax(0, 1fr)",
    );
  });

  it("test_atalhos_de_duracao_justos_para_caber_numa_linha", () => {
    expect(regra(ESTILO, ".escolha-da-duracao button.atalho-de-duracao").get("padding")).toBe("0.15em 0.4em");
    expect(regra(ESTILO, ".campo-da-duracao").get("width")).toBe("3.2em");
  });

  it("test_comecar_partida_e_ver_placar_na_mesma_linha", () => {
    expect(regra(ESTILO, ".tela-inicio .linha > button.principal").get("padding-inline")).toBe("0.7em");
  });
});
