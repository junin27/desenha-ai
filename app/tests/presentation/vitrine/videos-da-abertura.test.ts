// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { criarDesenho } from "../../../src/domain/desenho/desenho";
import { TelaVitrine, type ConteudoDaVitrine } from "../../../src/presentation/vitrine/tela-vitrine";

// Achado 6bb245d8 (13º ciclo): ao recomeçar a história, os vídeos de fundo recriados têm de voltar a tocar.
const NOMES = Array.from({ length: 30 }, (_, i) => `classe${i}`);
const SOL = criarDesenho([
  [
    [0, 0],
    [100, 0],
  ],
]);

function conteudo(): ConteudoDaVitrine {
  return {
    desenhos: {
      fonte: "Quick, Draw! · CC BY 4.0",
      desenhos: [{ categoria: "sol", indice: 0, desenho: SOL }],
    },
    resumo: {},
    nomesDasCategorias: NOMES,
    palpitesDe: () => Promise.resolve(undefined),
    sortear: () => 0,
  };
}

describe("Requisito: vídeos da abertura voltam a tocar ao recomeçar (achado 6bb245d8, 13º ciclo)", () => {
  it("test_videos_novos_tocam_depois_de_recomecar_a_historia", async () => {
    const tocados = new Set<HTMLVideoElement>();
    const espiao = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
      this: HTMLMediaElement,
    ): Promise<void> {
      tocados.add(this as HTMLVideoElement);
      return Promise.resolve();
    });
    try {
      let agora = 0;
      const tela = new TelaVitrine(conteudo(), () => undefined, {
        animar: true,
        pedirQuadro: () => undefined,
        agoraMs: () => agora,
        criarAnimacao: () =>
          Promise.resolve({ time: () => undefined, kill: () => undefined, revert: () => undefined }),
      });
      document.body.replaceChildren(tela.raiz);
      tela.mostrar();
      await tela.pronta;
      await new Promise((resolver) => setTimeout(resolver, 0));
      const antes = [...tela.raiz.querySelectorAll("video")];
      // a história para em cada capítulo até o visitante avançar: o teste avança como o botão faria
      const controle = (tela as unknown as { controle: { avancarCapitulo: () => void } }).controle;
      for (let capitulo = 0; capitulo < 12; capitulo += 1) controle.avancarCapitulo();
      for (let quadro = 0; quadro < 6000; quadro += 1) {
        agora += 16;
        tela.passo();
      }
      tela.esconder();
      tela.voltarAoComeco();
      tela.mostrar();
      agora += 16;
      tela.passo();
      await tela.pronta;
      await new Promise((resolver) => setTimeout(resolver, 0));
      const novos = [...tela.raiz.querySelectorAll("video")].filter((video) => !antes.includes(video));
      expect(novos.length).toBeGreaterThan(0);
      expect(novos.some((video) => tocados.has(video))).toBe(true);
    } finally {
      espiao.mockRestore();
    }
  });
});
