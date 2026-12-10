// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { ESTADO_INICIAL } from "../../src/application/estado-da-partida";
import { InterfaceEspiada, RESULTADO_ACERTOU, estado } from "./interface-espiada";

// Spec pontuacao-e-placar (13º ciclo, D22; 14º ciclo, d48d4e70, D24): "ao sair do placar, a escolha volta para Todos".
let espiada: InterfaceEspiada;

function campoDaBusca(): HTMLSelectElement | null {
  return espiada.raiz.querySelector<HTMLSelectElement>("[data-campo=busca]");
}

function escolher(apelido: string): void {
  const campo = campoDaBusca();
  if (campo === null) throw new Error("sem o seletor de apelido do placar");
  campo.value = apelido;
  campo.dispatchEvent(new Event("change"));
}

beforeEach(() => {
  espiada = new InterfaceEspiada();
  espiada.placar = [
    { nome: "Tatu Ligeiro", pontos: 30, terminadaEmMs: 1, modo: "mouse" },
    { nome: "Seriema Ligeira", pontos: 165, terminadaEmMs: 2, modo: "mouse" },
  ];
  espiada.tela.mostrar(estado({ etapa: "inicio", nome: "" }));
});

describe("Requisito: escolha do apelido volta para Todos ao sair do placar (13º ciclo, D22)", () => {
  it("test_escolha_some_ao_voltar_do_placar_para_o_inicio", () => {
    espiada.clicar("[data-acao=ver-placar]");
    escolher("Tatu Ligeiro");
    espiada.clicar("[data-acao=voltar-do-placar]");
    expect(espiada.visivel()).toEqual(["inicio"]);
    expect(campoDaBusca()?.value).toBe("");
  });

  it("test_escolha_some_ao_sair_do_placar_para_o_fim_da_partida_nova", () => {
    espiada.clicar("[data-acao=ver-placar]");
    escolher("Seriema Ligeira");
    espiada.tela.mostrar({ ...ESTADO_INICIAL, etapa: "fim", resultados: [RESULTADO_ACERTOU] });
    espiada.tela.mostrar(ESTADO_INICIAL);
    expect(campoDaBusca()?.value).toBe("");
  });

  it("test_ao_voltar_ao_placar_a_lista_volta_inteira", () => {
    espiada.clicar("[data-acao=ver-placar]");
    escolher("Tatu Ligeiro");
    espiada.clicar("[data-acao=voltar-do-placar]");
    espiada.clicar("[data-acao=ver-placar]");
    const linhas = [...espiada.raiz.querySelectorAll("[data-lista=placar] li")];
    expect(linhas).toHaveLength(2);
  });
});
