import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Change limpeza-da-revisao-de-codigo, D5 (achados 9 e 15): o ESLint só mede `.ts`, e foi assim que `estilo.css`
// chegou a 1664 linhas e `vitrine.css` a 1004. O limite de arquivo do projeto (500 linhas) vale também para o CSS.
const LIMITE_DE_LINHAS = 500;
const PASTA_DO_APP = resolve(__dirname, "../../src");

function folhasDeEstilo(pasta = PASTA_DO_APP): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(item.parentPath, item.name);
    if (item.isDirectory()) return folhasDeEstilo(caminho);
    return item.name.endsWith(".css") ? [caminho] : [];
  });
}

describe("CSS dentro do limite de linhas (D5)", () => {
  it("test_nenhum_css_do_app_passa_de_500_linhas", () => {
    const grandes = folhasDeEstilo()
      .map((caminho) => ({
        arquivo: relative(PASTA_DO_APP, caminho),
        linhas: readFileSync(caminho, "utf8").split("\n").length,
      }))
      .filter(({ linhas }) => linhas > LIMITE_DE_LINHAS);
    expect(grandes).toEqual([]);
  });
});
