import { describe, expect, it } from "vitest";
import {
  ClassificadorDeGesto,
  classificarGesto,
  DOBRA_ABAIXO,
  ESTICA_ACIMA,
  EstabilizadorDeGesto,
  QUADROS_PARA_TROCAR,
  retidaoDoDedo,
} from "../../../src/domain/mao/gestos";
import type { PontosDaMao } from "../../../src/domain/mao/pontos";
import { maoSintetica } from "./mao-sintetica";

const CINCO = ["polegar", "indicador", "medio", "anelar", "minimo"] as const;

describe("Requisito: Gestos da mão (spec desenho-com-a-mao)", () => {
  it("test_so_o_indicador_esticado_e_lapis", () => {
    expect(classificarGesto(maoSintetica(["indicador"]))).toBe("lapis");
  });

  it("test_polegar_solto_nao_atrapalha_o_lapis", () => {
    expect(classificarGesto(maoSintetica(["indicador", "polegar"]))).toBe("lapis");
  });

  it("test_mao_fechada_e_mover", () => {
    expect(classificarGesto(maoSintetica([]))).toBe("mao_fechada");
  });

  it("test_mao_aberta_e_borracha", () => {
    expect(classificarGesto(maoSintetica([...CINCO]))).toBe("borracha");
  });

  it("test_polegar_para_cima_com_a_mao_fechada_e_joinha", () => {
    expect(classificarGesto(maoSintetica(["polegar"], undefined, { polegarParaCima: true }))).toBe("joinha");
  });

  it("test_polegar_de_lado_com_a_mao_fechada_continua_mover", () => {
    expect(classificarGesto(maoSintetica(["polegar"]))).toBe("mao_fechada");
  });

  it("test_outra_forma_ou_sem_mao_e_nenhum", () => {
    expect(classificarGesto(maoSintetica(["indicador", "medio"]))).toBe("nenhum");
    expect(classificarGesto(undefined)).toBe("nenhum");
    expect(classificarGesto([])).toBe("nenhum");
  });
});

describe("Requisito: Dedo esticado sem oscilar (spec desenho-com-a-mao)", () => {
  /** Indicador com a retidão pedida: três falanges de 0,05 dobradas no meio, a ponta na vertical da base. */
  function indicadorComRetidao(alvo: number): PontosDaMao {
    const mao = [...maoSintetica([])];
    const base = { x: 0.45, y: 0.62 };
    const distancia = alvo * 0.15;
    const meia = distancia / 2;
    const lado = Math.sqrt(Math.max(0, 0.075 * 0.075 - meia * meia));
    mao[5] = base;
    mao[6] = { x: base.x + lado / 2, y: base.y - meia / 2 };
    mao[7] = { x: base.x + lado, y: base.y - meia };
    mao[8] = { x: base.x, y: base.y - distancia };
    return mao;
  }

  it("test_retidao_de_dedo_reto_e_1_e_de_dedo_enrolado_e_baixa", () => {
    expect(retidaoDoDedo(maoSintetica(["indicador"]), "indicador")).toBeCloseTo(1, 5);
    expect(retidaoDoDedo(maoSintetica([]), "indicador")).toBeLessThan(DOBRA_ABAIXO);
  });

  it("test_dedo_na_fronteira_mantem_o_estado_anterior", () => {
    expect([ESTICA_ACIMA, DOBRA_ABAIXO]).toEqual([0.9, 0.75]);
    const classificador = new ClassificadorDeGesto();
    expect(classificador.classificar(maoSintetica(["indicador"]))).toBe("lapis");
    const fronteira = indicadorComRetidao(0.8);
    expect(retidaoDoDedo(fronteira, "indicador")).toBeCloseTo(0.8, 2);
    expect(classificador.classificar(fronteira)).toBe("lapis");
  });

  it("test_dedo_dobrado_na_fronteira_continua_dobrado", () => {
    const classificador = new ClassificadorDeGesto();
    expect(classificador.classificar(maoSintetica([]))).toBe("mao_fechada");
    expect(classificador.classificar(indicadorComRetidao(0.8))).toBe("mao_fechada");
  });
});

describe("Requisito: Gestos da mão — estabilidade de 3 quadros", () => {
  it("test_gesto_so_vale_depois_de_3_quadros_iguais", () => {
    expect(QUADROS_PARA_TROCAR).toBe(3);
    const estabilizador = new EstabilizadorDeGesto();
    expect(estabilizador.registrar("lapis")).toBe("nenhum");
    expect(estabilizador.registrar("lapis")).toBe("nenhum");
    expect(estabilizador.registrar("lapis")).toBe("lapis");
  });

  it("test_um_quadro_ruidoso_nao_troca_o_gesto", () => {
    const estabilizador = new EstabilizadorDeGesto();
    for (let i = 0; i < 3; i++) estabilizador.registrar("lapis");
    expect(estabilizador.registrar("borracha")).toBe("lapis");
    expect(estabilizador.registrar("lapis")).toBe("lapis");
    expect(estabilizador.registrar("borracha")).toBe("lapis");
    expect(estabilizador.registrar("borracha")).toBe("lapis");
    expect(estabilizador.registrar("borracha")).toBe("borracha");
  });
});
