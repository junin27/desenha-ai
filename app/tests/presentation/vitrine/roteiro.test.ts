import { describe, expect, it } from "vitest";
import { PORTAIS } from "../../../src/presentation/vitrine/animacao-da-vitrine";
import {
  DURACAO_DA_HISTORIA,
  INICIO_DOS_CAPITULOS,
  PARADAS_DOS_CAPITULOS,
} from "../../../src/presentation/vitrine/controle-da-historia";
import {
  DURACAO_DO_PORTAL,
  FOLGA_DA_PARADA,
  TEMPO_DOS_PORTAIS,
} from "../../../src/presentation/vitrine/roteiro";

// Change limpeza-da-revisao-de-codigo, D6 (achado 10): início, parada e portal de cada capítulo saem de uma
// tabela só. Os números são os do roteiro aprovado (protótipo 16): derivar não pode mudar nada na tela.
describe("roteiro da vitrine numa tabela (achado 10)", () => {
  it("test_inicios_derivados_iguais_ao_roteiro_aprovado", () => {
    expect(INICIO_DOS_CAPITULOS).toEqual({
      abertura: 0,
      jogo: 6.2,
      desenho: 13,
      cnn: 20.3,
      lstm: 27.3,
      ze: 34.3,
      destilacao: 41.3,
      qlora: 48.3,
      quantizacao: 55.3,
      engenharia: 62.3,
      convite: 69.3,
    });
    expect(DURACAO_DA_HISTORIA).toBe(75);
  });

  it("test_paradas_derivadas_iguais_ao_roteiro_aprovado", () => {
    expect(PARADAS_DOS_CAPITULOS).toEqual([
      4.45, 11.25, 18.55, 25.55, 32.55, 39.55, 46.55, 53.55, 60.55, 67.55, 75,
    ]);
  });

  it("test_cada_portal_usa_o_tempo_da_tabela_e_o_capitulo_seguinte_comeca_depois_dele", () => {
    for (const portal of PORTAIS) {
      expect(portal.t).toBe(TEMPO_DOS_PORTAIS[portal.fora]);
      expect(INICIO_DOS_CAPITULOS[portal.dentro]).toBeCloseTo(portal.t + DURACAO_DO_PORTAL, 10);
      expect(PARADAS_DOS_CAPITULOS).toContainEqual(Number((portal.t - FOLGA_DA_PARADA).toFixed(2)));
    }
  });
});
