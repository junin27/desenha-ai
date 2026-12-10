import { existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Requisito "Charada só com palavras do dicionário" (D28): os três arquivos do dicionário vão para o build, para o
// jogo carregá-los offline. Roda em `npm run test:dist`, que faz o build antes.
const PASTA_DO_DICIONARIO = join(resolve(import.meta.dirname, "..", ".."), "dist", "modelos", "dicionario");
const ARQUIVOS = ["pt_BR.aff", "pt_BR.dic", "regionais.txt"] as const;

describe("Requisito: Charada só com palavras do dicionário — build", () => {
  it("test_os_tres_arquivos_do_dicionario_estao_no_build", () => {
    for (const arquivo of ARQUIVOS) {
      const caminho = join(PASTA_DO_DICIONARIO, arquivo);
      expect(existsSync(caminho), caminho).toBe(true);
      expect(statSync(caminho).size, caminho).toBeGreaterThan(0);
    }
  });
});
