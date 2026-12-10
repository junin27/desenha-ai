import { textoBloqueado } from "../domain/ze/bloqueio";
import { vaza } from "../domain/rodada/vazamento";
import { entradaCharada, lerCharada, lerFala, NIVEIS, type Nivel } from "../domain/ze/conversa";
import type { CharadaDaRodada } from "./estado-da-partida";
import type { ConsultaDoDicionario, ErroDeDicionario } from "../domain/dicionario/consulta";
import { falha, type Resultado } from "../domain/resultado";
import type { ModeloDoZe, NarradorDoJogo, OuvinteDaFala, ReservaDoZe } from "./portas";

/** Tempo que a charada do Zé espera o dicionário carregar; passado, a charada ao vivo vai para a reserva (D28). */
export const TEMPO_LIMITE_DO_DICIONARIO_MS = 5000;

export type DicionarioPendente = Promise<Resultado<ConsultaDoDicionario, ErroDeDicionario>>;

/** Espera o dicionário, mas não além do tempo limite: estourou, o resultado é falha (falha fechada). */
export async function esperarDicionario(
  pendente: DicionarioPendente,
): Promise<Resultado<ConsultaDoDicionario, ErroDeDicionario>> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const estouro = new Promise<Resultado<ConsultaDoDicionario, ErroDeDicionario>>((resolver) => {
    temporizador = setTimeout(() => {
      resolver(falhaDeTempo());
    }, TEMPO_LIMITE_DO_DICIONARIO_MS);
  });
  try {
    return await Promise.race([pendente, estouro]);
  } finally {
    clearTimeout(temporizador);
  }
}

function falhaDeTempo(): Resultado<ConsultaDoDicionario, ErroDeDicionario> {
  return falha({
    codigo: "dicionario_indisponivel",
    detalhe: `o dicionário não carregou em ${TEMPO_LIMITE_DO_DICIONARIO_MS} ms`,
  });
}

/** Rodada 1 fácil, 2 médio, 3 difícil: a partida fica mais desafiadora (decisão no design.md). */
export function nivelDaRodada(rodada: number): Nivel {
  return NIVEIS[Math.min(rodada, NIVEIS.length - 1)] ?? "fácil";
}

/**
 * Pede a charada ao Zé e cai na reserva se ele falhar, sair do formato ou vazar a palavra secreta
 * (spec `partida`, "Charada com reserva").
 *
 * @example
 * await obterCharada(narrador, reserva, "vaca", "fácil", aoLer); // { texto, origem: "ze" | "reserva" }
 */
export async function obterCharada(
  narrador: NarradorDoJogo,
  reserva: ReservaDoZe,
  categoria: string,
  nivel: Nivel,
  aoLer: OuvinteDaFala,
  dicionario: DicionarioPendente,
): Promise<CharadaDaRodada> {
  const doZe = await charadaDoZe(narrador, categoria, nivel, aoLer, dicionario);
  if (doZe !== undefined) return { texto: doZe.texto, origem: "ze", modelo: doZe.modelo };
  return { texto: reserva.charada(categoria), origem: "reserva" };
}

async function charadaDoZe(
  narrador: NarradorDoJogo,
  categoria: string,
  nivel: Nivel,
  aoLer: OuvinteDaFala,
  dicionario: DicionarioPendente,
): Promise<{ texto: string; modelo: ModeloDoZe | undefined } | undefined> {
  // sem dicionário a charada ao vivo não é conferida, então nem chega a pedir ao Zé (falha fechada, D28)
  const consulta = await esperarDicionario(dicionario);
  if (!consulta.ok) return undefined;
  const entrada = entradaCharada(categoria, nivel);
  if (!entrada.ok) return undefined;
  const resposta = await narrador.falar(entrada.valor, aoLer);
  if (!resposta.ok) return undefined;
  const fala = lerFala(resposta.valor.texto);
  const charada = fala.ok ? lerCharada(fala.valor.resposta) : fala;
  // palavrão na charada também cai na reserva (8º ciclo do Mantis, D11)
  if (!charada.ok || vaza(categoria, charada.valor, consulta.valor) || textoBloqueado(charada.valor))
    return undefined;
  return { texto: charada.valor, modelo: resposta.valor.modelo };
}
