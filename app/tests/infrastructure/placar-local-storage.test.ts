import { describe, expect, it } from "vitest";
import {
  CHAVE_DO_PLACAR,
  CHAVE_DO_PLACAR_V1,
  PlacarLocalStorage,
  type ArmazenamentoDoNavegador,
} from "../../src/infrastructure/placar-local-storage";

// Spec `placar-local`.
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

/** Simula o navegador em modo privado ou sem espaço: toda gravação falha. */
class ArmazenamentoCheio extends ArmazenamentoEmMemoria {
  override setItem(): void {
    throw new Error("QuotaExceededError");
  }
}

/** Cópia do armazenamento sem a chave v1: prova que a migração ficou gravada na v2. */
class CopiaSemAV1 extends ArmazenamentoEmMemoria {
  constructor(origem: ArmazenamentoEmMemoria) {
    super();
    for (const [chave, valor] of origem.valores) this.valores.set(chave, valor);
    this.valores.delete(CHAVE_DO_PLACAR_V1);
  }
}

const partida = (nome: string, pontos: number) => ({
  nome,
  pontos,
  terminadaEmMs: pontos * 1000,
  modo: "mouse" as const,
});

describe("persistência no navegador", () => {
  it("recarregar a pagina mantém as 5 partidas gravadas", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    const antes = new PlacarLocalStorage(armazenamento);
    for (const pontos of [10, 50, 30, 165, 0]) antes.gravar(partida(`J${pontos}`, pontos));
    const depois = new PlacarLocalStorage(armazenamento);
    expect(depois.ler()).toEqual(antes.ler());
    expect(depois.ler()).toHaveLength(5);
  });

  it.each([
    ["JSON inválido", "{não é json"],
    ["outro formato", JSON.stringify({ partidas: 3 })],
    ["item sem pontos", JSON.stringify([{ nome: "Ana", terminadaEmMs: 1 }])],
    ["pontos não numéricos", JSON.stringify([{ nome: "Ana", pontos: "10", terminadaEmMs: 1 }])],
  ])("dados corrompidos (%s) começam um placar vazio sem travar", (_, valor) => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem(CHAVE_DO_PLACAR, valor);
    const placar = new PlacarLocalStorage(armazenamento);
    expect(placar.ler()).toEqual([]);
    placar.gravar(partida("Ana", 30));
    expect(new PlacarLocalStorage(armazenamento).ler()).toEqual([partida("Ana", 30)]);
  });

  // Achado a58a62f2 (14º ciclo do Mantis): uma partida inválida não pode apagar as válidas do placar.
  it("test_placar_lido_mesmo_com_partida_invalida_gravada", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    const gravado = [
      partida("Tatu Ligeiro", 30),
      { ...partida("Ana", 20), modo: "xadrez" },
      partida("Bode Curioso", 10),
    ];
    armazenamento.setItem(CHAVE_DO_PLACAR, JSON.stringify(gravado));
    const placar = new PlacarLocalStorage(armazenamento);
    expect(placar.ler()).toEqual([partida("Tatu Ligeiro", 30), partida("Bode Curioso", 10)]);
    placar.gravar(partida("Pequi Curioso", 5));
    expect(new PlacarLocalStorage(armazenamento).ler()).toHaveLength(3);
  });

  it("navegador sem espaço continua com o placar em memória", () => {
    const placar = new PlacarLocalStorage(new ArmazenamentoCheio());
    placar.gravar(partida("Ana", 30));
    expect(placar.ler()).toEqual([partida("Ana", 30)]);
  });
});

describe("zerar o placar", () => {
  it("placar zerado fica vazio e não mexe em outras chaves", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem("outra-configuracao", "ligada");
    const placar = new PlacarLocalStorage(armazenamento);
    placar.gravar(partida("Ana", 30));
    placar.zerar();
    expect(placar.ler()).toEqual([]);
    expect(new PlacarLocalStorage(armazenamento).ler()).toEqual([]);
    expect(armazenamento.getItem("outra-configuracao")).toBe("ligada");
  });
});

// Change duracao-modo-e-rankings (D6): placar v2 com o modo; a v1, sem modo, migra como "mao".
describe("Requisito: Persistência no navegador (placar v2 com modo)", () => {
  const PLACAR_V1_REAL = JSON.stringify([
    { nome: "Peão Veloz", pontos: 265, terminadaEmMs: 1_764_500_000_000 },
    { nome: "Ana", pontos: 130, terminadaEmMs: 1_764_500_100_000 },
  ]);

  it("test_grava_na_chave_v2", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    new PlacarLocalStorage(armazenamento).gravar(partida("Ana", 30));
    expect(CHAVE_DO_PLACAR).toBe("desenha-ai-so:placar:v2");
    expect(JSON.parse(armazenamento.getItem(CHAVE_DO_PLACAR) ?? "[]")).toEqual([partida("Ana", 30)]);
  });

  it("test_placar_v1_migra_como_mao_sem_apagar_a_v1", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem(CHAVE_DO_PLACAR_V1, PLACAR_V1_REAL);
    const placar = new PlacarLocalStorage(armazenamento);
    expect(placar.ler().map((p) => [p.nome, p.modo])).toEqual([
      ["Peão Veloz", "mao"],
      ["Ana", "mao"],
    ]);
    expect(armazenamento.getItem(CHAVE_DO_PLACAR_V1)).toBe(PLACAR_V1_REAL);
    expect(new PlacarLocalStorage(new CopiaSemAV1(armazenamento)).ler()).toHaveLength(2);
  });

  it("test_v2_existente_nao_migra_a_v1_de_novo", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem(CHAVE_DO_PLACAR_V1, PLACAR_V1_REAL);
    armazenamento.setItem(CHAVE_DO_PLACAR, JSON.stringify([partida("Bia", 50)]));
    expect(new PlacarLocalStorage(armazenamento).ler()).toEqual([partida("Bia", 50)]);
  });

  it("test_modo_desconhecido_na_v2_vale_placar_vazio", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem(CHAVE_DO_PLACAR, JSON.stringify([{ ...partida("Ana", 30), modo: "pe" }]));
    expect(new PlacarLocalStorage(armazenamento).ler()).toEqual([]);
  });

  it("test_zerar_apaga_v1_e_v2", () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    armazenamento.setItem(CHAVE_DO_PLACAR_V1, PLACAR_V1_REAL);
    new PlacarLocalStorage(armazenamento).zerar();
    expect(armazenamento.getItem(CHAVE_DO_PLACAR_V1)).toBeNull();
    expect(new PlacarLocalStorage(armazenamento).ler()).toEqual([]);
  });
});
