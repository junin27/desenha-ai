// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { criarDesenho } from "../../../src/domain/desenho/desenho";
import { CLASSES_DA_VITRINE } from "../../../src/presentation/vitrine/classes-da-vitrine";
import {
  BITS_DO_PESO,
  BITS_QUE_FICAM,
  COLUNAS_DOS_PESOS,
  GRADE_DOS_PESOS,
  PESOS_NA_GRADE,
  SELETOR_DOS_BITS_QUE_CAEM,
  SELETOR_DOS_BITS_QUE_FICAM,
} from "../../../src/presentation/vitrine/cenas-tecnicas";
import { TelaVitrine, type ConteudoDaVitrine } from "../../../src/presentation/vitrine/tela-vitrine";

// Change limpeza-da-revisao-de-codigo, D6 (achado 10): as classes que a animação procura saem de um módulo só,
// usado por quem cria o DOM e por quem anima; a grade dos pesos e os bits que caem saem das constantes da cena.
const NOMES = Array.from({ length: 30 }, (_, i) => (i === 15 ? "sol" : `classe${i}`));
const SOL = criarDesenho([
  [
    [0, 0],
    [100, 0],
  ],
]);
const TOP3: [number, number][] = [
  [15, 0.8],
  [3, 0.1],
  [4, 0.05],
];

const CONTEUDO: ConteudoDaVitrine = {
  desenhos: { fonte: "Quick, Draw! · CC BY 4.0", desenhos: [{ categoria: "sol", indice: 15, desenho: SOL }] },
  resumo: {},
  nomesDasCategorias: NOMES,
  palpitesDe: () =>
    Promise.resolve(
      [0.25, 0.5, 0.75, 1].map((fracao) => ({ fracao, cnn: TOP3, lstm: TOP3, ensemble: TOP3 })),
    ),
  sortear: () => 0,
};

async function vitrineMontada(): Promise<HTMLElement> {
  const tela = new TelaVitrine(CONTEUDO, () => undefined, { animar: false, pedirQuadro: () => undefined });
  document.body.replaceChildren(tela.raiz);
  tela.mostrar();
  await tela.pronta;
  return tela.raiz;
}

describe("classes e seletores da vitrine num lugar só (achado 10)", () => {
  it("test_cada_classe_animada_existe_no_dom_das_cenas", async () => {
    const raiz = await vitrineMontada();
    for (const classe of Object.values(CLASSES_DA_VITRINE)) {
      expect(raiz.querySelector(`.${classe}`), classe).not.toBeNull();
    }
  });

  it("test_grade_dos_pesos_derivada_das_constantes_da_cena", async () => {
    expect(GRADE_DOS_PESOS).toEqual([PESOS_NA_GRADE / COLUNAS_DOS_PESOS, COLUNAS_DOS_PESOS]);
    const raiz = await vitrineMontada();
    const pesos = raiz.querySelector<HTMLElement>(`.${CLASSES_DA_VITRINE.pesos}`);
    expect(pesos?.style.getPropertyValue("--colunas-dos-pesos")).toBe(String(COLUNAS_DOS_PESOS));
    expect(raiz.querySelectorAll(`.${CLASSES_DA_VITRINE.peso}`)).toHaveLength(PESOS_NA_GRADE);
  });

  it("test_bits_que_caem_e_que_ficam_derivados_do_peso", async () => {
    const raiz = await vitrineMontada();
    expect(raiz.querySelectorAll(SELETOR_DOS_BITS_QUE_FICAM)).toHaveLength(BITS_QUE_FICAM);
    expect(raiz.querySelectorAll(SELETOR_DOS_BITS_QUE_CAEM)).toHaveLength(
      BITS_DO_PESO.length - BITS_QUE_FICAM,
    );
  });
});
