// @vitest-environment happy-dom
import { gsap } from "gsap";
import { describe, expect, it } from "vitest";
import {
  desenharAoVivo,
  DURACAO_DO_DESENHO_AO_VIVO,
  roteiroDoDesenho,
} from "../../../src/presentation/vitrine/desenho-ao-vivo";

function cenaCom(quantos: number): HTMLElement {
  const cena = document.createElement("section");
  cena.dataset.cena = "teste";
  for (let i = 0; i < quantos; i++) {
    const elemento = document.createElement("div");
    elemento.className = `elemento-${i}`;
    elemento.style.border = "4px solid black";
    cena.append(elemento);
  }
  document.body.replaceChildren(cena);
  return cena;
}

/** Quanto falta abrir à direita do recorte da cor, em %: > 100 = nada colorido; < 0 = tudo colorido. */
function faltaADireita(elemento: Element): number {
  const recorte = (elemento as HTMLElement).style.clipPath;
  const valores = /inset\(([-\d.]+)%\s+([-\d.]+)%/.exec(recorte);
  return Number(valores?.[2] ?? Number.NaN);
}

describe("Requisito: Elementos desenhados ao vivo (spec vitrine-da-abertura)", () => {
  it("test_contorno_antes_da_cor_e_um_elemento_depois_do_outro", () => {
    const roteiro = roteiroDoDesenho(6);
    roteiro.forEach((etapas, i) => {
      expect(etapas.contorno).toBeLessThan(etapas.cor);
      expect(etapas.cor).toBeLessThan(etapas.tracos);
      expect(etapas.cor).toBeGreaterThanOrEqual(etapas.contorno + 0.2);
      if (i > 0) expect(etapas.contorno).toBeGreaterThan(roteiro[i - 1]?.contorno ?? Infinity);
    });
  });

  it.each([1, 4, 12])("test_elemento_pronto_dentro_das_entradas_com_%s_elementos", (quantos) => {
    for (const etapas of roteiroDoDesenho(quantos))
      expect(etapas.fim).toBeLessThanOrEqual(DURACAO_DO_DESENHO_AO_VIVO);
    expect(DURACAO_DO_DESENHO_AO_VIVO).toBeLessThanOrEqual(3);
  });

  it("test_contorno_antes_da_cor_no_primeiro_elemento", () => {
    const cena = cenaCom(3);
    const tl = gsap.timeline({ paused: true });
    desenharAoVivo(tl, cena, 0, 1);
    tl.time(1.12);
    const primeiro = cena.querySelector(".elemento-0");
    expect(faltaADireita(primeiro as Element)).toBeGreaterThanOrEqual(100);
    const esboco = cena.querySelector<SVGPathElement>(".esboco-ao-vivo path");
    const falta = Number(esboco?.style.strokeDashoffset);
    expect(falta).toBeGreaterThan(0);
    expect(falta).toBeLessThan(100);
  });

  it("test_elemento_pronto_inteiro_colorido_e_sem_esboco_por_cima", () => {
    const cena = cenaCom(3);
    const tl = gsap.timeline({ paused: true });
    desenharAoVivo(tl, cena, 0, 1);
    tl.time(1 + DURACAO_DO_DESENHO_AO_VIVO + 0.01);
    // Sem recorte nenhum no fim: um recorte com folga de 30% da caixa cortava quem passa dela (a pilha de
    // filtros da CNN desce 90 px além da própria caixa e o último filtro aparecia sem a parte de baixo).
    for (let i = 0; i < 3; i++)
      expect((cena.querySelector(`.elemento-${i}`) as HTMLElement).style.clipPath).toBe("none");
    for (const esboco of cena.querySelectorAll<SVGElement>(".esboco-ao-vivo"))
      expect(Number(esboco.style.opacity)).toBe(0);
  });

  it("test_antes_das_entradas_a_tela_esta_lisa", () => {
    const cena = cenaCom(2);
    const tl = gsap.timeline({ paused: true });
    desenharAoVivo(tl, cena, 0, 1);
    tl.time(0.5);
    for (let i = 0; i < 2; i++)
      expect((cena.querySelector(`.elemento-${i}`) as HTMLElement).style.visibility).toBe("hidden");
  });
});
