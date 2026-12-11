import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SINONIMOS_DA_CATEGORIA } from "../src/domain/rodada/sinonimos-da-categoria";

// Spec vazamento-da-palavra-secreta, "Sinônimo e tradução da secreta vazam" (D29).
// O JSON é gerado por `desenha_ml.contratos`; a constante do TypeScript tem de ser igual a ele.
interface ContratoDosSinonimos {
  versao: number;
  categorias: Record<string, string[]>;
}

const RAIZ_DO_PROJETO = resolve(import.meta.dirname, "..", "..");

describe("contrato dos sinônimos da categoria (Python → TypeScript)", () => {
  const contrato = JSON.parse(
    readFileSync(resolve(RAIZ_DO_PROJETO, "contratos", "sinonimos_da_categoria.json"), "utf8"),
  ) as ContratoDosSinonimos;

  it("a constante do TypeScript é igual ao JSON gerado pelo Python", () => {
    expect(contrato.versao).toBe(1);
    expect(SINONIMOS_DA_CATEGORIA).toEqual(contrato.categorias);
  });

  it("celeiro não tem paiol nem tulha, e violão tem violonista", () => {
    expect(SINONIMOS_DA_CATEGORIA.celeiro).not.toContain("paiol");
    expect(SINONIMOS_DA_CATEGORIA.celeiro).not.toContain("tulha");
    expect(SINONIMOS_DA_CATEGORIA["violão"]).toContain("violonista");
  });
});
