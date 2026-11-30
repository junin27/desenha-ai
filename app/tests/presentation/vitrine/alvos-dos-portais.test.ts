import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LADO_DA_IMAGEM, rasterizar } from "../../../src/domain/desenho/rasterizacao";
import { lerDesenhosDaVitrine } from "../../../src/infrastructure/arquivos/desenhos-da-vitrine";
import { ALVOS_LISOS } from "../../../src/presentation/vitrine/alvos-dos-portais";

const TRACOS = resolve(import.meta.dirname, "..", "..", "..", "public", "modelos", "vitrine_tracos.json");

/** Retângulo em unidades de um quadro `lado`×`alto` a partir de um alvo em %. */
function emUnidades(objeto: keyof typeof ALVOS_LISOS, lado: number, alto = lado) {
  const { x, y, largura, altura } = ALVOS_LISOS[objeto];
  return {
    esquerda: (x / 100) * lado,
    topo: (y / 100) * alto,
    direita: ((x + largura) / 100) * lado,
    baixo: ((y + altura) / 100) * alto,
  };
}

describe("Requisito: Corte numa parte lisa do objeto (spec vitrine-da-abertura)", () => {
  it("test_sem_rabisco_no_corte_canto_da_grade_vazio_em_todos_os_desenhos_da_vitrine", () => {
    const lido = lerDesenhosDaVitrine(JSON.parse(readFileSync(TRACOS, "utf8")));
    expect(lido.ok).toBe(true);
    if (!lido.ok) return;
    const r = emUnidades("grade", LADO_DA_IMAGEM);
    for (const { categoria, desenho } of lido.valor.desenhos) {
      const pixels = rasterizar(desenho);
      for (let linha = Math.floor(r.topo); linha < Math.ceil(r.baixo); linha++) {
        for (let coluna = Math.floor(r.esquerda); coluna < Math.ceil(r.direita); coluna++) {
          expect(pixels[linha * LADO_DA_IMAGEM + coluna], `${categoria} (${linha}, ${coluna})`).toBe(0);
        }
      }
    }
  });

  it("test_sem_rabisco_no_corte_folha_mira_a_margem_acima_do_desenho", () => {
    const r = emUnidades("desenho", 100);
    expect(r.topo).toBeGreaterThanOrEqual(3); // abaixo da curva da borda
    expect(r.baixo).toBeLessThanOrEqual(8 - 0.5); // acima do desenho, que começa em 8%
  });

  it("test_sem_rabisco_no_corte_resposta_mira_acima_da_palavra", () => {
    const r = emUnidades("saida", 100);
    expect(r.topo).toBeGreaterThanOrEqual(10);
    expect(r.baixo).toBeLessThanOrEqual(30);
  });

  it("test_cabeca_do_ze_leva_a_pele_testa_entre_os_olhos_abaixo_do_cabelo_e_acima_do_nariz", () => {
    const r = emUnidades("cabeca", 200, 230);
    // rosto: elipse (100, 102) com raios 44 e 42
    for (const [x, y] of [
      [r.esquerda, r.topo],
      [r.direita, r.topo],
      [r.esquerda, r.baixo],
      [r.direita, r.baixo],
    ] as const) {
      expect(((x - 100) / 44) ** 2 + ((y - 102) / 42) ** 2).toBeLessThan(1);
    }
    expect(r.topo).toBeGreaterThan(92); // pontas do cabelo e chapéu vão até y 92
    expect(r.baixo).toBeLessThan(104); // nariz começa em y 104
    expect(r.esquerda).toBeGreaterThan(92); // olho esquerdo (arregalado) vai até x 92
    expect(r.direita).toBeLessThan(108); // olho direito começa em x 108
  });
});
