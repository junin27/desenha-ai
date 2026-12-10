// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { PersonagemDoZe } from "../../../src/presentation/ze/personagem";

const semEspera = (): Promise<void> => Promise.resolve();

function classesDeHumor(ze: PersonagemDoZe): string[] {
  const svg = ze.raiz.querySelector("svg");
  return [...(svg?.classList ?? [])].filter((classe) => classe.startsWith("humor-"));
}

describe("Requisito: Humores do Zé (spec personagem-do-ze)", () => {
  it("test_um_humor_por_vez", () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    ze.mudarHumor("torcendo");
    ze.mudarHumor("assustado");
    expect(classesDeHumor(ze)).toEqual(["humor-assustado"]);
    expect(ze.humor).toBe("assustado");
  });

  it("test_fala_mostra_o_texto_e_volta_ao_humor_anterior", async () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    ze.mudarHumor("comemorando");
    const falando = ze.falar("Ô trem bão!");
    expect(ze.humor).toBe("falando");
    await falando;
    expect(ze.raiz.querySelector("[data-texto='fala-do-ze']")?.textContent).toBe("Ô trem bão!");
    expect(ze.humor).toBe("comemorando");
  });

  it("test_humor_novo_durante_a_fala_vale_depois_dela", async () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    const falando = ze.falar("Bora!");
    ze.mudarHumor("assustado");
    await falando;
    expect(ze.humor).toBe("assustado");
  });

  it("test_pensando_mostra_so_pensando_no_balao", () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    ze.pensar();
    expect(ze.humor).toBe("pensando");
    expect(ze.raiz.querySelector("[data-texto='fala-do-ze']")?.textContent).toBe("Pensando…");
  });

  it("test_tedio_sobrepoe_e_acordar_volta_ao_humor", () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    ze.mudarHumor("neutro");
    ze.entediar();
    expect(ze.humor).toBe("entediado");
    ze.acordar();
    expect(ze.humor).toBe("neutro");
  });

  it("test_desenho_do_ze_nao_carrega_nada_de_fora", () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    const html = ze.raiz.innerHTML;
    expect(html).not.toMatch(/https?:\/\//u);
    expect(ze.raiz.querySelector("svg .chapeu")).not.toBeNull();
  });
});

const TEXTO_DO_BALAO = "[data-texto='fala-do-ze']";

describe("Requisito: uma fala por vez no balão do Zé (achado fedb7ec0, 13º ciclo)", () => {
  it("test_fala_nova_cancela_a_anterior_e_o_balao_nao_mistura_as_duas", async () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    const primeira = ze.falar("Primeira fala bem comprida");
    const segunda = ze.falar("Segunda");
    expect(await primeira).toBe(false);
    expect(await segunda).toBe(true);
    expect(ze.raiz.querySelector(TEXTO_DO_BALAO)?.textContent).toBe("Segunda");
  });

  it("test_fala_interrompida_nao_devolve_o_humor_de_base_por_cima_da_nova", async () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    ze.mudarHumor("comemorando");
    const primeira = ze.falar("Uma");
    const segunda = ze.falar("Duas");
    await primeira;
    expect(ze.humor).toBe("falando");
    await segunda;
    expect(ze.humor).toBe("comemorando");
  });
});

describe("Requisito: balão do Zé volta à saudação ao fechar (achado 0bba419b, 13º ciclo)", () => {
  it("test_calar_apaga_a_fala_que_ainda_esta_sendo_digitada", async () => {
    const pendentes: (() => void)[] = [];
    const ze = new PersonagemDoZe({ esperar: () => new Promise((resolver) => pendentes.push(resolver)) });
    const falando = ze.falar("Resposta antiga");
    ze.calar();
    for (const liberar of pendentes.splice(0)) liberar();
    expect(await falando).toBe(false);
    expect(ze.raiz.querySelector(TEXTO_DO_BALAO)?.textContent).toBe("");
    expect(ze.humor).toBe("neutro");
  });

  it("test_calar_volta_o_balao_ao_texto_de_volta_informado", () => {
    const ze = new PersonagemDoZe({ esperar: semEspera });
    void ze.falar("Resposta antiga");
    ze.calar("Ô de casa!");
    expect(ze.raiz.querySelector(TEXTO_DO_BALAO)?.textContent).toBe("Ô de casa!");
  });

  it("test_pensar_interrompe_a_fala_em_andamento", async () => {
    const pendentes: (() => void)[] = [];
    const ze = new PersonagemDoZe({ esperar: () => new Promise((resolver) => pendentes.push(resolver)) });
    const falando = ze.falar("Resposta antiga");
    ze.pensar();
    for (const liberar of pendentes.splice(0)) liberar();
    expect(await falando).toBe(false);
    expect(ze.raiz.querySelector(TEXTO_DO_BALAO)?.textContent).toBe("Pensando…");
  });
});
