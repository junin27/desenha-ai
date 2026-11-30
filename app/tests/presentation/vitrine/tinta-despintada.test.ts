// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { ATRASO_DA_CARGA } from "../../../src/presentation/vitrine/controle-da-historia";
import {
  criarTintaDespintada,
  DURACAO_DO_DESPINTAR,
  LARGURA_DA_PINCELADA,
  PINCELADAS,
} from "../../../src/presentation/vitrine/tinta-despintada";

type Ponto = readonly [number, number];

function distanciaAoSegmento([px, py]: Ponto, [ax, ay]: Ponto, [bx, by]: Ponto): number {
  const dx = bx - ax,
    dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function coberto(ponto: Ponto): boolean {
  return PINCELADAS.some((pincelada) =>
    pincelada.slice(1).some((b, i) => {
      const a = pincelada[i];
      return a !== undefined && distanciaAoSegmento(ponto, a, b) <= LARGURA_DA_PINCELADA / 2;
    }),
  );
}

describe("Requisito: Tinta despintada no portal do ô (spec vitrine-da-abertura)", () => {
  it("test_marrom_despintado_as_pinceladas_cobrem_a_tela_inteira_antes_de_sumir", () => {
    for (let x = 0; x <= 1600; x += 20) {
      for (let y = 0; y <= 900; y += 20) expect(coberto([x, y]), `(${x}, ${y})`).toBe(true);
    }
  });

  it("test_marrom_despintado_nenhuma_pincelada_resta_quando_os_elementos_entram", () => {
    expect(DURACAO_DO_DESPINTAR).toBeLessThanOrEqual(ATRASO_DA_CARGA);
  });

  it("test_marrom_despintado_uma_pincelada_por_traco_desenhavel", () => {
    const svg = criarTintaDespintada();
    const tracos = svg.querySelectorAll('path[data-parte="pincelada"]');
    expect(tracos.length).toBe(PINCELADAS.length);
    expect(PINCELADAS.length).toBeGreaterThanOrEqual(6);
    expect(svg.classList.contains("tinta-despintada")).toBe(true);
  });
});
