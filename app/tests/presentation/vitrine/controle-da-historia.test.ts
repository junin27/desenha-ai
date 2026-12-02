// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import {
  capituloEm,
  ControleDaHistoria,
  DURACAO_DA_HISTORIA,
  INICIO_DOS_CAPITULOS,
  ATRASO_DA_CARGA,
  INICIO_DAS_ENTRADAS,
  ligarEntrada,
  PARADAS_DOS_CAPITULOS,
} from "../../../src/presentation/vitrine/controle-da-historia";
import { CAPITULOS } from "../../../src/domain/vitrine/capitulos";

class RelogioFalso {
  ms = 0;
  readonly agora = (): number => this.ms;
}

/** Roda quadros de 16 ms por `ms` milissegundos. */
function rodar(controle: ControleDaHistoria, relogio: RelogioFalso, ms: number): number {
  let tempo = controle.segundos;
  for (let decorrido = 0; decorrido < ms; decorrido += 16) {
    relogio.ms += 16;
    tempo = controle.passo();
  }
  return tempo;
}

describe("Requisito: Avançar e voltar a história (spec vitrine-da-abertura)", () => {
  it("test_avancar_com_a_tecla_vai_ate_a_parada_do_jogo", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    ligarEntrada(window, controle, () => true);
    rodar(controle, relogio, 6000);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    expect(rodar(controle, relogio, 6000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[1] ?? -1, 5);
    expect(capituloEm(controle.segundos)).toBe("jogo");
  });

  it("test_seta_para_cima_volta_a_parada_anterior", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(PARADAS_DOS_CAPITULOS[2] ?? -1);
    ligarEntrada(window, controle, () => true);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp" }));
    expect(rodar(controle, relogio, 6000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[1] ?? -1, 5);
  });

  it("test_voltar_na_abertura_nao_desfaz_o_titulo", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    ligarEntrada(window, controle, () => true);
    rodar(controle, relogio, 6000);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp" }));
    expect(rodar(controle, relogio, 6000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[0] ?? -1, 5);
  });

  it("test_passagem_toca_inteira_sem_pular_quadros", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    rodar(controle, relogio, 6000);
    controle.avancarCapitulo();
    let anterior = controle.segundos;
    let maiorSalto = 0;
    const fimDasEntradas = INICIO_DOS_CAPITULOS.jogo + 3 + ATRASO_DA_CARGA;
    for (let i = 0; i < 400; i++) {
      relogio.ms += 16;
      const agora = controle.passo();
      // o salto pelo trecho parado não aparece na tela (nada anima ali): é permitido
      const atravessouOTrechoParado = anterior > fimDasEntradas - 0.05 && agora === PARADAS_DOS_CAPITULOS[1];
      if (!atravessouOTrechoParado) maiorSalto = Math.max(maiorSalto, Math.abs(agora - anterior));
      anterior = agora;
    }
    expect(maiorSalto).toBeLessThan(0.05);
  });

  it("test_rodinha_nao_rola_a_pagina", () => {
    const controle = new ControleDaHistoria(() => 0);
    ligarEntrada(window, controle, () => true);
    const rodinha = new WheelEvent("wheel", { deltaY: -300, cancelable: true });
    window.dispatchEvent(rodinha);
    expect(rodinha.defaultPrevented).toBe(true);
    expect(window.scrollY).toBe(0);
  });

  it("test_cada_capitulo_tem_uma_parada_em_ordem_dentro_dele", () => {
    expect(PARADAS_DOS_CAPITULOS).toHaveLength(11);
    PARADAS_DOS_CAPITULOS.forEach((parada, indice) => {
      expect(capituloEm(parada)).toBe(CAPITULOS[indice]?.id);
    });
    expect(PARADAS_DOS_CAPITULOS.at(-1)).toBe(DURACAO_DA_HISTORIA);
  });
});

