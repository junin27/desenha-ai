// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { ESTADO_INICIAL, type EstadoDaPartida } from "../../src/application/estado-da-partida";
import type { PartidaNoPlacar } from "../../src/domain/rodada/pontuacao";
import { TelaPlacar } from "../../src/presentation/telas/tela-placar";
import { CATEGORIAS } from "../application/montagem";
import { ComandosEspioes } from "./comandos-espioes";

let placar: PartidaNoPlacar[];
let comandos: ComandosEspioes;
let voltou: number;
let tela: TelaPlacar;

const partida = (nome: string, pontos: number, minuto: number): PartidaNoPlacar => ({
  nome,
  pontos,
  terminadaEmMs: minuto * 60_000,
  modo: "mouse",
});

function fim(alteracao: Partial<EstadoDaPartida> = {}): EstadoDaPartida {
  return { ...ESTADO_INICIAL, etapa: "fim", ...alteracao };
}

function linhas(): string[] {
  return [...tela.raiz.querySelectorAll("[data-lista=placar] li")].map((li) => li.textContent);
}

function seletorDoApelido(): HTMLSelectElement {
  const seletor = tela.raiz.querySelector<HTMLSelectElement>("[data-campo=busca]");
  if (seletor === null) throw new Error("sem o seletor de apelido do placar");
  return seletor;
}

/** Simula o visitante escolhendo um apelido no seletor ("" = Todos). */
function escolher(apelido: string): void {
  const seletor = seletorDoApelido();
  seletor.value = apelido;
  seletor.dispatchEvent(new Event("change"));
}

beforeEach(() => {
  placar = [];
  comandos = new ComandosEspioes();
  voltou = 0;
  tela = new TelaPlacar(
    comandos,
    { nomesDasCategorias: CATEGORIAS, lerPlacar: () => placar },
    () => (voltou += 1),
  );
});

describe("Requisito: Pódio das 5 melhores (spec placar-com-busca)", () => {
  it("test_podio_com_3_partidas_tem_3_degraus_e_o_1o_no_mais_alto", () => {
    placar = [partida("Bia", 30, 1), partida("Ana", 165, 2), partida("Caio", 90, 3)];
    tela.atualizar(fim());
    const degraus = [...tela.raiz.querySelectorAll<HTMLElement>("[data-parte=podio] [data-posicao]")];
    expect(degraus).toHaveLength(3);
    const primeiro = degraus.find((degrau) => degrau.dataset["posicao"] === "1");
    expect(primeiro?.textContent).toContain("Ana");
    expect(primeiro?.classList.contains("mais-alto")).toBe(true);
  });
});

