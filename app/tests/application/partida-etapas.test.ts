import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import { montarPartida } from "./montagem";

// Spec `partida`: requisitos "Etapas da partida" e "Categorias sorteadas sem repetição".
describe("etapas da partida", () => {
  it("partida completa percorre inicio, 3 vezes (charada, desenhando, julgando, resultado) e fim", async () => {
    const { partida, etapas } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE);
    for (let rodada = 0; rodada < 3; rodada++) {
      partida.desenhar();
      await partida.pronto();
      await partida.proximaRodada();
    }
    const rodada = ["charada", "desenhando", "julgando", "resultado"];
    expect(etapas).toEqual(["inicio", ...rodada, ...rodada, ...rodada, "fim"]);
  });

  it("nome invalido mantém a partida em inicio com o erro nome_invalido", async () => {
    const { partida } = montarPartida();
    await partida.comecar("   ");
    expect(partida.estado.etapa).toBe("inicio");
    expect(partida.estado.erro?.codigo).toBe("nome_invalido");
  });

  // spec pontuacao-e-placar, "Apelido sem palavra ofensiva" (change correcoes-da-revisao-de-codigo, D3)
  it("test_apelido_ofensivo_mantem_a_partida_em_inicio_com_nome_bloqueado", async () => {
    const { partida, etapas } = montarPartida();
    await partida.comecar("Merda Voadora");
    expect(partida.estado.etapa).toBe("inicio");
    expect(partida.estado.erro?.codigo).toBe("nome_bloqueado");
    expect(etapas).not.toContain("charada");
  });

  it("test_apelido_da_lista_comeca_a_partida", async () => {
    const { partida } = montarPartida();
    await partida.comecar("Pequi Curioso");
    expect(partida.estado.etapa).toBe("charada");
  });

  // Achado e9338a51 (14º ciclo do Mantis, D22): só um apelido da lista começa a partida.
  it("test_nome_fora_da_lista_da_erro_nome_invalido_e_nao_comeca", async () => {
    const { partida, etapas } = montarPartida();
    await partida.comecar("Zé Fora");
    expect(partida.estado.etapa).toBe("inicio");
    expect(partida.estado.erro?.codigo).toBe("nome_invalido");
    expect(etapas).not.toContain("charada");
  });

  it("nome valido da lista é limpo e leva à charada da primeira rodada", async () => {
    const { partida } = montarPartida();
    await partida.comecar("  Tatu   Ligeiro ");
    expect(partida.estado.nome).toBe("Tatu Ligeiro");
    expect(partida.estado.etapa).toBe("charada");
    expect(partida.estado.rodada).toBe(0);
  });

  it("comandos fora da etapa certa são ignorados", async () => {
    const { partida, etapas } = montarPartida();
    partida.desenhar();
    await partida.pronto();
    await partida.proximaRodada();
    expect(etapas).toEqual(["inicio"]);
  });

  it("nova partida volta ao inicio sem nome nem resultados", async () => {
    const { partida } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE);
    partida.novaPartida();
    expect(partida.estado.etapa).toBe("inicio");
    expect(partida.estado.nome).toBe("");
  });
});

describe("categorias sorteadas sem repetição", () => {
  it("tres categorias diferentes, na ordem do sorteador injetado", async () => {
    const { partida } = montarPartida([7, 2, 9, 4]);
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.categorias).toEqual([7, 2, 9]);
    expect(new Set(partida.estado.categorias).size).toBe(3);
  });
});
