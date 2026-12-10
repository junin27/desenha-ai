// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInThisContext } from "node:vm";
import { describe, expect, it } from "vitest";

// Spec inicializacao-da-demo, "Menu de contexto bloqueado no quiosque" (13º ciclo, 1ba239fc): o script
// clássico do <head> cancela o menu antes de o módulo carregar, porque a CSP proíbe script inline.
const CAMINHO = resolve(import.meta.dirname, "..", "..", "public", "bloqueio-do-menu.js");

function evento(tipo: string, alvo: Element): boolean {
  const disparado = new Event(tipo, { bubbles: true, cancelable: true });
  alvo.dispatchEvent(disparado);
  return disparado.defaultPrevented;
}

function botaoDireito(alvo: Element): boolean {
  const evento = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
  alvo.dispatchEvent(evento);
  return evento.defaultPrevented;
}

describe("Requisito: menu de contexto cancelado já no carregamento (bloqueio-do-menu.js)", () => {
  it("test_botao_direito_no_carregamento_e_cancelado_antes_do_modulo", () => {
    document.body.innerHTML = '<main id="jogo"><p class="carregando">Carregando as redes…</p></main>';
    runInThisContext(readFileSync(CAMINHO, "utf8"));
    expect(botaoDireito(document.querySelector(".carregando") ?? document.body)).toBe(true);
  });

  it("test_arrastar_e_soltar_na_pagina_e_cancelado_antes_do_modulo", () => {
    document.body.innerHTML = '<main id="jogo"><p class="carregando">Carregando as redes…</p></main>';
    runInThisContext(readFileSync(CAMINHO, "utf8"));
    const alvo = document.querySelector(".carregando") ?? document.body;
    expect(evento("dragover", alvo)).toBe(true);
    expect(evento("drop", alvo)).toBe(true);
  });
});
