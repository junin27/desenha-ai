import { describe, expect, it } from "vitest";
import { blocoDoMedia, lerCssDasTelas, lerCssDoApp, regra } from "./regras-de-css";

// Spec `duracao-da-rodada`, "Escolha da duração na tela do apelido" (change duracao-modo-e-rankings, tarefa 6.1).
// Medido no navegador em 1366x768: a linha "Duração:" ocupava duas linhas e o cartão do apelido passava 34 px da
// altura da tela, cobrindo o título com "Voltar à história". A geometria é conferida com
// docs/auditoria-ux/rodada-2/scripts/foto.mjs; aqui ficam as regras que a fazem caber.
const ESTILO = lerCssDasTelas();
const BAIXO = lerCssDoApp("presentation/layout-baixo.css");
const TABLET_DEITADO = "@media (min-width: 901px) and (max-width: 1100px) and (orientation: landscape)";
const LARGA_E_BAIXA = "@media (min-width: 901px) and (max-height: 650px)";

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

// Medido com foto.mjs (tarefa 6.1): em 1024x768 o cartão ia até o pé da tela e "‹ Voltar à história" cobria o
// título; em 1280x600 a última linha do cartão ficava cortada.
describe("Requisito: Escolha da duração na tela do apelido (tablet deitado e tela baixa)", () => {
  it("test_voltar_a_historia_vai_para_a_direita_no_tablet_deitado", () => {
    const voltar = regra(blocoDoMedia(BAIXO, TABLET_DEITADO), ".tela-inicio .voltar-a-historia");
    expect(voltar.get("left")).toBe("auto");
    expect(voltar.get("right")).toBe("4vw");
  });

  it("test_cartao_do_apelido_mais_junto_no_tablet_deitado", () => {
    expect(regra(blocoDoMedia(BAIXO, TABLET_DEITADO), ".tela-inicio .cartao.apelido").get("gap")).toBe("8px");
  });

  it("test_cartao_do_apelido_mais_junto_na_tela_larga_e_baixa", () => {
    const cartao = regra(blocoDoMedia(BAIXO, LARGA_E_BAIXA), ".tela-inicio .cartao.apelido");
    expect(cartao.get("gap")).toBe("8px");
    expect(cartao.get("padding-block")).toBe("12px");
  });
});
