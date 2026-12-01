// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import type { DesenhoDaVitrine } from "../../../src/application/desenhos-da-vitrine";
import type { PalpitesNaFracao } from "../../../src/application/palpites-da-vitrine";
import { criarDesenho, type Desenho } from "../../../src/domain/desenho/desenho";
import { TelaVitrine, type ConteudoDaVitrine } from "../../../src/presentation/vitrine/tela-vitrine";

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
    expect(jogar?.textContent).toBe("Jogar!");
    jogar?.click();
    expect(origens).toEqual([jogar]);
  });
});
