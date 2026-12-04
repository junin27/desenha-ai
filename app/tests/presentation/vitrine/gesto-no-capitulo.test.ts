// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import {
  capituloEm,
  ControleDaHistoria,
  ligarEntrada,
} from "../../../src/presentation/vitrine/controle-da-historia";
import { RelogioFalso, rodar } from "./relogio-da-historia";

describe("Requisito: Gesto rola o capítulo antes de trocar (spec layout-responsivo)", () => {
  /** Cena de capítulo com 2000 px de conteúdo numa janela de 800, rolada até `posicao` (o happy-dom não calcula layout). */
  function cenaRolavel(posicao: number): HTMLElement {
    const cena = document.createElement("section");
    cena.className = "cena-vitrine";
    Object.defineProperty(cena, "scrollHeight", { value: 2000 });
    Object.defineProperty(cena, "clientHeight", { value: 800 });
    Object.defineProperty(cena, "scrollTop", { value: posicao });
    const texto = document.createElement("p");
    cena.append(texto);
    document.body.replaceChildren(cena);
    return texto;
  }

  function arrastar(alvo: Element, deY: number, paraY: number): void {
    const toque = (tipo: string, y: number): Event => {
      const evento = new Event(tipo, { bubbles: true });
      Object.defineProperty(evento, "touches", { value: [{ clientY: y }] });
      return evento;
    };
    alvo.dispatchEvent(toque("touchstart", deY));
    alvo.dispatchEvent(toque("touchmove", paraY));
  }

  function controleNaAbertura(): { controle: ControleDaHistoria; relogio: RelogioFalso } {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    ligarEntrada(document.body, controle, () => true);
    rodar(controle, relogio, 6000);
    return { controle, relogio };
  }

  it("test_texto_ainda_nao_acabou_o_dedo_rola_e_nao_troca", () => {
    const texto = cenaRolavel(0);
    const { controle, relogio } = controleNaAbertura();
    arrastar(texto, 600, 400); // dedo para cima: o conteúdo desceria
    rodar(controle, relogio, 6000);
    expect(capituloEm(controle.segundos)).toBe("abertura");
  });

  it("test_texto_ja_acabou_o_dedo_avanca_o_capitulo", () => {
    const texto = cenaRolavel(1200); // 1200 + 800 = 2000: no fim
    const { controle, relogio } = controleNaAbertura();
    arrastar(texto, 600, 400);
    rodar(controle, relogio, 6000);
    expect(capituloEm(controle.segundos)).toBe("jogo");
  });

  it("test_rodinha_com_texto_para_rolar_fica_com_o_navegador", () => {
    const texto = cenaRolavel(500);
    controleNaAbertura();
    const rodinha = new WheelEvent("wheel", { deltaY: -300, cancelable: true, bubbles: true });
    texto.dispatchEvent(rodinha);
    expect(rodinha.defaultPrevented).toBe(false);
  });
});
