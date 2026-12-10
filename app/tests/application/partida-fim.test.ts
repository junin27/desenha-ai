import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import { probabilidadesCom } from "./dubles";
import { montarPartida } from "./montagem";
import type { Partida } from "../../src/application/partida";
import { criarDesenho } from "../../src/domain/desenho/desenho";

// Spec `partida`, requisito "Fim da partida e placar".
const DESENHO = criarDesenho([
  [
    [10, 10],
    [200, 40],
    [120, 180],
  ],
]);
const VACA = 0;
const PORCO = 2;

describe("fim da partida e placar", () => {
  it("partida gravada: rodadas de 135, 30 e 0 gravam 165 pontos com o nome do jogador", async () => {
    const { partida, classificador, relogio, placar } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE);

    partida.desenhar(); // rodada 1 (vaca): vitória antecipada aos 6 s
    classificador.programar(probabilidadesCom(VACA, 0.3)).programar(probabilidadesCom(VACA, 0.85));
    await partida.registrarTraco(DESENHO);
    relogio.avancar(6000);
    await partida.registrarTraco(DESENHO);
    await partida.proximaRodada();

    partida.desenhar(); // rodada 2 (cavalo): o porco lidera e o cavalo fica em 2º, QUASE
    const quase = probabilidadesCom(PORCO, 0.5).map((p, i) =>
      i === 1 ? p + 0.01 : i === PORCO ? p - 0.01 : p,
    );
    classificador.programar(quase);
    await partida.registrarTraco(DESENHO);
    await partida.pronto();
    await partida.proximaRodada();

    partida.desenhar(); // rodada 3 (porco): sem traço até o fim do tempo, ERROU
    relogio.avancar(20_000);
    await partida.aguardar();
    expect(partida.estado.resultados.map((r) => r.pontos)).toEqual([135, 30, 0]);
    expect(placar.partidas).toEqual([]);

    await partida.proximaRodada();
    expect(partida.estado.etapa).toBe("fim");
    expect(placar.partidas).toEqual([
      { nome: APELIDO_DE_TESTE, pontos: 165, terminadaEmMs: relogio.agora(), modo: "mouse" },
    ]);
  });

  it("o total da partida fica disponível no estado", async () => {
    const { partida } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE);
    for (let rodada = 0; rodada < 3; rodada++) {
      partida.desenhar();
      await partida.pronto();
      await partida.proximaRodada();
    }
    expect(partida.estado.etapa).toBe("fim");
    expect(partida.estado.total).toBe(0);
  });
});

// Change duracao-modo-e-rankings (D5): a partida só conta como "Mão" se as 3 rodadas foram com a mão.
async function jogarTresRodadasSemTraco(
  partida: Partida,
  aoComecarARodada?: (rodada: number) => void,
): Promise<void> {
  for (let rodada = 0; rodada < 3; rodada++) {
    partida.desenhar();
    aoComecarARodada?.(rodada);
    await partida.pronto();
    await partida.proximaRodada();
  }
}

describe("Requisito: Fim da partida e placar (modo da partida)", () => {
  it("test_partida_toda_com_a_mao_grava_modo_mao", async () => {
    const { partida, placar } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE, { modo: "mao" });
    await jogarTresRodadasSemTraco(partida);
    expect(placar.partidas[0]?.modo).toBe("mao");
  });

  it("test_camera_caiu_na_segunda_rodada_grava_modo_mouse", async () => {
    const { partida, placar } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE, { modo: "mao" });
    await jogarTresRodadasSemTraco(partida, (rodada) => {
      if (rodada === 1) partida.registrarModo("mouse");
    });
    expect(placar.partidas[0]?.modo).toBe("mouse");
  });

  it("test_modo_da_partida_fica_no_estado", async () => {
    const { partida } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE, { modo: "mao" });
    expect(partida.estado.modo).toBe("mao");
  });
});
