// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import type { EstadoDaConversa } from "../../src/application/conversa-com-o-ze";
import { TelaInicio } from "../../src/presentation/telas/tela-inicio";
import { ComandosEspioes } from "./comandos-espioes";

// Spec `interface-do-jogo`, "Começar partida espera o Zé responder" (change limpeza-da-revisao-de-codigo, D1).
const semConversa = { abrir: () => undefined, perguntar: () => Promise.resolve(), voltar: () => undefined };

function conversa(respondendo: boolean): EstadoDaConversa {
  return { aberta: true, respondendo, falaAoVivo: undefined, resposta: undefined, erro: undefined };
}

let tela: TelaInicio;

function comecar(): HTMLButtonElement | null {
  return tela.raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]");
}

function frase(): HTMLElement | null {
  return tela.raiz.querySelector<HTMLElement>("[data-texto=falta-apelido]");
}

beforeEach(() => {
  tela = new TelaInicio(new ComandosEspioes(), semConversa, () => undefined);
  document.body.replaceChildren(tela.raiz);
  tela.raiz.querySelector<HTMLButtonElement>("[data-acao=apelido-da-lista]")?.click();
});

describe("Requisito: Começar partida espera o Zé responder (spec interface-do-jogo)", () => {
  it("test_ze_respondendo_comecar_desabilitado_com_a_frase_de_espera", () => {
    tela.mostrarConversa(conversa(true));
    expect(comecar()?.disabled).toBe(true);
    expect(frase()?.hidden).toBe(false);
    expect(frase()?.textContent).toBe("Espere o Zé terminar de responder.");
  });

  it("test_ze_terminou_comecar_volta_e_a_frase_some", () => {
    tela.mostrarConversa(conversa(true));
    tela.mostrarConversa(conversa(false));
    expect(comecar()?.disabled).toBe(false);
    expect(frase()?.hidden).toBe(true);
  });

  it("test_sem_apelido_escolhido_e_ze_parado_a_frase_pede_o_apelido", () => {
    tela.raiz.querySelector<HTMLButtonElement>("[data-acao=outros-apelidos]")?.click();
    tela.mostrarConversa(conversa(false));
    expect(frase()?.textContent).toBe("Escolha um apelido para começar");
  });
});
