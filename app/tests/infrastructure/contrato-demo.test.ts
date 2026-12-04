import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enderecosDoZe } from "../../src/infrastructure/enderecos-do-ze";
import {
  CONFIGURACAO_PADRAO,
  MAXIMO_DE_TOKENS_NOVOS,
  PENALIDADE_DE_REPETICAO,
  TEMPERATURA,
} from "../../src/infrastructure/narrador-llama-server";

// Spec `inicializacao-da-demo`, "Configuração da demo numa fonte só" (limpeza-da-revisao-de-codigo, D4).
interface ContratoDaDemo {
  host: string;
  porta_do_destilado: number;
  porta_do_base: number;
  maximo_de_tokens_por_fala: number;
  temperatura: number;
  penalidade_de_repeticao: number;
  segundos_maximos_da_fala: number;
}

const contrato = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "..", "..", "..", "contratos", "demo.json"), "utf8"),
) as ContratoDaDemo;

describe("Requisito: Configuração da demo numa fonte só (spec inicializacao-da-demo)", () => {
  it("test_narrador_com_a_url_os_tokens_a_temperatura_e_o_limite_do_contrato", () => {
    expect(CONFIGURACAO_PADRAO.endereco).toBe(
      `http://${contrato.host}:${String(contrato.porta_do_destilado)}`,
    );
    expect(CONFIGURACAO_PADRAO.limiteMs).toBe(contrato.segundos_maximos_da_fala * 1000);
    expect(MAXIMO_DE_TOKENS_NOVOS).toBe(contrato.maximo_de_tokens_por_fala);
    expect(TEMPERATURA).toBe(contrato.temperatura);
    expect(PENALIDADE_DE_REPETICAO).toBe(contrato.penalidade_de_repeticao);
  });

  it("test_enderecos_do_ze_nas_portas_do_contrato", () => {
    expect(enderecosDoZe("")).toEqual({
      destilado: `http://${contrato.host}:${String(contrato.porta_do_destilado)}`,
      base: `http://${contrato.host}:${String(contrato.porta_do_base)}`,
    });
  });
});