describe("Requisito: História só anda com o visitante (spec vitrine-da-abertura)", () => {
  it("test_visitante_parado_30_segundos_continua_na_abertura", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    expect(rodar(controle, relogio, 30_000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[0] ?? -1, 5);
    expect(capituloEm(controle.segundos)).toBe("abertura");
  });

  it("test_parado_no_fim_nao_recomeca_sozinho", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(DURACAO_DA_HISTORIA);
    expect(rodar(controle, relogio, 30_000)).toBe(DURACAO_DA_HISTORIA);
  });
});

describe("Requisito: Rodinha acompanha a transição (spec vitrine-da-abertura)", () => {
  function naParada(indice: number): { controle: ControleDaHistoria; relogio: RelogioFalso } {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(PARADAS_DOS_CAPITULOS[indice] ?? -1);
    ligarEntrada(window, controle, () => true);
    return { controle, relogio };
  }
  const girar = (deltaY: number): boolean =>
    window.dispatchEvent(new WheelEvent("wheel", { deltaY, cancelable: true }));

  it("test_meio_giro_completa_o_portal_e_para_na_parada_do_jogo", () => {
    const { controle, relogio } = naParada(0);
    girar(-100);
    expect(rodar(controle, relogio, 10_000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[1] ?? -1, 5);
  });

  it("test_giro_rapido_nao_pula_capitulo", () => {
    const { controle, relogio } = naParada(0);
    for (let i = 0; i < 8; i++) {
      girar(-100);
      rodar(controle, relogio, 50);
    }
    expect(rodar(controle, relogio, 10_000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[1] ?? -1, 5);
  });

  it("test_gesto_novo_e_atendido_na_hora_mesmo_no_meio_da_passagem", () => {
    const { controle, relogio } = naParada(0);
    girar(-100);
    rodar(controle, relogio, 1500);
    girar(-100);
    expect(rodar(controle, relogio, 15_000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[2] ?? -1, 5);
  });

  it("test_responde_logo_depois_de_os_elementos_entrarem", () => {
    const { controle, relogio } = naParada(0);
    girar(-100);
    while (controle.segundos < INICIO_DOS_CAPITULOS.jogo + 3 + ATRASO_DA_CARGA) rodar(controle, relogio, 16);
    // sem tempo morto: os elementos acabaram de entrar e a história já está na parada do jogo
    expect(controle.segundos).toBe(PARADAS_DOS_CAPITULOS[1]);
    rodar(controle, relogio, 500);
    girar(-100);
    expect(rodar(controle, relogio, 300)).toBeGreaterThan(11.3);
  });

  it("test_voltar_com_a_rodinha_pelo_portal_volta_inteiro", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(INICIO_DOS_CAPITULOS.jogo + 1.2);
    ligarEntrada(window, controle, () => true);
    girar(100);
    expect(rodar(controle, relogio, 10_000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[0] ?? -1, 5);
  });

  it("test_girar_para_baixo_desfaz_as_entradas_na_medida_do_giro", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(INICIO_DOS_CAPITULOS.jogo + 3);
    ligarEntrada(window, controle, () => true);
    girar(100);
    expect(rodar(controle, relogio, 3000)).toBeCloseTo(INICIO_DOS_CAPITULOS.jogo + 2.5, 5);
  });

  it("test_trecho_parado_e_atravessado", () => {
    const { controle, relogio } = naParada(1);
    girar(100);
    expect(rodar(controle, relogio, 3000)).toBeCloseTo(INICIO_DOS_CAPITULOS.jogo + 3 + ATRASO_DA_CARGA, 5);
  });

  it("test_rodinha_para_baixo_na_abertura_nao_desfaz_o_titulo", () => {
    const { controle, relogio } = naParada(0);
    girar(300);
    expect(rodar(controle, relogio, 3000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[0] ?? -1, 5);
  });

  it("test_rodinha_nao_passa_do_fim", () => {
    const { controle, relogio } = naParada(10);
    girar(-1000);
    expect(rodar(controle, relogio, 3000)).toBeCloseTo(DURACAO_DA_HISTORIA, 5);
  });
});

describe("Requisito: Passagem acelera e freia (spec vitrine-da-abertura)", () => {
  /** Tempo da história a cada quadro, do gesto até parar. */
  function quadrosDaPassagem(
    gesto: (controle: ControleDaHistoria) => void,
    inicio = PARADAS_DOS_CAPITULOS[0] ?? -1,
  ): number[] {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(inicio);
    controle.passo();
    gesto(controle);
    const tempos = [controle.segundos];
    for (let i = 0; i < 600; i++) {
      relogio.ms += 1000 / 60;
      tempos.push(controle.passo());
    }
    return tempos;
  }

  /** Quanto o tempo andou em cada quadro em que andou. */
  const passos = (tempos: readonly number[]): number[] =>
    tempos
      .slice(1)
      .map((t, i) => Math.abs(t - (tempos[i] ?? t)))
      .filter((passo) => passo > 0);

  it("test_sem_tranco_na_saida_da_ida", () => {
    const andou = passos(
      quadrosDaPassagem((c) => {
        c.avancarCapitulo();
      }),
    );
    expect(andou[0] ?? Infinity).toBeLessThan(Math.max(...andou) / 3);
  });

  it("test_sem_tranco_na_chegada_da_volta_pelo_portal", () => {
    const andou = passos(
      quadrosDaPassagem((c) => {
        c.voltarCapitulo();
      }, PARADAS_DOS_CAPITULOS[1] ?? -1),
    );
    expect(andou.at(-1) ?? Infinity).toBeLessThan(Math.max(...andou) / 3);
  });

  it.each([
    [
      "tecla",
      (c: ControleDaHistoria) => {
        c.avancarCapitulo();
      },
    ],
    [
      "rodinha",
      (c: ControleDaHistoria) => {
        c.rodinha(-100);
      },
    ],
  ])("test_portal_do_o_em_cerca_de_um_segundo_pela_%s", (_nome, gesto) => {
    const tempos = quadrosDaPassagem(gesto);
    const inicioDoPortal = tempos.findIndex((t) => t >= 4.5);
    const fimDoPortal = tempos.findIndex((t) => t >= INICIO_DOS_CAPITULOS.jogo);
    const segundos = (fimDoPortal - inicioDoPortal) / 60;
    expect(segundos).toBeGreaterThanOrEqual(0.9);
    expect(segundos).toBeLessThanOrEqual(1.4);
  });
});

describe("Requisito: Transição por portal — tela nova vazia antes dos elementos (spec vitrine-da-abertura)", () => {
  it("test_elementos_nascem_1_segundo_depois_do_fim_do_portal", () => {
    expect(ATRASO_DA_CARGA).toBe(1);
    for (const { id } of CAPITULOS.slice(1)) {
      expect(INICIO_DAS_ENTRADAS[id]).toBeCloseTo(INICIO_DOS_CAPITULOS[id] + 1, 5);
    }
    expect(INICIO_DAS_ENTRADAS.abertura).toBe(0);
  });

  it("test_entradas_terminam_antes_da_parada_do_capitulo", () => {
    CAPITULOS.slice(1).forEach(({ id }, i) => {
      expect(INICIO_DAS_ENTRADAS[id] + 3).toBeLessThan(PARADAS_DOS_CAPITULOS[i + 1] ?? -1);
    });
  });
});

describe("Requisito: Volta do placar para a vitrine — entrada de novo (spec vitrine-da-abertura)", () => {
  it("test_recomecar_toca_a_entrada_da_abertura_ate_a_primeira_parada", () => {
    const relogio = new RelogioFalso();
    const controle = new ControleDaHistoria(relogio.agora);
    controle.irPara(PARADAS_DOS_CAPITULOS[3] ?? -1);
    controle.recomecar();
    expect(controle.segundos).toBe(0);
    expect(rodar(controle, relogio, 7000)).toBeCloseTo(PARADAS_DOS_CAPITULOS[0] ?? -1, 5);
  });
});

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
