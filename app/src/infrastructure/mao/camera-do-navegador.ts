import type { CameraDoEstande, ErroDaCamera } from "../../application/portas";
import { falha, ok, type Resultado } from "../../domain/resultado";

/** O pedaço de `navigator.mediaDevices` que a câmera usa (os testes passam um falso). */
export interface DispositivosDeMidia {
  getUserMedia(restricoes: MediaStreamConstraints): Promise<MediaStream>;
}

/** Resolução pedida à webcam: pequena de propósito, porque o rastreamento divide a CPU com as redes (D8). */
const LARGURA_DO_VIDEO = 640;
const ALTURA_DO_VIDEO = 480;
/** Pede 30 quadros por segundo: algumas webcams abrem a 15 com pouca luz se nada for pedido. */
const QUADROS_POR_SEGUNDO_DA_CAMERA = 30;

/**
 * Webcam do navegador (spec `desenho-com-a-mao`, "Câmera só no modo Mão"). A imagem fica num `<video>` que
 * nunca sai da página nem é gravado. Falta de câmera e permissão negada viram erro esperado.
 *
 * @example
 * const camera = new CameraDoNavegador(navigator.mediaDevices);
 * const ligada = await camera.ligar();
 */
export class CameraDoNavegador implements CameraDoEstande {
  readonly video: HTMLVideoElement;
  private fluxo: MediaStream | undefined;
  /** O pedido de câmera em andamento (o prompt de permissão pode demorar): um só por ligação. */
  private pedido: Promise<Resultado<void, ErroDaCamera>> | undefined;
  /** Sobe a cada desligar: um pedido que termina depois de desligado não fica com a câmera aberta. */
  private geracao = 0;

  constructor(private readonly dispositivos: DispositivosDeMidia | undefined) {
    this.video = document.createElement("video");
    this.video.muted = true;
    this.video.playsInline = true;
  }

  async ligar(): Promise<Resultado<void, ErroDaCamera>> {
    if (this.fluxo !== undefined) return ok(undefined);
    if (this.dispositivos === undefined) {
      return falha({
        codigo: "sem_camera",
        detalhe: "o navegador não oferece câmera (mediaDevices ausente)",
      });
    }
    const pedido = (this.pedido ??= this.abrirCamera(this.dispositivos, this.geracao));
    const resultado = await pedido;
    if (!resultado.ok && this.pedido === pedido) this.pedido = undefined; // a próxima ligação tenta de novo
    return resultado;
  }

  desligar(): void {
    this.geracao += 1;
    this.pedido = undefined;
    for (const trilha of this.fluxo?.getTracks() ?? []) trilha.stop();
    this.fluxo = undefined;
    this.video.srcObject = null;
  }

  private async abrirCamera(
    dispositivos: DispositivosDeMidia,
    geracao: number,
  ): Promise<Resultado<void, ErroDaCamera>> {
    const prazo = criarPrazo();
    try {
      const resultado = await Promise.race([this.pedirEAtivar(dispositivos, geracao), prazo.vencimento]);
      if (resultado !== SEM_RESPOSTA) return resultado;
    } finally {
      prazo.cancelar();
    }
    // o prazo cobre o pedido e o início do vídeo juntos: passado ele, desliga tudo, e o play tardio não religa nada
    this.desligar();
    return falha({
      codigo: "sem_camera",
      detalhe: `o navegador não respondeu a tempo à câmera (pedido ou início do vídeo) em ${TEMPO_LIMITE_DA_CAMERA_MS / MILISSEGUNDOS_POR_SEGUNDO} s`,
    });
  }

  private async pedirEAtivar(
    dispositivos: DispositivosDeMidia,
    geracao: number,
  ): Promise<Resultado<void, ErroDaCamera>> {
    let fluxo: MediaStream;
    try {
      fluxo = await dispositivos.getUserMedia(RESTRICOES_DA_CAMERA);
    } catch (erro) {
      return falha(erroDaCamera(erro));
    }
    if (geracao !== this.geracao) {
      // desligaram (ou o prazo venceu) enquanto o navegador perguntava: o fluxo chega sem ninguém para pará-lo
      pararTrilhas(fluxo);
      return falha({ codigo: "sem_camera", detalhe: "a câmera foi desligada antes de abrir" });
    }
    this.fluxo = fluxo;
    this.video.srcObject = fluxo;
    await this.video.play().catch(() => undefined); // alguns navegadores só tocam depois de visível
    return ok(undefined);
  }
}

const RESTRICOES_DA_CAMERA: MediaStreamConstraints = {
  video: {
    width: LARGURA_DO_VIDEO,
    height: ALTURA_DO_VIDEO,
    facingMode: "user",
    frameRate: { ideal: QUADROS_POR_SEGUNDO_DA_CAMERA },
  },
  audio: false,
};

function pararTrilhas(fluxo: MediaStream): void {
  for (const trilha of fluxo.getTracks()) trilha.stop();
}

const SEM_RESPOSTA = Symbol("sem resposta dentro do tempo limite");
const MILISSEGUNDOS_POR_SEGUNDO = 1000;
/** Passado este prazo, o modo Mão volta ao mouse em vez de esperar um navegador que não responde (D25). */
const TEMPO_LIMITE_DA_CAMERA_MS = 15_000;

/**
 * Prazo único do pedido da câmera e do início do vídeo (D25 e D26). Quem perde a corrida com ele cancela o
 * temporizador; o vencimento só resolve se ninguém cancelou antes.
 */
function criarPrazo(): { vencimento: Promise<typeof SEM_RESPOSTA>; cancelar: () => void } {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const vencimento = new Promise<typeof SEM_RESPOSTA>((resolver) => {
    temporizador = setTimeout(() => {
      resolver(SEM_RESPOSTA);
    }, TEMPO_LIMITE_DA_CAMERA_MS);
  });
  return {
    vencimento,
    cancelar: () => {
      clearTimeout(temporizador);
    },
  };
}

function erroDaCamera(erro: unknown): ErroDaCamera {
  const nome = erro instanceof DOMException ? erro.name : "";
  if (nome === "NotAllowedError" || nome === "SecurityError") {
    return { codigo: "permissao_negada", detalhe: `o navegador negou a câmera (${nome})` };
  }
  return { codigo: "sem_camera", detalhe: `câmera indisponível (${nome === "" ? String(erro) : nome})` };
}
