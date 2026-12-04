import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blocoDoMedia, lerCssDoApp, regra, semComentarios } from "./regras-de-css";

// Change correcoes-da-auditoria-ux-2 (spec layout-responsivo). Achados em docs/auditoria-ux/rodada-2.
const VITRINE = lerCssDoApp("presentation/vitrine/vitrine.css");

describe("Requisito: Crédito do desenho real sempre visível (R2-03)", () => {
  it("test_credito_do_desenho_real_fica_acima_da_faixa_da_navegacao", () => {
    expect(regra(VITRINE, ".tela-vitrine").get("--reserva-de-baixo")).toBeDefined();
    expect(regra(VITRINE, ".credito-vitrine").get("bottom")).toContain("var(--reserva-de-baixo)");
  });
});

describe("Requisito: Navegação fixa sem cobrir a história em tela larga (R2-04)", () => {
  const usaReservaDeBaixo = [
    [".corrente-vitrine", "top"],
    [".saida-lstm", "top"],
    [".barras-vitrine", "top"],
    [".legenda-pesos", "top"],
    [".antes-depois", "top"],
    [".cpu", "top"],
    [".selos", "top"],
  ] as const;

  it.each(usaReservaDeBaixo)("test_navegacao_fixa_%s_respeita_a_faixa_de_baixo", (seletor, propriedade) => {
    expect(regra(VITRINE, seletor).get(propriedade) ?? "").toMatch(/--reserva-de-baixo|--topo-d/);
  });

  it.each([".hexagonos", ".bits"])("test_navegacao_fixa_%s_fica_abaixo_do_jogar_agora", (seletor) => {
    expect(regra(VITRINE, seletor).get("top") ?? "").toContain("var(--reserva-de-cima)");
  });

  it("test_navegacao_fixa_ze_dos_capitulos_fica_acima_da_barra_do_estande", () => {
    expect(regra(VITRINE, ".lugar-do-ze").get("bottom") ?? "").toContain("var(--reserva-de-baixo)");
    expect(regra(VITRINE, ".ze-da-vitrine").get("bottom") ?? "").toContain("var(--reserva-de-baixo)");
  });

  it("test_navegacao_fixa_vai_para_a_esquerda_ate_1400_px_para_nao_bater_na_barra_do_estande", () => {
    const bloco = blocoDoMedia(VITRINE, "@media (min-width: 901px) and (max-width: 1400px)");
    expect(regra(bloco, ".navegacao-vitrine").get("left")).toBe("4vw");
  });
});

const ESTREITO = lerCssDoApp("presentation/layout-estreito.css");
const CAPITULOS_ESTREITOS = lerCssDoApp("presentation/layout-estreito-capitulos.css");
const FAIXA_DO_TABLET_DEITADO = "@media (min-width: 901px) and (max-width: 1280px)";

describe("Requisito: Desenho inteiro em tablet deitado (R2-02)", () => {
  it("test_desenho_inteiro_quadro_encolhe_para_a_lateral_caber_entre_901_e_1280_px", () => {
    const bloco = blocoDoMedia(ESTREITO, FAIXA_DO_TABLET_DEITADO);
    expect(regra(bloco, ".moldura-do-quadro").get("width") ?? "").toContain("100vw");
  });

  it("test_desenho_inteiro_linha_do_relogio_pode_quebrar_entre_901_e_1280_px", () => {
    const bloco = blocoDoMedia(ESTREITO, FAIXA_DO_TABLET_DEITADO);
    expect(regra(bloco, ".topo-da-lateral").get("flex-wrap")).toBe("wrap");
  });
});

const FAIXA_ESTREITA = "@media (max-width: 900px), (max-width: 1100px) and (orientation: portrait)";
const ESTREITA_E_ALTA = "@media (max-width: 900px) and (min-height: 900px)";

