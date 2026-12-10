import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import { probabilidadesCom } from "./dubles";
import { montarPartida, type PartidaDeTeste } from "./montagem";
import { criarDesenho } from "../../src/domain/desenho/desenho";
import { DURACAO_ILIMITADA, type DuracaoDaRodada } from "../../src/domain/rodada/duracao";

// Specs `duracao-da-rodada` e `partida` ("Tempo do desenho e vitória antecipada"), change duracao-modo-e-rankings.
const VACA = 0;
const DESENHO = criarDesenho([
  [
    [10, 10],
    [200, 40],
    [120, 180],
  ],
]);
const TRINTA_SEGUNDOS: DuracaoDaRodada = { tipo: "limitada", segundos: 30 };
const DEZ_SEGUNDOS: DuracaoDaRodada = { tipo: "limitada", segundos: 10 };

async function comecarODesenho(duracao?: DuracaoDaRodada): Promise<PartidaDeTeste> {
  const montada = montarPartida();
  await montada.partida.comecar(APELIDO_DE_TESTE, duracao === undefined ? {} : { duracao });
  montada.partida.desenhar();
  return montada;
}

describe("Requisito: Tempo do desenho com a duração escolhida", () => {
  it("test_sem_duracao_informada_a_rodada_tem_20_s", async () => {
    const { partida } = await comecarODesenho();
    expect(partida.estado.duracao).toEqual({ tipo: "limitada", segundos: 20 });
    expect(partida.estado.segundosRestantes).toBe(20);
  });

  it("test_rodada_de_30_s_esgota_aos_30_s_com_30_s_gastos", async () => {
    const { partida, relogio } = await comecarODesenho(TRINTA_SEGUNDOS);
    await partida.registrarTraco(DESENHO);
    relogio.avancar(29_900);
    expect(partida.estado.etapa).toBe("desenhando");
    relogio.avancar(100);
    await partida.aguardar();
    expect(partida.estado.etapa).not.toBe("desenhando");
    expect(partida.estado.segundosDecorridos).toBe(30);
  });

  it("test_espera_sem_traco_de_10_s_numa_rodada_de_10_s_da_errou", async () => {
    const { partida, relogio } = await comecarODesenho(DEZ_SEGUNDOS);
    relogio.avancar(10_000);
    await partida.aguardar();
    expect(partida.estado.resultados[0]?.veredito).toBe("ERROU");
  });

  it("test_rodada_ilimitada_continua_aos_400_s", async () => {
    const { partida, relogio } = await comecarODesenho(DURACAO_ILIMITADA);
    await partida.registrarTraco(DESENHO);
    relogio.avancar(400_000);
    expect(partida.estado.etapa).toBe("desenhando");
    expect(partida.estado.segundosDecorridos).toBe(400);
  });

  it("test_rodada_ilimitada_sem_traco_nao_encerra_sozinha", async () => {
    const { partida, relogio } = await comecarODesenho(DURACAO_ILIMITADA);
    relogio.avancar(400_000);
    expect(partida.estado.etapa).toBe("desenhando");
  });

  it("test_rodada_ilimitada_termina_pelo_pronto", async () => {
    const { partida, relogio } = await comecarODesenho(DURACAO_ILIMITADA);
    await partida.registrarTraco(DESENHO);
    relogio.avancar(50_000);
    await partida.pronto();
    expect(partida.estado.etapa).not.toBe("desenhando");
  });

  it("test_duracao_vale_para_as_3_rodadas", async () => {
    const { partida } = await comecarODesenho(TRINTA_SEGUNDOS);
    await partida.pronto();
    await partida.aguardar();
    await partida.proximaRodada();
    partida.desenhar();
    expect(partida.estado.segundosRestantes).toBe(30);
  });
});

describe("Requisito: Veredito e pontos pela regra (segundos gastos)", () => {
  it("test_acerto_com_8_s_gastos_vale_130_em_rodada_de_60_s", async () => {
    const { partida, classificador, relogio } = await comecarODesenho({ tipo: "limitada", segundos: 60 });
    classificador.programar(probabilidadesCom(VACA, 0.3)).programar(probabilidadesCom(VACA, 0.7));
    await partida.registrarTraco(DESENHO);
    relogio.avancar(8000);
    await partida.registrarTraco(DESENHO);
    await partida.pronto();
    await partida.aguardar();
    expect(partida.estado.resultados[0]?.veredito).toBe("ACERTOU");
    expect(partida.estado.resultados[0]?.pontos).toBe(130);
  });
});
