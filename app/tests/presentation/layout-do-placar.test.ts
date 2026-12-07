import { describe, expect, it } from "vitest";
import { blocoDoMedia, lerCssDasTelas, lerCssDoApp, regra } from "./regras-de-css";

// Spec `interface-do-jogo`, "Rankings lado a lado ou empilhados" (change duracao-modo-e-rankings, D9). A geometria
// (sem rolagem em 1366x768 e 1920x1080) é medida com docs/auditoria-ux/rodada-2/scripts/foto.mjs.
const ESTILO = lerCssDasTelas();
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
    // a lista é grade: sem isto, com poucas partidas cada linha esticava até 88 px (medido em 1366x768)
    expect(regra(ESTILO, ".ranking .lista-do-placar").get("align-content")).toBe("start");
  });

  it("test_rankings_empilhados_na_faixa_estreita", () => {
    const bloco = blocoDoMedia(ESTREITO, FAIXA_ESTREITA);
    expect(regra(bloco, ".rankings").get("grid-template-columns")).toBe("minmax(0, 1fr)");
  });

  it("test_ranking_do_modo_da_partida_primeiro_quando_empilha", () => {
    const bloco = blocoDoMedia(ESTREITO, FAIXA_ESTREITA);
    expect(regra(bloco, '.rankings[data-primeiro="mao"] > [data-ranking="mao"]').get("order")).toBe("-1");
  });

  // Medido no navegador em 1366x768 (tarefa 6.2): os cartões dos rankings desciam até atrás de "Voz / Bastidores"
  // e o topo ocupava três linhas.
  it("test_rankings_param_acima_da_barra_do_estande", () => {
    expect(regra(ESTILO, ".tela-placar").get("padding-bottom")).toBe("64px");
  });

  it("test_parte_escondida_do_ranking_some_de_verdade", () => {
    expect(regra(ESTILO, ".ranking [hidden]").get("display")).toBe("none");
  });

  it("test_topo_do_placar_em_duas_linhas", () => {
    const controles = regra(ESTILO, ".topo-do-placar .controles");
    expect(controles.get("flex-basis")).toBe("100%");
    expect(controles.get("order")).toBe("1");
    expect(controles.get("flex-wrap")).toBe("nowrap");
    expect(regra(ESTILO, ".topo-do-placar .linha > .principal").get("font-size")).toBe("28px");
  });

  // Bug visto no navegador (tarefa 6.2): no placar aberto pelo Início, "Jogar de novo" aparecia apesar de hidden,
  // porque `button:has(> .icone)` dá display inline-flex e vence o [hidden] do navegador.
  it("test_botao_escondido_some_mesmo_com_icone", () => {
    expect(regra(ESTILO, "button[hidden]").get("display")).toBe("none");
  });

  it("test_regras_do_placar_antigo_removidas", () => {
    expect(ESTILO).not.toContain(".lado-do-podio");
    expect(ESTILO).not.toContain(".tabela-do-placar");
  });
});
