// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import type { DuracaoDaRodada } from "../../src/domain/rodada/duracao";
import { ModoDeDesenhoAtual } from "../../src/presentation/mao/seletor-de-modo";
import { TelaInicio } from "../../src/presentation/telas/tela-inicio";
import { ComandosEspioes } from "./comandos-espioes";

// Spec `duracao-da-rodada` (change duracao-modo-e-rankings, D8): a duração é escolhida na tela do apelido.
const semConversa = { abrir: () => undefined, perguntar: () => Promise.resolve(), voltar: () => undefined };

let comandos: ComandosEspioes;
let gravadas: DuracaoDaRodada[];
let tela: TelaInicio;

function montar(inicial?: DuracaoDaRodada): void {
  comandos = new ComandosEspioes();
  gravadas = [];
  const duracao = {
    ...(inicial === undefined ? {} : { inicial }),
    aoEscolher: (escolhida: DuracaoDaRodada) => gravadas.push(escolhida),
  };
  tela = new TelaInicio(
    comandos,
    semConversa,
    () => undefined,
    {},
    new ModoDeDesenhoAtual("mouse"),
    undefined,
    duracao,
  );
  document.body.replaceChildren(tela.raiz);
  tela.raiz.querySelector<HTMLButtonElement>("[data-acao=apelido-da-lista]")?.click();
}

/** A duração livre continua sendo campo de número; só o apelido virou botão. */
function digitar(seletor: string, texto: string): void {
  const campo = tela.raiz.querySelector<HTMLInputElement>(seletor);
  if (campo === null) throw new Error(`sem ${seletor}`);
  campo.value = texto;
  campo.dispatchEvent(new Event("input"));
}

function atalhosMarcados(): string[] {
  return [...tela.raiz.querySelectorAll<HTMLElement>("[data-duracao][aria-pressed=true]")].map(
    (atalho) => atalho.dataset["duracao"] ?? "",
  );
}

function comecar(): HTMLButtonElement | null {
  return tela.raiz.querySelector<HTMLButtonElement>("[data-acao=jogar]");
}

beforeEach(() => {
  montar();
});

describe("Requisito: Escolha da duração na tela do apelido", () => {
  it("test_atalhos_10_20_30_60_e_ilimitado", () => {
    const atalhos = [...tela.raiz.querySelectorAll<HTMLElement>("[data-duracao]")].map((a) => a.textContent);
    expect(atalhos).toEqual(["10 s", "20 s", "30 s", "60 s", "Ilimitado"]);
  });

  it("test_padrao_de_20_s_marcado_e_no_campo", () => {
    expect(atalhosMarcados()).toEqual(["20"]);
    expect(tela.raiz.querySelector<HTMLInputElement>("[data-campo=duracao]")?.value).toBe("20");
  });

  it("test_atalho_escolhido_vai_para_a_partida_e_fica_gravado", () => {
    tela.raiz.querySelector<HTMLButtonElement>("[data-duracao='60']")?.click();
    comecar()?.click();
    expect(comandos.escolhas[0]?.duracao).toEqual({ tipo: "limitada", segundos: 60 });
    expect(gravadas.at(-1)).toEqual({ tipo: "limitada", segundos: 60 });
  });

  it("test_campo_tem_nome_acessivel", () => {
    const campo = tela.raiz.querySelector<HTMLInputElement>("[data-campo=duracao]");
    const titulo = document.getElementById(campo?.getAttribute("aria-labelledby") ?? "");
    expect(titulo?.textContent).toContain("Duração");
  });
});

describe("Requisito: Duração livre entre 5 e 300 segundos", () => {
  it("test_valor_livre_45_desmarca_os_atalhos_e_vale_na_partida", () => {
    digitar("[data-campo=duracao]", "45");
    expect(atalhosMarcados()).toEqual([]);
    comecar()?.click();
    expect(comandos.escolhas[0]?.duracao).toEqual({ tipo: "limitada", segundos: 45 });
  });

  it("test_valor_3_desabilita_comecar_e_avisa", () => {
    digitar("[data-campo=duracao]", "3");
    expect(comecar()?.disabled).toBe(true);
    expect(tela.raiz.querySelector("[data-texto=erro-duracao]")?.textContent).toBe(
      "Escolha de 5 a 300 segundos",
    );
    digitar("[data-campo=duracao]", "30");
    expect(comecar()?.disabled).toBe(false);
    expect(atalhosMarcados()).toEqual(["30"]);
  });
});

describe("Requisito: Duração ilimitada e lembrada", () => {
  it("test_ilimitado_vai_para_a_partida", () => {
    tela.raiz.querySelector<HTMLButtonElement>("[data-duracao=ilimitada]")?.click();
    expect(atalhosMarcados()).toEqual(["ilimitada"]);
    comecar()?.click();
    expect(comandos.escolhas[0]?.duracao).toEqual({ tipo: "ilimitada" });
  });

  it("test_duracao_lembrada_volta_marcada", () => {
    montar({ tipo: "ilimitada" });
    expect(atalhosMarcados()).toEqual(["ilimitada"]);
    montar({ tipo: "limitada", segundos: 45 });
    expect(atalhosMarcados()).toEqual([]);
    expect(tela.raiz.querySelector<HTMLInputElement>("[data-campo=duracao]")?.value).toBe("45");
  });
});
