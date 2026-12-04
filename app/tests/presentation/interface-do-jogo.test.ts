// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { probabilidadesCom } from "../application/dubles";
import { CATEGORIAS } from "../application/montagem";
import { ESTADO_INICIAL, type EstadoDaPartida } from "../../src/application/estado-da-partida";
import type { PartidaNoPlacar } from "../../src/domain/rodada/pontuacao";
import { InterfaceDoJogo } from "../../src/presentation/interface-do-jogo";
import { ComandosEspioes } from "./comandos-espioes";

// Spec `interface-do-jogo`, requisito "Telas da partida" (D7: só o essencial; o resto no navegador).
let raiz: HTMLElement;
let comandos: ComandosEspioes;
let placar: PartidaNoPlacar[];
let tela: InterfaceDoJogo;

const RESULTADO_ACERTOU = {
  categoria: 0,
  veredito: "ACERTOU",
  pontos: 135,
  segundosRestantes: 14,
  narracao: "Ô trem bão! Era vaca!",
  origemDaNarracao: "ze",
  discordanciaDoZe: false,
} as const;

function estado(alteracao: Partial<EstadoDaPartida>): EstadoDaPartida {
  return { ...ESTADO_INICIAL, nome: "Ana", categorias: [0, 1, 2], ...alteracao };
}

function visivel(): string[] {
  return [...raiz.querySelectorAll<HTMLElement>("[data-tela]")]
    .filter((s) => !s.hidden)
    .map((s) => s.dataset["tela"] ?? "");
}

function texto(seletor: string): string {
  return raiz.querySelector(seletor)?.textContent ?? "";
}

function clicar(seletor: string): void {
  raiz.querySelector<HTMLButtonElement>(seletor)?.click();
}

beforeEach(() => {
  document.body.innerHTML = "<main></main>";
  raiz = document.querySelector("main") ?? document.body;
  comandos = new ComandosEspioes();
  placar = [];
  const semConversa = { abrir: () => undefined, perguntar: () => Promise.resolve(), voltar: () => undefined };
  tela = new InterfaceDoJogo(
    raiz,
    comandos,
    { nomesDasCategorias: CATEGORIAS, lerPlacar: () => placar },
    semConversa,
  );
});

describe("etapa e tela coincidem", () => {
  it("ao abrir, a primeira tela é a abertura (spec tela-de-abertura)", () => {
    tela.mostrar(ESTADO_INICIAL);
    expect(visivel()).toEqual(["abertura"]);
  });

  it("Jogar agora leva ao apelido e Ver placar ao placar", () => {
    tela.mostrar(ESTADO_INICIAL);
    clicar("[data-acao=jogar-agora]");
    expect(visivel()).toEqual(["inicio"]);
    clicar("[data-acao=ver-placar]");
    expect(visivel()).toEqual(["placar"]);
    clicar("[data-acao=voltar-do-placar]");
    expect(visivel()).toEqual(["inicio"]);
  });

  it.each([
    ["charada", "charada"],
    ["desenhando", "desenho"],
    ["julgando", "veredito"],
    ["resultado", "veredito"],
    ["fim", "placar"],
  ] as const)("etapa %s mostra só a tela %s", (etapa, nomeDaTela) => {
    tela.mostrar(estado({ etapa, resultados: [RESULTADO_ACERTOU] }));
    expect(visivel()).toEqual([nomeDaTela]);
  });
});

