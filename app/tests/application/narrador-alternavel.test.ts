import { CONSULTA_QUE_ACEITA_TUDO } from "./dubles";
import { APELIDO_DE_TESTE } from "./apelido-de-teste";
import { describe, expect, it } from "vitest";
import {
  BancoFalso,
  charadaDoBanco,
  ClassificadorFalso,
  falaDoZe,
  NarradorFalso,
  PlacarEmMemoria,
  RelogioFalso,
  ReservaFalsa,
  SorteadorFixo,
} from "./dubles";
import { CATEGORIAS, PESO_DA_CNN } from "./montagem";
import { contarFalasDaPartida } from "../../src/application/contador-de-falas";
import { MedicoesDaSessao } from "../../src/application/medicoes-da-sessao";
import { NarradorAlternavel } from "../../src/application/narrador-alternavel";
import { NarradorMedido } from "../../src/application/narrador-medido";
import { Partida } from "../../src/application/partida";
import type { ErroDoNarrador, FalaFinal, NarradorDoJogo } from "../../src/application/portas";
import { ok, type Resultado } from "../../src/domain/resultado";

// Spec `comparacao-base-destilado`.
const CHARADA = falaDoZe("Malhada", "Charada: Dá leite. Quem é?");

/** Narrador cuja resposta o teste libera à mão. */
class NarradorControlado implements NarradorDoJogo {
  pedidos = 0;
  private liberar: (() => void) | undefined;

  falar(): Promise<Resultado<FalaFinal, ErroDoNarrador>> {
    this.pedidos += 1;
    return new Promise((resolver) => {
      this.liberar = () => {
        resolver(ok({ texto: CHARADA, tokens: 10, tokensPorSegundo: 5 }));
      };
    });
  }

  responder(): void {
    this.liberar?.();
  }
}

function partidaCom(narrador: NarradorDoJogo, banco: BancoFalso = new BancoFalso()): Partida {
  return new Partida(
    {
      classificador: new ClassificadorFalso(),
      narrador,
      placar: new PlacarEmMemoria(),
      relogio: new RelogioFalso(),
      sorteador: new SorteadorFixo([0, 1, 2]),
      reserva: new ReservaFalsa(),
      banco,
      dicionario: Promise.resolve(ok(CONSULTA_QUE_ACEITA_TUDO)),
    },
    { categorias: CATEGORIAS, pesoDaCnn: PESO_DA_CNN },
  );
}

describe("alternância do narrador", () => {
  it("ao abrir, o narrador é o Zé destilado", async () => {
    const destilado = new NarradorFalso().programarFala(CHARADA);
    const base = new NarradorFalso();
    const alternavel = new NarradorAlternavel(destilado, base);
    const resposta = await alternavel.falar("x", () => undefined);
    expect(alternavel.escolhido).toBe("destilado");
    expect(resposta.ok && resposta.valor.modelo).toBe("destilado");
    expect(base.entradasRecebidas).toEqual([]);
  });

  it("trocar para o base: o próximo pedido vai para o modelo base", async () => {
    const destilado = new NarradorFalso();
    const base = new NarradorFalso().programarFala(CHARADA);
    const alternavel = new NarradorAlternavel(destilado, base);
    alternavel.escolher("base");
    const resposta = await alternavel.falar("TAREFA: CHARADA", () => undefined);
    expect(base.entradasRecebidas).toEqual(["TAREFA: CHARADA"]);
    expect(resposta.ok && resposta.valor.modelo).toBe("base");
  });

  it("troca no meio de uma fala: a fala termina no destilado e só a seguinte vai para o base", async () => {
    const destilado = new NarradorControlado();
    const base = new NarradorFalso().programarFala(CHARADA);
    const alternavel = new NarradorAlternavel(destilado, base);
    const emAndamento = alternavel.falar("1", () => undefined);
    alternavel.escolher("base");
    destilado.responder();
    const primeira = await emAndamento;
    await alternavel.falar("2", () => undefined);
    expect(primeira.ok && primeira.valor.modelo).toBe("destilado");
    expect(destilado.pedidos).toBe(1);
    expect(base.entradasRecebidas).toEqual(["2"]);
  });
});

describe("mesmas regras e selo do modelo", () => {
  // Requisito "Charada da rodada vem do banco revisado" (D31): o modelo da charada é o registrado no banco.
  it("a partida guarda o modelo registrado no banco para a charada", async () => {
    const banco = new BancoFalso().programar("vaca", "fácil", charadaDoBanco("Dá leite. Quem é?", "base"));
    const partida = partidaCom(new NarradorFalso(), banco);
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.charada).toEqual({ texto: "Dá leite. Quem é?", origem: "ze", modelo: "base" });
  });

  // Requisito "Charada da rodada vem do banco revisado" (D31): sem banco para a categoria, a reserva é usada e o
  // narrador, nem o base, não é chamado para a charada; o painel não conta reserva de charada para nenhum modelo.
  it("sem charada no banco, a rodada usa a reserva e nenhum modelo é chamado para a charada", async () => {
    const relogio = new RelogioFalso();
    const medicoes = new MedicoesDaSessao();
    const base = new NarradorMedido(new NarradorFalso(), "base", medicoes, relogio);
    const destilado = new NarradorMedido(new NarradorFalso(), "destilado", medicoes, relogio);
    const alternavel = new NarradorAlternavel(destilado, base);
    alternavel.escolher("base");
    const partida = partidaCom(alternavel);
    contarFalasDaPartida(partida, medicoes);
    await partida.comecar(APELIDO_DE_TESTE);
    expect(partida.estado.charada).toEqual({ texto: "Charada de reserva da vaca", origem: "reserva" });
    expect(medicoes.retrato.porModelo.base.reservas).toBe(0);
    expect(medicoes.retrato.porModelo.destilado.reservas).toBe(0);
  });
});
