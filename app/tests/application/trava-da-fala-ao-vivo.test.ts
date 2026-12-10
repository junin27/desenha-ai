import { describe, expect, it, vi } from "vitest";
import type { LeituraParcial } from "../../src/domain/ze/conversa";

// Conta as checagens: a trava é cara (passa o texto inteiro pelo bloqueio), então o orçamento é o requisito.
vi.mock("../../src/domain/ze/bloqueio", async (original) => {
  const real = await original<typeof import("../../src/domain/ze/bloqueio")>();
  return { ...real, textoBloqueado: vi.fn(real.textoBloqueado) };
});

import { textoBloqueado } from "../../src/domain/ze/bloqueio";
import { TravaDaFalaAoVivo } from "../../src/application/trava-da-fala-ao-vivo";

// Spec `julgamento-do-desenho`, "Fala ao vivo conferida aos saltos" (13º ciclo do Mantis, bfb4153b).
const TOKENS_DA_RESPOSTA = 300;
const CHECAGENS_PERMITIDAS = 20;
const PASSO_MAXIMO_DA_CONFERENCIA = 100;

function leitura(texto: string): LeituraParcial {
  return { etapa: "respondendo", pensamento: "", resposta: texto };
}

/** Alimenta a trava token a token, como o streaming do SLM, e devolve o que apareceria em cada passo. */
function alimentar(trava: TravaDaFalaAoVivo, tokens: readonly string[]): (string | undefined)[] {
  let acumulado = "";
  return tokens.map((token) => {
    acumulado += token;
    return trava.receber(leitura(acumulado))?.resposta;
  });
}

describe("Requisito: fala ao vivo conferida aos saltos (13º ciclo do Mantis, bfb4153b)", () => {
  it("test_resposta_longa_sem_palavrao_roda_poucas_checagens_e_aparece_inteira", () => {
    vi.mocked(textoBloqueado).mockClear();
    const trava = new TravaDaFalaAoVivo();
    const tokens = Array.from({ length: TOKENS_DA_RESPOSTA }, () => "bom ");
    const visiveis = alimentar(trava, tokens);
    expect(vi.mocked(textoBloqueado).mock.calls.length).toBeLessThanOrEqual(CHECAGENS_PERMITIDAS);
    // o último trecho só entra na próxima checagem: o que está na tela é prefixo do texto e falta menos de um passo
    const completo = "bom ".repeat(TOKENS_DA_RESPOSTA);
    const mostrado = visiveis.at(-1) ?? "";
    expect(completo.startsWith(mostrado)).toBe(true);
    expect(completo.length - mostrado.length).toBeLessThan(PASSO_MAXIMO_DA_CONFERENCIA);
  });

  it("test_palavrao_no_meio_nunca_aparece_na_tela", () => {
    const trava = new TravaDaFalaAoVivo();
    const tokens = [
      ...Array.from({ length: 50 }, () => "bom "),
      "porra ",
      ...Array.from({ length: 50 }, () => "bom "),
    ];
    const visiveis = alimentar(trava, tokens);
    expect(visiveis.every((texto) => texto === undefined || !texto.includes("porra"))).toBe(true);
  });

  it("test_depois_de_bloqueada_some_ate_reiniciar", () => {
    const trava = new TravaDaFalaAoVivo();
    alimentar(trava, ["porra ", ...Array.from({ length: 30 }, () => "bom ")]);
    expect(trava.receber(leitura("bom bom bom bom bom bom bom bom bom"))).toBeUndefined();
    trava.reiniciar();
    expect(trava.receber(leitura("bom bom bom bom bom bom bom bom bom"))).toBeDefined();
  });

  it("test_so_mostra_texto_ja_conferido_e_nao_o_que_chegou_depois_da_checagem", () => {
    const trava = new TravaDaFalaAoVivo();
    expect(trava.receber(leitura("bom"))).toBeUndefined();
    const primeira = trava.receber(leitura("bom bom bom"));
    expect(primeira?.resposta).toBe("bom bom bom");
    expect(trava.receber(leitura("bom bom bom bom"))?.resposta).toBe("bom bom bom");
  });
});
