import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Pedido do usuário (02/12): Jogar e Ver tutorial do mesmo tamanho, em maiúsculas e com a mesma animação de
// hover dos botões Voz do Zé e Bastidores; LIGADA/DESLIGADA em verde e vermelho.
const ABERTURA = readFileSync(
  new URL("../../src/presentation/vitrine/abertura.css", import.meta.url),
  "utf8",
);
const ESTILO = readFileSync(new URL("../../src/estilo.css", import.meta.url), "utf8");

/** Corpo da primeira regra cujo seletor é exatamente `seletor`, ou "". */
function corpo(css: string, seletor: string): string {
  const inicio = css.indexOf(`${seletor} {`);
  if (inicio < 0) return "";
  const abertura = css.indexOf("{", inicio);
  return css.slice(abertura + 1, css.indexOf("}", abertura));
}

describe("Botões da abertura", () => {
  it("test_ver_tutorial_do_mesmo_tamanho_do_jogar_sem_regra_propria_de_fonte", () => {
    expect(corpo(ABERTURA, ".acoes-da-abertura .ver-tutorial")).toBe("");
  });

  it("test_botoes_da_abertura_em_maiusculas_e_com_a_mesma_largura", () => {
    expect(corpo(ABERTURA, ".ver-tutorial")).not.toContain("text-transform: none");
    expect(corpo(ABERTURA, ".acoes-da-abertura")).toContain("grid-auto-columns: 1fr");
    expect(corpo(ABERTURA, ".acoes-da-abertura")).toContain("align-items: stretch");
    expect(corpo(ABERTURA, ".ver-tutorial")).toContain("white-space: nowrap");
  });

  it("test_botoes_da_abertura_com_hover_de_levantar_e_inclinar_depois_da_entrada", () => {
    const base = corpo(ABERTURA, ".acoes-da-abertura button.entrou");
    expect(base).toContain("transform 0.12s");
    const hover = corpo(ABERTURA, ".acoes-da-abertura button.entrou:hover:not(:disabled)");
    expect(hover).toContain("transform: translate(-2px, -2px) rotate(-1deg)");
    expect(hover).toContain("box-shadow: 9px 9px 0");
  });

  it("test_botoes_da_abertura_menores_para_caber_na_mancha_marrom", () => {
    const tamanho = corpo(ABERTURA, ".ver-tutorial");
    expect(tamanho).toContain("font-size: clamp(26px, 2.3vw, 42px)");
    // Pedido de 02/12: um pouco mais altos, para cima e para baixo (padding vertical de 10 px).
    expect(tamanho).toContain("padding: 10px 28px");
  });
});

describe("Estado da voz em verde e vermelho", () => {
  it("test_ligada_em_verde_e_desligada_em_vermelho", () => {
    expect(corpo(ESTILO, ".estado-da-voz.ligada")).toContain("color: var(--verde)");
    expect(corpo(ESTILO, ".estado-da-voz.desligada")).toContain("color: var(--vermelho)");
  });
});

const VITRINE = readFileSync(new URL("../../src/presentation/vitrine/vitrine.css", import.meta.url), "utf8");

/** Corpo da última regra `seletor {`: as classes dos botões também aparecem numa regra conjunta anterior. */
function regraPropria(css: string, seletor: string): string {
  const inicio = css.lastIndexOf(`${seletor} {`);
  if (inicio < 0) return "";
  const abertura = css.indexOf("{", inicio);
  return css.slice(abertura + 1, css.indexOf("}", abertura));
}

describe("Botões da história: Jogar agora, Voltar e Próximo (pedido de 02/12)", () => {
  it.each([".pular-vitrine", ".navegar-vitrine"])("test_%s_maior_e_em_maiusculas", (seletor) => {
    const regra = regraPropria(VITRINE, seletor);
    expect(regra).toContain("font-size: 32px");
    expect(regra).toContain("padding: 8px 26px");
    expect(regra).not.toContain("text-transform: none");
  });

  it("test_jogar_agora_continua_escondido_na_abertura_mesmo_com_icone", () => {
    // `button:has(> .icone)` dá display inline-flex e venceria o atributo hidden.
    expect(regraPropria(VITRINE, ".pular-vitrine[hidden]")).toContain("display: none");
  });
});