describe("Requisito: Tablet em pé em coluna única (R2-02, R2-09)", () => {
  it("test_tablet_em_pe_ate_1100_px_entra_na_faixa_estreita", () => {
    expect(semComentarios(ESTREITO)).toContain(`${FAIXA_ESTREITA} {`);
  });

  it("test_tablet_em_pe_alto_tem_texto_base_que_cresce_com_a_largura", () => {
    const limpo = semComentarios(ESTREITO);
    const cabecalho = limpo.slice(
      limpo.indexOf(ESTREITA_E_ALTA),
      limpo.indexOf("{", limpo.indexOf(ESTREITA_E_ALTA)),
    );
    expect(cabecalho).toContain("(max-width: 1100px) and (orientation: portrait) and (min-height: 900px)");
    const bloco = blocoDoMedia(ESTREITO, ESTREITA_E_ALTA);
    expect(regra(bloco, ":root").get("--texto-base") ?? "").toContain("vw");
  });

  it.each([
    [ESTREITO, "@media (min-width: 901px) and (max-width: 1280px)"],
    [VITRINE, "@media (min-width: 901px) and (max-width: 1400px)"],
  ])("test_tablet_em_pe_nao_recebe_regras_de_tela_larga_%#", (css, cabecalho) => {
    const limpo = semComentarios(css);
    const linha = limpo.slice(limpo.indexOf(cabecalho), limpo.indexOf("{", limpo.indexOf(cabecalho)));
    expect(linha).toContain("(orientation: landscape)");
  });
});

describe("Requisito: Formas com proporção na coluna estreita (R2-05)", () => {
  const estreita = () => blocoDoMedia(CAPITULOS_ESTREITOS, FAIXA_ESTREITA);

  it("test_formas_com_proporcao_folha_do_desenho_fica_quadrada", () => {
    const folha = regra(estreita(), ".cena-desenho .folha-vitrine");
    expect(folha.get("aspect-ratio")).toBe("1");
    expect(folha.get("height")).toBe("auto");
  });

  it("test_formas_com_proporcao_qlora_vira_grade_com_a_ao_lado_dos_pesos_e_b_em_cima", () => {
    expect(regra(estreita(), ".cena-vitrine.cena-qlora").get("display")).toBe("grid");
    expect(regra(estreita(), ".cena-qlora .pesos").get("aspect-ratio")).toBe("10 / 6");
    expect(regra(estreita(), ".cena-qlora .adaptador.a").get("grid-area")).toBe("a");
    expect(regra(estreita(), ".cena-qlora .adaptador.b").get("grid-area")).toBe("b");
  });
});

describe("Requisito: Ilustrações legíveis no celular (R2-07)", () => {
  const estreita = () => blocoDoMedia(CAPITULOS_ESTREITOS, FAIXA_ESTREITA);

  it.each([
    [".cena-destilacao .professor", "90%"],
    [".cena-destilacao .jarro", "80%"],
    [".cena-engenharia .hexagonos", "100%"],
    [".cena-quantizacao .arquivo", "100%"],
  ])("test_ilustracoes_legiveis_%s_ocupa_ao_menos_80_por_cento_da_coluna", (seletor, largura) => {
    expect(regra(estreita(), seletor).get("width")).toBe(largura);
  });

  it("test_ilustracoes_legiveis_tamanho_do_arquivo_nao_quebra_linha", () => {
    expect(regra(VITRINE, ".arquivo .tamanho").get("white-space")).toBe("nowrap");
  });

  // Antes o rótulo encolhia com a largura (vw); a remedição de 03/12 viu 16 px, abaixo do mínimo do projeto.
  // Agora ele quebra linha dentro do pote: ver test_rotulo_do_pote_tem_24_px_e_quebra_linha_em_vez_de_encolher.
  it("test_ilustracoes_legiveis_rotulo_do_pote_cabe_no_pote", () => {
    expect(regra(VITRINE, ".jarro span").get("width")).toBe("92%");
  });
});

const CELULAR_BAIXO = "@media (max-width: 900px) and (max-height: 700px)";

describe("Requisito: Botões numa linha em celulares baixos (R2-08)", () => {
  it.each(['[data-acao="jogar"]', '[data-acao="proxima"]'])(
    "test_botoes_numa_linha_%s_nao_quebra",
    (seletor) => {
      expect(regra(blocoDoMedia(ESTREITO, FAIXA_ESTREITA), seletor).get("white-space")).toBe("nowrap");
    },
  );

  it("test_botoes_numa_linha_ze_do_convite_encolhe_para_jogar_ficar_acima_do_voltar", () => {
    expect(
      regra(blocoDoMedia(ESTREITO, CELULAR_BAIXO), ".cena-convite .ze-do-convite").get("height"),
    ).toBeDefined();
  });
});

describe("Requisito: Botões numa linha em celulares baixos (R2-08), veredito", () => {
  it("test_botoes_numa_linha_cartoes_das_redes_empilham_em_celular_estreito", () => {
    const bloco = blocoDoMedia(ESTREITO, "@media (max-width: 420px)");
    expect(regra(bloco, ".redes").get("grid-template-columns")).toBe("minmax(0, 1fr)");
  });
});

const DEITADO = lerCssDoApp("presentation/layout-deitado.css");
const FAIXA_DEITADA = "@media (max-height: 500px) and (orientation: landscape)";
const MAIN = lerCssDoApp("main.ts");

