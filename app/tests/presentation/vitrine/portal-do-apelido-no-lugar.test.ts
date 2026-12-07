import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Change limpeza-da-revisao-de-codigo, D10 (pedido do usuário em 07/12): durante o portal do "Jogar", a tela de
// apelido ficava em `position: fixed; inset: 0` e pulava para o lugar normal no último quadro (em 1920x1080 o campo
// andava 122 px). O happy-dom não calcula layout: o teste confere a regra, e a medição no navegador, as posições.
const PASTA_DO_APP = resolve(__dirname, "../../../src");

function cssDoApp(pasta = PASTA_DO_APP): string {
  return readdirSync(pasta, { withFileTypes: true })
    .map((item) => {
      const caminho = join(item.parentPath, item.name);
      if (item.isDirectory()) return cssDoApp(caminho);
      return item.name.endsWith(".css") ? readFileSync(caminho, "utf8") : "";
    })
    .join("\n");
}

/** Corpo das regras cujo seletor é exatamente `seletor` (sem media query aninhada). */
function regras(css: string, seletor: string): string[] {
  const escapado = seletor.replace(/[.*+?^${}()|[\]\\:]/g, "\\$&");
  return [...css.matchAll(new RegExp(`(?:^|\\n)\\s*${escapado}\\s*\\{([^}]*)\\}`, "g"))].map(
    (m) => m[1] ?? "",
  );
}

describe("Requisito: Tela de apelido no lugar final durante o portal (vitrine-da-abertura)", () => {
  const css = cssDoApp();

  it("test_em_portal_nao_tira_a_tela_de_apelido_do_lugar", () => {
    const corpos = regras(css, ".em-portal");
    expect(corpos.length).toBeGreaterThan(0);
    for (const corpo of corpos) {
      expect(corpo).not.toMatch(/position\s*:\s*fixed/);
      expect(corpo).not.toMatch(/\binset\s*:/);
      expect(corpo).not.toMatch(/padding\s*:/);
    }
  });

  it("test_fundo_de_papel_cobre_a_vitrine_atras_do_apelido", () => {
    const [fundo] = regras(css, ".em-portal::before");
    expect(fundo).toMatch(/position\s*:\s*fixed/);
    expect(fundo).toMatch(/inset\s*:\s*0/);
    expect(fundo).toMatch(/background\s*:\s*var\(--papel\)/);
    expect(fundo).toMatch(/z-index\s*:\s*-1/);
  });
});
