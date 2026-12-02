import { describe, expect, it } from "vitest";
import { lerCssDoApp, regra } from "./regras-de-css";

// Change correcoes-da-auditoria-ux-2 (spec layout-responsivo). Achados em docs/auditoria-ux/rodada-2.
const VITRINE = lerCssDoApp("presentation/vitrine/vitrine.css");

describe("Requisito: Crédito do desenho real sempre visível (R2-03)", () => {
  it("test_credito_do_desenho_real_fica_acima_da_faixa_da_navegacao", () => {
    expect(regra(VITRINE, ".tela-vitrine").get("--reserva-de-baixo")).toBeDefined();
    expect(regra(VITRINE, ".credito-vitrine").get("bottom")).toContain("var(--reserva-de-baixo)");
  });
});