// Spec pontuacao-e-placar, "Busca do placar por escolha do apelido" (14º ciclo, d48d4e70, D24)
describe("Requisito: Busca do placar por escolha do apelido", () => {
  it("test_seletor_tem_todos_e_os_apelidos_unicos_em_ordem_alfabetica", () => {
    placar = [partida("Vaca Brava", 1, 1), daMao("Peão Veloz", 2, 2), partida("Peão Veloz", 3, 3), partida("Ana", 4, 4)];
    tela.atualizar(fim());
    const valores = [...seletorDoApelido().options].map((opcao) => opcao.value);
    expect(valores).toEqual(["", "Ana", "Peão Veloz", "Vaca Brava"]);
    expect(seletorDoApelido().options[0]?.textContent).toBe("Todos");
  });

  it("test_escolher_um_apelido_mostra_so_as_partidas_dele_nos_dois_rankings", () => {
    placar = [daMao("Peão Veloz", 30, 1), partida("Peão Ligeiro", 40, 2), partida("Ana", 165, 3)];
    tela.atualizar(fim());
    escolher("Peão Veloz");
    expect(linhas()).toEqual([]);
    const linhasDo = (modo: string) =>
      [...(ranking(modo)?.querySelectorAll("[data-lista=placar] li") ?? [])].map((li) => li.textContent);
    expect(linhasDo("mao")).toEqual(["1º Peão Veloz 30 pts"]);
    expect(linhasDo("mouse")).toEqual([]);
  });

  it("test_escolher_um_apelido_mostra_a_posicao_oficial_dele", () => {
    placar = [partida("Peão Veloz", 30, 1), partida("Ana", 165, 2)];
    tela.atualizar(fim());
    escolher("Peão Veloz");
    expect(linhas()).toEqual(["2º Peão Veloz 30 pts"]);
  });

  it("test_todos_volta_a_lista_inteira", () => {
    placar = [partida("Ana", 165, 2), partida("Bia", 30, 1), partida("Caio", 90, 3)];
    tela.atualizar(fim());
    escolher("Ana");
    expect(linhas()).toHaveLength(1);
    escolher("");
    expect(linhas()).toHaveLength(3);
  });

  it("test_apelido_sem_partida_neste_modo_avisa_sem_repetir_o_nome", () => {
    placar = [partida("Ana", 165, 2)];
    tela.atualizar(fim());
    escolher("Ana");
    expect(ranking("mao")?.textContent).toContain("Nenhum apelido com essa busca neste modo.");
    expect(ranking("mao")?.textContent).not.toContain("Ana");
  });

  it("test_nada_digitado_na_tela_o_placar_nao_tem_campo_de_texto", () => {
    placar = [partida("Ana", 165, 2)];
    tela.atualizar(fim());
    expect(tela.raiz.querySelector("input")).toBeNull();
  });

  it("test_ao_atualizar_o_placar_a_escolha_volta_para_todos", () => {
    placar = [partida("Ana", 165, 2), partida("Bia", 30, 1)];
    tela.atualizar(fim());
    escolher("Ana");
    tela.atualizar(fim());
    expect(seletorDoApelido().value).toBe("");
    expect(linhas()).toHaveLength(2);
  });
});

