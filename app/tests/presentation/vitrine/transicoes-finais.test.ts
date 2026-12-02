import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DURACAO_DA_METADE,
  fasesDoMergulhoEVolta,
  PORTAIS,
} from "../../../src/presentation/vitrine/animacao-da-vitrine";
import { INICIO_DAS_ENTRADAS } from "../../../src/presentation/vitrine/controle-da-historia";

// Pedido do usuário (02/12): Quantização → Engenharia vira mergulho no arquivo GGUF; Engenharia → Sua vez
// mergulha no marrom e depois a câmera se afasta da janela da casa (o inverso de O jogo → O desenho).
const CSS = readFileSync(
  resolve(import.meta.dirname, "../../../src/presentation/vitrine/vitrine.css"),
  "utf8",
);
const portalPara = (id: string) => PORTAIS.find((p) => p.dentro === id);

describe("Transição Quantização → Engenharia", () => {
  it("test_mergulho_no_arquivo_sem_afastamento", () => {
    const portal = portalPara("engenharia");
    expect(portal?.fora).toBe("quantizacao");
    expect(portal?.objeto).toBe("miolo-do-arquivo");
    expect(portal?.volta).toBeUndefined();
  });

  it("test_engenharia_nasce_da_cor_do_arquivo", () => {
    expect(CSS).toMatch(/\.cena-engenharia \{\s*background: #fff6df;/);
  });
});

describe("Transição Engenharia → Sua vez: mergulha no marrom e volta pela janela", () => {
  it("test_mergulho_no_hexagono_marrom_e_volta_pela_janela_da_casa", () => {
    const portal = portalPara("convite");
    expect(portal?.fora).toBe("engenharia");
    expect(portal?.objeto).toBe("miolo-do-hex");
    expect(portal?.volta?.objeto).toBe("janela");
    expect(CSS).toMatch(/\.hex\.ze span \{\s*background: #5d442d;/);
    // A classe "ze" do hexágono pegava o `align-items: center` do personagem (ze.css) e o marrom virava uma faixa.
    expect(CSS).toMatch(/\.hex\.ze \{\s*align-items: stretch;/);
  });

  it("test_ida_ate_tudo_marrom_depois_volta_ate_a_tela_inteira", () => {
    expect(fasesDoMergulhoEVolta(0)).toMatchObject({ ida: 0, opacidadeDaVolta: 0, saiu: false });
    expect(fasesDoMergulhoEVolta(0.5)).toMatchObject({ ida: 1, volta: 1, opacidadeDaVolta: 1 });
    expect(fasesDoMergulhoEVolta(0.75).volta).toBeCloseTo(0.5);
    expect(fasesDoMergulhoEVolta(1)).toMatchObject({ volta: 0, saiu: true });
  });

  it("test_a_volta_termina_antes_dos_elementos_do_convite", () => {
    const portal = portalPara("convite");
    expect((portal?.t ?? Infinity) + 2 * DURACAO_DA_METADE).toBeLessThanOrEqual(INICIO_DAS_ENTRADAS.convite);
  });
});
