import { describe, expect, it, vi } from "vitest";
import { obterCharada, TEMPO_LIMITE_DO_DICIONARIO_MS } from "../../src/application/charada-da-rodada";
import type { ConsultaDoDicionario } from "../../src/domain/dicionario/consulta";
import { falha, ok, type Resultado } from "../../src/domain/resultado";
import type { ErroDeDicionario } from "../../src/domain/dicionario/consulta";
import { falaDoZe, NarradorFalso, ReservaFalsa } from "./dubles";

// Requisitos "Charada só com palavras do dicionário" e "Dicionário que não carregou" (spec vazamento-da-palavra-secreta, D28).
const LOUCA = "vaaca";
const CHARADA_LIMPA = "Quem é o bicho malhado do pasto?";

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

function falaDoZeCom(charada: string): string {
  return falaDoZe("Pensando na charada da vaca.", `Charada: ${charada}`);
}

describe("charada ao vivo com o dicionário", () => {
  it("charada do Zé com palavra fora do dicionário cai na reserva", async () => {
    const narrador = new NarradorFalso().programarFala(falaDoZeCom(`Quem é a ${LOUCA} do pasto?`));
    const charada = await obterCharada(
      narrador,
      new ReservaFalsa(),
      "vaca",
      "fácil",
      () => undefined,
      dicionarioCarregado(),
    );
    expect(charada).toEqual({ texto: "Charada de reserva da vaca", origem: "reserva" });
  });

  it("charada do Zé com palavras do dicionário é usada", async () => {
    const narrador = new NarradorFalso().programarFala(falaDoZeCom(CHARADA_LIMPA));
    const charada = await obterCharada(
      narrador,
      new ReservaFalsa(),
      "vaca",
      "fácil",
      () => undefined,
      dicionarioCarregado(),
    );
    expect(charada.origem).toBe("ze");
    expect(charada.texto).toBe(CHARADA_LIMPA);
  });

  it("dicionário que não carrega faz a charada ao vivo cair na reserva sem chamar o Zé", async () => {
    const narrador = new NarradorFalso().programarFala(falaDoZeCom(CHARADA_LIMPA));
    const charada = await obterCharada(
      narrador,
      new ReservaFalsa(),
      "vaca",
      "fácil",
      () => undefined,
      dicionarioQueFalhou(),
    );
    expect(charada.origem).toBe("reserva");
    expect(narrador.entradasRecebidas).toHaveLength(0);
  });

  it("dicionário que estoura o tempo limite faz a charada ao vivo cair na reserva", async () => {
    vi.useFakeTimers();
    try {
      const narrador = new NarradorFalso().programarFala(falaDoZeCom(CHARADA_LIMPA));
      const dicionarioPendente: Dicionario = new Promise(() => undefined);
      const pendente = obterCharada(
        narrador,
        new ReservaFalsa(),
        "vaca",
        "fácil",
        () => undefined,
        dicionarioPendente,
      );
      await vi.advanceTimersByTimeAsync(TEMPO_LIMITE_DO_DICIONARIO_MS);
      expect((await pendente).origem).toBe("reserva");
    } finally {
      vi.useRealTimers();
    }
  });
});
