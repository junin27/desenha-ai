import type { Desenho } from "../domain/desenho/desenho";
import { prepararDesenhoCapturado } from "../domain/desenho/simplificacao";
import { DURACAO_PADRAO, type DuracaoDaRodada } from "../domain/rodada/duracao";
import type { ModoDeDesenho } from "../domain/rodada/modo-de-desenho";
import { pontosDaPartida, RODADAS_POR_PARTIDA } from "../domain/rodada/pontuacao";
import { apelidoDaPartida } from "./apelido";
import { deveEncerrarAntes } from "../domain/rodada/veredito";
import type { LeituraParcial } from "../domain/ze/conversa";
import { type DicionarioPendente, nivelDaRodada, obterCharada } from "./charada-da-rodada";
import {
  esperaEsgotada,
  fracaoDoTempo,
  INTERVALO_DO_CRONOMETRO_MS,
  segundosDecorridos,
  segundosRestantes,
} from "./cronometro";
import { FilaDePalpites } from "./fila-de-palpites";
import { julgarRodada } from "./julgamento-da-rodada";
import { montarPalpite } from "./palpite";
import { TravaDaFalaAoVivo } from "./trava-da-fala-ao-vivo";

const DESENHO_COMPLETO = 1;
import { ESTADO_INICIAL, type EstadoDaPartida } from "./estado-da-partida";
import type {
  BancoDeCharadas,
  Cancelamento,
  ClassificadorDeDesenho,
  NarradorDoJogo,
  Relogio,
  RepositorioDePlacar,
  ReservaDoZe,
  Sorteador,
} from "./portas";

export interface DependenciasDaPartida {
  readonly classificador: ClassificadorDeDesenho;
  readonly narrador: NarradorDoJogo;
  readonly placar: RepositorioDePlacar;
  readonly relogio: Relogio;
  readonly sorteador: Sorteador;
  readonly reserva: ReservaDoZe;
  /** Charadas que o Zé gerou e o time revisou (D31); a rodada não pede charada ao modelo ao vivo. */
  readonly banco: BancoDeCharadas;
  readonly dicionario: DicionarioPendente;
}

export interface ConfiguracaoDaPartida {
  /** Nomes em português das 30 categorias, na ordem de `classes.json`. */
  readonly categorias: readonly string[];
  /** `w_cnn` de `classes.json`. */
  readonly pesoDaCnn: number;
}

/** O que o visitante escolhe na tela do apelido; o que faltar fica no padrão (20 s, Mouse). */
export interface EscolhaDaPartida {
  readonly duracao?: DuracaoDaRodada;
  readonly modo?: ModoDeDesenho;
}

export type OuvinteDaPartida = (estado: EstadoDaPartida) => void;

/**
 * Máquina de estados da partida (D2 do design da change jogo-web). Cada comando troca o retrato imutável
 * do estado e avisa os ouvintes; comandos fora da etapa certa são ignorados, porque a tela pode
 * repetir cliques.
 *
 * @example
 * await partida.comecar("Ana"); // etapa "charada"
 */
export class Partida {
  private estadoAtual: EstadoDaPartida = ESTADO_INICIAL;
  private readonly ouvintes = new Set<OuvinteDaPartida>();
  private inicioDaEtapaMs = 0;
  private primeiroTracoMs: number | undefined;
  private pararCronometro: Cancelamento = () => undefined;
  private readonly travaDaFala = new TravaDaFalaAoVivo();
  private julgamento: Promise<void> = Promise.resolve();
  private readonly filaDePalpites: FilaDePalpites;

  constructor(
    private readonly dependencias: DependenciasDaPartida,
    private readonly configuracao: ConfiguracaoDaPartida,
  ) {
    this.filaDePalpites = new FilaDePalpites(dependencias.relogio);
  }

  get estado(): EstadoDaPartida {
    return this.estadoAtual;
  }

  aoMudar(ouvinte: OuvinteDaPartida): Cancelamento {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  }

  async comecar(nome: string, escolha: EscolhaDaPartida = {}): Promise<void> {
    if (this.estadoAtual.etapa !== "inicio") return;
    const limpo = apelidoDaPartida(nome);
    if (!limpo.ok) {
      this.mudar({ erro: limpo.erro });
      return;
    }
    const indices = this.configuracao.categorias.map((_, indice) => indice);
    const categorias = this.dependencias.sorteador.embaralhar(indices).slice(0, RODADAS_POR_PARTIDA);
    const { duracao = DURACAO_PADRAO, modo = "mouse" } = escolha;
    this.mudar({ ...ESTADO_INICIAL, nome: limpo.valor, categorias, duracao, modo });
    await this.iniciarRodada(0);
  }

