// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import type { CameraDoEstande, DetectorDeMao, ErroDaCamera } from "../../../src/application/portas";
import { ok, type Resultado } from "../../../src/domain/resultado";
import type { QuadroParaAMao } from "../../../src/presentation/mao/controle-da-mao";
import { ModoMao } from "../../../src/presentation/mao/modo-mao";

// Spec `desenho-com-a-mao`, "Câmera fecha mesmo durante a abertura" (change limpeza-da-revisao-de-codigo, D2).

/** Câmera cujo `getUserMedia` só termina quando o teste manda (`abrir`). */
class CameraDemorada implements CameraDoEstande {
  ligada = false;
  private terminarPedido: (() => void) | undefined;

  ligar(): Promise<Resultado<void, ErroDaCamera>> {
    return new Promise((resolver) => {
      this.terminarPedido = () => {
        this.ligada = true;
        resolver(ok(undefined));
      };
    });
  }

  desligar(): void {
    this.ligada = false;
  }

  abrir(): void {
    this.terminarPedido?.();
  }
}

const quadroParado: QuadroParaAMao = {
  usar: () => undefined,
  comecarEm: () => undefined,
  continuarEm: () => undefined,
  terminar: () => undefined,
  apontar: () => undefined,
};

const esperarTudo = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0));

describe("Requisito: Câmera fecha mesmo durante a abertura (spec desenho-com-a-mao)", () => {
  it("test_desligar_enquanto_a_camera_abre_fecha_a_camera_e_nao_le_quadros", async () => {
    const camera = new CameraDemorada();
    let deteccoes = 0;
    const detector: DetectorDeMao = {
      detectar: () => {
        deteccoes += 1;
        return undefined;
      },
    };
    const mao = new ModoMao(
      quadroParado,
      { camera, video: document.createElement("video"), criarDetector: () => Promise.resolve(ok(detector)) },
      () => undefined,
      () => undefined,
    );
    const ligando = mao.ligar();
    mao.desligar();
    camera.abrir();
    await ligando;
    await esperarTudo();
    expect(camera.ligada).toBe(false);
    expect(deteccoes).toBe(0);
    expect(mao.miniatura.raiz.hidden).toBe(true);
  });
});
