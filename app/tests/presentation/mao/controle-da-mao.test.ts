import { beforeEach, describe, expect, it } from "vitest";
import type { DetectorDeMao } from "../../../src/application/portas";
import type { Ponto } from "../../../src/domain/desenho/desenho";
import type { PontosDaMao } from "../../../src/domain/mao/pontos";
import type { Ferramenta } from "../../../src/presentation/captura-do-desenho";
import { ControleDaMao, type QuadroParaAMao } from "../../../src/presentation/mao/controle-da-mao";
import { maoSintetica } from "../../domain/mao/mao-sintetica";

/** Devolve, a cada quadro, a próxima mão da fila (ou a última, repetida). */
class DetectorFalso implements DetectorDeMao {
  fila: (PontosDaMao | undefined)[] = [];
  detectar(): PontosDaMao | undefined {
    return this.fila.length > 1 ? this.fila.shift() : this.fila[0];
  }
}

/** Registra o que o controle pediu ao quadro. */
class QuadroEspiao implements QuadroParaAMao {
  readonly passos: string[] = [];
  ferramenta: Ferramenta = "lapis";
  usar(ferramenta: Ferramenta): void {
    this.ferramenta = ferramenta;
    this.passos.push(`usar:${ferramenta}`);
  }
  comecarEm(ponto: Ponto): void {
    this.passos.push(`comecar:${ponto.map(Math.round).join(",")}`);
  }
  continuarEm(ponto: Ponto): void {
    this.passos.push(`continuar:${ponto.map(Math.round).join(",")}`);
  }
  terminar(): void {
    this.passos.push("terminar");
  }
  apontar(ponto: Ponto | undefined): void {
    this.passos.push(ponto === undefined ? "apontar:nada" : "apontar");
  }
}

const APONTANDO = maoSintetica(["indicador"]);
const FECHADA = maoSintetica([]);
const ABERTA = maoSintetica(["polegar", "indicador", "medio", "anelar", "minimo"]);
const JOINHA = maoSintetica(["polegar"], undefined, { polegarParaCima: true });

let detector: DetectorFalso;
let quadro: QuadroEspiao;
let limpezas: number;
let controle: ControleDaMao;

function quadros(n: number, inicioMs = 0, passoMs = 100): void {
  for (let i = 0; i < n; i++) controle.quadroNovo(inicioMs + i * passoMs);
}

beforeEach(() => {
  detector = new DetectorFalso();
  quadro = new QuadroEspiao();
  limpezas = 0;
  controle = new ControleDaMao(quadro, detector, () => (limpezas += 1));
});

describe("Requisito: Lápis pelo dedo (spec desenho-com-a-mao)", () => {
  it("test_indicador_desenha_depois_de_3_quadros_e_continua", () => {
    detector.fila = [APONTANDO];
    quadros(5);
    expect(quadro.passos.filter((p) => p.startsWith("usar") || p.startsWith("comecar"))).toHaveLength(2);
    expect(quadro.passos).toContain("usar:lapis");
    expect(quadro.passos.filter((p) => p.startsWith("continuar")).length).toBeGreaterThanOrEqual(2);
  });

  it("test_fechar_a_mao_termina_o_traco", () => {
    detector.fila = [APONTANDO, APONTANDO, APONTANDO, APONTANDO, FECHADA];
    quadros(9);
    expect(quadro.passos).toContain("terminar");
  });

  it("test_mao_some_termina_o_traco_e_esconde_o_lapis", () => {
    detector.fila = [APONTANDO, APONTANDO, APONTANDO, APONTANDO, undefined];
    quadros(12);
    expect(quadro.passos).toContain("terminar");
    expect(quadro.passos.at(-1)).toBe("apontar:nada");
  });

  it("test_estado_mostra_o_gesto_para_a_miniatura", () => {
    detector.fila = [APONTANDO];
    quadros(3);
    expect(controle.quadroNovo(400).gesto).toBe("lapis");
  });
});

describe("Requisito: Mão fechada levanta o lápis (spec desenho-com-a-mao)", () => {
  it("test_mao_fechada_move_sem_desenhar", () => {
    detector.fila = [FECHADA];
    quadros(6);
    expect(quadro.passos.some((p) => p.startsWith("comecar"))).toBe(false);
    expect(quadro.passos.at(-1)).toBe("apontar");
  });

  it("test_esticar_o_indicador_depois_de_mover_volta_a_desenhar", () => {
    detector.fila = [FECHADA, FECHADA, FECHADA, FECHADA, APONTANDO];
    quadros(10);
    expect(quadro.passos).toContain("usar:lapis");
    expect(quadro.passos.some((p) => p.startsWith("comecar"))).toBe(true);
  });
});

describe("Requisito: Borracha pela mão aberta (spec desenho-com-a-mao)", () => {
  it("test_mao_aberta_usa_a_borracha_e_apaga", () => {
    detector.fila = [ABERTA];
    quadros(4);
    expect(quadro.passos).toContain("usar:borracha");
    expect(quadro.passos.some((p) => p.startsWith("comecar"))).toBe(true);
  });
});

describe("Requisito: Limpar com o polegar para cima (spec desenho-com-a-mao)", () => {
  it("test_joinha_parado_3s_limpa_uma_vez", () => {
    detector.fila = [JOINHA];
    quadros(40, 0, 100); // 4 s
    expect(limpezas).toBe(1);
  });

  it("test_mao_aberta_parada_nao_limpa", () => {
    detector.fila = [ABERTA];
    quadros(40, 0, 100);
    expect(limpezas).toBe(0);
  });

  it("test_fracao_do_anel_cresce", () => {
    detector.fila = [JOINHA];
    quadros(3, 0, 100);
    const meio = controle.quadroNovo(1800).fracaoDaLimpeza;
    expect(meio).toBeGreaterThan(0.3);
    expect(meio).toBeLessThan(1);
  });
});

describe("Requisito: Tolerância a falhas da detecção (spec desenho-com-a-mao)", () => {
  it("test_mao_perdida_por_200ms_nao_divide_o_traco", () => {
    // 33 ms por quadro: 4 quadros com lápis, 6 sem mão (~200 ms), e a mão volta
    detector.fila = [
      ...Array<PontosDaMao>(4).fill(APONTANDO),
      ...Array<undefined>(6).fill(undefined),
      APONTANDO,
    ];
    quadros(16, 0, 33);
    expect(quadro.passos.filter((p) => p.startsWith("comecar"))).toHaveLength(1);
    expect(quadro.passos).not.toContain("terminar");
  });

  it("test_mao_some_por_400ms_termina_o_traco", () => {
    detector.fila = [...Array<PontosDaMao>(4).fill(APONTANDO), undefined];
    quadros(20, 0, 33);
    expect(quadro.passos).toContain("terminar");
  });
});

// A troca pelo seletor saiu (duracao-modo-e-rankings, D4); a forçada pela falta de câmera continua no meio da rodada.
describe("Requisito: Sem câmera, o jogo segue no Mouse (troca forçada no meio da rodada)", () => {
  it("test_parar_termina_o_traco_em_andamento", () => {
    detector.fila = [APONTANDO];
    quadros(5);
    controle.parar();
    expect(quadro.passos.at(-2)).toBe("terminar");
    expect(quadro.passos.at(-1)).toBe("apontar:nada");
  });
});