describe("tela de apelido", () => {
  beforeEach(() => {
    tela.mostrar(ESTADO_INICIAL);
    clicar("[data-acao=jogar-agora]");
  });

  it("botão Começar partida começa a partida com o apelido digitado", () => {
    const campo = raiz.querySelector<HTMLInputElement>("[data-campo=apelido]");
    if (campo !== null) campo.value = "Zé";
    campo?.dispatchEvent(new Event("input"));
    clicar("[data-acao=jogar]");
    expect(comandos.chamadas).toEqual(["comecar:Zé"]);
  });

  it("mostra o erro de nome inválido", () => {
    tela.mostrar({ ...ESTADO_INICIAL, erro: { codigo: "nome_invalido", detalhe: "x" } });
    expect(texto("[data-texto=erro]")).toContain("apelido");
  });

  // spec pontuacao-e-placar, "Apelido sem palavra ofensiva" (change correcoes-da-revisao-de-codigo)
  it("test_apelido_bloqueado_mostra_escolha_outro", () => {
    tela.mostrar({ ...ESTADO_INICIAL, erro: { codigo: "nome_bloqueado", detalhe: "x" } });
    expect(texto("[data-texto=erro]")).toBe("Esse apelido não vale, sô! Escolha outro.");
  });

  it("nome inválido deixa Começar partida desabilitado", () => {
    expect(raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]")?.disabled).toBe(true);
  });

  it("sugestão de apelido preenche o campo e libera Começar partida", () => {
    clicar("[data-acao=sugestao-de-apelido]");
    expect(raiz.querySelector<HTMLInputElement>("[data-campo=apelido]")?.value).toBe("Peão Veloz");
    expect(raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]")?.disabled).toBe(false);
  });

  it("Ver placar mostra o placar ordenado (mais pontos primeiro)", () => {
    placar = [
      { nome: "Bia", pontos: 30, terminadaEmMs: 1, modo: "mouse" },
      { nome: "Ana", pontos: 165, terminadaEmMs: 2, modo: "mouse" },
    ];
    clicar("[data-acao=ver-placar]");
    const linhas = [...raiz.querySelectorAll("[data-lista=placar] li")].map((li) => li.textContent);
    expect(linhas[0]).toContain("Ana");
    expect(linhas[0]).toContain("165");
    expect(linhas[1]).toContain("Bia");
  });

  it("aviso 'Redes divergentes do treino' só aparece quando avisado", () => {
    const aviso = raiz.querySelector<HTMLElement>("[data-texto=aviso-redes]");
    expect(aviso?.hidden).toBe(true);
    tela.avisarRedesDivergentes();
    expect(aviso?.hidden).toBe(false);
    expect(aviso?.textContent).toContain("Redes divergentes do treino");
  });
});

describe("tela da charada", () => {
  it("charada sem vazamento: mostra só 'Pensando…' enquanto o Zé gera, sem o raciocínio que cita a palavra", () => {
    tela.mostrar(
      estado({
        etapa: "charada",
        falaAoVivo: { etapa: "pensando", pensamento: "A palavra é melancia", resposta: "" },
      }),
    );
    expect(texto("[data-texto=rodada]")).toContain("1 de 3");
    expect(texto("[data-texto=ze-ao-vivo]")).toBe("Pensando…");
    expect(raiz.textContent).not.toContain("melancia");
    expect(raiz.querySelector<HTMLButtonElement>("[data-acao=desenhar]")?.disabled).toBe(true);
  });

  it("charada sem vazamento: a resposta parcial, ainda não filtrada, também não aparece", () => {
    tela.mostrar(
      estado({
        etapa: "charada",
        falaAoVivo: { etapa: "respondendo", pensamento: "", resposta: "Charada: É melancia" },
      }),
    );
    expect(texto("[data-texto=ze-ao-vivo]")).toBe("Pensando…");
    expect(raiz.textContent).not.toContain("melancia");
  });

  it("com a charada pronta, mostra o texto e libera o botão de desenhar", () => {
    tela.mostrar(estado({ etapa: "charada", charada: { texto: "Dá leite. Quem é?", origem: "ze" } }));
    expect(texto("[data-texto=charada]")).toBe("Dá leite. Quem é?");
    clicar("[data-acao=desenhar]");
    expect(comandos.chamadas).toEqual(["desenhar"]);
  });
});

