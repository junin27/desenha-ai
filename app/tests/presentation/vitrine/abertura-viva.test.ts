// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import type { DesenhoDaVitrine } from "../../../src/application/desenhos-da-vitrine";
import type { PalpitesNaFracao } from "../../../src/application/palpites-da-vitrine";
import { criarDesenho, type Desenho } from "../../../src/domain/desenho/desenho";
import { TelaVitrine, type ConteudoDaVitrine } from "../../../src/presentation/vitrine/tela-vitrine";
import { pousarAbertura } from "../../../src/presentation/vitrine/cena-abertura";

const NOMES = Array.from({ length: 30 }, (_, i) => `classe${String(i)}`);
const CATEGORIAS: readonly (readonly [string, number])[] = [
  ["sol", 15],
  ["flor", 20],
  ["casa", 3],
  ["vaca", 7],
];
NOMES[15] = "sol";
NOMES[20] = "flor";
NOMES[3] = "casa";
NOMES[7] = "vaca";

const DESENHOS: DesenhoDaVitrine[] = CATEGORIAS.map(([categoria, indice]) => ({
  categoria,
  indice,
  desenho: criarDesenho([
    [
      [0, indice],
      [100, indice],
    ],
  ]),
}));

/** Palpites de mentira: o ensemble acerta a categoria de cada desenho com 90%. */
function palpitesCertos(desenho: Desenho): Promise<PalpitesNaFracao[]> {
  const indice = DESENHOS.find((d) => d.desenho === desenho)?.indice ?? 0;
  return Promise.resolve(
    [0.25, 0.5, 0.75, 1].map((fracao) => ({ fracao, cnn: [], lstm: [], ensemble: [[indice, 0.9]] })),
  );
}

function conteudo(extra: Partial<ConteudoDaVitrine> = {}): ConteudoDaVitrine {
  return {
    desenhos: { fonte: "Quick, Draw! · CC BY 4.0", desenhos: DESENHOS },
    resumo: {},
    nomesDasCategorias: NOMES,
    palpitesDe: palpitesCertos,
    sortear: () => 0,
    ...extra,
  };
}

async function abertura(c: ConteudoDaVitrine, aoJogar: (origem: HTMLElement) => void = () => undefined) {
  const tela = new TelaVitrine(c, aoJogar, { animar: false, pedirQuadro: () => undefined });
  document.body.replaceChildren(tela.raiz);
  tela.mostrar();
  await tela.pronta;
  return tela.raiz.querySelector<HTMLElement>('[data-cena="abertura"]') ?? document.createElement("section");
}

const rotulos = (cena: HTMLElement): string[] =>
  [...cena.querySelectorAll("[data-parte=desenho-da-abertura] figcaption")].map((r) => r.textContent);

describe("Requisito: Abertura com o jogo à vista (spec vitrine-da-abertura)", () => {
  it("test_desenhos_com_o_palpite_das_redes", async () => {
    const cena = await abertura(conteudo());
    const desenhos = cena.querySelectorAll("[data-parte=desenho-da-abertura]");
    expect(desenhos).toHaveLength(3);
    for (const desenho of desenhos)
      expect(desenho.querySelectorAll(".traco-vitrine").length).toBeGreaterThan(0);
    // o desenho da volta (o primeiro, com o sorteio 0) fica para os capítulos; os outros três vão para a abertura
    expect(rotulos(cena)).toEqual(["flor 90%", "casa 90%", "vaca 90%"]);
    const credito = cena.querySelector("[data-parte=credito]")?.textContent ?? "";
    expect(credito).toContain("Quick, Draw!");
    expect(credito).toContain("CC BY 4.0");
  });

  it("test_redes_indisponiveis_na_abertura_so_a_categoria", async () => {
    const cena = await abertura(conteudo({ palpitesDe: () => Promise.resolve(undefined) }));
    expect(rotulos(cena)).toEqual(["flor", "casa", "vaca"]);
    expect(cena.textContent).not.toContain("%");
  });

  it("test_sem_desenhos_da_vitrine_so_titulo_ze_e_jogar", async () => {
    const cena = await abertura(conteudo({ desenhos: undefined }));
    expect(cena.querySelectorAll("[data-parte=desenho-da-abertura]")).toHaveLength(0);
    expect(cena.querySelector("[data-parte=credito]")).toBeNull();
    expect(cena.querySelector(".titulo-vitrine")).not.toBeNull();
    expect(cena.querySelector(".ze-svg")).not.toBeNull();
    expect(cena.querySelector("[data-acao=jogar-abertura]")).not.toBeNull();
  });

  it("test_ze_da_as_boas_vindas", async () => {
    const cena = await abertura(conteudo());
    expect(cena.querySelector(".ze-svg")).not.toBeNull();
    expect(cena.querySelector("[data-parte=boas-vindas]")?.textContent).toMatch(/\S/);
  });

  it("test_material_de_desenho_nas_bordas", async () => {
    const cena = await abertura(conteudo());
    expect(cena.querySelectorAll("[data-parte=material] svg").length).toBeGreaterThanOrEqual(3);
  });
});

