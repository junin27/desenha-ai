import { describe, expect, it } from "vitest";
import {
  limparNome,
  ordemOficialDoPlacar,
  ordenarPlacar,
  pontosDaPartida,
  pontosDaRodada,
  type PartidaNoPlacar,
} from "../../../src/domain/rodada/pontuacao";

describe("Requisito: Pontos da rodada", () => {
  it.each([
    ["ACERTOU", 10, 125],
    ["ACERTOU", 19.3, 101],
    ["QUASE", 5, 30],
    ["ERROU", 5, 0],
    ["ACERTOU", 45, 100],
    ["ACERTOU", -3, 150],
    ["ACERTOU", 0, 150],
    ["ACERTOU", 8, 130],
  ] as const)("%s gastando %s s vale %s", (veredito, gastos, pontos) => {
    expect(pontosDaRodada(veredito, gastos)).toBe(pontos);
  });
});

describe("Requisito: Pontos da partida", () => {
  it("soma as rodadas", () => {
    expect(pontosDaPartida([125, 30, 0])).toBe(155);
  });
});

describe("Requisito: Nome no placar", () => {
  it("limpa espaços", () => {
    expect(limparNome("  Zé   da  Roça ")).toEqual({ ok: true, valor: "Zé da Roça" });
    expect(limparNome("Ana\t\u00a0Maria")).toEqual({ ok: true, valor: "Ana Maria" });
  });

  it("emoji conta como um caractere", () => {
    expect(limparNome("🤠".repeat(16))).toEqual({ ok: true, valor: "🤠".repeat(16) });
  });

  // change correcoes-da-revisao-de-codigo, D3: invisíveis (Unicode Cf) não chegam ao placar público
  it("test_nome_sem_caracteres_invisiveis", () => {
    expect(limparNome("A\u200bna\u202e")).toEqual({ ok: true, valor: "Ana" });
    expect(limparNome("\ufeffZé\u200d da Roça")).toEqual({ ok: true, valor: "Zé da Roça" });
  });

  it.each(["", "    ", "a".repeat(17), "Gilberto Aparecid", "🤠".repeat(17), "\u200b\ufeff"])(
    "recusa %j",
    (nome) => {
      const resultado = limparNome(nome);
      expect(resultado.ok ? null : resultado.erro.codigo).toBe("nome_invalido");
    },
  );
});

describe("Requisito: Ordem do placar", () => {
  const partida = (nome: string, pontos: number, minuto: number): PartidaNoPlacar => ({
    nome,
    pontos,
    terminadaEmMs: minuto * 60_000,
    modo: "mouse",
  });

  it("empate decidido por quem jogou antes", () => {
    const ana = partida("Ana", 200, 5);
    const bia = partida("Bia", 200, 1);
    const caio = partida("Caio", 250, 10);
    expect(ordenarPlacar([ana, bia, caio])).toEqual([caio, bia, ana]);
  });

  it("mostra só as 10 melhores", () => {
    const placar = ordenarPlacar(Array.from({ length: 12 }, (_, i) => partida(`J${i}`, i * 10, i)));
    expect(placar).toHaveLength(10);
    expect(placar[0]?.nome).toBe("J11");
  });

  it("test_ordem_oficial_numera_todas_as_12_partidas", () => {
    const ordem = ordemOficialDoPlacar(Array.from({ length: 12 }, (_, i) => partida(`J${i}`, i * 10, i)));
    expect(ordem).toHaveLength(12);
    expect(ordem[11]?.nome).toBe("J0");
  });
});
