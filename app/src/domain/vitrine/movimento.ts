/** Posição (segundos de história) e velocidade (segundos de história por segundo de relógio) do tempo da vitrine. */
export interface EstadoDoMovimento {
  readonly posicao: number;
  readonly velocidade: number;
}

/**
 * Tempo que a mola leva para "pegar" o alvo: define quanto a passagem demora para acelerar e para frear
 * (spec "Passagem acelera e freia"; o usuário achou secos os zooms com velocidade constante, 30/11/2026).
 */
const TEMPO_DE_SUAVIZACAO = 0.3;
/** Mais perto que isso do alvo, e quase parado, o movimento pousa nele (a mola só chegaria assintoticamente). */
const DISTANCIA_DE_POUSO = 1e-4;
const VELOCIDADE_DE_POUSO = 1e-2;

/**
 * Um quadro de uma mola criticamente amortecida com velocidade máxima (a "SmoothDamp" de motores de jogo):
 * sai do repouso devagar, acelera até `velocidadeMaxima`, freia ao chegar e nunca passa do alvo.
 */
export function aproximar(
  estado: EstadoDoMovimento,
  alvo: number,
  dt: number,
  velocidadeMaxima: number,
): EstadoDoMovimento {
  if (dt <= 0) return estado;
  const omega = 2 / TEMPO_DE_SUAVIZACAO;
  const x = omega * dt;
  // aproximação de Padé de exp(-x): estável mesmo com quadros longos
  const decaimento = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const maiorDistancia = velocidadeMaxima * TEMPO_DE_SUAVIZACAO;
  const distancia = Math.min(maiorDistancia, Math.max(-maiorDistancia, estado.posicao - alvo));
  const alvoAlcancavel = estado.posicao - distancia;
  const impulso = (estado.velocidade + omega * distancia) * dt;
  const velocidade = (estado.velocidade - omega * impulso) * decaimento;
  const posicao = alvoAlcancavel + (distancia + impulso) * decaimento;
  return pousar({ posicao, velocidade }, estado.posicao, alvo);
}

/** Não passa do alvo e pousa nele quando já está colado e quase parado. */
function pousar(novo: EstadoDoMovimento, antes: number, alvo: number): EstadoDoMovimento {
  const passou = alvo - antes > 0 === novo.posicao > alvo;
  const colado =
    Math.abs(alvo - novo.posicao) < DISTANCIA_DE_POUSO && Math.abs(novo.velocidade) < VELOCIDADE_DE_POUSO;
  return passou || colado ? { posicao: alvo, velocidade: 0 } : novo;
}