describe("Requisito: Jogar direto da abertura (spec vitrine-da-abertura)", () => {
  it("test_jogar_pela_abertura_abre_o_apelido_pelo_portal", async () => {
    const origens: HTMLElement[] = [];
    const cena = await abertura(conteudo(), (origem) => origens.push(origem));
    const jogar = cena.querySelector<HTMLButtonElement>("[data-acao=jogar-abertura]");
    expect(jogar?.textContent).toBe("Jogar");
    expect(jogar?.querySelector("svg.icone")).not.toBeNull();
    jogar?.click();
    expect(origens).toEqual([jogar]);
  });
});

/** Vitrine com relógio de mentira: `andar(s)` roda `s` segundos de quadros a 60 fps. */
async function vitrineComRelogio() {
  let agora = 0;
  const tela = new TelaVitrine(conteudo(), () => undefined, {
    animar: false,
    pedirQuadro: () => undefined,
    agoraMs: () => agora,
  });
  document.body.replaceChildren(tela.raiz);
  tela.mostrar();
  await tela.pronta;
  const andar = (segundos: number): void => {
    for (let i = 0; i < segundos * 60; i++) {
      agora += 1000 / 60;
      tela.passo();
    }
  };
  const botao = (acao: string): HTMLButtonElement | null =>
    tela.raiz.querySelector<HTMLButtonElement>(`[data-acao=${acao}]`);
  andar(6); // a abertura toca as entradas até a primeira parada
  return { tela, andar, botao };
}

describe("Requisito: Jogar e Ver tutorial respondem ao mouse (pedido de 02/12)", () => {
  it("test_abertura_pousada_libera_o_hover_dos_dois_botoes", async () => {
    const cena = await abertura(conteudo());
    pousarAbertura(cena);
    const botoes = cena.querySelectorAll(".acoes-da-abertura > button");
    expect(botoes).toHaveLength(2);
    botoes.forEach((botao) => {
      expect(botao.classList.contains("entrou")).toBe(true);
    });
  });
});

describe("Requisito: Ver tutorial na abertura (spec vitrine-da-abertura)", () => {
  it("test_ver_tutorial_comeca_a_historia_ate_o_capitulo_do_jogo", async () => {
    const { tela, andar, botao } = await vitrineComRelogio();
    expect(botao("ver-tutorial")?.textContent).toBe("Ver tutorial");
    expect(botao("ver-tutorial")?.querySelector("svg.icone")).not.toBeNull();
    botao("ver-tutorial")?.click();
    andar(5);
    expect(tela.capitulo).toBe("jogo");
  });
});

