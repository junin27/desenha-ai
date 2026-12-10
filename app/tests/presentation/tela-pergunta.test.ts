// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { CATEGORIAS } from "../application/montagem";
import type { EstadoDaConversa } from "../../src/application/conversa-com-o-ze";
import { PERGUNTAS_PRONTAS } from "../../src/domain/ze/perguntas-prontas";
import { ESTADO_INICIAL } from "../../src/application/estado-da-partida";
import { InterfaceDoJogo, type ComandosDaConversa } from "../../src/presentation/interface-do-jogo";
import { ComandosEspioes } from "./comandos-espioes";

// Spec `pergunte-ao-ze` (parte visível).
class ConversaEspia implements ComandosDaConversa {
  readonly chamadas: string[] = [];
  abrir(): void {
    this.chamadas.push("abrir");
  }
  perguntar(pergunta: string): Promise<void> {
    this.chamadas.push(`perguntar:${pergunta}`);
    return Promise.resolve();
  }
  voltar(): void {
    this.chamadas.push("voltar");
  }
}

const FECHADA: EstadoDaConversa = {
  aberta: false,
  respondendo: false,
  falaAoVivo: undefined,
  resposta: undefined,
  erro: undefined,
};
const ABERTA: EstadoDaConversa = { ...FECHADA, aberta: true };

let raiz: HTMLElement;
let conversa: ConversaEspia;
let tela: InterfaceDoJogo;

function visivel(): string[] {
  return [...raiz.querySelectorAll<HTMLElement>("[data-tela]")]
    .filter((secao) => !secao.hidden)
    .map((secao) => secao.dataset["tela"] ?? "");
}

function elemento(seletor: string): HTMLElement | null {
  return raiz.querySelector(seletor);
}

beforeEach(() => {
  document.body.innerHTML = "<main></main>";
  raiz = document.querySelector("main") ?? document.body;
  conversa = new ConversaEspia();
  tela = new InterfaceDoJogo(
    raiz,
    new ComandosEspioes(),
    { nomesDasCategorias: CATEGORIAS, lerPlacar: () => [] },
    conversa,
  );
  tela.mostrar(ESTADO_INICIAL);
});

describe("Pergunte ao Zé na tela", () => {
  it("ao chegar no apelido a conversa é aberta, sem sair da tela (spec tela-de-abertura)", () => {
    raiz.querySelector<HTMLButtonElement>("[data-acao=jogar-agora]")?.click();
    expect(conversa.chamadas).toEqual(["abrir"]);
    tela.mostrarConversa(ABERTA);
    expect(visivel()).toEqual(["inicio"]);
    expect(raiz.querySelector("[data-parte=pergunte-ao-ze]")).not.toBeNull();
  });

  it("pergunta pronta envia a pergunta e a tela de apelido continua visível", () => {
    raiz.querySelector<HTMLButtonElement>("[data-acao=jogar-agora]")?.click();
    tela.mostrarConversa(ABERTA);
    raiz.querySelector<HTMLButtonElement>("[data-acao=pergunta-pronta]")?.click();
    expect(conversa.chamadas).toEqual(["abrir", `perguntar:${PERGUNTAS_PRONTAS[0]}`]);
    expect(visivel()).toEqual(["inicio"]);
  });

  // Spec pergunte-ao-ze, "Perguntas prontas para o Zé" (13º ciclo do Mantis, D22)
  it("test_painel_so_tem_botoes_de_perguntas_prontas_sem_campo_de_texto", () => {
    tela.mostrarConversa(ABERTA);
    expect(raiz.querySelector("[data-parte=pergunte-ao-ze] textarea")).toBeNull();
    expect(raiz.querySelector("[data-parte=pergunte-ao-ze] input")).toBeNull();
    const botoes = raiz.querySelectorAll("[data-parte=pergunte-ao-ze] [data-acao=pergunta-pronta]");
    expect(botoes).toHaveLength(PERGUNTAS_PRONTAS.length);
  });

  it("test_tocar_em_cada_pergunta_pronta_manda_aquela_pergunta", () => {
    tela.mostrarConversa(ABERTA);
    const botoes = [...raiz.querySelectorAll<HTMLButtonElement>("[data-acao=pergunta-pronta]")];
    for (const botao of botoes) botao.click();
    expect(conversa.chamadas).toEqual(PERGUNTAS_PRONTAS.map((pergunta) => `perguntar:${pergunta}`));
  });

  it("enquanto o Zé responde, as perguntas ficam desativadas e o raciocínio aparece ao vivo", () => {
    tela.mostrarConversa({
      ...ABERTA,
      respondendo: true,
      falaAoVivo: { etapa: "pensando", pensamento: "Hum, CNN", resposta: "" },
    });
    const primeira = raiz.querySelector<HTMLButtonElement>("[data-acao=pergunta-pronta]");
    expect(primeira?.disabled).toBe(true);
    expect(elemento("[data-texto=ze-pergunta-ao-vivo]")?.textContent).toContain("Hum, CNN");
  });

  it("mostra a resposta e o erro de pergunta inválida", () => {
    tela.mostrarConversa({
      ...ABERTA,
      resposta: { texto: "A CNN olha a imagem.", origem: "ze", modelo: "destilado" },
    });
    expect(elemento("[data-texto=resposta]")?.textContent).toBe("A CNN olha a imagem.");
    tela.mostrarConversa({ ...ABERTA, erro: { codigo: "pergunta_invalida", detalhe: "x" } });
    expect(elemento("[data-texto=erro-pergunta]")?.textContent).toContain("200");
  });
});

// Achado 0bba419b (13º ciclo): a conversa fecha ao sair da tela inicial e o balão volta à saudação.
// Com as perguntas prontas (D22) o visitante escolhe, não digita: a saudação convida a escolher.
const SAUDACAO = "Ô de casa! Escolhe uma pergunta sobre como eu e as redes funcionamos.";
const semEsperaDoZe = (): Promise<void> => Promise.resolve();

describe("sair da tela inicial fecha a conversa (achado 0bba419b, 13º ciclo)", () => {
  it("test_sair_da_tela_inicial_fecha_a_conversa_com_voltar", () => {
    raiz.querySelector<HTMLButtonElement>("[data-acao=jogar-agora]")?.click();
    tela.mostrarConversa(ABERTA);
    conversa.chamadas.length = 0;
    tela.mostrar({ ...ESTADO_INICIAL, etapa: "charada", nome: "Ana", categorias: [0, 1, 2] });
    expect(conversa.chamadas).toEqual(["voltar"]);
  });

  it("test_balao_do_ze_volta_a_saudacao_ao_fechar_a_conversa", async () => {
    const conversaEspia = new ConversaEspia();
    const telaComFala = new InterfaceDoJogo(
      raiz,
      new ComandosEspioes(),
      { nomesDasCategorias: CATEGORIAS, lerPlacar: () => [] },
      conversaEspia,
      { esperar: semEsperaDoZe },
    );
    telaComFala.mostrar(ESTADO_INICIAL);
    telaComFala.mostrarConversa({ ...ABERTA, resposta: { texto: "A CNN olha a imagem.", origem: "ze" } });
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(raiz.querySelector("[data-parte=pergunte-ao-ze] [data-texto='fala-do-ze']")?.textContent).toBe(
      "A CNN olha a imagem.",
    );
    telaComFala.mostrarConversa(FECHADA);
    expect(raiz.querySelector("[data-parte=pergunte-ao-ze] [data-texto='fala-do-ze']")?.textContent).toBe(
      SAUDACAO,
    );
  });
});