describe("tela do desenho", () => {
  it("mostra cronômetro arredondado para cima, charada e os 3 primeiros palpites", () => {
    const ensemble = probabilidadesCom(0, 0.85);
    tela.mostrar(
      estado({
        etapa: "desenhando",
        charada: { texto: "Dá leite. Quem é?", origem: "ze" },
        segundosRestantes: 13.2,
        palpite: { cnn: ensemble, lstm: ensemble, ensemble },
      }),
    );
    expect(texto("[data-texto=cronometro]")).toBe("14");
    expect(texto("[data-texto=charada-no-desenho]")).toBe("Dá leite. Quem é?");
    const palpites = [...raiz.querySelectorAll("[data-lista=palpites] li")].map((li) => li.textContent);
    expect(palpites).toHaveLength(3);
    expect(palpites[0]).toContain("vaca");
    expect(palpites[0]).toContain("85%");
  });

  it("botões Limpar e Pronto chamam a partida", () => {
    tela.mostrar(estado({ etapa: "desenhando" }));
    clicar("[data-acao=limpar]");
    clicar("[data-acao=pronto]");
    expect(comandos.chamadas).toEqual(["limpar", "pronto"]);
  });

  it("o traço no canvas vira desenho para a partida", () => {
    tela.mostrar(estado({ etapa: "desenhando" }));
    const canvas = raiz.querySelector("canvas.quadro");
    for (const [tipo, x] of [
      ["pointerdown", 10],
      ["pointerup", 50],
    ] as const) {
      canvas?.dispatchEvent(new PointerEvent(tipo, { clientX: x, clientY: x, pointerId: 1 }));
    }
    expect(comandos.chamadas).toEqual(["traco:false", "traco:true"]);
    expect(comandos.desenhos.at(-1)?.tracos).toEqual([
      [
        [10, 10],
        [50, 50],
      ],
    ]);
  });
});

describe("tela do veredito", () => {
  it("julgando mostra o Zé narrando ao vivo", () => {
    tela.mostrar(
      estado({
        etapa: "julgando",
        falaAoVivo: { etapa: "respondendo", pensamento: "", resposta: "VEREDITO: AC" },
      }),
    );
    expect(texto("[data-texto=ze-julgando]")).toContain("VEREDITO: AC");
  });

  it("resultado mostra veredito, pontos, desafio e narração", () => {
    tela.mostrar(estado({ etapa: "resultado", resultados: [RESULTADO_ACERTOU] }));
    expect(texto("[data-texto=veredito]")).toContain("Acertou");
    expect(texto("[data-texto=pontos]")).toContain("+135");
    expect(texto("[data-texto=desafio]")).toContain("vaca");
    expect(texto("[data-texto=narracao]")).toBe("Ô trem bão! Era vaca!");
    clicar("[data-acao=proxima]");
    expect(comandos.chamadas).toEqual(["proxima"]);
  });
});

describe("placar no fim da partida", () => {
  it("mostra o total e a posição no placar", () => {
    placar = [
      { nome: "Bia", pontos: 200, terminadaEmMs: 1, modo: "mouse" },
      { nome: "Ana", pontos: 165, terminadaEmMs: 2, modo: "mouse" },
      { nome: "Caio", pontos: 30, terminadaEmMs: 3, modo: "mouse" },
    ];
    tela.mostrar(estado({ etapa: "fim", nome: "Ana", total: 165 }));
    expect(texto("[data-texto=total]")).toContain("165");
    expect(texto("[data-texto=posicao]")).toContain("2º");
    clicar("[data-acao=nova-partida]");
    expect(comandos.chamadas).toEqual(["nova"]);
  });
});