describe("Requisito: Celular deitado utilizável (R2-01), controles e capítulos", () => {
  const deitada = () => blocoDoMedia(DEITADO, FAIXA_DEITADA);

  it("test_celular_deitado_layout_proprio_importado_depois_do_estreito", () => {
    const estreito = MAIN.indexOf('import "./presentation/layout-estreito.css"');
    expect(estreito).toBeGreaterThan(0);
    expect(MAIN.indexOf('import "./presentation/layout-deitado.css"')).toBeGreaterThan(estreito);
  });

  it("test_celular_deitado_navegacao_vai_para_o_canto_de_cima_a_esquerda", () => {
    const navegacao = regra(deitada(), ".navegacao-vitrine");
    expect(navegacao.get("top")).toBeDefined();
    expect(navegacao.get("bottom")).toBe("auto");
    expect(navegacao.get("left")).toBeDefined();
  });

  it("test_celular_deitado_jogar_agora_e_barra_do_estande_compactos", () => {
    expect(regra(deitada(), ".pular-vitrine").get("padding")).toBe("2px 10px");
    expect(regra(deitada(), ".barra-do-estande").get("left")).toBe("auto");
  });

  it("test_celular_deitado_capitulos_reservam_60_px_em_cima_e_embaixo", () => {
    expect(regra(deitada(), ".cena-vitrine:not(.cena-abertura)").get("padding")).toBe("60px 16px");
  });
});

describe("Requisito: Celular deitado utilizável (R2-01), abertura", () => {
  const deitada = () => blocoDoMedia(DEITADO, FAIXA_DEITADA);

  it("test_celular_deitado_abertura_titulo_e_credito_na_coluna_da_esquerda", () => {
    expect(regra(deitada(), ".cena-abertura .titulo-vitrine").get("grid-column")).toBe("1");
    expect(regra(deitada(), ".credito-da-abertura").get("grid-column")).toBe("1");
  });

  it("test_celular_deitado_abertura_botoes_e_ze_na_coluna_da_direita", () => {
    expect(regra(deitada(), ".acoes-da-abertura").get("grid-column")).toBe("2");
    expect(regra(deitada(), ".ze-na-abertura").get("grid-column")).toBe("2");
  });

  it("test_celular_deitado_abertura_sem_desenhos_decorativos", () => {
    expect(regra(deitada(), ".desenho-da-abertura").get("display")).toBe("none");
  });
});

describe("Requisito: Celular deitado utilizável (R2-01), desenho", () => {
  const deitada = () => blocoDoMedia(DEITADO, FAIXA_DEITADA);

  it("test_celular_deitado_desenho_quadro_na_primeira_coluna_do_tamanho_da_altura", () => {
    const quadro = regra(deitada(), ".tela-desenho .moldura-do-quadro");
    expect(quadro.get("grid-column")).toBe("1");
    expect(quadro.get("width") ?? "").toContain("100vh");
    expect(quadro.get("position")).toBe("sticky");
  });

  it("test_celular_deitado_desenho_ferramentas_na_segunda_coluna", () => {
    expect(regra(deitada(), ".tela-desenho .coluna-do-quadro").get("display")).toBe("contents");
    expect(regra(deitada(), ".tela-desenho").get("grid-template-columns")).toBe("auto minmax(0, 1fr)");
  });
});

describe("Requisito: Celular deitado utilizável (R2-01), charada", () => {
  it("test_celular_deitado_charada_rola_com_folga_para_a_barra", () => {
    const charada = regra(blocoDoMedia(DEITADO, FAIXA_DEITADA), ".tela-charada");
    expect(charada.get("overflow-y")).toBe("auto");
    expect(charada.get("padding-bottom")).toBe("60px");
  });
});

const ESTILO = lerCssDoApp("estilo.css");
const PAINEL = lerCssDoApp("presentation/painel-tecnico.css");

describe("Requisito: Bastidores sem rolagem e legíveis (R2-06)", () => {
  it.each([".painel", ".contadores"])("test_bastidores_legiveis_%s_tem_texto_de_24_px", (seletor) => {
    expect(regra(ESTILO, seletor).get("font-size")).toBe("24px");
  });

  it("test_bastidores_sem_rolagem_painel_largo_em_duas_colunas_a_partir_de_1280_px", () => {
    const bloco = blocoDoMedia(PAINEL, "@media (min-width: 1280px)");
    expect(regra(bloco, ".painel").get("columns")).toBe("2");
  });
});

