import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Spec layout-responsivo. O happy-dom não calcula layout: aqui se prova que as regras existem no CSS; a
// geometria real (nada fora da tela) é medida em navegador por `scripts/medir_layout.mjs`.
const CAMINHO = new URL("../../src/presentation/layout-estreito.css", import.meta.url);
// As regras dos capítulos na mesma faixa ficam num arquivo à parte (cada CSS abaixo de 500 linhas).
const CAMINHO_DOS_CAPITULOS = new URL(
  "../../src/presentation/layout-estreito-capitulos.css",
  import.meta.url,
);
const LARGURA_MAXIMA_DA_FAIXA_ESTREITA = 900;
const ALVO_MINIMO_DE_TOQUE = 44;

function lerCss(caminho: URL = CAMINHO): string {
  return existsSync(caminho) ? readFileSync(caminho, "utf8") : "";
}

/** Conteúdo do bloco `@media (max-width: 900px) { ... }` (chaves casadas). */
function blocoDaFaixaEstreita(css: string): string {
  const inicio = css.indexOf(`@media (max-width: ${LARGURA_MAXIMA_DA_FAIXA_ESTREITA}px)`);
  if (inicio < 0) return "";
  const abertura = css.indexOf("{", inicio);
  let nivel = 0;
  for (let posicao = abertura; posicao < css.length; posicao++) {
    if (css[posicao] === "{") nivel++;
    if (css[posicao] === "}" && --nivel === 0) return css.slice(abertura + 1, posicao);
  }
  return "";
}

/** Remove os comentários do CSS (um "}" ou uma vírgula dentro deles confundiria a leitura das regras). */
function semComentarios(css: string): string {
  let resultado = css;
  for (let abre = resultado.indexOf("/*"); abre >= 0; abre = resultado.indexOf("/*")) {
    const fecha = resultado.indexOf("*/", abre);
    resultado = resultado.slice(0, abre) + resultado.slice(fecha < 0 ? resultado.length : fecha + 2);
  }
  return resultado;
}

/** Corpo da primeira regra de `css` cuja lista de seletores (separados por vírgula) inclui `seletor`. */
function corpoDaRegra(cssComComentarios: string, seletor: string): string {
  const css = semComentarios(cssComComentarios);
  let inicio = 0;
  for (let abertura = css.indexOf("{", inicio); abertura >= 0; abertura = css.indexOf("{", inicio)) {
    const fechamento = css.indexOf("}", abertura);
    const seletores = css.slice(inicio, abertura).split(",");
    if (seletores.some((candidato) => candidato.trim().endsWith(seletor))) {
      return css.slice(abertura + 1, fechamento);
    }
    inicio = fechamento + 1;
  }
  return "";
}

/** Valor em px de `propriedade` no corpo de uma regra, ou 0 se ausente. */
function pixels(corpo: string, propriedade: string): number {
  const achado = corpo.split(";").find((linha) => linha.trim().startsWith(`${propriedade}:`));
  return achado ? Number.parseFloat(achado.split(":")[1] ?? "0") : 0;
}

/** Propriedades de uma regra como mapa nome -> valor (sem espaços nas pontas). */
function propriedades(corpo: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const linha of corpo.split(";")) {
    const separador = linha.indexOf(":");
    if (separador > 0) mapa.set(linha.slice(0, separador).trim(), linha.slice(separador + 1).trim());
  }
  return mapa;
}

/** Regra `seletor` dentro da faixa estreita, ou mapa vazio. */
function regraDaFaixa(seletor: string): Map<string, string> {
  const faixa = blocoDaFaixaEstreita(lerCss()) + blocoDaFaixaEstreita(lerCss(CAMINHO_DOS_CAPITULOS));
  return propriedades(corpoDaRegra(faixa, seletor));
}

