import { describe, expect, it } from "vitest";
import type { PartidaNoPlacar } from "../../src/domain/rodada/pontuacao";
import { informacoesDoPlacar } from "../../src/presentation/telas/informacoes-do-placar";

function partida(nome: string): PartidaNoPlacar {
  return { nome, pontos: 100, terminadaEmMs: 1, modo: "mouse" };
}

// Re-ataque do 14º ciclo (d48d4e70, D25): a tela do placar tem de passar pelo filtro dos apelidos da lista.
describe("Requisito: Placar sem apelido bloqueado gravado (tela)", () => {
  it("test_tela_do_placar_nao_mostra_apelido_bloqueado_gravado_no_navegador", () => {
    const leitorDoNavegador = { ler: () => [partida("PÓRRA"), partida("Tatu Ligeiro")] };
    const informacoes = informacoesDoPlacar(["vaca"], leitorDoNavegador, undefined);
    expect(informacoes.lerPlacar().map((p) => p.nome)).toEqual(["Tatu Ligeiro"]);
  });
});
