import type { Desenho } from "../domain/desenho/desenho";
import type { PontosDaMao } from "../domain/mao/pontos";
import type { Resultado } from "../domain/resultado";
import type { PartidaNoPlacar } from "../domain/rodada/pontuacao";
import type { Veredito } from "../domain/rodada/veredito";
import type { LeituraParcial, Nivel } from "../domain/ze/conversa";
import type { DuracaoDaRodada } from "../domain/rodada/duracao";
import type { ModoDeDesenho } from "../domain/rodada/modo-de-desenho";

/**
 * Portas da aplicação (D1 do design da change jogo-web). Cada uma tem um adaptador real em
 * `infrastructure/` e um dublê nomeado nos testes; a aplicação só conhece estas interfaces.
 */

/** Probabilidades das 30 categorias, na ordem de `classes.json`. */
export interface ProbabilidadesDasRedes {
  readonly cnn: readonly number[];
  readonly lstm: readonly number[];
  /** Quanto cada rede levou, quando o adaptador mede (painel técnico). */
  readonly milissegundos?: { readonly cnn: number; readonly lstm: number };
}

export interface ErroDoClassificador {
  readonly codigo: "classificador_indisponivel";
  readonly detalhe: string;
}

/** Executa a CNN e a LSTM num desenho já preparado (normalizado e simplificado). */
export interface ClassificadorDeDesenho {
  classificar(desenho: Desenho): Promise<Resultado<ProbabilidadesDasRedes, ErroDoClassificador>>;
}

/** Qual SLM responde: o Zé destilado (fine-tuning) ou o Qwen3 base, para comparação (bancada-do-ze). */
export type ModeloDoZe = "destilado" | "base";

/** Charada do banco revisado (D31) e o modelo que a gerou. */
export interface CharadaDoBanco {
  readonly texto: string;
  readonly modelo: ModeloDoZe;
}

/**
 * Banco de charadas que o Zé gerou e o time revisou (D31). Devolve as charadas da categoria e do nível em ordem
 * sorteada, para a rodada tentar a próxima quando uma vazar; lista vazia quando não há nenhuma.
 */
export interface BancoDeCharadas {
  charadas(categoria: string, nivel: Nivel): readonly CharadaDoBanco[];
}

/** Texto completo gerado pelo Zé e a velocidade medida pelo próprio servidor. */
export interface FalaFinal {
  readonly texto: string;
  readonly tokens: number;
  readonly tokensPorSegundo: number;
  /** Quem gerou a fala, quando o narrador alterna modelos (bancada-do-ze). */
  readonly modelo?: ModeloDoZe;
}

export interface ErroDoNarrador {
  readonly codigo: "narrador_indisponivel" | "narrador_lento";
  readonly detalhe: string;
}

export type OuvinteDaFala = (leitura: LeituraParcial) => void;

/** Conversa com o SLM: recebe a entrada da tarefa e informa a leitura parcial a cada pedaço. */
export interface NarradorDoJogo {
  /** `sinal` cancela o pedido em andamento (o visitante saiu da conversa com o Zé antes da resposta). */
  falar(
    entrada: string,
    aoLer: OuvinteDaFala,
    sinal?: AbortSignal,
  ): Promise<Resultado<FalaFinal, ErroDoNarrador>>;
}

export interface RepositorioDePlacar {
  ler(): readonly PartidaNoPlacar[];
  gravar(partida: PartidaNoPlacar): void;
  zerar(): void;
}

/** Função que, chamada, cancela o agendamento. */
export type Cancelamento = () => void;

export interface Relogio {
  /** Horário em milissegundos (`Date.now()`): vai para o placar. */
  agora(): number;
  /** Relógio monotônico de alta precisão, em milissegundos: só para medir durações (painel técnico). */
  instante(): number;
  aCada(milissegundos: number, tarefa: () => void): Cancelamento;
}

export interface Sorteador {
  embaralhar<T>(lista: readonly T[]): T[];
}

/** Falas de reserva usadas quando o Zé falha, demora, sai do formato ou vaza a palavra. */
export interface ReservaDoZe {
  charada(categoria: string): string;
  narracao(veredito: Veredito, desafio: string, primeiroPalpite: string): string;
  /** Resposta do "Pergunte ao Zé" quando ele falha (bancada-do-ze). */
  resposta(): string;
  /** Resposta educada para pergunta bloqueada; o Zé nem é chamado. */
  respostaBloqueada(): string;
}

/** Voz do Zé (bancada-do-ze): só fala com voz local em português; sem ela, fica indisponível. */
export interface VozDoZe {
  disponivel(): boolean;
  /** Avisa quando as vozes do sistema terminam de carregar (podem chegar depois de abrir o jogo). */
  aoMudarDisponibilidade(ouvinte: (disponivel: boolean) => void): Cancelamento;
  falar(texto: string): void;
  calar(): void;
}

/** Escolhas da organização que valem entre recarregamentos da página (bancada-do-ze). */
export interface PreferenciasDoEstande {
  /** `undefined` quando ninguém escolheu ainda. */
  vozLigada(): boolean | undefined;
  gravarVozLigada(ligada: boolean): void;
}

/** Preferências do desenho no navegador do estande: som do lápis, modo Mouse/Mão e duração da rodada. */
export interface PreferenciasDoDesenho {
  somLigado(): boolean;
  gravarSomLigado(ligado: boolean): void;
  modo(): ModoDeDesenho;
  gravarModo(modo: ModoDeDesenho): void;
  duracao(): DuracaoDaRodada;
  gravarDuracao(duracao: DuracaoDaRodada): void;
}

/** Por que a câmera não ligou (spec `desenho-com-a-mao`, "Sem câmera, o jogo segue no Mouse"). */
export interface ErroDaCamera {
  readonly codigo: "sem_camera" | "permissao_negada" | "modelo_indisponivel";
  readonly detalhe: string;
}

/** Webcam do estande: liga só no desenho em modo Mão e desliga ao sair. */
export interface CameraDoEstande {
  ligar(): Promise<Resultado<void, ErroDaCamera>>;
  desligar(): void;
}

/** Rede de visão que acha os 21 pontos da primeira mão no quadro atual da câmera. */
export interface DetectorDeMao {
  detectar(instanteMs: number): PontosDaMao | undefined;
}