describe("Requisito: Nada fora da tela na faixa estreita (spec layout-responsivo)", () => {
  it("test_nada_fora_da_tela_arquivo_de_layout_estreito_com_media_de_900px", () => {
    expect(existsSync(CAMINHO)).toBe(true);
    expect(blocoDaFaixaEstreita(lerCss()).length).toBeGreaterThan(0);
  });

  it("test_nada_fora_da_tela_arquivo_importado_depois_do_estilo_principal", () => {
    const principal = readFileSync(new URL("../../src/main.ts", import.meta.url), "utf8");
    const estilo = principal.indexOf('import "./estilo.css"');
    const estreito = principal.indexOf('import "./presentation/layout-estreito.css"');
    const linhasDeImportacao = principal.split("\n").filter((linha) => linha.startsWith("import "));
    const ultimaImportacao = linhasDeImportacao.at(-1) ?? "";
    expect(estilo).toBeGreaterThanOrEqual(0);
    expect(estreito).toBeGreaterThan(estilo);
    // Por último de todas: os CSS das telas (vitrine.css, ze.css) são importados pelos módulos das telas. Só o
    // celular deitado e a tela larga e baixa vêm depois, porque refinam faixas específicas
    // (correcoes-da-auditoria-ux-2, D6 e remedição da 5.1).
    expect(linhasDeImportacao.at(-3)).toBe('import "./presentation/layout-estreito.css";');
    expect(linhasDeImportacao.at(-2)).toBe('import "./presentation/layout-deitado.css";');
    expect(ultimaImportacao).toBe('import "./presentation/layout-baixo.css";');
  });
});

describe("Requisito: Alvos de toque de 44 px (spec layout-responsivo)", () => {
  it("test_alvos_de_toque_voz_e_bastidores_com_altura_minima_de_44px_em_qualquer_tela", () => {
    const corpo = corpoDaRegra(lerCss(), ".barra-do-estande button");
    expect(pixels(corpo, "min-height")).toBeGreaterThanOrEqual(ALVO_MINIMO_DE_TOQUE);
  });

  it("test_alvos_de_toque_espessura_e_cor_com_44px_na_faixa_estreita", () => {
    const faixa = blocoDaFaixaEstreita(lerCss());
    for (const seletor of [".espessuras button", ".paleta button"]) {
      const corpo = corpoDaRegra(faixa, seletor);
      expect(pixels(corpo, "width"), seletor).toBeGreaterThanOrEqual(ALVO_MINIMO_DE_TOQUE);
      expect(pixels(corpo, "height"), seletor).toBeGreaterThanOrEqual(ALVO_MINIMO_DE_TOQUE);
    }
  });

  it("test_alvos_de_toque_som_com_44px_na_faixa_estreita", () => {
    const corpo = corpoDaRegra(blocoDaFaixaEstreita(lerCss()), ".som-do-desenho");
    expect(pixels(corpo, "min-height")).toBeGreaterThanOrEqual(ALVO_MINIMO_DE_TOQUE);
  });

  it("test_alvos_de_toque_em_tela_de_toque_a_area_clicavel_cresce_sem_mudar_o_desenho", () => {
    const css = lerCss();
    const inicio = css.indexOf("@media (pointer: coarse)");
    expect(inicio).toBeGreaterThanOrEqual(0);
    expect(css.slice(inicio)).toContain(".paleta button::before");
  });
});