describe("Requisito: Botões de próximo e voltar (spec vitrine-da-abertura)", () => {
  it("test_proximo_capitulo_pelo_botao", async () => {
    const { tela, andar, botao } = await vitrineComRelogio();
    botao("ver-tutorial")?.click();
    andar(5);
    botao("proximo-capitulo")?.click();
    andar(5);
    expect(tela.capitulo).toBe("desenho");
  });

  it("test_voltar_pelo_botao_volta_a_abertura", async () => {
    const { tela, andar, botao } = await vitrineComRelogio();
    botao("ver-tutorial")?.click();
    andar(5);
    botao("voltar-capitulo")?.click();
    andar(5);
    expect(tela.capitulo).toBe("abertura");
  });

  it("test_botoes_conforme_o_capitulo", async () => {
    const { tela, andar, botao } = await vitrineComRelogio();
    expect(botao("voltar-capitulo")?.hidden).toBe(true);
    expect(botao("proximo-capitulo")?.hidden).toBe(true);
    botao("ver-tutorial")?.click();
    andar(5);
    expect(botao("voltar-capitulo")?.hidden).toBe(false);
    expect(botao("proximo-capitulo")?.hidden).toBe(false);
    for (let i = 0; i < 10; i++) {
      botao("proximo-capitulo")?.click();
      andar(5);
    }
    expect(tela.capitulo).toBe("convite");
    expect(botao("voltar-capitulo")?.hidden).toBe(false);
    expect(botao("proximo-capitulo")?.hidden).toBe(true);
    // Percorre os 11 capítulos a 60 fps simulados (milhares de quadros): estourava os 5 s padrão com a máquina carregada.
  }, 30_000);
});

describe('Requisito: Convite leva à tela de apelido — sem "Jogar agora" na abertura (spec vitrine-da-abertura)', () => {
  it("test_sem_jogar_agora_na_abertura_e_com_ele_nos_outros_capitulos", async () => {
    const { andar, botao } = await vitrineComRelogio();
    expect(botao("jogar-agora")?.hidden).toBe(true);
    botao("ver-tutorial")?.click();
    andar(5);
    expect(botao("jogar-agora")?.hidden).toBe(false);
  });

  it("test_jogar_agora_sem_seta_e_com_o_icone_de_jogar_a_esquerda", async () => {
    const { botao } = await vitrineComRelogio();
    const jogarAgora = botao("jogar-agora");
    expect(jogarAgora?.textContent).toBe("Jogar agora");
    expect(jogarAgora?.firstElementChild?.classList.contains("icone")).toBe(true);
  });
});

describe("Requisito: Abertura começa no fundo bege (spec vitrine-da-abertura)", () => {
  it("test_carregando_a_animacao_nenhuma_cena_visivel", async () => {
    const tela = new TelaVitrine(conteudo(), () => undefined, {
      pedirQuadro: () => undefined,
      // animação que nunca termina de carregar: a vitrine fica esperando por ela
      criarAnimacao: () => new Promise(() => undefined),
    });
    document.body.replaceChildren(tela.raiz);
    tela.mostrar();
    await tela.pronta;
    const visiveis = [...tela.raiz.querySelectorAll<HTMLElement>("[data-cena]")].filter(
      (cena) => cena.style.visibility !== "hidden",
    );
    expect(visiveis.map((cena) => cena.dataset.cena)).toEqual([]);
  });

  it("test_sem_animacao_a_abertura_vem_pronta", async () => {
    const tela = new TelaVitrine(conteudo(), () => undefined, {
      movimentoReduzido: true,
      pedirQuadro: () => undefined,
    });
    document.body.replaceChildren(tela.raiz);
    tela.mostrar();
    await tela.pronta;
    const abertura = tela.raiz.querySelector<HTMLElement>('[data-cena="abertura"]');
    expect(abertura?.style.visibility).toBe("visible");
    expect(abertura?.querySelector("[data-acao=jogar-abertura]")).not.toBeNull();
  });
});

describe("Requisito: Cena visível acessível ao leitor de tela (spec vitrine-da-abertura)", () => {
  const semAriaHidden = (tela: TelaVitrine): string[] =>
    [...tela.raiz.querySelectorAll<HTMLElement>("[data-cena]")]
      .filter((cena) => cena.getAttribute("aria-hidden") !== "true")
      .map((cena) => cena.dataset.cena ?? "");

  it("test_abertura_visivel_sem_aria_hidden_e_as_outras_escondidas", async () => {
    const { tela } = await vitrineComRelogio();
    expect(semAriaHidden(tela)).toEqual(["abertura"]);
  });

  it("test_troca_de_capitulo_so_o_jogo_sem_aria_hidden", async () => {
    const { tela, andar, botao } = await vitrineComRelogio();
    botao("ver-tutorial")?.click();
    andar(5);
    expect(semAriaHidden(tela)).toEqual(["jogo"]);
  });
});