const GRANDE = "@media (min-width: 2200px) and (min-height: 1200px)";

describe("Requisito: Texto e cartões maiores em telas grandes (R2-09)", () => {
  const grande = () => blocoDoMedia(lerCssDoApp("presentation/tela-grande.css"), GRANDE);

  it("test_monitor_de_2560_texto_base_e_grande_passam_dos_limites_de_1920", () => {
    const raiz = regra(grande(), ":root");
    expect(raiz.get("--texto-base")).toContain("48px");
    expect(raiz.get("--texto-grande")).toContain("76px");
  });

  it("test_monitor_de_2560_cartao_da_charada_cresce_ate_1400_px", () => {
    expect(regra(grande(), ".cartao-da-charada").get("width")).toBe("min(1400px, 92%)");
  });

  it("test_monitor_de_2560_quadro_do_desenho_cresce_com_a_altura", () => {
    expect(regra(grande(), ".moldura-do-quadro").get("width")).toBe("min(58vh, 840px)");
  });

  it("test_monitor_de_2560_botao_de_som_cabe_na_barra_de_ferramentas", () => {
    expect(regra(lerCssDoApp("estilo.css"), ".painel-de-desenho .som-do-desenho").get("font-size")).toBe(
      "24px",
    );
  });

  it("test_monitor_de_2560_tela_grande_importada_no_main", () => {
    expect(MAIN).toContain('import "./presentation/tela-grande.css";');
  });
});

// Remedição de 03/12: 30 textos abaixo de 24 px em 667×375 e 844×390 (os controles compactos da 3.1 ficaram com
// 18 px) e o rótulo do pote, que encolhia até 16 px em toda tela com menos de 1500 px de largura.
describe("Requisito: Celular deitado utilizável, texto de 24 px (R2-01, padrão do projeto)", () => {
  it.each([".pular-vitrine", ".navegar-vitrine"])("test_celular_deitado_%s_com_texto_de_24_px", (seletor) => {
    const bloco = blocoDoMedia(DEITADO, FAIXA_DEITADA);
    expect(Number.parseFloat(regra(bloco, seletor).get("font-size") ?? "0")).toBeGreaterThanOrEqual(24);
  });

  it("test_rotulo_do_pote_tem_24_px_e_quebra_linha_em_vez_de_encolher", () => {
    const rotulo = regra(VITRINE, ".jarro span");
    expect(rotulo.get("font-size")).toBe("24px");
    expect(rotulo.get("white-space")).toBe("normal");
  });
});

// Remedição de 03/12: no convite deitado (667x375 e 844x390) o "JOGAR!" começava meio atrás da barra do estande
// e só saía de trás dela rolando; o botão principal da história tem de aparecer inteiro sem rolar.
describe("Requisito: Celular deitado utilizável, convite (R2-01)", () => {
  it("test_celular_deitado_convite_cabe_sem_rolar_com_ze_menor", () => {
    const bloco = blocoDoMedia(DEITADO, FAIXA_DEITADA);
    expect(regra(bloco, ".cena-convite .ze-do-convite").get("height")).toBe("18vh");
    expect(regra(bloco, ".cena-vitrine.cena-convite").get("gap")).toBe("8px");
  });
});

// Remedição final de 03/12 (tarefa 5.1): em 360x640 e 375x667 o crédito "Quick, Draw! · CC BY 4.0" da abertura
// ficava sob a barra "Voz / Bastidores"; a atribuição é exigência da licença.
describe("Requisito: Crédito visível na abertura do celular baixo (R2-08, licença)", () => {
  it("test_celular_baixo_abertura_encolhe_desenhos_e_ze_para_o_credito_caber", () => {
    const bloco = blocoDoMedia(ESTREITO, CELULAR_BAIXO);
    expect(regra(bloco, ".desenho-da-abertura").get("width")).toBe("min(24vw, 92px)");
    expect(regra(bloco, ".ze-na-abertura .ze").get("height")).toBe("80px");
  });
});

// Remedição final de 03/12 (5.1): em 820x1180 e 1024x1366 o "Jogar agora" (3vh do topo) cobria o "SÔ!" do título
// do convite: os 84 px fixos de folga em cima valiam para 812 px de altura, não para tablets altos.
describe("Requisito: Tablet em pé em coluna única, folga do Jogar agora (R2-02)", () => {
  it("test_tablet_em_pe_capitulos_reservam_a_faixa_de_cima_proporcional", () => {
    const bloco = blocoDoMedia(CAPITULOS_ESTREITOS, FAIXA_ESTREITA);
    expect(regra(bloco, ".cena-vitrine:not(.cena-abertura)").get("padding")).toContain(
      "var(--reserva-de-cima)",
    );
  });
});

