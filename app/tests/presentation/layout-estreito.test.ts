import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Spec layout-responsivo. O happy-dom não calcula layout: aqui se prova que as regras existem no CSS; a
// geometria real (nada fora da tela) é medida em navegador por `scripts/medir_layout.mjs`.
const CAMINHO = new URL("../../src/presentation/layout-estreito.css", import.meta.url);
const LARGURA_MAXIMA_DA_FAIXA_ESTREITA = 900;
const ALVO_MINIMO_DE_TOQUE = 44;

function lerCss(): string {
  return existsSync(CAMINHO) ? readFileSync(CAMINHO, "utf8") : "";
}

/** Conteúdo do bloco `@media (max-width: 900px) { ... }` (chaves casadas). */
function blocoDaFaixaEstreita(css: string): string {
  const inicio = css.indexOf(`@media (max-width: ${LARGURA_MAXIMA_DA_FAIXA_ESTREITA}px)`);
  if (inicio < 0) return "";
  let nivel = 0;
  for (let posicao = css.indexOf("{", inicio); posicao < css.length; posicao++) {
    if (css[posicao] === "{") nivel++;
    if (css[posicao] === "}" && --nivel === 0) return css.slice(css.indexOf("{", inicio) + 1, posicao);
  }
  return "";
}

/** Corpo da regra cujo seletor contém `seletor`, dentro de `css`, ou "" se não houver. */
function regra(css: string, seletor: string): string {
  const achado = new RegExp(`${seletor.replace(/[.*+?^${}()|[\]\]/g, "\$&")}[^{}]*\{([^}]*)\}`).exec(css);
  return achado?.[1] ?? "";
}

describe("Requisito: Nada fora da tela na faixa estreita (spec layout-responsivo)", () => {
  it("test_nada_fora_da_tela_arquivo_de_layout_estreito_com_media_de_900px", () => {
    expect(existsSync(CAMINHO)).toBe(true);
    expect(blocoDaFaixaEstreita(lerCss()).length).toBeGreaterThan(0);
  });

  it("test_nada_fora_da_tela_arquivo_importado_depois_do_estilo_principal", () => {
    const principal = readFileSync(new URL("../../src/main.ts", import.meta.url), "utf8");
    const estilo = principal.indexOf('import "./estilo.css"');
    const estreito = principal.indexOf('import "./presentation/layout-estreito.css"');
    expect(estilo).toBeGreaterThanOrEqual(0);
    expect(estreito).toBeGreaterThan(estilo);
  });
});

export { ALVO_MINIMO_DE_TOQUE, blocoDaFaixaEstreita, lerCss, regra };
