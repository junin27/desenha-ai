import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Spec layout-responsivo, "Voltar à história sem cobrir o título em tela baixa" (achado 09, visto ao medir o
// achado 06 da auditoria de UX): em 1280x600 o botão fixo no canto de cima à esquerda cobria o título do apelido.
// O happy-dom não calcula layout; a geometria foi medida em Chrome headless.
const CSS = readFileSync(new URL("../../../src/presentation/vitrine/vitrine.css", import.meta.url), "utf8");

describe("Requisito: Voltar à história sem cobrir o título em tela baixa (spec layout-responsivo)", () => {
  it("test_tela_larga_e_baixa_o_botao_vai_para_o_canto_da_direita", () => {
    const inicio = CSS.indexOf("@media (min-width: 901px) and (max-height: 650px)");
    expect(inicio).toBeGreaterThanOrEqual(0);
    const regra = /\.voltar-a-historia\s*\{([^}]*)\}/.exec(CSS.slice(inicio))?.[1] ?? "";
    expect(regra).toMatch(/left:\s*auto/);
    expect(regra).toMatch(/right:\s*\d/);
  });
});
