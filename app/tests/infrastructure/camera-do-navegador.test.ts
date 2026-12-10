// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import {
  CameraDoNavegador,
  type DispositivosDeMidia,
} from "../../src/infrastructure/mao/camera-do-navegador";

class TrilhaFalsa {
  parada = false;
  stop(): void {
    this.parada = true;
  }
}

function dispositivos(resposta: "ok" | "negada" | "sem"): {
  midia: DispositivosDeMidia;
  trilha: TrilhaFalsa;
} {
  const trilha = new TrilhaFalsa();
  const midia: DispositivosDeMidia = {
    getUserMedia: () => {
      if (resposta === "negada") return Promise.reject(new DOMException("negado", "NotAllowedError"));
      if (resposta === "sem") return Promise.reject(new DOMException("sem câmera", "NotFoundError"));
      // MediaStream real (o DOM de teste só aceita ele no srcObject), com a trilha falsa
      const fluxo = new MediaStream();
      fluxo.getTracks = () => [trilha as unknown as MediaStreamTrack];
      return Promise.resolve(fluxo);
    },
  };
  return { midia, trilha };
}

describe("Requisito: Sem câmera, o jogo segue no Mouse (spec desenho-com-a-mao)", () => {
  it("test_permissao_negada_vira_erro_esperado_e_nao_excecao", async () => {
    const camera = new CameraDoNavegador(dispositivos("negada").midia);
    const resultado = await camera.ligar();
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erro.codigo).toBe("permissao_negada");
  });

  it("test_sem_camera_vira_erro_sem_camera", async () => {
    const resultado = await new CameraDoNavegador(dispositivos("sem").midia).ligar();
    expect(!resultado.ok && resultado.erro.codigo).toBe("sem_camera");
  });

  it("test_navegador_sem_api_de_camera", async () => {
    const resultado = await new CameraDoNavegador(undefined).ligar();
    expect(!resultado.ok && resultado.erro.codigo).toBe("sem_camera");
  });
});

describe("Requisito: Câmera só no modo Mão", () => {
  it("test_desligar_para_as_trilhas_da_camera", async () => {
    const { midia, trilha } = dispositivos("ok");
    const camera = new CameraDoNavegador(midia);
    expect((await camera.ligar()).ok).toBe(true);
    camera.desligar();
    expect(trilha.parada).toBe(true);
    expect(camera.video.srcObject).toBeNull();
  });
});

/** Pedido de câmera que só termina quando o teste manda: o prompt de permissão do navegador demora. */
class PedidoAdiado {
  readonly trilha = new TrilhaFalsa();
  private resolver: ((fluxo: MediaStream) => void) | undefined;
  private rejeitador: ((erro: unknown) => void) | undefined;
  readonly resposta: Promise<MediaStream>;

  constructor() {
    this.resposta = new Promise((resolver, rejeitar) => {
      this.resolver = resolver;
      this.rejeitador = rejeitar;
    });
  }

  entregar(): void {
    const fluxo = new MediaStream();
    fluxo.getTracks = () => [this.trilha as unknown as MediaStreamTrack];
    this.resolver?.(fluxo);
  }

  negar(): void {
    this.rejeitador?.(new DOMException("negado", "NotAllowedError"));
  }
}

class DispositivosAdiados implements DispositivosDeMidia {
  readonly pedidos: PedidoAdiado[] = [];

  getUserMedia(): Promise<MediaStream> {
    const pedido = new PedidoAdiado();
    this.pedidos.push(pedido);
    return pedido.resposta;
  }
}

const esperarTick = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0));

