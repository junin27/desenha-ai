import { describe, expect, it } from "vitest";
import { apelidoAceito, partidasExibiveis } from "../../src/application/apelido";
import type { PartidaNoPlacar } from "../../src/domain/rodada/pontuacao";

function partida(nome: string): PartidaNoPlacar {
  return { nome, pontos: 100, terminadaEmMs: 1, modo: "mouse" };
}

// spec pontuacao-e-placar, "Placar sem apelido bloqueado gravado" (change correcoes-da-passada-2-do-mantis, B2)
describe("Requisito: Placar sem apelido bloqueado gravado", () => {
  it("test_apelido_ofensivo_gravado_antes_da_regra_fica_fora_do_placar", () => {
    const nomes = partidasExibiveis([partida("Merda Voadora"), partida("Tatu Ligeiro")]).map((p) => p.nome);
    expect(nomes).toEqual(["Tatu Ligeiro"]);
  });

  it("test_apelido_valido_gravado_aparece_no_placar", () => {
    expect(partidasExibiveis([partida("Tatu Ligeiro")])).toHaveLength(1);
  });
});

// spec pontuacao-e-placar, "Placar só com apelidos da lista" (13º ciclo, D22)
describe("Requisito: Placar só com apelidos da lista", () => {
  it("test_partida_com_texto_livre_gravado_antes_fica_fora_do_placar", () => {
    const nomes = partidasExibiveis([partida("Ana"), partida("Seriema Ligeira")]).map((p) => p.nome);
    expect(nomes).toEqual(["Seriema Ligeira"]);
  });
});

describe("Requisito: Placar sem apelido bloqueado gravado (montagem)", () => {
  it("test_placar_lido_do_navegador_passa_pelo_filtro_do_apelido", async () => {
    const { readFileSync } = await import("node:fs");
    const main = readFileSync(new URL("../../src/main.ts", import.meta.url), "utf8");
    expect(main).toContain("informacoesDoPlacar(classes.nomesDasCategorias, placar,");
  });
});

// spec pontuacao-e-placar, "Apelido com caractere visível" (change correcoes-da-passada-2-do-mantis, 7º ciclo)
describe("Requisito: Apelido com caractere visível", () => {
  const codigo = (numero: number): string => String.fromCodePoint(numero);
  it.each([codigo(0x3164).repeat(3), `${codigo(0x2800)} ${codigo(0xffa0)}`])(
    "test_apelido_so_de_preenchedores_e_recusado %s",
    (nome) => {
      const resultado = apelidoAceito(nome);
      expect(resultado.ok ? "aceito" : resultado.erro.codigo).toBe("nome_invalido");
    },
  );

  it.each(["Ana", "123"])("test_apelido_comum_e_aceito %s", (nome) => {
    expect(apelidoAceito(nome).ok).toBe(true);
  });
});