describe("vitrine (spec vitrine-da-abertura)", () => {
  it("test_jogo_recem_aberto_vitrine_no_capitulo_de_abertura_sem_campo_de_apelido", () => {
    tela.mostrar(ESTADO_INICIAL);
    expect(visivel()).toEqual(["abertura"]);
    const vitrine = raiz.querySelector<HTMLElement>("[data-tela=abertura]");
    expect(vitrine?.querySelector("[data-campo=apelido]")).toBeNull();
  });

  it("test_pular_a_historia_jogar_agora_abre_o_apelido_com_foco_no_campo", () => {
    tela.mostrar(ESTADO_INICIAL);
    clicar("[data-acao=jogar-agora]");
    expect(visivel()).toEqual(["inicio"]);
    expect(document.activeElement?.getAttribute("data-campo")).toBe("apelido");
  });

  it("test_jogar_pelo_convite_abre_o_apelido", async () => {
    tela.mostrar(ESTADO_INICIAL);
    await new Promise((resolver) => setTimeout(resolver, 0)); // cenas montadas (palpites são assíncronos)
    clicar("[data-acao=jogar-convite]");
    expect(visivel()).toEqual(["inicio"]);
  });

  it("test_voltar_ao_convite_vitrine_de_novo_sem_transformacao_nem_recorte", () => {
    tela.mostrar(ESTADO_INICIAL);
    clicar("[data-acao=jogar-agora]");
    clicar("[data-acao=voltar-a-historia]");
    expect(visivel()).toEqual(["abertura"]);
    const vitrine = raiz.querySelector<HTMLElement>("[data-tela=abertura]");
    expect([vitrine?.style.transform, vitrine?.style.clipPath]).toEqual(["", ""]);
  });

  it("test_inicio_depois_da_partida_volta_a_vitrine", () => {
    tela.mostrar(estado({ etapa: "fim", resultados: [RESULTADO_ACERTOU] }));
    clicar("[data-acao=voltar-do-placar]");
    expect(comandos.chamadas).toContain("nova");
    tela.mostrar(ESTADO_INICIAL);
    expect(visivel()).toEqual(["abertura"]);
  });
});

describe("Requisito: Palavra a desenhar (spec interface-do-jogo)", () => {
  it("test_charada_nao_entrega_a_palavra", () => {
    tela.mostrar(
      estado({
        etapa: "charada",
        categorias: [5, 1, 2],
        charada: { texto: "Dá leite. Quem é?", origem: "ze" },
      }),
    );
    const telaDaCharada = raiz.querySelector("[data-tela=charada]")?.textContent ?? "";
    expect(telaDaCharada).not.toContain(CATEGORIAS[5] ?? "?");
    expect(telaDaCharada).not.toContain("Desenhe:");
  });
});

describe("Requisito: Campos com nome acessível (spec interface-do-jogo)", () => {
  /** Nome acessível como o navegador calcula para estes casos: aria-labelledby, depois aria-label. */
  const nomeAcessivel = (campo: Element | null): string => {
    const ids = campo?.getAttribute("aria-labelledby");
    if (ids)
      return ids
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent.trim() ?? "")
        .join(" ");
    return campo?.getAttribute("aria-label") ?? "";
  };

  it("test_campo_do_apelido_tem_o_nome_do_titulo", () => {
    tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    expect(nomeAcessivel(raiz.querySelector("[data-campo=apelido]"))).toBe("Qual é o seu apelido?");
  });

  it("test_campos_da_conversa_e_do_placar_tem_nome", () => {
    tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    expect(nomeAcessivel(raiz.querySelector("[data-campo=pergunta]"))).not.toBe("");
    expect(nomeAcessivel(raiz.querySelector("[data-campo=busca]"))).not.toBe("");
  });
});

describe("Requisito: Começar partida explica o que falta (spec interface-do-jogo)", () => {
  const dica = (): HTMLElement | null => raiz.querySelector<HTMLElement>("[data-texto=falta-apelido]");
  const campoDoApelido = (): HTMLInputElement | null =>
    raiz.querySelector<HTMLInputElement>("[data-campo=apelido]");

  it("test_apelido_vazio_mostra_a_frase_ligada_ao_botao", () => {
    tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    expect(dica()?.textContent).toBe("Escolha um apelido para começar");
    expect(dica()?.hidden).toBe(false);
    const comecar = raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]");
    expect(comecar?.getAttribute("aria-describedby")).toBe(dica()?.id);
  });

  it("test_apelido_preenchido_a_frase_some", () => {
    tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    const campo = campoDoApelido();
    if (campo !== null) campo.value = "Zé";
    campo?.dispatchEvent(new Event("input"));
    expect(dica()?.hidden).toBe(true);
  });
});
