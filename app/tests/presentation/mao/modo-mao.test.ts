// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CameraDoEstande, DetectorDeMao, ErroDaCamera } from "../../../src/application/portas";
import { ESTADO_INICIAL, type EstadoDaPartida } from "../../../src/application/estado-da-partida";
import { falha, ok, type Resultado } from "../../../src/domain/resultado";
import type { GeradorDeSom } from "../../../src/presentation/lapis/som-do-desenho";
import type { QuadroParaAMao } from "../../../src/presentation/mao/controle-da-mao";
import { ModoMao, TEMPO_LIMITE_DA_CARGA_DO_DETECTOR_MS } from "../../../src/presentation/mao/modo-mao";
import { ModoDeDesenhoAtual, SeletorDeModo } from "../../../src/presentation/mao/seletor-de-modo";
import { TelaDesenho } from "../../../src/presentation/telas/tela-desenho";
import { CATEGORIAS } from "../../application/montagem";
import { ComandosEspioes } from "../comandos-espioes";

class CameraFalsa implements CameraDoEstande {
  ligada = false;
  ligacoes = 0;
  constructor(private readonly resposta: Resultado<void, ErroDaCamera> = ok(undefined)) {}
  ligar(): Promise<Resultado<void, ErroDaCamera>> {
    this.ligacoes += 1;
    this.ligada = this.resposta.ok;
    return Promise.resolve(this.resposta);
  }
  desligar(): void {
    this.ligada = false;
  }
}

const semMao: DetectorDeMao = { detectar: () => undefined };
const somMudo: GeradorDeSom = { ajustarRuido: () => undefined, tocarBip: () => undefined };
const esperarTudo = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0));

let camera: CameraFalsa;
let modo: ModoDeDesenhoAtual;
let modosGravados: string[];
let tela: TelaDesenho;
let comandos: ComandosEspioes;

function estado(alteracao: Partial<EstadoDaPartida> = {}): EstadoDaPartida {
  return { ...ESTADO_INICIAL, nome: "Ana", categorias: [0, 1, 2], etapa: "desenhando", ...alteracao };
}

function montar(resposta?: Resultado<void, ErroDaCamera>): void {
  camera = new CameraFalsa(resposta);
  modosGravados = [];
  modo = new ModoDeDesenhoAtual("mouse", (novo) => modosGravados.push(novo));
  comandos = new ComandosEspioes();
  tela = new TelaDesenho(
    comandos,
    { nomesDasCategorias: CATEGORIAS, lerPlacar: () => [] },
    {
      esperar: () => Promise.resolve(),
      gerador: somMudo,
      modo,
      mao: {
        camera,
        video: document.createElement("video"),
        criarDetector: () => Promise.resolve(ok(semMao)),
      },
    },
  );
  document.body.replaceChildren(tela.raiz);
}

beforeEach(() => {
  montar();
});

describe("Requisito: Modo de desenho (spec desenho-com-a-mao)", () => {
  it("test_seletor_mostra_o_modo_e_troca", () => {
    const seletor = new SeletorDeModo(modo);
    expect(seletor.raiz.querySelector("[data-modo=mouse]")?.getAttribute("aria-pressed")).toBe("true");
    seletor.raiz.querySelector<HTMLButtonElement>("[data-modo=mao]")?.click();
    expect(modo.valor).toBe("mao");
    expect(modosGravados).toEqual(["mao"]);
    expect(seletor.raiz.querySelector("[data-modo=mao]")?.getAttribute("aria-pressed")).toBe("true");
  });

  // O antigo test_tela_de_desenho_tem_o_seletor saiu: o seletor ficou só na tela do apelido (duracao-modo-e-rankings,
  // D4); o contrário é coberto em tela-desenho.test.ts.
});

describe("Requisito: Câmera só no modo Mão", () => {
  it("test_modo_mouse_nao_liga_a_camera", async () => {
    tela.atualizar(estado());
    await esperarTudo();
    expect(camera.ligacoes).toBe(0);
  });

  it("test_mao_no_desenho_liga_e_ao_sair_desliga", async () => {
    modo.mudar("mao");
    tela.atualizar(estado());
    await esperarTudo();
    expect(camera.ligada).toBe(true);
    expect(tela.raiz.querySelector<HTMLElement>("[data-parte=miniatura]")?.hidden).toBe(false);
    tela.atualizar(estado({ etapa: "julgando" }));
    expect(camera.ligada).toBe(false);
  });

  it("test_voltar_para_mouse_desliga_a_camera", async () => {
    modo.mudar("mao");
    tela.atualizar(estado());
    await esperarTudo();
    modo.mudar("mouse");
    expect(camera.ligada).toBe(false);
    expect(tela.raiz.querySelector<HTMLElement>("[data-parte=miniatura]")?.hidden).toBe(true);
  });
});

describe("Requisito: Sem câmera, o jogo segue no Mouse", () => {
  it("test_permissao_negada_avisa_e_volta_ao_mouse", async () => {
    montar(falha({ codigo: "permissao_negada", detalhe: "negado" }));
    modo.mudar("mao");
    tela.atualizar(estado());
    await esperarTudo();
    expect(modo.valor).toBe("mouse");
    expect(tela.raiz.querySelector("[data-texto=aviso-camera]")?.textContent).toBe(
      "Câmera indisponível: desenhe com o mouse",
    );
  });
});

