import { describe, expect, it } from "vitest";
import { aproximar, type EstadoDoMovimento } from "../../../src/domain/vitrine/movimento";

const QUADRO = 1 / 60;
const MAXIMA = 1.8;

/** Roda `segundos` de quadros e devolve as posições, a começar pela inicial. */
function percorrer(
  alvo: number,
  segundos: number,
  inicio: EstadoDoMovimento = { posicao: 0, velocidade: 0 },
) {
  const posicoes = [inicio.posicao];
  let estado = inicio;
  for (let t = 0; t < segundos; t += QUADRO) {
    estado = aproximar(estado, alvo, QUADRO, MAXIMA);
    posicoes.push(estado.posicao);
  }
  return { posicoes, final: estado };
}

const passos = (posicoes: readonly number[]): number[] =>
  posicoes.slice(1).map((p, i) => Math.abs(p - (posicoes[i] ?? p)));

describe("Requisito: Passagem acelera e freia (spec vitrine-da-abertura)", () => {
  it("test_sai_do_repouso_devagar", () => {
    const [primeiro] = passos(percorrer(1.75, QUADRO).posicoes);
    expect(primeiro).toBeLessThan(0.25 * MAXIMA * QUADRO);
  });

  it("test_chega_exatamente_ao_alvo_e_para", () => {
    const { final } = percorrer(1.75, 5);
    expect(final).toEqual({ posicao: 1.75, velocidade: 0 });
  });

  it("test_nunca_passa_do_alvo_e_nao_anda_para_tras", () => {
    const { posicoes } = percorrer(1.75, 5);
    posicoes.forEach((p, i) => {
      expect(p).toBeLessThanOrEqual(1.75);
      if (i > 0) expect(p).toBeGreaterThanOrEqual(posicoes[i - 1] ?? 0);
    });
  });

  it("test_respeita_a_velocidade_maxima", () => {
    const maior = Math.max(...passos(percorrer(20, 10).posicoes));
    expect(maior / QUADRO).toBeLessThanOrEqual(MAXIMA * 1.05);
    expect(maior / QUADRO).toBeGreaterThan(MAXIMA * 0.9);
  });

  it("test_freia_ao_chegar_sem_tranco", () => {
    const lista = passos(percorrer(1.75, 5).posicoes).filter((passo) => passo > 0);
    const maior = Math.max(...lista);
    expect(lista.at(-1) ?? Infinity).toBeLessThan(maior / 3);
  });

  it("test_alvo_para_tras_e_simetrico", () => {
    const { final } = percorrer(-3, 6, { posicao: 0, velocidade: 0 });
    expect(final).toEqual({ posicao: -3, velocidade: 0 });
  });

  it("test_sem_tempo_nao_anda", () => {
    const estado = { posicao: 1, velocidade: 0.5 };
    expect(aproximar(estado, 4, 0, MAXIMA)).toEqual(estado);
  });
});
