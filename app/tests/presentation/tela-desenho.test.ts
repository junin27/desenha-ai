// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { ESTADO_INICIAL, type EstadoDaPartida } from "../../src/application/estado-da-partida";
import { TelaDesenho } from "../../src/presentation/telas/tela-desenho";
import { CATEGORIAS } from "../application/montagem";
import { ComandosEspioes } from "./comandos-espioes";

let comandos: ComandosEspioes;
let tela: TelaDesenho;

const semEspera = (): Promise<void> => Promise.resolve();

function estado(alteracao: Partial<EstadoDaPartida>): EstadoDaPartida {
  return { ...ESTADO_INICIAL, nome: "Ana", categorias: [0, 1, 2], etapa: "desenhando", ...alteracao };
}

function ferramentaAtiva(): string | undefined {
  return tela.raiz.querySelector<HTMLElement>("[data-ferramenta][aria-pressed=true]")?.dataset["ferramenta"];
}

function ponteiro(tipo: string, x: number, y: number): void {
  const canvas = tela.raiz.querySelector("canvas.quadro");
  canvas?.dispatchEvent(new PointerEvent(tipo, { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
}

function humor(): string | undefined {
  return tela.raiz.querySelector<SVGElement>(".ze-svg")?.dataset["humor"];
}

beforeEach(() => {
  document.body.innerHTML = "";
  comandos = new ComandosEspioes();
  tela = new TelaDesenho(
    comandos,
    { nomesDasCategorias: CATEGORIAS, lerPlacar: () => [] },
    { esperar: semEspera },
  );
  document.body.append(tela.raiz);
});

describe("Requisito: Lápis, borracha e limpar (spec ferramentas-de-desenho)", () => {
  it("test_lapis_selecionado_no_comeco_da_rodada", () => {
    tela.atualizar(estado({}));
    expect(ferramentaAtiva()).toBe("lapis");
  });

  it("test_borracha_fica_destacada_ao_ser_escolhida", () => {
    tela.atualizar(estado({}));
    tela.raiz.querySelector<HTMLButtonElement>("[data-ferramenta=borracha]")?.click();
    expect(ferramentaAtiva()).toBe("borracha");
  });

  it("test_nova_rodada_volta_ao_lapis", () => {
    tela.atualizar(estado({}));
    tela.raiz.querySelector<HTMLButtonElement>("[data-ferramenta=borracha]")?.click();
    tela.atualizar(estado({ etapa: "julgando" }));
    tela.atualizar(estado({ rodada: 1 }));
    expect(ferramentaAtiva()).toBe("lapis");
  });

  it("test_borracha_que_apaga_o_unico_traco_limpa_os_palpites", () => {
    tela.atualizar(estado({}));
    ponteiro("pointerdown", 10, 10);
    ponteiro("pointerup", 100, 10);
    tela.raiz.querySelector<HTMLButtonElement>("[data-ferramenta=borracha]")?.click();
    ponteiro("pointerdown", 50, 12);
    expect(comandos.chamadas.at(-1)).toBe("limpar");
    expect(tela.tracos).toEqual([]);
  });

  it("test_borracha_que_deixa_tracos_reclassifica_o_restante", () => {
    tela.atualizar(estado({}));
    ponteiro("pointerdown", 10, 10);
    ponteiro("pointerup", 100, 10);
    ponteiro("pointerdown", 10, 200);
    ponteiro("pointerup", 100, 200);
    tela.raiz.querySelector<HTMLButtonElement>("[data-ferramenta=borracha]")?.click();
    ponteiro("pointerdown", 50, 12);
    expect(comandos.chamadas.at(-1)).toBe("traco:true");
    expect(comandos.desenhos.at(-1)?.tracos).toHaveLength(1);
  });
});

describe("Requisito: Quando cada humor aparece no desenho (spec personagem-do-ze)", () => {
  it("test_ze_torce_e_se_assusta_com_5s", async () => {
    const falasTerminadas = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0));
    tela.atualizar(estado({ segundosRestantes: 12 }));
    await falasTerminadas();
    expect(humor()).toBe("torcendo");
    tela.atualizar(estado({ segundosRestantes: 5 }));
    await falasTerminadas();
    expect(humor()).toBe("assustado");
  });
});

describe("Requisito: Ícones desenhados nos botões do desenho (spec identidade-visual)", () => {
  it("test_os_4_botoes_tem_icone_e_o_nome_continua_o_texto", () => {
    tela.atualizar(estado({}));
    const nomes = [
      "[data-ferramenta=lapis]",
      "[data-ferramenta=borracha]",
      "[data-acao=limpar]",
      "[data-acao=pronto]",
    ].map((seletor) => {
      const botao = tela.raiz.querySelector<HTMLButtonElement>(seletor);
      expect(botao?.querySelector("svg.icone")).not.toBeNull();
      return botao?.textContent;
    });
    expect(nomes).toEqual(["Lápis", "Borracha", "Limpar", "Pronto!"]);
  });
});

describe("Requisito: Palavra a desenhar (spec interface-do-jogo)", () => {
  const palavra = (): string => tela.raiz.querySelector("[data-texto=palavra-do-desenho]")?.textContent ?? "";

  it("test_palavra_visivel_ao_desenhar", () => {
    tela.atualizar(estado({ categorias: [4, 7, 9], rodada: 0 }));
    expect(palavra()).toBe(`Desenhe: ${CATEGORIAS[4] ?? ""}`);
  });

  it("test_nova_rodada_troca_a_palavra", () => {
    tela.atualizar(estado({ categorias: [4, 7, 9], rodada: 0 }));
    tela.atualizar(estado({ categorias: [4, 7, 9], rodada: 1 }));
    expect(palavra()).toBe(`Desenhe: ${CATEGORIAS[7] ?? ""}`);
    expect(palavra()).not.toContain(CATEGORIAS[4] ?? "?");
  });
});

describe("Requisito: Anúncios para leitor de tela (spec interface-do-jogo)", () => {
  it("test_palpites_ao_vivo_numa_regiao_viva_e_cronometro_como_timer", () => {
    tela.atualizar(estado({}));
    expect(tela.raiz.querySelector("[data-lista=palpites]")?.getAttribute("aria-live")).toBe("polite");
    expect(tela.raiz.querySelector('[role="timer"]')).not.toBeNull();
  });
});

// Change duracao-modo-e-rankings (D4): com rankings separados por modo, o modo fica fixo na partida.
describe("Requisito: Modo de desenho (seletor só na tela do apelido)", () => {
  it("test_tela_de_desenho_sem_seletor_de_modo", () => {
    expect(tela.raiz.querySelector("[data-parte=seletor-de-modo]")).toBeNull();
    expect(tela.raiz.querySelector("[data-modo]")).toBeNull();
  });
});

// Spec `duracao-da-rodada` (change duracao-modo-e-rankings, 5.4): o relógio segue a duração escolhida.
describe("Requisito: Duração ilimitada (relógio crescente)", () => {
  function relogio(): HTMLElement | null {
    return tela.raiz.querySelector<HTMLElement>("[role=timer]");
  }

  it("test_ilimitada_mostra_os_segundos_decorridos_com_o_anel_cheio", () => {
    tela.atualizar(estado({ duracao: { tipo: "ilimitada" }, segundosRestantes: 0, segundosDecorridos: 12 }));
    expect(tela.raiz.querySelector("[data-texto=cronometro]")?.textContent).toBe("12");
    expect(relogio()?.getAttribute("aria-label")).toBe("Tempo decorrido");
    expect(relogio()?.querySelector("circle.anel")?.getAttribute("stroke-dashoffset")).toBe("0");
    expect(relogio()?.classList.contains("urgente")).toBe(false);
  });

  it("test_ilimitada_nao_assusta_o_ze", () => {
    tela.atualizar(estado({ duracao: { tipo: "ilimitada" }, segundosRestantes: 0, segundosDecorridos: 50 }));
    expect(humor()).toBe("torcendo");
  });

  it("test_anel_de_60_s_pela_metade_com_30_s_restantes", () => {
    tela.atualizar(estado({ duracao: { tipo: "limitada", segundos: 60 }, segundosRestantes: 30 }));
    expect(relogio()?.querySelector("circle.anel")?.getAttribute("stroke-dashoffset")).toBe("157");
    expect(relogio()?.getAttribute("aria-label")).toBe("Tempo restante");
  });
});
