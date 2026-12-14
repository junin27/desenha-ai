import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import { charadaDoBanco } from "./dubles";
import { montarPartida } from "./montagem";

// Requisito "Charada da rodada vem do banco revisado" (spec vazamento-da-palavra-secreta, D31).
describe("Requisito: Charada da rodada vem do banco revisado", () => {
  it("test_charada_do_banco_e_mostrada_com_origem_ze_sem_chamar_o_narrador", async () => {
    const { partida, narrador, banco } = montarPartida();
    banco.programar("vaca", "fácil", charadaDoBanco("Malhada e mansa, dá leite. Quem é?"));
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.charada).toEqual({
      texto: "Malhada e mansa, dá leite. Quem é?",
      origem: "ze",
      modelo: "destilado",
    });
    expect(narrador.entradasRecebidas).toEqual([]);
  });

  it("test_charada_da_rodada_sai_do_banco_pela_categoria_e_pelo_nivel_da_rodada", async () => {
    const { partida, banco } = montarPartida();
    banco.programar("vaca", "fácil", charadaDoBanco("Dá leite e muge, quem é?"));
    banco.programar("cavalo", "médio", charadaDoBanco("Corre solto no pasto, quem é?"));
    banco.programar("porco", "difícil", charadaDoBanco("Rosa, chafurda na lama, quem é?"));
    await partida.comecar(APELIDO_DE_TESTE);
    for (let rodada = 0; rodada < 2; rodada++) {
      partida.desenhar();
      await partida.pronto();
      await partida.proximaRodada();
    }
    expect(partida.estado.charada?.texto).toBe("Rosa, chafurda na lama, quem é?");
    expect(banco.consultas).toEqual(["vaca/fácil", "cavalo/médio", "porco/difícil"]);
  });

  it.each([
    ["o banco não tem a categoria da rodada", "cavalo", "fácil"],
    ["o banco não tem charada no nível da rodada", "vaca", "médio"],
  ])("test_banco_sem_charada_cai_na_reserva_quando_%s", async (_, categoria, nivel) => {
    const { partida, banco } = montarPartida();
    banco.programar(categoria, nivel as "fácil" | "médio", charadaDoBanco("Charada que não serve"));
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.charada).toEqual({ texto: "Charada de reserva da vaca", origem: "reserva" });
  });

  it("o botão de desenhar só funciona depois que a charada chegou", async () => {
    const { partida } = montarPartida();
    const comecando = partida.comecar(APELIDO_DE_TESTE);
    partida.desenhar();
    expect(partida.estado.etapa).toBe("charada");
    await comecando;
    partida.desenhar();
    expect(partida.estado.etapa).toBe("desenhando");
  });
});
