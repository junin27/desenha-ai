import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { carregarDicionario } from "../../src/infrastructure/dicionario/dicionario-de-arquivo";
import type { Buscador } from "../../src/infrastructure/narrador-llama-server";

// Requisito "Charada só com palavras do dicionário" (D28): o carregamento e as consultas cabem no tempo do jogo.
const PASTA_DO_DICIONARIO = resolve(import.meta.dirname, "..", "..", "public", "modelos", "dicionario");
const LIMITE_DO_CARREGAMENTO_MS = 2000;
const CONSULTAS = 1000;
const LIMITE_DAS_CONSULTAS_MS = 1000;
const PALAVRAS_DE_AMOSTRA = ["vacas", "descansa", "vaaca", "nao", "zigue-zague", "bão", "riavaca", "d'água"];

const buscarDaPasta: Buscador = (endereco) =>
  Promise.resolve(new Response(readFileSync(resolve(PASTA_DO_DICIONARIO, basename(endereco)), "utf8")));

describe("desempenho do dicionário", () => {
  it("test_carregar_e_indexar_o_dicionario_fica_abaixo_de_dois_segundos", async () => {
    const inicio = performance.now();
    const carregado = await carregarDicionario(buscarDaPasta, "modelos/dicionario");
    const decorrido = performance.now() - inicio;
    expect(carregado.ok).toBe(true);
    expect(decorrido).toBeLessThan(LIMITE_DO_CARREGAMENTO_MS);
  });

  it("test_mil_consultas_ficam_abaixo_de_um_segundo", async () => {
    const carregado = await carregarDicionario(buscarDaPasta, "modelos/dicionario");
    if (!carregado.ok) throw new Error(carregado.erro.detalhe);
    const consulta = carregado.valor;
    const inicio = performance.now();
    for (let indice = 0; indice < CONSULTAS; indice++) {
      consulta.existe(PALAVRAS_DE_AMOSTRA[indice % PALAVRAS_DE_AMOSTRA.length] ?? "");
    }
    expect(performance.now() - inicio).toBeLessThan(LIMITE_DAS_CONSULTAS_MS);
  });
});
