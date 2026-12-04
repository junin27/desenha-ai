import { describe, expect, it } from "vitest";
import { blocoDoMedia, lerCssDoApp, regra } from "./regras-de-css";

// Spec `interface-do-jogo`, "Rankings lado a lado ou empilhados" (change duracao-modo-e-rankings, D9). A geometria
// (sem rolagem em 1366x768 e 1920x1080) é medida com docs/auditoria-ux/rodada-2/scripts/foto.mjs.
const ESTILO = lerCssDoApp("estilo.css");
const ESTREITO = lerCssDoApp("presentation/layout-estreito.css");
const FAIXA_ESTREITA = "@media (max-width: 900px), (max-width: 1100px) and (orientation: portrait)";

describe("Requisito: Rankings lado a lado ou empilhados", () => {
  it("test_dois_rankings_lado_a_lado_acima_de_900px", () => {
    const rankings = regra(ESTILO, ".rankings");
    expect(rankings.get("display")).toBe("grid");
    expect(rankings.get("grid-template-columns")).toBe("repeat(2, minmax(0, 1fr))");
  });

  it("test_lista_rola_por_dentro_para_a_tela_nao_rolar", () => {
    expect(regra(ESTILO, ".ranking .lista-do-placar").get("overflow-y")).toBe("auto");
  });

  it("test_rankings_empilhados_na_faixa_estreita", () => {
    const bloco = blocoDoMedia(ESTREITO, FAIXA_ESTREITA);
    expect(regra(bloco, ".rankings").get("grid-template-columns")).toBe("minmax(0, 1fr)");
  });

  it("test_ranking_do_modo_da_partida_primeiro_quando_empilha", () => {
    const bloco = blocoDoMedia(ESTREITO, FAIXA_ESTREITA);
    expect(regra(bloco, '.rankings[data-primeiro="mao"] > [data-ranking="mao"]').get("order")).toBe("-1");
  });

  it("test_regras_do_placar_antigo_removidas", () => {
    expect(ESTILO).not.toContain(".lado-do-podio");
    expect(ESTILO).not.toContain(".tabela-do-placar");
  });
});
