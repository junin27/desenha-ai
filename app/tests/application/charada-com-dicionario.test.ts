import { describe, expect, it, vi } from "vitest";
import { obterCharada, TEMPO_LIMITE_DO_DICIONARIO_MS } from "../../src/application/charada-da-rodada";
import type { ConsultaDoDicionario } from "../../src/domain/dicionario/consulta";
import { falha, ok, type Resultado } from "../../src/domain/resultado";
import type { ErroDeDicionario } from "../../src/domain/dicionario/consulta";
import { BancoFalso, charadaDoBanco, ReservaFalsa } from "./dubles";

// Requisito "Charada da rodada vem do banco revisado" (D31) com a conferência do dicionário (D28).
const LOUCA = "vaaca";
const CHARADA_LIMPA = "Quem é o bicho malhado do pasto?";
const OUTRA_CHARADA_LIMPA = "Pasta no curral, quem é?";

type Dicionario = Promise<Resultado<ConsultaDoDicionario, ErroDeDicionario>>;

/** Consulta de mentira: só recusa a palavra "vaaca", para o caso de charada com erro de escrita. */
const consultaFalsa: ConsultaDoDicionario = {
  existe: (palavra) => !palavra.includes(LOUCA),
  raizesDa: () => new Set<string>(),
};

function dicionarioCarregado(): Dicionario {
  return Promise.resolve(ok(consultaFalsa));
}

function dicionarioQueFalhou(): Dicionario {
  return Promise.resolve(falha({ codigo: "dicionario_indisponivel", detalhe: "dublê de falha" }));
}

describe("Requisito: Charada da rodada vem do banco revisado (conferência com o dicionário)", () => {
  it("test_charada_do_banco_com_palavra_fora_do_dicionario_e_trocada_pela_proxima", async () => {
    const banco = new BancoFalso().programar(
      "vaca",
      "fácil",
      charadaDoBanco(`Quem é a ${LOUCA} do pasto?`),
      charadaDoBanco(CHARADA_LIMPA),
    );
    const charada = await obterCharada(banco, new ReservaFalsa(), "vaca", "fácil", dicionarioCarregado());
    expect(charada).toEqual({ texto: CHARADA_LIMPA, origem: "ze", modelo: "destilado" });
  });

  it("test_charada_do_banco_que_entrega_a_palavra_e_trocada_pela_proxima", async () => {
    const banco = new BancoFalso().programar(
      "vaca",
      "fácil",
      charadaDoBanco("Quem é a vaca?"),
      charadaDoBanco(OUTRA_CHARADA_LIMPA),
    );
    const charada = await obterCharada(banco, new ReservaFalsa(), "vaca", "fácil", dicionarioCarregado());
    expect(charada.texto).toBe(OUTRA_CHARADA_LIMPA);
  });

  it("test_charada_do_banco_bloqueada_e_trocada_pela_proxima", async () => {
    const banco = new BancoFalso().programar(
      "vaca",
      "fácil",
      charadaDoBanco("Que merda de bicho, quem é?"),
      charadaDoBanco(CHARADA_LIMPA),
    );
    const charada = await obterCharada(banco, new ReservaFalsa(), "vaca", "fácil", dicionarioCarregado());
    expect(charada.texto).toBe(CHARADA_LIMPA);
  });

  it("test_banco_so_com_charadas_que_vazam_cai_na_reserva", async () => {
    const banco = new BancoFalso().programar("vaca", "fácil", charadaDoBanco("Quem é a vaca?"));
    const charada = await obterCharada(banco, new ReservaFalsa(), "vaca", "fácil", dicionarioCarregado());
    expect(charada).toEqual({ texto: "Charada de reserva da vaca", origem: "reserva" });
  });

  it("test_dicionario_que_nao_carrega_faz_a_rodada_cair_na_reserva_sem_consultar_o_banco", async () => {
    const banco = new BancoFalso().programar("vaca", "fácil", charadaDoBanco(CHARADA_LIMPA));
    const charada = await obterCharada(banco, new ReservaFalsa(), "vaca", "fácil", dicionarioQueFalhou());
    expect(charada.origem).toBe("reserva");
    expect(banco.consultas).toEqual([]);
  });

  it("test_dicionario_que_estoura_o_tempo_limite_faz_a_rodada_cair_na_reserva", async () => {
    vi.useFakeTimers();
    try {
      const banco = new BancoFalso().programar("vaca", "fácil", charadaDoBanco(CHARADA_LIMPA));
      const dicionarioPendente: Dicionario = new Promise(() => undefined);
      const pendente = obterCharada(banco, new ReservaFalsa(), "vaca", "fácil", dicionarioPendente);
      await vi.advanceTimersByTimeAsync(TEMPO_LIMITE_DO_DICIONARIO_MS);
      expect((await pendente).origem).toBe("reserva");
    } finally {
      vi.useRealTimers();
    }
  });
});
