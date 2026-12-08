import { describe, expect, it } from "vitest";
import { redeConferida } from "../../src/infrastructure/onnx/integridade-das-redes";
import shaDasRedes from "../../src/infrastructure/onnx/sha256-das-redes.json";

// spec inicializacao-da-demo, "Redes conferidas antes de abrir" (correcoes-da-passada-2-do-mantis, D14)
const BYTES = new TextEncoder().encode("rede de teste");
// SHA de 64 dígitos que não é o dos bytes acima
const SHA_DE_OUTRO_ARQUIVO = "1a9d4b5d0c0b0f4c5b0a6f6c1e0d3a0f6c7d2b8e9a1f3c4d5e6f708192a3b4c5";

async function shaDe(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const resumo = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(resumo, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

describe("Requisito: Redes conferidas antes de abrir", () => {
  it("test_rede_adulterada_deixa_o_classificador_indisponivel", async () => {
    const resultado = await redeConferida("cnn.onnx", BYTES, SHA_DE_OUTRO_ARQUIVO);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.erro.codigo).toBe("classificador_indisponivel");
      expect(resultado.erro.detalhe).toContain("cnn.onnx");
      expect(resultado.erro.detalhe).toContain(SHA_DE_OUTRO_ARQUIVO);
    }
  });

  it("test_rede_integra_abre", async () => {
    const resultado = await redeConferida("lstm.onnx", BYTES, await shaDe(BYTES));
    expect(resultado).toEqual({ ok: true, valor: BYTES });
  });

  it("test_build_tem_sha_das_duas_redes", () => {
    expect(Object.keys(shaDasRedes).sort()).toEqual(["cnn.onnx", "lstm.onnx"]);
    for (const sha of Object.values(shaDasRedes)) expect(sha).toMatch(/^[0-9a-f]{64}$/);
  });
});
