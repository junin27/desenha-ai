import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { folhasNaOrdemDaCascata } from "./regras-de-css";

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

function modulosTypeScript(pasta = PASTA_DO_APP): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(item.parentPath, item.name);
    if (item.isDirectory()) return modulosTypeScript(caminho);
    return item.name.endsWith(".ts") ? [caminho] : [];
  });
}

const emSrc = (caminho: string): string => relative(PASTA_DO_APP, caminho).replaceAll("\\", "/");

describe("CSS dentro do limite de linhas (D5)", () => {
  it("test_nenhum_css_do_app_passa_de_500_linhas", () => {
    const grandes = folhasDeEstilo()
      .map((caminho) => ({
        arquivo: emSrc(caminho),
        linhas: readFileSync(caminho, "utf8").split("\n").length,
      }))
      .filter(({ linhas }) => linhas > LIMITE_DE_LINHAS);
    expect(grandes).toEqual([]);
  });

  // A ordem da cascata fica num arquivo só: antes ela vinha da ordem dos imports espalhados pelo TypeScript.
  it("test_main_importa_so_a_entrada_e_nenhum_outro_modulo_importa_css", () => {
    const importacoes = modulosTypeScript().flatMap((caminho) =>
      [...readFileSync(caminho, "utf8").matchAll(/^import "([^"]+\.css)";/gm)].map(
        (achado) => `${emSrc(caminho)} -> ${achado[1] ?? ""}`,
      ),
    );
    expect(importacoes).toEqual(["main.ts -> ./estilos.css"]);
  });

  it("test_toda_folha_do_app_entra_pela_entrada_estilos_css", () => {
    const naEntrada = new Set(folhasNaOrdemDaCascata());
    const foraDaEntrada = folhasDeEstilo()
      .map(emSrc)
      .filter((caminho) => caminho !== "estilos.css" && !naEntrada.has(caminho));
    expect(foraDaEntrada).toEqual([]);
  });
});
