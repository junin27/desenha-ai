import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import { charadaDoBanco, falaDoZe, probabilidadesCom } from "./dubles";
import { montarPartida } from "./montagem";
import { criarDesenho } from "../../src/domain/desenho/desenho";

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

  // Requisito "Charada da rodada vem do banco revisado" (D31): o banco passa pela mesma lista de bloqueio.
  it("test_charada_do_banco_com_palavrao_e_trocada_pela_proxima", async () => {
    const { partida, banco } = montarPartida();
    banco.programar(
      "vaca",
      "fácil",
      charadaDoBanco("Dá leite pra caralho. Quem é?"),
      charadaDoBanco("Dá leite e muge. Quem é?"),
    );
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.charada?.texto).toBe("Dá leite e muge. Quem é?");
  });
});