  /** Espera o que a partida disparou sozinha (fim do tempo, julgamento); usado pelos testes e pela tela. */
  aguardar(): Promise<void> {
    return this.julgamento;
  }

  desenhar(): void {
    if (this.estadoAtual.etapa !== "charada" || this.estadoAtual.charada === undefined) return;
    this.inicioDaEtapaMs = this.dependencias.relogio.agora();
    this.primeiroTracoMs = undefined;
    this.filaDePalpites.descartarPendentes();
    this.mudar({
      etapa: "desenhando",
      segundosRestantes: this.limiteEmSegundos(),
      segundosDecorridos: 0,
      palpite: undefined,
    });
    this.pararCronometro = this.dependencias.relogio.aCada(INTERVALO_DO_CRONOMETRO_MS, () => {
      this.conferirTempo();
    });
  }

  /**
   * Recebe o desenho inteiro capturado até agora e atualiza o palpite das redes. Durante o traço
   * (`tracoTerminado` falso) os pedidos são limitados; só o palpite mais recente vale (D3).
   */
  async registrarTraco(desenho: Desenho, tracoTerminado = true): Promise<void> {
    if (this.estadoAtual.etapa !== "desenhando") return;
    this.primeiroTracoMs ??= this.dependencias.relogio.agora();
    const geracao = this.filaDePalpites.pedir(tracoTerminado);
    if (geracao === undefined) return;
    const probabilidades = await this.dependencias.classificador.classificar(
      prepararDesenhoCapturado(desenho),
    );
    // A etapa pode ter mudado enquanto as redes calculavam (tempo esgotado, "Pronto", novo traço).
    if (!this.estaDesenhando() || !this.filaDePalpites.aindaVale(geracao) || !probabilidades.ok) return;
    const palpite = montarPalpite(probabilidades.valor, this.configuracao.pesoDaCnn);
    if (palpite === undefined) return;
    this.mudar({ palpite });
    // Na vitória antecipada o Zé fica sabendo que as redes viram só parte do desenho (D8 do design).
    if (this.venceuAntes(palpite.ensemble)) await this.encerrarDesenho(this.fracaoDoTempoUsado());
  }

  /**
   * O modo mudou durante a partida: só acontece quando a câmera falha e o jogo volta para o mouse. A partida
   * passa a contar como "mouse" (D5); fora da partida, não há o que registrar.
   */
  registrarModo(modo: ModoDeDesenho): void {
    if (this.estadoAtual.etapa === "inicio" || this.estadoAtual.etapa === "fim") return;
    if (modo === "mouse") this.mudar({ modo });
  }

  /** Botão "Limpar": apaga o palpite, mas o cronômetro segue (spec `interface-do-jogo`). */
  limparDesenho(): void {
    if (this.estadoAtual.etapa !== "desenhando") return;
    this.filaDePalpites.descartarPendentes();
    this.mudar({ palpite: undefined });
  }

  async pronto(): Promise<void> {
    await this.encerrarDesenho();
  }

  async proximaRodada(): Promise<void> {
    if (this.estadoAtual.etapa !== "resultado") return;
    const proxima = this.estadoAtual.rodada + 1;
    if (proxima < RODADAS_POR_PARTIDA) {
      await this.iniciarRodada(proxima);
      return;
    }
    this.terminar();
  }

  novaPartida(): void {
    this.mudar(ESTADO_INICIAL);
  }

  private async iniciarRodada(rodada: number): Promise<void> {
    this.mudar({ etapa: "charada", rodada, charada: undefined });
    const { banco, reserva, dicionario } = this.dependencias;
    const categoria = this.nomeDaCategoria(rodada);
    this.travaDaFala.reiniciar();
    const charada = await obterCharada(banco, reserva, categoria, nivelDaRodada(rodada), dicionario);
    this.mudar({ charada, falaAoVivo: undefined });
  }

  /** Soma as rodadas e grava no placar (spec `partida`, "Fim da partida e placar"). */
  private terminar(): void {
    const { nome, resultados, modo } = this.estadoAtual;
    const total = pontosDaPartida(resultados.map((resultado) => resultado.pontos));
    this.dependencias.placar.gravar({
      nome,
      pontos: total,
      terminadaEmMs: this.dependencias.relogio.agora(),
      modo,
    });
    this.mudar({ etapa: "fim", total });
  }