describe("Requisito: câmera não fica ligada ao alternar o modo (achado a9042073, 13º ciclo)", () => {
  it("test_ligar_com_pedido_pendente_pede_a_camera_uma_vez_so", async () => {
    const dispositivos = new DispositivosAdiados();
    const camera = new CameraDoNavegador(dispositivos);
    const primeiro = camera.ligar();
    const segundo = camera.ligar();
    dispositivos.pedidos[0]?.entregar();
    await Promise.all([primeiro, segundo]);
    expect(dispositivos.pedidos).toHaveLength(1);
  });

  it("test_pedido_que_chega_depois_de_desligar_para_as_faixas_na_hora", async () => {
    const dispositivos = new DispositivosAdiados();
    const camera = new CameraDoNavegador(dispositivos);
    const ligando = camera.ligar();
    camera.desligar();
    dispositivos.pedidos[0]?.entregar();
    const resultado = await ligando;
    expect(resultado.ok).toBe(false);
    expect(dispositivos.pedidos[0]?.trilha.parada).toBe(true);
    expect(camera.video.srcObject).toBeNull();
  });

  it("test_liga_desliga_liga_com_pedido_pendente_deixa_viva_so_a_faixa_do_ultimo_pedido", async () => {
    const dispositivos = new DispositivosAdiados();
    const camera = new CameraDoNavegador(dispositivos);
    void camera.ligar();
    camera.desligar();
    const ultimo = camera.ligar();
    dispositivos.pedidos[0]?.entregar();
    await esperarTick();
    dispositivos.pedidos[1]?.entregar();
    expect((await ultimo).ok).toBe(true);
    expect(dispositivos.pedidos[0]?.trilha.parada).toBe(true);
    expect(dispositivos.pedidos[1]?.trilha.parada).toBe(false);
  });

  it("test_falha_nao_fica_em_cache_e_a_proxima_ligacao_pede_de_novo", async () => {
    const dispositivos = new DispositivosAdiados();
    const camera = new CameraDoNavegador(dispositivos);
    const negada = camera.ligar();
    dispositivos.pedidos[0]?.negar();
    expect((await negada).ok).toBe(false);
    const nova = camera.ligar();
    dispositivos.pedidos[1]?.entregar();
    expect((await nova).ok).toBe(true);
    expect(dispositivos.pedidos).toHaveLength(2);
  });

  it("test_negacao_tardia_nao_apaga_o_pedido_da_ligacao_nova", async () => {
    const dispositivos = new DispositivosAdiados();
    const camera = new CameraDoNavegador(dispositivos);
    const primeira = camera.ligar();
    camera.desligar();
    const segunda = camera.ligar();
    dispositivos.pedidos[0]?.negar();
    await primeira;
    dispositivos.pedidos[1]?.entregar();
    expect((await segunda).ok).toBe(true);
    expect(camera.video.srcObject).not.toBeNull();
  });
});

// Re-ataque do 14º ciclo (D25): o pedido da câmera tem tempo limite, e a câmera que chega depois é desligada.
const ESPERA_DO_TESTE_MS = 15_000;

describe("Requisito: câmera com tempo limite para ligar (re-ataque do 14º ciclo, D25)", () => {
  it("test_pedido_da_camera_sem_resposta_vira_erro_no_tempo_limite", async () => {
    vi.useFakeTimers();
    try {
      const dispositivos = new DispositivosAdiados();
      const pendente = new CameraDoNavegador(dispositivos).ligar();
      await vi.advanceTimersByTimeAsync(ESPERA_DO_TESTE_MS);
      const resultado = await pendente;
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.erro.codigo).toBe("sem_camera");
    } finally {
      vi.useRealTimers();
    }
  });

  it("test_camera_que_chega_depois_do_tempo_limite_tem_as_faixas_paradas_na_hora", async () => {
    vi.useFakeTimers();
    try {
      const dispositivos = new DispositivosAdiados();
      const camera = new CameraDoNavegador(dispositivos);
      const pendente = camera.ligar();
      await vi.advanceTimersByTimeAsync(ESPERA_DO_TESTE_MS);
      await pendente;
      dispositivos.pedidos[0]?.entregar();
      await vi.advanceTimersByTimeAsync(0);
      expect(dispositivos.pedidos[0]?.trilha.parada).toBe(true);
      expect(camera.video.srcObject).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

// Re-ataque do 14º ciclo, rodada 4 (D26): o tempo limite cobre também o início do vídeo (video.play()).
describe("Requisito: tempo limite cobre também o início do vídeo (rodada 4, D26)", () => {
  it("test_video_que_nao_comeca_dentro_do_prazo_volta_ao_mouse_e_para_as_faixas", async () => {
    vi.useFakeTimers();
    try {
      const dispositivos = new DispositivosAdiados();
      const camera = new CameraDoNavegador(dispositivos);
      camera.video.play = () => new Promise<void>(() => undefined);
      const pendente = camera.ligar();
      dispositivos.pedidos[0]?.entregar();
      await vi.advanceTimersByTimeAsync(ESPERA_DO_TESTE_MS);
      const resultado = await pendente;
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.erro.codigo).toBe("sem_camera");
      expect(dispositivos.pedidos[0]?.trilha.parada).toBe(true);
      expect(camera.video.srcObject).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("test_play_que_resolve_depois_do_prazo_nao_religa_a_camera", async () => {
    vi.useFakeTimers();
    try {
      const dispositivos = new DispositivosAdiados();
      const camera = new CameraDoNavegador(dispositivos);
      let resolverPlay: () => void = () => undefined;
      camera.video.play = () => new Promise<void>((resolver) => (resolverPlay = resolver));
      const pendente = camera.ligar();
      dispositivos.pedidos[0]?.entregar();
      await vi.advanceTimersByTimeAsync(ESPERA_DO_TESTE_MS);
      await pendente;
      resolverPlay();
      await vi.advanceTimersByTimeAsync(0);
      expect(camera.video.srcObject).toBeNull();
      expect(dispositivos.pedidos[0]?.trilha.parada).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
