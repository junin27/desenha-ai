import { CAPITULOS, type IdDoCapitulo } from "../../domain/vitrine/capitulos";
import { aproximar, type EstadoDoMovimento } from "../../domain/vitrine/movimento";

/**
 * Onde cada capítulo começa na linha do tempo da vitrine, em segundos (o roteiro aprovado no protótipo 16).
 * A transição para um capítulo começa ~1,5 s antes do início dele.
 */
export const INICIO_DOS_CAPITULOS: Readonly<Record<IdDoCapitulo, number>> = {
  abertura: 0,
  jogo: 6.2,
  desenho: 13,
  cnn: 20.3,
  lstm: 27.3,
  ze: 34.3,
  destilacao: 41.3,
  qlora: 48.3,
  quantizacao: 55.3,
  engenharia: 62.3,
  convite: 69.3,
};
export const DURACAO_DA_HISTORIA = 75;

/**
 * Quando o portal termina, a tela nova fica só com a cor do objeto por este tempo; depois os elementos do capítulo
 * nascem dela (pedido do usuário em 27/11: "primeiro a tela sem nada e, depois de 1 s, os elementos").
 */
export const ATRASO_DA_CARGA = 1;
/** Onde as entradas de cada capítulo começam: o portal termina no início do capítulo, mais o atraso da carga. */
export const INICIO_DAS_ENTRADAS: Readonly<Record<IdDoCapitulo, number>> = Object.fromEntries(
  Object.entries(INICIO_DOS_CAPITULOS).map(([id, t]) => [id, id === "abertura" ? t : t + ATRASO_DA_CARGA]),
) as Record<IdDoCapitulo, number>;

/**
 * Paradas da história (spec "Avançar e voltar a história"): uma por capítulo, logo antes do portal que leva ao
 * seguinte (os tempos dos portais estão em `PORTAIS`, em animacao-da-vitrine.ts); a última é o fim do convite.
 */
export const PARADAS_DOS_CAPITULOS: readonly number[] = [
  4.45,
  11.25,
  18.55,
  25.55,
  32.55,
  39.55,
  46.55,
  53.55,
  60.55,
  67.55,
  DURACAO_DA_HISTORIA,
];
/**
 * Velocidade máxima, em segundos de história por segundo de relógio: entrada da abertura, passagem para a frente
 * (tecla, toque e rodinha: o portal de 1,7 s leva cerca de 1 s, com a aceleração e a freada) e para trás.
 */
const VELOCIDADE_DA_ENTRADA = 1;
const VELOCIDADE_PARA_A_FRENTE = 1.8;
const VELOCIDADE_PARA_TRAS = 2.5;
/** Quadro mais longo considerado: uma engasgada do navegador não faz a passagem pular um pedaço. */
const MAIOR_QUADRO_EM_SEGUNDOS = 1 / 60;
/** Rodinha para baixo (spec "Rodinha volta a história"): segundos de história por pixel girado (0,5 s a cada 100 px). */
const SEGUNDOS_POR_PIXEL_DA_RODA = 0.005;
/** Giros com menos que isso entre si são o mesmo gesto (a inércia do touchpad não pula capítulo). */
const PAUSA_ENTRE_GESTOS_MS = 400;
/** Folga para comparar tempos da história (o movimento pousa exatamente no alvo). */
const FOLGA = 1e-6;
/** Depois disso, a partir do início do capítulo, as entradas já terminaram e nada anda até a parada. */
const FIM_DAS_ENTRADAS = 3 + ATRASO_DA_CARGA;

/** Trechos sem animação de cada capítulo (do fim das entradas até a parada): a rodinha passa direto por eles. */
const TRECHOS_PARADOS: readonly (readonly [number, number])[] = CAPITULOS.slice(1).map(({ id }, i) => [
  INICIO_DOS_CAPITULOS[id] + FIM_DAS_ENTRADAS,
  PARADAS_DOS_CAPITULOS[i + 1] ?? DURACAO_DA_HISTORIA,
]);

/** Se o tempo cair num trecho parado, pula para a borda dele no sentido do giro. */
export function atravessarTrechoParado(segundos: number, paraFrente: boolean): number {
  const trecho = TRECHOS_PARADOS.find(([inicio, fim]) => segundos > inicio && segundos < fim);
  if (trecho === undefined) return segundos;
  return paraFrente ? trecho[1] : trecho[0];
}
/**
 * Portal de cada capítulo, da parada dele até o começo das entradas do seguinte (portal e segundo de tela vazia):
 * a rodinha nunca deixa a história parada aí dentro (spec "Rodinha volta a história").
 */
