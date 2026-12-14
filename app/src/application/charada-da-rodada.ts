import { textoBloqueado } from "../domain/ze/bloqueio";
import { vaza } from "../domain/rodada/vazamento";
import { NIVEIS, type Nivel } from "../domain/ze/conversa";
import type { CharadaDaRodada } from "./estado-da-partida";
import type { ConsultaDoDicionario, ErroDeDicionario } from "../domain/dicionario/consulta";
import { falha, type Resultado } from "../domain/resultado";
import type { BancoDeCharadas, ReservaDoZe } from "./portas";

/** Tempo que a rodada espera o dicionário carregar para conferir a charada do banco; passado, vai para a reserva (D28). */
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
 * Conferência final de uma charada antes de ir para a tela (D31, com D28 e D11): a palavra secreta não aparece,
 * nem pelo dicionário nem por disfarce, e nenhum termo da lista de bloqueio entra. O banco já passou pelo build;
 * esta conferência é a defesa em profundidade no jogo.
 */
export function charadaPassaConferencia(
  categoria: string,
  texto: string,
  consulta: ConsultaDoDicionario,
): boolean {
  return !vaza(categoria, texto, consulta) && !textoBloqueado(texto);
}

/**
 * Sorteia a charada da rodada no banco revisado do Zé (D31). Sem dicionário, a conferência não roda, então vale
 * a reserva; sem charada do banco que passe, também. O narrador não é chamado: a charada aparece sem esperar o modelo.
 *
 * @example
 * await obterCharada(banco, reserva, "vaca", "fácil", dicionario); // { texto, origem: "ze" | "reserva" }
 */
export async function obterCharada(
  banco: BancoDeCharadas,
  reserva: ReservaDoZe,
  categoria: string,
  nivel: Nivel,
  dicionario: DicionarioPendente,
): Promise<CharadaDaRodada> {
  const doBanco = await charadaDoBanco(banco, categoria, nivel, dicionario);
  if (doBanco !== undefined) return { texto: doBanco.texto, origem: "ze", modelo: doBanco.modelo };
  return { texto: reserva.charada(categoria), origem: "reserva" };
}

async function charadaDoBanco(
  banco: BancoDeCharadas,
  categoria: string,
  nivel: Nivel,
  dicionario: DicionarioPendente,
): Promise<{ texto: string; modelo: CharadaDaRodada["modelo"] } | undefined> {
  // sem dicionário nem a charada do banco é conferida, então a rodada vai direto para a reserva (falha fechada, D28)
  const consulta = await esperarDicionario(dicionario);
  if (!consulta.ok) return undefined;
  return banco
    .charadas(categoria, nivel)
    .find((candidata) => charadaPassaConferencia(categoria, candidata.texto, consulta.valor));
}
