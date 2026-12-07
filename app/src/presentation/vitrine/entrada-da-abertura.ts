import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { ESCALA_DA_MANCHA, liberarOHover } from "./cena-abertura";
import { CLASSES_DA_VITRINE as CLASSES } from "./classes-da-vitrine";

/**
 * Tempos da abertura, em segundos da história. Tudo termina antes da primeira parada (4,45 s), quando a história
 * espera o visitante (D1g): a gota cai, vira mancha, o título salta, o material e o "Jogar!" aparecem, os
 * desenhos reais são traçados um depois do outro e o Zé entra com as boas-vindas.
 */
const MATERIAL = 1.3;
const JOGAR = 2;
const PRIMEIRO_DESENHO = 1.9;
const ENTRE_DESENHOS = 0.55;
const TRACO_DO_DESENHO = 0.8;
const ZE = 2.3;
const BALAO = 3;
const CREDITO = 3.2;

export function entradaDaAbertura(tl: gsap.core.Timeline, cena: HTMLElement): void {
  entradaDaMancha(tl, cena);
  entradaDoTitulo(tl, cena);
  tl.from(
    cena.querySelectorAll(".peca-de-material"),
    {
      scale: 0,
      rotate: () => gsap.utils.random(-60, 60),
      autoAlpha: 0,
      duration: 0.5,
      stagger: 0.08,
      ease: "back.out(2)",
    },
    MATERIAL,
  )
    .from(
      cena.querySelectorAll(".acoes-da-abertura > button"),
      {
        scale: 0,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.15,
        ease: "back.out(2)",
        // O GSAP deixa `transform` inline; sem limpar, o hover em CSS (levantar e inclinar) nunca valeria.
        clearProps: "transform,translate,rotate,scale",
        onComplete: () => {
          liberarOHover(cena);
        },
      },
      JOGAR,
    )
    .from(cena.querySelector(".ze-na-abertura"), { xPercent: 140, duration: 0.7, ease: "back.out(1.4)" }, ZE)
    .from(
      cena.querySelector(".balao-da-abertura"),
      { scale: 0, autoAlpha: 0, transformOrigin: "85% 100%", duration: 0.4, ease: "back.out(2.2)" },
      BALAO,
    )
    .from(cena.querySelector(".credito-da-abertura"), { autoAlpha: 0, duration: 0.4 }, CREDITO);
  cena.querySelectorAll(".desenho-da-abertura").forEach((desenho, i) => {
    tracarDesenho(tl, desenho, PRIMEIRO_DESENHO + i * ENTRE_DESENHOS);
  });
}

function entradaDaMancha(tl: gsap.core.Timeline, cena: HTMLElement): void {
  tl.from(cena.querySelector('[data-parte="gota"]'), { y: -560, duration: 0.6, ease: "power2.in" }, 0.2)
    .to(
      cena.querySelector('[data-parte="gota"]'),
      {
        morphSVG: cena.querySelector('[data-parte="forma-da-mancha"]') as SVGPathElement,
        duration: 0.4,
        ease: "back.out(2.5)",
      },
      0.8,
    )
    .to(
      cena.querySelector('[data-parte="mancha"]'),
      { scale: ESCALA_DA_MANCHA, svgOrigin: "800 450", duration: 0.4 },
      1.1,
    );
}

function entradaDoTitulo(tl: gsap.core.Timeline, cena: HTMLElement): void {
  const titulo = cena.querySelector(".titulo-vitrine");
  if (!titulo) return;
  tl.set(titulo, { visibility: "visible" }, 1.1).from(
    new SplitText(titulo, { type: "chars,words" }).chars,
    {
      yPercent: 130,
      opacity: 0,
      rotate: () => gsap.utils.random(-25, 25),
      duration: 0.7,
      ease: "back.out(2.2)",
      stagger: 0.03,
    },
    1.1,
  );
}

/** Um desenho real traçado na ordem dos traços, como alguém desenhando; o palpite das redes vem no fim. */
function tracarDesenho(tl: gsap.core.Timeline, desenho: Element, inicio: number): void {
  const tracos = desenho.querySelectorAll(`.${CLASSES.tracoVitrine}`);
  const espaco = tracos.length > 1 ? TRACO_DO_DESENHO / tracos.length : 0;
  tl.from(desenho, { autoAlpha: 0, duration: 0.15 }, inicio)
    .fromTo(
      tracos,
      { drawSVG: "0%" },
      { drawSVG: "100%", duration: Math.max(0.2, espaco * 1.4), stagger: espaco, ease: "power1.inOut" },
      inicio,
    )
    .from(
      desenho.querySelector("figcaption"),
      { y: 20, autoAlpha: 0, duration: 0.3, ease: "back.out(2)" },
      inicio + TRACO_DO_DESENHO + 0.05,
    );
}
