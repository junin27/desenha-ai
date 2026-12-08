import type { ErroDoClassificador } from "../../application/portas";
import { falha, ok, type Resultado } from "../../domain/resultado";

const DIGITOS_HEXADECIMAIS_POR_BYTE = 2;
const BASE_HEXADECIMAL = 16;

/**
 * Devolve os bytes da rede só se o SHA-256 bate com o gravado no build (change correcoes-da-passada-2-do-mantis,
 * D14): rede trocada na pasta do jogo deixa o classificador indisponível em vez de rodar um modelo qualquer.
 *
 * @example
 * const cnn = await redeConferida("cnn.onnx", bytes, shaDasRedes["cnn.onnx"]);
 */
export async function redeConferida(
  nome: string,
  bytes: Uint8Array<ArrayBuffer>,
  shaEsperado: string,
): Promise<Resultado<Uint8Array<ArrayBuffer>, ErroDoClassificador>> {
  const recebido = await sha256EmHexadecimal(bytes);
  if (recebido === shaEsperado) return ok(bytes);
  const detalhe = `${nome} tem SHA-256 ${recebido}; esperado ${shaEsperado} (rode scripts/copiar_modelos.sh)`;
  return falha({ codigo: "classificador_indisponivel", detalhe });
}

async function sha256EmHexadecimal(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const resumo = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(resumo, (byte) =>
    byte.toString(BASE_HEXADECIMAL).padStart(DIGITOS_HEXADECIMAIS_POR_BYTE, "0"),
  ).join("");
}