// Remedição final de 03/12 (5.1): em 1024x768 a fileira de 16 bits da quantização (left 50vw, 16 × 36 px) passava
// da borda direita.
describe("Requisito: Navegação fixa sem cobrir a história, bits dentro da tela (R2-04)", () => {
  it("test_bits_da_quantizacao_quebram_linha_dentro_da_metade_direita", () => {
    const bits = regra(VITRINE, ".bits");
    expect(bits.get("right")).toBe("4vw");
    expect(bits.get("flex-wrap")).toBe("wrap");
  });
});

// Remedição final de 03/12 (5.1): em 1280x600 o "Início" do placar ficava numa linha própria, no fim do cartão, sob a
// barra "Voz / Bastidores". Em tela larga e baixa, "Jogar de novo" e "Início" dividem a mesma linha.
const BAIXO = lerCssDoApp("presentation/layout-baixo.css");

describe("Requisito: Tela larga e baixa sem nada atrás da barra (R2-04)", () => {
  it("test_tela_larga_e_baixa_placar_com_os_dois_botoes_na_mesma_linha", () => {
    const bloco = blocoDoMedia(BAIXO, "@media (min-width: 901px) and (max-height: 650px)");
    expect(regra(bloco, ".tela-placar .linha").get("flex-wrap")).toBe("nowrap");
  });

  it("test_tela_larga_e_baixa_desenho_com_relogio_menor_para_o_balao_do_ze", () => {
    // Em 1280x600 a coluna da direita (relógio, palpites, Zé) é centrada na altura e o balão do Zé descia para trás
    // da barra "Voz / Bastidores". O relógio menor devolve a altura que faltava.
    const bloco = blocoDoMedia(BAIXO, "@media (min-width: 901px) and (max-height: 650px)");
    expect(regra(bloco, ".tela-desenho .relogio").get("width")).toBe("96px");
    expect(regra(bloco, ".tela-desenho .relogio").get("height")).toBe("96px");
  });

  it("test_tela_larga_e_baixa_arquivo_importado_depois_do_deitado", () => {
    const deitado = MAIN.indexOf('import "./presentation/layout-deitado.css"');
    expect(MAIN.indexOf('import "./presentation/layout-baixo.css"')).toBeGreaterThan(deitado);
  });
});

describe("Requisito: Integridade das evidências da rodada 2", () => {
  const pasta = new URL("../../../docs/auditoria-ux/rodada-2/", import.meta.url);
  const ler = (nome: string) => readFileSync(new URL(nome, pasta));

  it("test_tabela_cobre_as_20_resolucoes_e_confere_os_choques_de_antes", () => {
    const linhas = [
      ...ler("README.md")
        .toString()
        .matchAll(/^\| (\d+x\d+) \| \d+ → 0 \| (\d+) → \d+ \|/gm),
    ];
    const arquivos = readdirSync(new URL("medidas-sobreposicao/", pasta)).filter((nome) =>
      nome.endsWith(".json"),
    );
    expect(linhas).toHaveLength(20);
    expect(linhas.map((linha) => `${String(linha[1])}.json`).sort()).toEqual(arquivos.sort());
    for (const [, resolucao, total] of linhas) {
      const medida = JSON.parse(ler(`medidas-sobreposicao/${String(resolucao)}.json`).toString()) as {
        telas: Record<string, { choques: string[] }>;
      };
      expect(Object.keys(medida.telas)).toHaveLength(18);
      expect(Object.values(medida.telas).reduce((soma, tela) => soma + tela.choques.length, 0)).toBe(
        Number(total),
      );
    }
  });

  it("test_folhas_das_18_telas_e_estados_rolados_conferem_com_as_somas_publicadas", () => {
    const arquivos = readdirSync(new URL("folhas-depois/", pasta))
      .filter((nome) => nome.endsWith(".jpg"))
      .sort();
    const telas = arquivos.filter((nome) => !nome.includes("-rolada"));
    expect(telas.map((nome) => Number(nome.slice(0, 2)))).toEqual(
      Array.from({ length: 18 }, (_, i) => i + 1),
    );
    const somas = arquivos.map(
      (nome) =>
        createHash("sha256")
          .update(ler("folhas-depois/" + nome))
          .digest("hex") +
        "  " +
        nome,
    );
    expect(ler("folhas-depois/SHA256SUMS").toString().trimEnd().split(/\r?\n/)).toEqual(somas);
  });
});