describe("Requisito: Abertura em coluna única (spec layout-responsivo)", () => {
  it("test_abertura_em_coluna_unica_cena_em_grade_de_duas_colunas_para_os_dois_desenhos", () => {
    expect(regraDaFaixa(".cena-abertura").get("display")).toBe("grid");
  });

  it("test_abertura_em_coluna_unica_titulo_em_duas_linhas_dentro_da_tela", () => {
    const titulo = regraDaFaixa(".cena-abertura .titulo-vitrine");
    expect(titulo.get("position")).toBe("relative");
    expect(titulo.get("white-space")).toBe("normal");
    expect(regraDaFaixa(".cena-abertura .titulo-vitrine .destaque").get("display")).toBe("block");
  });

  it("test_abertura_em_coluna_unica_botoes_empilhados", () => {
    const acoes = regraDaFaixa(".acoes-da-abertura");
    expect(acoes.get("position")).toBe("relative");
    expect(acoes.get("grid-auto-flow")).toBe("row");
  });

  it("test_abertura_em_coluna_unica_itens_acima_da_mancha_para_o_credito_nao_ficar_escondido", () => {
    // Item estático pinta abaixo do SVG da mancha (absoluto); sem z-index o crédito da licença sumia.
    for (const seletor of [".credito-da-abertura", ".acoes-da-abertura", ".ze-na-abertura"]) {
      expect(regraDaFaixa(seletor).get("z-index"), seletor).toBe("3");
    }
  });

  it("test_abertura_em_coluna_unica_botoes_nao_esticam_ate_a_borda_e_barra_do_rodape_em_uma_linha", () => {
    expect(regraDaFaixa(".acoes-da-abertura").get("justify-self")).toBe("center");
    expect(regraDaFaixa(".barra-do-estande button").get("white-space")).toBe("nowrap");
  });

  it("test_abertura_em_coluna_unica_so_dois_desenhos_de_exemplo", () => {
    expect(regraDaFaixa(".desenho-da-abertura.posicao-3").get("display")).toBe("none");
  });

  it("test_abertura_em_coluna_unica_ze_e_credito_no_fluxo_sem_cobrir_botoes", () => {
    expect(regraDaFaixa(".ze-na-abertura").get("position")).toBe("relative");
    expect(regraDaFaixa(".credito-da-abertura").get("position")).toBe("relative");
    expect(regraDaFaixa(".desenho-da-abertura").get("position")).toBe("relative");
  });
});

describe("Requisito: Desenho em coluna única (spec layout-responsivo)", () => {
  it("test_desenho_em_coluna_unica_grade_de_uma_coluna_com_rolagem_vertical", () => {
    const tela = regraDaFaixa(".tela-desenho");
    expect(tela.get("grid-template-columns")).toBe("minmax(0, 1fr)");
    expect(tela.get("overflow-y")).toBe("auto");
  });

  it("test_desenho_em_coluna_unica_ordem_relogio_quadro_painel_palpites", () => {
    expect(regraDaFaixa(".tela-desenho > .lateral").get("display")).toBe("contents");
    expect(regraDaFaixa(".tela-desenho .topo-da-lateral").get("order")).toBe("0");
    expect(regraDaFaixa(".tela-desenho .coluna-do-quadro").get("order")).toBe("1");
    expect(regraDaFaixa(".tela-desenho .painel-de-desenho").get("order")).toBe("2");
    expect(regraDaFaixa(".tela-desenho .palpites-ao-vivo").get("order")).toBe("3");
  });

  it("test_desenho_em_coluna_unica_paleta_em_varias_colunas_ocupando_a_largura_do_painel", () => {
    // Sem isso a grade `auto-fill` ficava com 1 coluna (largura = a de um botão) e as 15 cores viravam uma pilha de 750 px.
    const paleta = regraDaFaixa(".tela-desenho .paleta");
    expect(paleta.get("grid-column")).toBe("1 / -1");
    expect(paleta.get("width")).toBe("100%");
  });

  it("test_desenho_em_coluna_unica_quadro_com_a_largura_da_tela", () => {
    const largura = regraDaFaixa(".moldura-do-quadro").get("width") ?? "";
    // Porcentagem da coluna (e não 100vw): o <main> tem padding e a coluna fica menor que a janela.
    expect(largura).toBe("min(100%, 460px)");
    expect(regraDaFaixa("#jogo").get("padding")).toBe("12px");
  });

  it("test_desenho_em_coluna_unica_seletor_de_modo_dentro_da_tela", () => {
    const topo = regraDaFaixa(".tela-desenho .topo-da-lateral");
    expect(topo.get("flex-wrap")).toBe("wrap");
  });
});

