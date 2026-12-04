import { describe, expect, it } from "vitest";
import {
  ATALHOS_DE_DURACAO,
  criarDuracao,
  DURACAO_ILIMITADA,
  DURACAO_PADRAO,
} from "../../../src/domain/rodada/duracao";

// Spec `duracao-da-rodada` (change duracao-modo-e-rankings, D1).
describe("Requisito: Duração livre entre 5 e 300 segundos", () => {
  it.each([5, 45, 300])("test_duracao_valida_aceita_%s_segundos", (segundos) => {
    expect(criarDuracao(segundos)).toEqual({ ok: true, valor: { tipo: "limitada", segundos } });
  });

  it.each([3, 4, 301, 4.5, Number.NaN])(
    "test_duracao_invalida_recusa_%s_com_o_valor_no_detalhe",
    (segundos) => {
      const resultado = criarDuracao(segundos);
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) {
        expect(resultado.erro.codigo).toBe("duracao_invalida");
        expect(resultado.erro.detalhe).toContain(String(segundos));
        expect(resultado.erro.detalhe).toContain("5 a 300");
      }
    },
  );
});

describe("Requisito: Escolha da duração na tela do apelido", () => {
  it("test_duracao_padrao_de_20_segundos", () => {
    expect(DURACAO_PADRAO).toEqual({ tipo: "limitada", segundos: 20 });
  });

  it("test_atalhos_de_10_20_30_e_60_segundos", () => {
    expect(ATALHOS_DE_DURACAO).toEqual([10, 20, 30, 60]);
  });

  it("test_duracao_ilimitada_e_um_caso_explicito", () => {
    expect(DURACAO_ILIMITADA).toEqual({ tipo: "ilimitada" });
  });
});
