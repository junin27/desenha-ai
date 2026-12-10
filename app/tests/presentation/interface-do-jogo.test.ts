// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { probabilidadesCom } from "../application/dubles";
import { ESTADO_INICIAL } from "../../src/application/estado-da-partida";
import { RESULTADO_ACERTOU, InterfaceEspiada, estado } from "./interface-espiada";

// Spec `interface-do-jogo`, requisito "Telas da partida" (D7: só o essencial; o resto no navegador).
let espiada: InterfaceEspiada;

beforeEach(() => {
  espiada = new InterfaceEspiada();
});

describe("etapa e tela coincidem", () => {
  it("ao abrir, a primeira tela é a abertura (spec tela-de-abertura)", () => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    expect(espiada.visivel()).toEqual(["abertura"]);
  });

  it("Jogar agora leva ao apelido e Ver placar ao placar", () => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    espiada.clicar("[data-acao=jogar-agora]");
    expect(espiada.visivel()).toEqual(["inicio"]);
    espiada.clicar("[data-acao=ver-placar]");
    expect(espiada.visivel()).toEqual(["placar"]);
    espiada.clicar("[data-acao=voltar-do-placar]");
    expect(espiada.visivel()).toEqual(["inicio"]);
  });

  it.each([
    ["charada", "charada"],
    ["desenhando", "desenho"],
    ["julgando", "veredito"],
    ["resultado", "veredito"],
    ["fim", "placar"],
  ] as const)("etapa %s mostra só a tela %s", (etapa, nomeDaTela) => {
    espiada.tela.mostrar(estado({ etapa, resultados: [RESULTADO_ACERTOU] }));
    expect(espiada.visivel()).toEqual([nomeDaTela]);
  });
});

describe("tela de apelido", () => {
  beforeEach(() => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    espiada.clicar("[data-acao=jogar-agora]");
  });

  it("botão Começar partida começa a partida com o apelido escolhido da lista", () => {
    const opcao = espiada.raiz.querySelector<HTMLButtonElement>("[data-acao=apelido-da-lista]");
    const escolhido = opcao?.dataset["apelido"] ?? "";
    opcao?.click();
    espiada.clicar("[data-acao=jogar]");
    expect(espiada.comandos.chamadas).toEqual([`comecar:${escolhido}`]);
  });

  it("mostra o erro de nome inválido", () => {
    espiada.tela.mostrar({ ...ESTADO_INICIAL, erro: { codigo: "nome_invalido", detalhe: "x" } });
    expect(espiada.texto("[data-texto=erro]")).toContain("apelido");
  });

  // spec pontuacao-e-placar, "Partida só começa com apelido da lista" (14º ciclo do Mantis, e9338a51)
  it("test_nome_invalido_pede_um_apelido_da_lista", () => {
    espiada.tela.mostrar({ ...ESTADO_INICIAL, erro: { codigo: "nome_invalido", detalhe: "x" } });
    expect(espiada.texto("[data-texto=erro]")).toBe("Escolha um apelido da lista, sô!");
  });

  // spec pontuacao-e-placar, "Apelido sem palavra ofensiva" (change correcoes-da-revisao-de-codigo)
  it("test_apelido_bloqueado_mostra_escolha_outro", () => {
    espiada.tela.mostrar({ ...ESTADO_INICIAL, erro: { codigo: "nome_bloqueado", detalhe: "x" } });
    expect(espiada.texto("[data-texto=erro]")).toBe("Esse apelido não vale, sô! Escolha outro.");
  });

  it("nome inválido deixa Começar partida desabilitado", () => {
    expect(espiada.raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]")?.disabled).toBe(true);
  });

  it("escolher uma opção de apelido marca a opção e libera Começar partida", () => {
    espiada.clicar("[data-acao=apelido-da-lista]");
    expect(espiada.raiz.querySelector("[data-acao=apelido-da-lista][aria-pressed=true]")).not.toBeNull();
    expect(espiada.raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]")?.disabled).toBe(false);
  });

  it("Outros sorteia novas opções da lista e desfaz a escolha", () => {
    espiada.clicar("[data-acao=apelido-da-lista]");
    espiada.clicar("[data-acao=outros-apelidos]");
    expect(espiada.raiz.querySelectorAll("[data-acao=apelido-da-lista]")).toHaveLength(4);
    expect(espiada.raiz.querySelector("[data-acao=apelido-da-lista][aria-pressed=true]")).toBeNull();
    expect(espiada.raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]")?.disabled).toBe(true);
  });

  it("não há campo de texto para o apelido", () => {
    expect(espiada.raiz.querySelector("input[data-campo=apelido]")).toBeNull();
  });

  it("Ver placar mostra o placar ordenado (mais pontos primeiro)", () => {
    espiada.placar = [
      { nome: "Bia", pontos: 30, terminadaEmMs: 1, modo: "mouse" },
      { nome: "Ana", pontos: 165, terminadaEmMs: 2, modo: "mouse" },
    ];
    espiada.clicar("[data-acao=ver-placar]");
    const linhas = [...espiada.raiz.querySelectorAll("[data-lista=placar] li")].map((li) => li.textContent);
    expect(linhas[0]).toContain("Ana");
    expect(linhas[0]).toContain("165");
    expect(linhas[1]).toContain("Bia");
  });

  it("aviso 'Redes divergentes do treino' só aparece quando avisado", () => {
    const aviso = espiada.raiz.querySelector<HTMLElement>("[data-texto=aviso-redes]");
    expect(aviso?.hidden).toBe(true);
    espiada.tela.avisarRedesDivergentes();
    expect(aviso?.hidden).toBe(false);
    expect(aviso?.textContent).toContain("Redes divergentes do treino");
  });
});