describe("Requisito: Detector da mão tenta de novo depois de falhar (spec desenho-com-a-mao)", () => {
  it("test_detector_que_falha_na_primeira_vez_carrega_na_segunda", async () => {
    let tentativas = 0;
    const criarDetector = (): Promise<Resultado<DetectorDeMao, ErroDaCamera>> => {
      tentativas += 1;
      const resultado: Resultado<DetectorDeMao, ErroDaCamera> =
        tentativas === 1 ? falha({ codigo: "modelo_indisponivel", detalhe: "rede caiu" }) : ok(semMao);
      return Promise.resolve(resultado);
    };
    const quadroParado: QuadroParaAMao = {
      usar: () => undefined,
      comecarEm: () => undefined,
      continuarEm: () => undefined,
      terminar: () => undefined,
      apontar: () => undefined,
    };
    const mao = new ModoMao(
      quadroParado,
      { camera: new CameraFalsa(), video: document.createElement("video"), criarDetector },
      () => undefined,
      () => undefined,
    );
    await mao.ligar();
    mao.desligar();
    await mao.ligar();
    expect(tentativas).toBe(2);
    expect(mao.miniatura.raiz.hidden).toBe(false);
  });

  // Spec desenho-com-a-mao, "Detector da mão tenta de novo depois de falhar" (14º ciclo, 402528b2, D24)
  it("test_criacao_que_lanca_erro_informa_falha_e_ligar_de_novo_tenta_outra_vez", async () => {
    let tentativas = 0;
    const criarDetector = (): Promise<Resultado<DetectorDeMao, ErroDaCamera>> => {
      tentativas += 1;
      return tentativas === 1 ? Promise.reject(new Error("wasm falhou")) : Promise.resolve(ok(semMao));
    };
    const camera = new CameraFalsa();
    const avisos: ErroDaCamera[] = [];
    const mao = new ModoMao(
      quadroParado(),
      { camera, video: document.createElement("video"), criarDetector },
      () => undefined,
      (erro) => avisos.push(erro),
    );
    await mao.ligar();
    expect(avisos.map((erro) => erro.codigo)).toEqual(["modelo_indisponivel"]);
    expect(mao.miniatura.raiz.hidden).toBe(true);
    await mao.ligar();
    expect(camera.ligacoes).toBe(2);
    expect(tentativas).toBe(2);
    expect(mao.miniatura.raiz.hidden).toBe(false);
  });

  it("test_carga_que_passa_do_tempo_limite_informa_falha_e_ligar_de_novo_tenta_outra_vez", async () => {
    vi.useFakeTimers();
    let tentativas = 0;
    const criarDetector = (): Promise<Resultado<DetectorDeMao, ErroDaCamera>> => {
      tentativas += 1;
      return tentativas === 1 ? new Promise(() => undefined) : Promise.resolve(ok(semMao));
    };
    const avisos: ErroDaCamera[] = [];
    const mao = new ModoMao(
      quadroParado(),
      { camera: new CameraFalsa(), video: document.createElement("video"), criarDetector },
      () => undefined,
      (erro) => avisos.push(erro),
    );
    const ligando = mao.ligar();
    await vi.advanceTimersByTimeAsync(TEMPO_LIMITE_DA_CARGA_DO_DETECTOR_MS);
    await ligando;
    expect(avisos.map((erro) => erro.codigo)).toEqual(["modelo_indisponivel"]);
    expect(mao.miniatura.raiz.hidden).toBe(true);
    await mao.ligar();
    expect(tentativas).toBe(2);
    expect(mao.miniatura.raiz.hidden).toBe(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });
});

function quadroParado(): QuadroParaAMao {
  return {
    usar: () => undefined,
    comecarEm: () => undefined,
    continuarEm: () => undefined,
    terminar: () => undefined,
    apontar: () => undefined,
  };
}

// Change duracao-modo-e-rankings (D5): quem perdeu a câmera termina a partida no ranking do mouse.
describe("Requisito: Fim da partida e placar (modo rebaixado pela câmera)", () => {
  it("test_camera_indisponivel_avisa_a_partida_que_virou_mouse", async () => {
    montar(falha({ codigo: "permissao_negada", detalhe: "negado" }));
    modo.mudar("mao");
    tela.atualizar(estado());
    await esperarTudo();
    expect(comandos.chamadas).toContain("modo:mouse");
  });
});

// A troca pelo seletor saiu (duracao-modo-e-rankings, D4); a forçada pela falta de câmera continua no meio da rodada.
describe("Requisito: Sem câmera, o jogo segue no Mouse (troca forçada no meio da rodada)", () => {
  it("test_trocar_no_meio_nao_apaga_nem_reinicia", async () => {
    tela.atualizar(estado({ segundosRestantes: 12 }));
    const canvas = tela.raiz.querySelector("canvas.quadro");
    canvas?.dispatchEvent(new PointerEvent("pointerdown", { clientX: 10, clientY: 10, pointerId: 1 }));
    canvas?.dispatchEvent(new PointerEvent("pointerup", { clientX: 50, clientY: 50, pointerId: 1 }));
    modo.mudar("mao");
    await esperarTudo();
    expect(tela.tracos).toHaveLength(1);
    expect(comandos.chamadas).not.toContain("limpar");
  });
});
