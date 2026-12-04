import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// As medidas e as folhas da auditoria de UX (rodada 2) que sustentam os testes de layout-da-rodada-2.test.ts.

describe("Requisito: Integridade das evidências da rodada 2", () => {
  const pasta = new URL("../../../docs/auditoria-ux/rodada-2/", import.meta.url);
  const ler = (nome: string) => readFileSync(new URL(nome, pasta));

  it("test_tabela_cobre_as_20_resolucoes_e_confere_os_choques_de_antes", () => {
    const linhas = [
      ...ler("README.md")
        .toString()
        .matchAll(/^\| (\d+x\d+) \| \d+ → 0 \| (\d+) → \d+ \|/gm),
    ];
    const arquivos = readdirSync(new URL("medidas-sobreposicao/", pasta)).filter((nome) =>
      nome.endsWith(".json"),
    );
    expect(linhas).toHaveLength(20);
    expect(linhas.map((linha) => `${String(linha[1])}.json`).sort()).toEqual(arquivos.sort());
    for (const [, resolucao, total] of linhas) {
      const medida = JSON.parse(ler(`medidas-sobreposicao/${String(resolucao)}.json`).toString()) as {
        telas: Record<string, { choques: string[] }>;
      };
      expect(Object.keys(medida.telas)).toHaveLength(18);
      expect(Object.values(medida.telas).reduce((soma, tela) => soma + tela.choques.length, 0)).toBe(
        Number(total),
      );
    }
  });

  it("test_folhas_das_18_telas_e_estados_rolados_conferem_com_as_somas_publicadas", () => {
    const arquivos = readdirSync(new URL("folhas-depois/", pasta))
      .filter((nome) => nome.endsWith(".jpg"))
      .sort();
    const telas = arquivos.filter((nome) => !nome.includes("-rolada"));
    expect(telas.map((nome) => Number(nome.slice(0, 2)))).toEqual(
      Array.from({ length: 18 }, (_, i) => i + 1),
    );
    const somas = arquivos.map(
      (nome) =>
        createHash("sha256")
          .update(ler("folhas-depois/" + nome))
          .digest("hex") +
        "  " +
        nome,
    );
    expect(ler("folhas-depois/SHA256SUMS").toString().trimEnd().split(/\r?\n/)).toEqual(somas);
  });
});