  private conferirTempo(): void {
    const agora = this.dependencias.relogio.agora();
    if (this.primeiroTracoMs === undefined) {
      if (esperaEsgotada(this.inicioDaEtapaMs, agora, this.estadoAtual.duracao)) void this.encerrarDesenho();
      return;
    }
    const tempo = this.tempoDaRodada(agora);
    this.mudar(tempo);
    if (this.estadoAtual.duracao.tipo === "limitada" && tempo.segundosRestantes <= 0)
      void this.encerrarDesenho();
  }

  /** Restantes (limitada) e decorridos desde o primeiro traço; antes dele, o relógio não andou. */
  private tempoDaRodada(agora: number): { segundosRestantes: number; segundosDecorridos: number } {
    if (this.primeiroTracoMs === undefined) return { segundosRestantes: 0, segundosDecorridos: 0 };
    return {
      segundosRestantes: segundosRestantes(this.primeiroTracoMs, agora, this.limiteEmSegundos()),
      segundosDecorridos: segundosDecorridos(this.primeiroTracoMs, agora),
    };
  }

  /** Limite da duração escolhida; a ilimitada não tem, e o valor fica 0 sem ser usado pela tela. */
  private limiteEmSegundos(): number {
    const { duracao } = this.estadoAtual;
    return duracao.tipo === "limitada" ? duracao.segundos : 0;
  }

  private venceuAntes(ensemble: readonly number[]): boolean {
    if (this.primeiroTracoMs === undefined) return false;
    const decorridos = segundosDecorridos(this.primeiroTracoMs, this.dependencias.relogio.agora());
    const encerrar = deveEncerrarAntes(this.categoriaDaRodada(), ensemble, decorridos);
    return encerrar.ok && encerrar.valor;
  }

  /** Sai do desenho uma vez só, venha o fim do tempo, a vitória antecipada ou o "Pronto". */
  private encerrarDesenho(fracaoDoDesenho = DESENHO_COMPLETO): Promise<void> {
    if (this.estadoAtual.etapa !== "desenhando") return this.julgamento;
    this.pararCronometro();
    const agora = this.dependencias.relogio.agora();
    this.mudar({ etapa: "julgando", ...this.tempoDaRodada(agora) });
    this.julgamento = this.julgar(fracaoDoDesenho);
    return this.julgamento;
  }

  private async julgar(fracaoDoDesenho: number): Promise<void> {
    const { estadoAtual } = this;
    const rodada = {
      categoria: this.categoriaDaRodada(),
      nomesDasCategorias: this.configuracao.categorias,
      palpite: estadoAtual.palpite,
      segundosRestantes: estadoAtual.segundosRestantes,
      segundosGastos: estadoAtual.segundosDecorridos,
      fracaoDoDesenho,
    };
    const { narrador, reserva } = this.dependencias;
    this.travaDaFala.reiniciar();
    const resultado = await julgarRodada(narrador, reserva, rodada, this.mostrarFala);
    this.mudar({
      etapa: "resultado",
      falaAoVivo: undefined,
      resultados: [...estadoAtual.resultados, resultado],
    });
  }

  private fracaoDoTempoUsado(): number {
    const agora = this.dependencias.relogio.agora();
    return this.primeiroTracoMs === undefined
      ? DESENHO_COMPLETO
      : fracaoDoTempo(this.primeiroTracoMs, agora, this.estadoAtual.duracao);
  }

  private estaDesenhando(): boolean {
    return this.estadoAtual.etapa === "desenhando";
  }

  private categoriaDaRodada(): number {
    return this.estadoAtual.categorias[this.estadoAtual.rodada] ?? 0;
  }

  private nomeDaCategoria(rodada: number): string {
    const indice = this.estadoAtual.categorias[rodada] ?? 0;
    return this.configuracao.categorias[indice] ?? "";
  }

  /** Repassa à tela o que o Zé está gerando (charada ou narração). */
  private readonly mostrarFala = (falaAoVivo: LeituraParcial): void => {
    // Mesma trava do chat: bloqueou, a fala ao vivo some até a próxima fala (D11).
    const visivel = this.travaDaFala.receber(falaAoVivo);
    if (visivel !== this.estadoAtual.falaAoVivo) this.mudar({ falaAoVivo: visivel });
  };

  private mudar(alteracao: Partial<EstadoDaPartida>): void {
    this.estadoAtual = { ...this.estadoAtual, ...alteracao };
    for (const ouvinte of this.ouvintes) ouvinte(this.estadoAtual);
  }
}
