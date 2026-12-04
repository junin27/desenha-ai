import { describe, expect, it } from "vitest";
import {
  CHAVE_DO_DESENHO,
  PreferenciasDoDesenhoLocalStorage,
} from "../../src/infrastructure/preferencias-do-desenho";
import type { ArmazenamentoDoNavegador } from "../../src/infrastructure/placar-local-storage";

class ArmazenamentoEmMemoria implements ArmazenamentoDoNavegador {
  readonly valores = new Map<string, string>();
  getItem(chave: string): string | null {
    return this.valores.get(chave) ?? null;
  }
  setItem(chave: string, valor: string): void {
    this.valores.set(chave, valor);
  }
  removeItem(chave: string): void {
    this.valores.delete(chave);
  }
}

class ArmazenamentoQueRecusa extends ArmazenamentoEmMemoria {
  override setItem(): void {
    throw new Error("cota cheia");
  }
}

describe("Requisito: Som do desenho e Modo de desenho — preferências (specs lapis-no-quadro e desenho-com-a-mao)", () => {
  it("test_sem_escolha_som_ligado_e_modo_mouse", () => {
    const preferencias = new PreferenciasDoDesenhoLocalStorage(new ArmazenamentoEmMemoria());
    expect(preferencias.somLigado()).toBe(true);
    expect(preferencias.modo()).toBe("mouse");
  });

  it("test_escolhas_lembradas_depois_de_recarregar", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    const antes = new PreferenciasDoDesenhoLocalStorage(armazenamento);
    antes.gravarSomLigado(false);
    antes.gravarModo("mao");
    const depois = new PreferenciasDoDesenhoLocalStorage(armazenamento);
    expect([depois.somLigado(), depois.modo()]).toEqual([false, "mao"]);
  });

  it("test_valor_estranho_vale_o_padrao", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem("desenha-ai-so:desenho:v1", "{lixo");
    const preferencias = new PreferenciasDoDesenhoLocalStorage(armazenamento);
    expect([preferencias.somLigado(), preferencias.modo()]).toEqual([true, "mouse"]);
  });

  it("test_navegador_que_recusa_gravar_mantem_em_memoria", () => {
    const preferencias = new PreferenciasDoDesenhoLocalStorage(new ArmazenamentoQueRecusa());
    preferencias.gravarModo("mao");
    expect(preferencias.modo()).toBe("mao");
  });
});

// Spec `duracao-da-rodada`, "Duração lembrada no navegador" (change duracao-modo-e-rankings, D7).
describe("Requisito: Duração lembrada no navegador", () => {
  it("test_sem_escolha_a_duracao_e_20_s", () => {
    const preferencias = new PreferenciasDoDesenhoLocalStorage(new ArmazenamentoEmMemoria());
    expect(preferencias.duracao()).toEqual({ tipo: "limitada", segundos: 20 });
  });

  it.each([
    [{ tipo: "limitada", segundos: 45 }, '"45"'],
    [{ tipo: "ilimitada" }, '"ilimitada"'],
  ] as const)("test_duracao_%j_lembrada_depois_de_recarregar", (duracao, guardado) => {
    const armazenamento = new ArmazenamentoEmMemoria();
    new PreferenciasDoDesenhoLocalStorage(armazenamento).gravarDuracao(duracao);
    expect(armazenamento.valores.get(CHAVE_DO_DESENHO)).toContain(`"duracao":${guardado}`);
    expect(new PreferenciasDoDesenhoLocalStorage(armazenamento).duracao()).toEqual(duracao);
  });

  it.each(['"abc"', '"3"', '"301"', "45"])("test_duracao_salva_invalida_%s_vira_20_s", (guardado) => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem(CHAVE_DO_DESENHO, `{"som":true,"modo":"mao","duracao":${guardado}}`);
    const preferencias = new PreferenciasDoDesenhoLocalStorage(armazenamento);
    expect(preferencias.duracao()).toEqual({ tipo: "limitada", segundos: 20 });
    expect(preferencias.modo()).toBe("mao");
  });
});
