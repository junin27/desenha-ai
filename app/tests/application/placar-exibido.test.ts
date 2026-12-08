import { describe, expect, it } from "vitest";
import { partidasExibiveis } from "../../src/application/apelido";
import type { PartidaNoPlacar } from "../../src/domain/rodada/pontuacao";

function partida(nome: string): PartidaNoPlacar {
  return { nome, pontos: 100, terminadaEmMs: 1, modo: "mouse" };
}

// spec pontuacao-e-placar, "Placar sem apelido bloqueado gravado" (change correcoes-da-passada-2-do-mantis, B2)
describe("Requisito: Placar sem apelido bloqueado gravado", () => {
  it("test_apelido_ofensivo_gravado_antes_da_regra_fica_fora_do_placar", () => {
    const nomes = partidasExibiveis([partida("Merda Voadora"), partida("Ana")]).map((p) => p.nome);
    expect(nomes).toEqual(["Ana"]);
  });

  it("test_apelido_valido_gravado_aparece_no_placar", () => {
    expect(partidasExibiveis([partida("Cuscuz")])).toHaveLength(1);
  });
});

describe("Requisito: Placar sem apelido bloqueado gravado (montagem)", () => {
  it("test_placar_lido_do_navegador_passa_pelo_filtro_do_apelido", async () => {
    const { readFileSync } = await import("node:fs");
    const main = readFileSync(new URL("../../src/main.ts", import.meta.url), "utf8");
    expect(main).toContain("partidasExibiveis(placar.ler())");
  });
});