describe("Requisito: Apelido, veredito e placar em coluna única (spec layout-responsivo)", () => {
  it("test_coluna_unica_apelido_veredito_e_placar_em_uma_coluna_com_rolagem_vertical", () => {
    for (const tela of [".tela-inicio", ".tela-veredito", ".tela-placar"]) {
      const regra = regraDaFaixa(tela);
      expect(regra.get("grid-template-columns"), tela).toBe("minmax(0, 1fr)");
      expect(regra.get("overflow-y"), tela).toBe("auto");
    }
  });

  it("test_coluna_unica_painel_do_ze_abaixo_do_formulario_e_botoes_que_quebram_linha", () => {
    expect(regraDaFaixa(".escolha-do-modo").get("flex-wrap")).toBe("wrap");
    expect(regraDaFaixa(".conversa .linha").get("flex-wrap")).toBe("wrap");
  });

  it("test_coluna_unica_voltar_a_historia_no_fluxo_sem_cobrir_o_titulo", () => {
    const voltar = regraDaFaixa(".tela-inicio .voltar-a-historia");
    expect(voltar.get("position")).toBe("static");
    expect(voltar.get("min-height")).toBe("44px");
  });

  it("test_coluna_unica_veredito_proxima_rodada_alcancavel", () => {
    expect(regraDaFaixa(".resultado").get("grid-template-columns")).toBe("minmax(0, 1fr)");
  });

  it("test_coluna_unica_placar_busca_e_botoes_dentro_da_tela", () => {
    expect(regraDaFaixa(".tela-placar .campo").get("width")).toBe("100%");
  });
});

describe("Botões da história no celular (pedido de 02/12)", () => {
  it("test_voltar_e_proximo_numa_linha_cada_e_acima_da_barra_do_rodape", () => {
    const botao = regraDaFaixa(".navegar-vitrine");
    expect(botao.get("white-space")).toBe("nowrap");
    expect(botao.get("font-size")).toBe("26px");
    expect(regraDaFaixa(".navegacao-vitrine").get("bottom")).toBe("68px");
    expect(regraDaFaixa(".navegacao-vitrine").get("width")).toBe("max-content");
  });
});

describe("Requisito: Botões do desenho com 24 px na faixa estreita (spec layout-responsivo)", () => {
  const MENOR_LETRA_DO_PROJETO = 24;

  // "Mouse"/"Mão" saíram da tela de desenho (change duracao-modo-e-rankings, D4); ficam Limpar e Pronto!.
  it("test_limpar_e_pronto_com_ao_menos_24px", () => {
    for (const seletor of [".tela-desenho .ferramentas button"]) {
      const tamanho = Number.parseFloat(regraDaFaixa(seletor).get("font-size") ?? "0");
      expect(tamanho, seletor).toBeGreaterThanOrEqual(MENOR_LETRA_DO_PROJETO);
    }
  });
});

describe("Requisito: Capítulos da história em coluna única (spec layout-responsivo)", () => {
  it("test_cena_do_capitulo_vira_coluna_que_rola_na_vertical", () => {
    const cena = regraDaFaixa(".cena-vitrine:not(.cena-abertura)");
    expect(cena.get("display")).toBe("flex");
    expect(cena.get("flex-direction")).toBe("column");
    expect(cena.get("overflow-y")).toBe("auto");
  });

  it("test_cartao_do_capitulo_na_largura_da_tela_sem_quebrar_palavra", () => {
    const cartao = regraDaFaixa(".cena-vitrine:not(.cena-abertura) .cartao-vitrine");
    expect(cartao.get("position")).toBe("relative");
    expect(cartao.get("width")).toBe("100%");
    const titulo = regraDaFaixa(".cartao-vitrine h2");
    expect(titulo.get("overflow-wrap")).toBe("normal");
  });
});

describe("Requisito: Abertura no tablet sem faixa vazia (spec layout-responsivo)", () => {
  it("test_tablet_em_pe_abertura_distribui_o_conteudo_e_aumenta_o_ze", () => {
    const css = semComentarios(lerCss());
    const inicio = css.indexOf("@media (max-width: 900px) and (min-height: 900px)");
    expect(inicio).toBeGreaterThanOrEqual(0);
    const bloco = css.slice(css.indexOf("{", inicio) + 1); // dentro do @media
    expect(propriedades(corpoDaRegra(bloco, ".cena-abertura")).get("align-content")).toBe("space-evenly");
    expect(pixels(corpoDaRegra(bloco, ".ze-na-abertura .ze"), "height")).toBeGreaterThan(110);
  });
});
