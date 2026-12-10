// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { instalarBloqueioDoMenuDeContexto } from "../../src/presentation/bloqueio-do-menu-de-contexto";

// Achado 1ba239fc (13º ciclo): o menu de contexto nativo (Inspecionar, Salvar imagem) fica bloqueado no quiosque.
function botaoDireito(alvo: Element): boolean {
  const evento = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
  alvo.dispatchEvent(evento);
  return evento.defaultPrevented;
}

// Achado 0cebfcf8 (14º ciclo): arrastar um arquivo ou link para a página navegaria para fora do jogo no quiosque.
function evento(tipo: string, alvo: Element): boolean {
  const disparado = new Event(tipo, { bubbles: true, cancelable: true });
  alvo.dispatchEvent(disparado);
  return disparado.defaultPrevented;
}

beforeEach(() => {
  document.body.innerHTML =
    '<main id="jogo"><p class="carregando">Carregando as redes…</p><canvas></canvas></main>';
  instalarBloqueioDoMenuDeContexto(document);
});

describe("Requisito: menu de contexto bloqueado no quiosque (spec inicializacao-da-demo)", () => {
  it("test_botao_direito_no_carregamento_nao_abre_o_menu", () => {
    expect(botaoDireito(document.querySelector(".carregando") ?? document.body)).toBe(true);
  });

  it("test_botao_direito_no_quadro_de_desenho_nao_abre_o_menu", () => {
    expect(botaoDireito(document.querySelector("canvas") ?? document.body)).toBe(true);
  });

  it("test_arrastar_arquivo_e_soltar_na_pagina_nao_navega", () => {
    const canvas = document.querySelector("canvas") ?? document.body;
    expect(evento("dragover", canvas)).toBe(true);
    expect(evento("drop", canvas)).toBe(true);
  });

  it("test_arrastar_link_para_fora_do_jogo_e_cancelado", () => {
    document.body.insertAdjacentHTML("beforeend", '<a href="https://exemplo.com">link</a>');
    const link = document.querySelector("a") ?? document.body;
    expect(evento("dragstart", link)).toBe(true);
  });
});
