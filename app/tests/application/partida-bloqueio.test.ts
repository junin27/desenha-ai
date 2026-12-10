import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import { falaDoZe, probabilidadesCom } from "./dubles";
import { montarPartida } from "./montagem";
import { criarDesenho } from "../../src/domain/desenho/desenho";
import type { LeituraParcial } from "../../src/domain/ze/conversa";

// Spec julgamento-do-desenho, "Fala do Zé na partida passa pela lista de bloqueio" (correcoes-da-passada-2-do-mantis, D11)
const DESENHO = criarDesenho([
  [
    [10, 10],
    [200, 40],
    [120, 180],
  ],
]);
const VACA_EM_PRIMEIRO = probabilidadesCom(0, 0.9);

describe("Requisito: Fala do Zé na partida passa pela lista de bloqueio", () => {
  it("test_narracao_com_palavrao_vira_reserva", async () => {
    const { partida, narrador, classificador } = montarPartida();
    await partida.comecar(APELIDO_DE_TESTE);
    partida.desenhar();
    classificador.programar(VACA_EM_PRIMEIRO);
    narrador.programarFala(falaDoZe("Cravou", "VEREDITO: ACERTOU\nNARRAÇÃO: Que porra de desenho bonito!"));
    await partida.registrarTraco(DESENHO);
    await partida.pronto();
    expect(partida.estado.resultados[0]?.origemDaNarracao).toBe("reserva");
    expect(partida.estado.resultados[0]?.narracao).not.toContain("porra");
  });

  it("test_charada_com_palavrao_vira_reserva", async () => {
    const { partida, narrador } = montarPartida();
    narrador.programarFala(falaDoZe("Hum", "Charada: Dá leite pra caralho. Quem é?"));
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.charada).toEqual({ texto: "Charada de reserva da vaca", origem: "reserva" });
  });

  it("test_fala_ao_vivo_bloqueada_some", async () => {
    const { partida, narrador } = montarPartida();
    narrador.programarFala(falaDoZe("Que merda de bicho", "Charada: Dá leite. Quem é?"));
    const leituras: LeituraParcial[] = [];
    partida.aoMudar((estado) => {
      if (estado.falaAoVivo !== undefined) leituras.push(estado.falaAoVivo);
    });
    await partida.comecar(APELIDO_DE_TESTE);
    expect(leituras.some((leitura) => leitura.pensamento.includes("merda"))).toBe(false);
  });
});