const ZONAS_DOS_PORTAIS: readonly (readonly [number, number])[] = CAPITULOS.slice(1).map(({ id }, i) => [
  PARADAS_DOS_CAPITULOS[i] ?? 0,
  INICIO_DAS_ENTRADAS[id],
]);

/** Voltando, cair dentro de um portal leva à parada antes dele: o portal volta inteiro. */
function voltarPeloPortal(segundos: number): number {
  const zona = ZONAS_DOS_PORTAIS.find(([inicio, fim]) => segundos > inicio && segundos < fim);
  return zona === undefined ? segundos : zona[0];
}
/**
 * Dentro de um trecho parado nada muda na tela: o tempo salta até a borda dele no sentido do alvo, para a história
 * já estar na parada quando os elementos terminam de entrar (spec "Limites da rodinha", sem tempo morto).
 */
function saltarTrechoParado(movimento: EstadoDoMovimento, alvo: number): EstadoDoMovimento {
  const posicao = atravessarTrechoParado(movimento.posicao, alvo > movimento.posicao);
  if (posicao === movimento.posicao) return movimento;
  return Math.abs(posicao - alvo) < FOLGA ? { posicao: alvo, velocidade: 0 } : { ...movimento, posicao };
}
const PIXELS_DO_GESTO_DE_TOQUE = 50;

export function capituloEm(segundos: number): IdDoCapitulo {
  let atual: IdDoCapitulo = "abertura";
  for (const { id } of CAPITULOS) if (segundos >= INICIO_DOS_CAPITULOS[id]) atual = id;
  return atual;
}

/**
 * Tempo da história a cada quadro. Cada gesto move o alvo para a parada do capítulo seguinte (ou anterior) e o
 * tempo vai até ela acelerando e freando, sem saltos (spec "Passagem acelera e freia"); sem gesto, a história fica
 * parada (spec "História só anda com o visitante"). No começo, a abertura toca as entradas até a primeira parada.
 */
export class ControleDaHistoria {
  private alvo = PARADAS_DOS_CAPITULOS[0] ?? 0;
  private movimento: EstadoDoMovimento = { posicao: 0, velocidade: 0 };
  private velocidade = VELOCIDADE_DA_ENTRADA;
  private ultimoPasso: number | undefined;
  private ultimoGiro: number | undefined;

  constructor(private readonly agoraMs: () => number) {}

  get segundos(): number {
    return this.movimento.posicao;
  }

  avancarCapitulo(): void {
    const proxima = PARADAS_DOS_CAPITULOS.find((parada) => parada > this.alvo + 1e-6);
    if (proxima === undefined) return;
    this.alvo = proxima;
    this.velocidade = VELOCIDADE_PARA_A_FRENTE;
  }

  voltarCapitulo(): void {
    const anterior = [...PARADAS_DOS_CAPITULOS].reverse().find((parada) => parada < this.alvo - 1e-6);
    // na abertura não há capítulo anterior: voltar ao segundo 0 desfazia o título e deixava a tela vazia
    if (anterior === undefined) return;
    this.alvo = anterior;
    this.velocidade = VELOCIDADE_PARA_TRAS;
  }

  /**
   * Rodinha para cima: a passagem inteira até a parada seguinte; os giros de um mesmo gesto não pulam capítulo,
   * mas um gesto novo vale na hora, como a tecla. Para baixo: desfaz na medida do giro e volta inteiro pelo portal.
   */
  rodinha(deltaY: number): void {
    if (deltaY === 0) return;
    const agora = this.agoraMs();
    const gestoNovo = this.ultimoGiro === undefined || agora - this.ultimoGiro >= PAUSA_ENTRE_GESTOS_MS;
    this.ultimoGiro = agora;
    // girar para cima (deltaY < 0) avança, para baixo volta (pedido do usuário, 27/11/2026)
    if (deltaY < 0) this.avancarPelaRodinha(gestoNovo);
    else this.voltarPelaRodinha(deltaY);
  }

  private avancarPelaRodinha(gestoNovo: boolean): void {
    // giro do mesmo gesto com a passagem em andamento: já está indo para a parada certa
    if (!gestoNovo && this.alvo > this.segundos + FOLGA) return;
    this.avancarCapitulo();
  }