describe("tela da charada", () => {
  it("charada sem vazamento: mostra só 'Pensando…' enquanto o Zé gera, sem o raciocínio que cita a palavra", () => {
    espiada.tela.mostrar(
      estado({
        etapa: "charada",
        falaAoVivo: { etapa: "pensando", pensamento: "A palavra é melancia", resposta: "" },
      }),
    );
    expect(espiada.texto("[data-texto=rodada]")).toContain("1 de 3");
    expect(espiada.texto("[data-texto=ze-ao-vivo]")).toBe("Pensando…");
    expect(espiada.raiz.textContent).not.toContain("melancia");
    expect(espiada.raiz.querySelector<HTMLButtonElement>("[data-acao=desenhar]")?.disabled).toBe(true);
  });

  it("charada sem vazamento: a resposta parcial, ainda não filtrada, também não aparece", () => {
    espiada.tela.mostrar(
      estado({
        etapa: "charada",
        falaAoVivo: { etapa: "respondendo", pensamento: "", resposta: "Charada: É melancia" },
      }),
    );
    expect(espiada.texto("[data-texto=ze-ao-vivo]")).toBe("Pensando…");
    expect(espiada.raiz.textContent).not.toContain("melancia");
  });

  it("com a charada pronta, mostra o texto e libera o botão de desenhar", () => {
    espiada.tela.mostrar(estado({ etapa: "charada", charada: { texto: "Dá leite. Quem é?", origem: "ze" } }));
    expect(espiada.texto("[data-texto=charada]")).toBe("Dá leite. Quem é?");
    espiada.clicar("[data-acao=desenhar]");
    expect(espiada.comandos.chamadas).toEqual(["desenhar"]);
  });
});

describe("tela do desenho", () => {
  it("mostra cronômetro arredondado para cima, charada e os 3 primeiros palpites", () => {
    const ensemble = probabilidadesCom(0, 0.85);
    espiada.tela.mostrar(
      estado({
        etapa: "desenhando",
        charada: { texto: "Dá leite. Quem é?", origem: "ze" },
        segundosRestantes: 13.2,
        palpite: { cnn: ensemble, lstm: ensemble, ensemble },
      }),
    );
    expect(espiada.texto("[data-texto=cronometro]")).toBe("14");
    expect(espiada.texto("[data-texto=charada-no-desenho]")).toBe("Dá leite. Quem é?");
    const palpites = [...espiada.raiz.querySelectorAll("[data-lista=palpites] li")].map(
      (li) => li.textContent,
    );
    expect(palpites).toHaveLength(3);
    expect(palpites[0]).toContain("vaca");
    expect(palpites[0]).toContain("85%");
  });

  it("botões Limpar e Pronto chamam a partida", () => {
    espiada.tela.mostrar(estado({ etapa: "desenhando" }));
    espiada.clicar("[data-acao=limpar]");
    espiada.clicar("[data-acao=pronto]");
    expect(espiada.comandos.chamadas).toEqual(["limpar", "pronto"]);
  });

  it("o traço no canvas vira desenho para a partida", () => {
    espiada.tela.mostrar(estado({ etapa: "desenhando" }));
    const canvas = espiada.raiz.querySelector("canvas.quadro");
    for (const [tipo, x] of [
      ["pointerdown", 10],
      ["pointerup", 50],
    ] as const) {
      canvas?.dispatchEvent(new PointerEvent(tipo, { clientX: x, clientY: x, pointerId: 1 }));
    }
    expect(espiada.comandos.chamadas).toEqual(["traco:false", "traco:true"]);
    expect(espiada.comandos.desenhos.at(-1)?.tracos).toEqual([
      [
        [10, 10],
        [50, 50],
      ],
    ]);
  });
});

describe("tela do veredito", () => {
  it("julgando mostra o Zé narrando ao vivo", () => {
    espiada.tela.mostrar(
      estado({
        etapa: "julgando",
        falaAoVivo: { etapa: "respondendo", pensamento: "", resposta: "VEREDITO: AC" },
      }),
    );
    expect(espiada.texto("[data-texto=ze-julgando]")).toContain("VEREDITO: AC");
  });

  it("resultado mostra veredito, pontos, desafio e narração", () => {
    espiada.tela.mostrar(estado({ etapa: "resultado", resultados: [RESULTADO_ACERTOU] }));
    expect(espiada.texto("[data-texto=veredito]")).toContain("Acertou");
    expect(espiada.texto("[data-texto=pontos]")).toContain("+135");
    expect(espiada.texto("[data-texto=desafio]")).toContain("vaca");
    expect(espiada.texto("[data-texto=narracao]")).toBe("Ô trem bão! Era vaca!");
    espiada.clicar("[data-acao=proxima]");
    expect(espiada.comandos.chamadas).toEqual(["proxima"]);
  });
});

describe("placar no fim da partida", () => {
  it("mostra o total e a posição no placar", () => {
    espiada.placar = [
      { nome: "Bia", pontos: 200, terminadaEmMs: 1, modo: "mouse" },
      { nome: "Ana", pontos: 165, terminadaEmMs: 2, modo: "mouse" },
      { nome: "Caio", pontos: 30, terminadaEmMs: 3, modo: "mouse" },
    ];
    espiada.tela.mostrar(estado({ etapa: "fim", nome: "Ana", total: 165 }));
    expect(espiada.texto("[data-texto=total]")).toContain("165");
    expect(espiada.texto("[data-texto=posicao]")).toContain("2º");
    espiada.clicar("[data-acao=nova-partida]");
    expect(espiada.comandos.chamadas).toEqual(["nova"]);
  });
});