describe("Requisito: Ordenar a lista", () => {
  it("test_recentes_poe_ana_antes_de_bia_e_destaca_a_opcao", () => {
    placar = [partida("Bia", 200, 1), partida("Ana", 10, 5)];
    tela.atualizar(fim());
    tela.raiz.querySelector<HTMLButtonElement>("[data-ordem=recentes]")?.click();
    expect(linhas()[0]).toContain("Ana");
    expect(tela.raiz.querySelector("[data-ordem=recentes]")?.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Requisito: Partida recém-jogada em destaque", () => {
  it("test_fim_da_partida_destaca_a_linha_e_mostra_total_e_posicao", () => {
    placar = [partida("Bia", 200, 1), partida("Ana", 165, 2), partida("Caio", 30, 3)];
    tela.atualizar(fim({ nome: "Ana", total: 165 }));
    const destacada = tela.raiz.querySelector("[data-lista=placar] li.destaque");
    expect(destacada?.textContent).toContain("2º Ana");
    expect(tela.raiz.querySelector("[data-texto=total]")?.textContent).toContain("165");
    expect(tela.raiz.querySelector("[data-texto=posicao]")?.textContent).toContain("2º");
  });

  it("test_jogar_de_novo_e_voltar", () => {
    tela.atualizar(fim());
    tela.raiz.querySelector<HTMLButtonElement>("[data-acao=nova-partida]")?.click();
    tela.raiz.querySelector<HTMLButtonElement>("[data-acao=voltar-do-placar]")?.click();
    expect(comandos.chamadas).toEqual(["nova"]);
    expect(voltou).toBe(1);
  });
});

// Change duracao-modo-e-rankings (D9): um ranking por modo, cada um com pódio e lista.
const daMao = (nome: string, pontos: number, minuto: number): PartidaNoPlacar => ({
  ...partida(nome, pontos, minuto),
  modo: "mao",
});

function ranking(modo: string): HTMLElement | null {
  return tela.raiz.querySelector<HTMLElement>(`[data-ranking=${modo}]`);
}

describe("Requisito: Dois rankings na tela do placar", () => {
  it("test_dois_rankings_com_titulo_podio_e_lista", () => {
    tela.atualizar(fim());
    for (const [modo, titulo] of [
      ["mouse", "Mouse"],
      ["mao", "Mão"],
    ] as const) {
      expect(ranking(modo)?.querySelector("h2")?.textContent).toBe(titulo);
      expect(ranking(modo)?.querySelector("[data-parte=podio]")).not.toBeNull();
      expect(ranking(modo)?.querySelector("[data-lista=placar]")).not.toBeNull();
    }
  });

  it("test_ranking_vazio_avisa_que_ninguem_jogou_no_modo", () => {
    placar = [partida("Bia", 100, 1)];
    tela.atualizar(fim());
    expect(ranking("mao")?.textContent).toContain("Ninguém jogou neste modo ainda");
    expect(ranking("mouse")?.textContent).not.toContain("Ninguém jogou neste modo ainda");
  });

  it("test_ranking_vazio_esconde_podio_e_lista_para_o_aviso_ficar_no_alto", () => {
    placar = [partida("Bia", 100, 1)];
    tela.atualizar(fim());
    // medido em 1366x768: com o pódio e a lista vazios ocupando a altura, o aviso caía atrás de "Voz / Bastidores"
    const parte = (modo: string, seletor: string) =>
      ranking(modo)?.querySelector<HTMLElement>(seletor)?.hidden;
    expect(parte("mao", "[data-parte=podio]")).toBe(true);
    expect(parte("mao", "[data-lista=placar]")).toBe(true);
    expect(parte("mouse", "[data-parte=podio]")).toBe(false);
    expect(parte("mouse", "[data-lista=placar]")).toBe(false);
  });

  it("test_um_podio_por_modo", () => {
    placar = [daMao("Ana", 300, 1), partida("Bia", 100, 2)];
    tela.atualizar(fim());
    const primeiroDo = (modo: string) =>
      ranking(modo)?.querySelector("[data-parte=podio] [data-posicao='1']")?.textContent;
    expect(primeiroDo("mao")).toContain("Ana");
    expect(primeiroDo("mouse")).toContain("Bia");
  });

  it("test_partida_destacada_no_ranking_do_seu_modo", () => {
    placar = [partida("Bia", 200, 1), partida("Ana", 165, 2), daMao("Caio", 500, 3)];
    tela.atualizar(fim({ nome: "Ana", total: 165, modo: "mouse" }));
    expect(ranking("mouse")?.querySelector("li.destaque")?.textContent).toContain("2º Ana");
    expect(ranking("mao")?.querySelector("li.destaque")).toBeNull();
    expect(tela.raiz.querySelector("[data-texto=posicao]")?.textContent).toBe("2º lugar no ranking Mouse");
  });

  it("test_ranking_do_modo_da_partida_vem_primeiro_quando_empilha", () => {
    tela.atualizar(fim({ modo: "mao" }));
    expect(tela.raiz.querySelector<HTMLElement>(".rankings")?.dataset["primeiro"]).toBe("mao");
  });
});

// Achado 6b811910 (13º ciclo): a escolha não relê o armazenamento (e o filtro da lista de bloqueio) a cada troca.
describe("Requisito: placar lido sem refazer o filtro a cada escolha (achado 6b811910, 13º ciclo)", () => {
  it("test_escolher_no_placar_nao_le_o_armazenamento", () => {
    placar = [partida("Ana", 10, 1), partida("Bia", 20, 2), partida("Caio", 30, 3)];
    let leituras = 0;
    const telaComBusca = new TelaPlacar(
      comandos,
      {
        nomesDasCategorias: CATEGORIAS,
        lerPlacar: () => {
          leituras += 1;
          return placar;
        },
      },
      () => undefined,
    );
    telaComBusca.atualizar(fim());
    const depoisDeAbrir = leituras;
    const seletor = telaComBusca.raiz.querySelector<HTMLSelectElement>("[data-campo=busca]");
    if (seletor === null) throw new Error("sem o seletor de apelido do placar");
    for (const apelido of ["Ana", "Bia", ""]) {
      seletor.value = apelido;
      seletor.dispatchEvent(new Event("change"));
    }
    expect(leituras).toBe(depoisDeAbrir);
  });
});
