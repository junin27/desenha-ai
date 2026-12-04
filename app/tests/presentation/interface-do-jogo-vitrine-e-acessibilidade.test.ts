// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { CATEGORIAS } from "../application/montagem";
import { ESTADO_INICIAL } from "../../src/application/estado-da-partida";
import { RESULTADO_ACERTOU, InterfaceEspiada, estado } from "./interface-espiada";

// Spec `interface-do-jogo` (palavra escondida, nomes acessíveis, Começar partida) e spec `vitrine-da-abertura`.
let espiada: InterfaceEspiada;

beforeEach(() => {
  espiada = new InterfaceEspiada();
});

describe("vitrine (spec vitrine-da-abertura)", () => {
  it("test_jogo_recem_aberto_vitrine_no_capitulo_de_abertura_sem_campo_de_apelido", () => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    expect(espiada.visivel()).toEqual(["abertura"]);
    const vitrine = espiada.raiz.querySelector<HTMLElement>("[data-tela=abertura]");
    expect(vitrine?.querySelector("[data-campo=apelido]")).toBeNull();
  });

  it("test_pular_a_historia_jogar_agora_abre_o_apelido_com_foco_no_campo", () => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    espiada.clicar("[data-acao=jogar-agora]");
    expect(espiada.visivel()).toEqual(["inicio"]);
    expect(document.activeElement?.getAttribute("data-campo")).toBe("apelido");
  });

  it("test_jogar_pelo_convite_abre_o_apelido", async () => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    await new Promise((resolver) => setTimeout(resolver, 0)); // cenas montadas (palpites são assíncronos)
    espiada.clicar("[data-acao=jogar-convite]");
    expect(espiada.visivel()).toEqual(["inicio"]);
  });

  it("test_voltar_ao_convite_vitrine_de_novo_sem_transformacao_nem_recorte", () => {
    espiada.tela.mostrar(ESTADO_INICIAL);
    espiada.clicar("[data-acao=jogar-agora]");
    espiada.clicar("[data-acao=voltar-a-historia]");
    expect(espiada.visivel()).toEqual(["abertura"]);
    const vitrine = espiada.raiz.querySelector<HTMLElement>("[data-tela=abertura]");
    expect([vitrine?.style.transform, vitrine?.style.clipPath]).toEqual(["", ""]);
  });

  it("test_inicio_depois_da_partida_volta_a_vitrine", () => {
    espiada.tela.mostrar(estado({ etapa: "fim", resultados: [RESULTADO_ACERTOU] }));
    espiada.clicar("[data-acao=voltar-do-placar]");
    expect(espiada.comandos.chamadas).toContain("nova");
    espiada.tela.mostrar(ESTADO_INICIAL);
    expect(espiada.visivel()).toEqual(["abertura"]);
  });
});

describe("Requisito: Palavra a desenhar (spec interface-do-jogo)", () => {
  it("test_charada_nao_entrega_a_palavra", () => {
    espiada.tela.mostrar(
      estado({
        etapa: "charada",
        categorias: [5, 1, 2],
        charada: { texto: "Dá leite. Quem é?", origem: "ze" },
      }),
    );
    const telaDaCharada = espiada.raiz.querySelector("[data-tela=charada]")?.textContent ?? "";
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
    espiada.tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    expect(nomeAcessivel(espiada.raiz.querySelector("[data-campo=apelido]"))).toBe("Qual é o seu apelido?");
  });

  it("test_campos_da_conversa_e_do_placar_tem_nome", () => {
    espiada.tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    expect(nomeAcessivel(espiada.raiz.querySelector("[data-campo=pergunta]"))).not.toBe("");
    expect(nomeAcessivel(espiada.raiz.querySelector("[data-campo=busca]"))).not.toBe("");
  });
});

describe("Requisito: Começar partida explica o que falta (spec interface-do-jogo)", () => {
  const dica = (): HTMLElement | null =>
    espiada.raiz.querySelector<HTMLElement>("[data-texto=falta-apelido]");
  const campoDoApelido = (): HTMLInputElement | null =>
    espiada.raiz.querySelector<HTMLInputElement>("[data-campo=apelido]");

  it("test_apelido_vazio_mostra_a_frase_ligada_ao_botao", () => {
    espiada.tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    expect(dica()?.textContent).toBe("Escolha um apelido para começar");
    expect(dica()?.hidden).toBe(false);
    const comecar = espiada.raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]");
    expect(comecar?.getAttribute("aria-describedby")).toBe(dica()?.id);
  });

  it("test_apelido_preenchido_a_frase_some", () => {
    espiada.tela.mostrar(estado({ etapa: "inicio", nome: "" }));
    const campo = campoDoApelido();
    if (campo !== null) campo.value = "Zé";
    campo?.dispatchEvent(new Event("input"));
    expect(dica()?.hidden).toBe(true);
  });
});