  private voltarPelaRodinha(deltaY: number): void {
    // já voltando por um portal até uma parada: giros a mais não voltam outro capítulo
    const voltandoAUmaParada = this.segundos > this.alvo + FOLGA && PARADAS_DOS_CAPITULOS.includes(this.alvo);
    if (voltandoAUmaParada) return;
    const primeiraParada = PARADAS_DOS_CAPITULOS[0] ?? 0;
    const desejado = Math.max(
      primeiraParada,
      Math.min(this.alvo, this.segundos) - deltaY * SEGUNDOS_POR_PIXEL_DA_RODA,
    );
    this.alvo = voltarPeloPortal(atravessarTrechoParado(desejado, false));
    this.velocidade = VELOCIDADE_PARA_TRAS;
  }

  /** Volta ao segundo 0 e toca de novo a entrada da abertura até a primeira parada. */
  recomecar(): void {
    this.movimento = { posicao: 0, velocidade: 0 };
    this.alvo = PARADAS_DOS_CAPITULOS[0] ?? 0;
    this.velocidade = VELOCIDADE_DA_ENTRADA;
  }

  irPara(segundos: number): void {
    this.alvo = Math.min(DURACAO_DA_HISTORIA, Math.max(0, segundos));
    this.movimento = { posicao: this.alvo, velocidade: 0 };
  }

  /** Avança um quadro e devolve o tempo da história. */
  passo(): number {
    const agora = this.agoraMs();
    const dt =
      this.ultimoPasso === undefined
        ? 0
        : Math.min(MAIOR_QUADRO_EM_SEGUNDOS, (agora - this.ultimoPasso) / 1000);
    this.ultimoPasso = agora;
    this.movimento = saltarTrechoParado(aproximar(this.movimento, this.alvo, dt, this.velocidade), this.alvo);
    return this.movimento.posicao;
  }
}

/** Liga rodinha, teclas e toque ao controle. A página nunca rola: a rodinha é consumida. */
export function ligarEntrada(alvo: EventTarget, controle: ControleDaHistoria, ativa: () => boolean): void {
  alvo.addEventListener(
    "wheel",
    (evento) => {
      if (!ativa()) return;
      const deltaY = (evento as WheelEvent).deltaY;
      // capítulo com texto para rolar nessa direção (celular): quem rola é o navegador (achado 02 da auditoria)
      if (aindaRola(evento.target, Math.sign(deltaY))) return;
      evento.preventDefault();
      controle.rodinha(deltaY);
    },
    { passive: false },
  );
  alvo.addEventListener("keydown", (evento) => {
    const tecla = evento as KeyboardEvent;
    if (!ativa() || (tecla.target as HTMLElement | null)?.tagName === "INPUT") return;
    const sentido = DIRECAO_DA_TECLA[tecla.key];
    if (sentido === undefined) return;
    tecla.preventDefault();
    if (sentido > 0) controle.avancarCapitulo();
    else controle.voltarCapitulo();
  });
  ligarToque(alvo, controle, ativa);
}

/**
 * A cena do capítulo sob o gesto ainda pode rolar no `sentido` do conteúdo (+1: para baixo, −1: para cima)?
 * Só acontece na faixa estreita, onde os capítulos rolam (spec "Gesto rola o capítulo antes de trocar").
 */
export function aindaRola(origem: EventTarget | null, sentido: number): boolean {
  const cena = origem instanceof Element ? origem.closest<HTMLElement>(".cena-vitrine") : null;
  if (cena === null || cena.scrollHeight <= cena.clientHeight + 1) return false;
  if (sentido > 0) return cena.scrollTop + cena.clientHeight < cena.scrollHeight - 1;
  return sentido < 0 && cena.scrollTop > 1;
}

/** Arrastar o dedo: um gesto por toque, quando passa de 50 px. */
function ligarToque(alvo: EventTarget, controle: ControleDaHistoria, ativa: () => boolean): void {
  let inicioY: number | undefined;
  alvo.addEventListener("touchstart", (evento) => {
    inicioY = (evento as TouchEvent).touches[0]?.clientY;
  });
  alvo.addEventListener("touchmove", (evento) => {
    const y = (evento as TouchEvent).touches[0]?.clientY;
    if (!ativa() || y === undefined || inicioY === undefined) return;
    if (Math.abs(inicioY - y) < PIXELS_DO_GESTO_DE_TOQUE) return;
    // dedo para cima faz o conteúdo descer: enquanto houver texto nessa direção, o gesto só rola o capítulo
    if (aindaRola(evento.target, inicioY > y ? 1 : -1)) return;
    if (inicioY > y) controle.avancarCapitulo();
    else controle.voltarCapitulo();
    inicioY = undefined;
  });
}

const DIRECAO_DA_TECLA: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  PageDown: 1,
  " ": 1,
  ArrowUp: -1,
  PageUp: -1,
};
