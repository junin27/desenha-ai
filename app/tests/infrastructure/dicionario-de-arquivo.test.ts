import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Buscador } from "../../src/infrastructure/narrador-llama-server";
import { carregarDicionario } from "../../src/infrastructure/dicionario/dicionario-de-arquivo";

// Requisito "Dicionário que não carregou" (spec vazamento-da-palavra-secreta, D28): a falha é um valor, não exceção.
const PASTA_DO_DICIONARIO = resolve(import.meta.dirname, "..", "..", "public", "modelos", "dicionario");

/** Serve os arquivos do dicionário a partir da pasta do projeto, como o servidor do jogo faz. */
const buscarDaPasta: Buscador = (endereco) =>
  Promise.resolve(new Response(readFileSync(resolve(PASTA_DO_DICIONARIO, basename(endereco)), "utf8")));

describe("carregamento do dicionário", () => {
  it("carrega os três arquivos e responde à consulta de palavras", async () => {
    const carregado = await carregarDicionario(buscarDaPasta, "modelos/dicionario");
    expect(carregado.ok).toBe(true);
    if (!carregado.ok) return;
    expect(carregado.valor.existe("vaca")).toBe(true);
    expect(carregado.valor.existe("vaaca")).toBe(false);
  });

  it("arquivo que responde erro HTTP vira falha que nomeia o endereço", async () => {
    const ausente: Buscador = () => Promise.resolve(new Response("", { status: 404 }));
    const carregado = await carregarDicionario(ausente, "modelos/dicionario");
    expect(carregado.ok).toBe(false);
    if (carregado.ok) return;
    expect(carregado.erro.codigo).toBe("dicionario_indisponivel");
    expect(carregado.erro.detalhe).toContain("pt_BR.aff");
  });

  it("rede que cai vira falha, sem derrubar a inicialização", async () => {
    const caiu: Buscador = () => Promise.reject(new TypeError("sem rede"));
    const carregado = await carregarDicionario(caiu, "modelos/dicionario");
    expect(carregado.ok).toBe(false);
  });
});
