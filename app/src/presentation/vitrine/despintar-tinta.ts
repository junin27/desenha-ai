import { DURACAO_DA_PINCELADA, DURACAO_DO_DESPINTAR, ENTRE_PINCELADAS } from "./tinta-despintada";

/**
 * No portal do "ô" a camada aparece com a roça (a tela continua toda marrom) e, no fim do zoom, as pinceladas se
 * desfazem da última para a primeira, cada uma voltando para o começo do traço: a tinta é "despintada" (D1f).
 */
export function despintar(
  tl: gsap.core.Timeline,
  cena: HTMLElement,
  inicioDoPortal: number,
  fimDoPortal: number,
): void {
  const camada = cena.querySelector(".tinta-despintada");
  if (camada === null) return;
  const pinceladas = [...camada.querySelectorAll('[data-parte="pincelada"]')].reverse();
  tl.set(camada, { autoAlpha: 1 }, inicioDoPortal)
    .fromTo(
      pinceladas,
      { drawSVG: "0% 100%" },
      {
        drawSVG: "0% 0%",
        duration: DURACAO_DA_PINCELADA,
        stagger: ENTRE_PINCELADAS,
        ease: "power1.in",
        immediateRender: false,
      },
      fimDoPortal,
    )
    .set(camada, { autoAlpha: 0 }, fimDoPortal + DURACAO_DO_DESPINTAR);
}
