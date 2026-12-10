import { describe, expect, it } from "vitest";
import { apelidoAceito } from "../../../src/application/apelido";
import {
  QUALIFICATIVOS_DA_ROCA,
  SUBSTANTIVOS_DA_ROCA,
  apelidoDaLista,
  sortearApelidos,
  todosOsApelidos,
} from "../../../src/domain/rodada/apelidos-da-lista";
import { limparNome } from "../../../src/domain/rodada/pontuacao";
import { textoBloqueado } from "../../../src/domain/ze/bloqueio";

// Spec pontuacao-e-placar, "Apelido escolhido da lista" e "Placar só com apelidos da lista" (13º ciclo, D22).

describe("Requisito: Apelido escolhido da lista (todas as combinações valem)", () => {
  it("test_toda_combinacao_tem_de_1_a_16_caracteres_depois_da_limpeza", () => {
    for (const nome of todosOsApelidos()) {
      const limpo = limparNome(nome);
      expect(limpo.ok, nome).toBe(true);
      if (limpo.ok) {
        expect(limpo.valor.length, nome).toBeGreaterThanOrEqual(1);
        expect(limpo.valor.length, nome).toBeLessThanOrEqual(16);
      }
    }
  });

  it("test_toda_combinacao_e_aceita_pela_regra_do_apelido", () => {
    for (const nome of todosOsApelidos()) {
      expect(apelidoAceito(nome).ok, nome).toBe(true);
    }
  });

  it("test_nenhuma_combinacao_e_bloqueada_pela_lista", () => {
    for (const nome of todosOsApelidos()) {
      expect(textoBloqueado(nome), nome).toBe(false);
    }
  });

  it("test_as_listas_tem_bichos_e_qualificativos_de_sobra_e_nomes_distintos", () => {
    expect(SUBSTANTIVOS_DA_ROCA.length).toBeGreaterThanOrEqual(15);
    expect(QUALIFICATIVOS_DA_ROCA.length).toBeGreaterThanOrEqual(8);
    expect(new Set(todosOsApelidos()).size).toBe(todosOsApelidos().length);
  });
});

describe("Requisito: Apelido concorda em gênero com o bicho ou a coisa", () => {
  it("test_feminino_usa_a_forma_feminina_do_qualificativo", () => {
    expect(todosOsApelidos()).toContain("Seriema Ligeira");
    expect(todosOsApelidos()).toContain("Tatu Ligeiro");
    expect(todosOsApelidos()).not.toContain("Seriema Ligeiro");
    expect(todosOsApelidos()).not.toContain("Tatu Ligeira");
  });
});

describe("Requisito: Só nome de combinação da lista é apelido da lista (Placar só com apelidos da lista)", () => {
  it("test_combinacao_da_lista_e_reconhecida", () => {
    expect(apelidoDaLista("Tatu Ligeiro")).toBe(true);
  });

  it.each(["Ana", "Merda Voadora", "Tatu", "tatu ligeiro", "Peão Veloz", "Tatu  Ligeiro"])(
    "test_texto_livre_nao_e_apelido_da_lista %s",
    (nome) => {
      expect(apelidoDaLista(nome)).toBe(false);
    },
  );
});

describe("Requisito: Opções sorteadas da lista (sorteio injetado, sem Math.random no domínio)", () => {
  it("test_sorteia_opcoes_distintas_da_lista", () => {
    const opcoes = sortearApelidos(4, () => 0.5);
    expect(opcoes).toHaveLength(4);
    expect(new Set(opcoes).size).toBe(4);
    for (const opcao of opcoes) expect(apelidoDaLista(opcao)).toBe(true);
  });

  it("test_sorteio_com_mesmo_valor_e_deterministico", () => {
    expect(sortearApelidos(4, () => 0)).toEqual(sortearApelidos(4, () => 0));
  });

  it("test_sorteio_nunca_passa_do_fim_da_lista", () => {
    const opcoes = sortearApelidos(4, () => 0.999999);
    expect(opcoes).toHaveLength(4);
    expect(opcoes.every((opcao) => todosOsApelidos().includes(opcao))).toBe(true);
  });
});
