// @vitest-environment happy-dom
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runInThisContext } from "node:vm";
import { describe, expect, it } from "vitest";

// Spec inicializacao-da-demo, "Menu de contexto bloqueado no quiosque" (13º ciclo, 1ba239fc): o script clássico
// tem de sair no build e vir no <head>, antes do módulo do jogo; a CSP (script-src 'self') o deixa rodar.
const RAIZ_DO_APP = resolve(import.meta.dirname, "..", "..");
const HTML = readFileSync(join(RAIZ_DO_APP, "dist", "index.html"), "utf8");

describe("Requisito: menu de contexto cancelado no build (bloqueio-do-menu.js)", () => {
  it("test_script_classico_sai_no_build_junto_do_jogo", () => {
    expect(existsSync(join(RAIZ_DO_APP, "dist", "bloqueio-do-menu.js"))).toBe(true);
  });

  it("test_script_classico_vem_no_head_antes_do_modulo", () => {
    const posicaoDoScript = HTML.indexOf('src="./bloqueio-do-menu.js"');
    const posicaoDoModulo = HTML.indexOf('type="module"');
    expect(posicaoDoScript).toBeGreaterThan(-1);
    expect(posicaoDoScript).toBeLessThan(posicaoDoModulo);
    expect(posicaoDoScript).toBeLessThan(HTML.indexOf("</head>"));
  });

  // Achado 0cebfcf8 (14º ciclo): o script que sai no build tem de cancelar soltar arquivo na página.
  it("test_script_do_dist_cancela_arrastar_e_soltar", () => {
    document.body.innerHTML = '<main id="jogo"><p class="carregando">Carregando as redes…</p></main>';
    runInThisContext(readFileSync(join(RAIZ_DO_APP, "dist", "bloqueio-do-menu.js"), "utf8"));
    const alvo = document.querySelector(".carregando") ?? document.body;
    const soltar = new Event("drop", { bubbles: true, cancelable: true });
    alvo.dispatchEvent(soltar);
    expect(soltar.defaultPrevented).toBe(true);
  });
});
