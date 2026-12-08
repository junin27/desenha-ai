import * as ort from "onnxruntime-web/wasm";
import enderecoDoWasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import type { ErroDoClassificador } from "../../application/portas";
import { falha, ok, type Resultado } from "../../domain/resultado";
import { ClassificadorOnnx } from "./classificador-onnx";
import { executorDeSessao } from "./executor-de-rede";
import { redeConferida } from "./integridade-das-redes";
import shaDasRedes from "./sha256-das-redes.json";

type NomeDaRede = keyof typeof shaDasRedes;

/**
 * Cria as sessões da CNN e da LSTM no navegador (D4 do design). O `.wasm` entra no build pelo Vite
 * (`?url`), então nada é buscado fora do jogo; 1 thread dispensa *cross-origin isolation* no estande.
 * Cada rede só abre depois de conferido o SHA-256 gravado no build (correcoes-da-passada-2-do-mantis, D14).
 *
 * @example
 * const redes = await carregarRedesNoNavegador("modelos");
 */
export async function carregarRedesNoNavegador(
  pastaDosModelos: string,
): Promise<Resultado<ClassificadorOnnx, ErroDoClassificador>> {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { wasm: enderecoDoWasm };
  try {
    const cnn = await bytesConferidos(pastaDosModelos, "cnn.onnx");
    if (!cnn.ok) return cnn;
    const lstm = await bytesConferidos(pastaDosModelos, "lstm.onnx");
    if (!lstm.ok) return lstm;
    const sessaoCnn = await ort.InferenceSession.create(cnn.valor);
    const sessaoLstm = await ort.InferenceSession.create(lstm.valor);
    return ok(
      new ClassificadorOnnx(
        executorDeSessao(sessaoCnn, ort.Tensor),
        executorDeSessao(sessaoLstm, ort.Tensor),
      ),
    );
  } catch (erro) {
    const detalhe = `não deu para abrir ${pastaDosModelos}/cnn.onnx e lstm.onnx: ${String(erro)}`;
    return falha({ codigo: "classificador_indisponivel", detalhe });
  }
}

async function bytesConferidos(
  pastaDosModelos: string,
  nome: NomeDaRede,
): Promise<Resultado<Uint8Array<ArrayBuffer>, ErroDoClassificador>> {
  const resposta = await fetch(`${pastaDosModelos}/${nome}`);
  if (!resposta.ok) {
    return falha({
      codigo: "classificador_indisponivel",
      detalhe: `${nome}: HTTP ${resposta.status}; esperado 200`,
    });
  }
  return redeConferida(nome, new Uint8Array(await resposta.arrayBuffer()), shaDasRedes[nome]);
}
