import type { DesenhoDaVitrine, DesenhosDaVitrine } from "../../application/desenhos-da-vitrine";
import type { PalpitesNaFracao } from "../../application/palpites-da-vitrine";
import type { ResumoDaVitrine } from "../../application/resumo-da-vitrine";
import type { Desenho } from "../../domain/desenho/desenho";
import { CAPITULOS, proximoDesenho, type IdDoCapitulo } from "../../domain/vitrine/capitulos";
import { criar } from "../dom";
import type { OpcoesDoPersonagem, PersonagemDoZe } from "../ze/personagem";
import {
  cenaAbertura,
  escolherDesenhosDaAbertura,
  pousarAbertura,
  rotuloDoPalpite,
  type DesenhoRotulado,
} from "./cena-abertura";
import {
  cenaCnn,
  cenaDesenho,
  cenaJogo,
  cenaLstm,
  type DadosDasCenas,
  pousarContadores,
} from "./cenas-da-historia";
import {
  cenaConvite,
  cenaDestilacao,
  cenaEngenharia,
  cenaQlora,
  cenaQuantizacao,
  cenaZe,
} from "./cenas-tecnicas";
import { capituloEm, ControleDaHistoria, ligarEntrada, PARADAS_DOS_CAPITULOS } from "./controle-da-historia";
import { MedidorDeQuadros } from "./medidor-de-quadros";
import { NavegacaoDaHistoria } from "./navegacao-da-historia";
import { PortalDoApelido } from "./portal-do-apelido";

/** O que a vitrine precisa do resto do jogo (montado no `main.ts`). */
export interface ConteudoDaVitrine {
  readonly desenhos: DesenhosDaVitrine | undefined;
  readonly resumo: ResumoDaVitrine;
  readonly nomesDasCategorias: readonly string[];
  palpitesDe(desenho: Desenho): Promise<readonly PalpitesNaFracao[] | undefined>;
  /** Número em [0, 1) para sortear o desenho da volta. */
  sortear(): number;
}

export interface OpcoesDaVitrine extends OpcoesDoPersonagem {
  /** `false` (testes) ou movimento reduzido: troca de capítulo por corte direto, sem GSAP. */
  readonly animar?: boolean;
  readonly movimentoReduzido?: boolean;
  readonly agoraMs?: () => number;
  readonly pedirQuadro?: (passo: () => void) => void;
  /** Monta a animação (padrão: GSAP carregado sob demanda); os testes injetam uma de mentira. */
  readonly criarAnimacao?: (cenas: Record<IdDoCapitulo, HTMLElement>) => Promise<AnimacaoDaVitrine>;
}

/** O que a vitrine usa da linha do tempo do GSAP. */
export interface AnimacaoDaVitrine {
  time(segundos: number): unknown;
  kill(): unknown;
  /** Desfaz todos os estilos que a animação aplicou (letras, cartões, cenas) e a desliga. */
  revert(): unknown;
}

type Animacao = AnimacaoDaVitrine;

/** A vitrine (spec `vitrine-da-abertura`): primeira tela do jogo, história em 11 capítulos, convite ao apelido. */
export class TelaVitrine {
  readonly raiz = criar("div", { classe: "tela tela-vitrine", dados: { tela: "abertura" } });
  readonly portal: PortalDoApelido;
  private readonly palco = criar("div", { classe: "palco-vitrine" });
  private readonly controle: ControleDaHistoria;
  private readonly medidor = new MedidorDeQuadros();
  private readonly navegacao: NavegacaoDaHistoria;
  private cenaMarcada: IdDoCapitulo | undefined;
  private capituloMostrado: IdDoCapitulo | undefined;
  private readonly reduzido: boolean;
  private cenas: Partial<Record<IdDoCapitulo, HTMLElement>> = {};
  private videos: HTMLVideoElement[] = [];
  private zes: PersonagemDoZe[] = [];
  private animacao: Animacao | undefined;
  private desenhoAtual: number | undefined;
  private visivel = false;
  private ultimoTempo = 0;
  private montagem: Promise<void> | undefined;
  /** Quantas vezes a vitrine pediu palpites às redes (o teste "Partida em andamento" confere). */
  pedidosDePalpite = 0;

  constructor(
    private readonly conteudo: ConteudoDaVitrine,
    private readonly aoJogar: (origem: HTMLElement) => void,
    private readonly opcoes: OpcoesDaVitrine = {},
  ) {
    this.reduzido = opcoes.movimentoReduzido ?? false;
    this.controle = new ControleDaHistoria(opcoes.agoraMs ?? (() => performance.now()));
    this.portal = new PortalDoApelido(() => this.animado);
    this.navegacao = new NavegacaoDaHistoria(this.controle, (origem) => {
      this.aoJogar(origem);
    });
    this.raiz.append(this.palco, this.navegacao.barra, this.navegacao.pular);
    ligarEntrada(window, this.controle, () => this.visivel);
  }

  get personagem(): PersonagemDoZe | undefined {
    return this.zes[0];
  }

  get capitulo(): IdDoCapitulo {
    return capituloEm(this.controle.segundos);
  }

  /** Termina quando as cenas (com os palpites das redes) estão montadas. */
  get pronta(): Promise<void> {
    return this.montagem ?? Promise.resolve();
  }

  private get animado(): boolean {
    return (this.opcoes.animar ?? true) && !this.reduzido && !this.medidor.lento;
  }

  mostrar(): void {
    if (this.visivel) return;
    this.visivel = true;
    this.medidor.zerarJanela();
    this.montagem ??= this.montar();
    void this.montagem.then(() => {
      if (!this.visivel) return;
      if (this.animado) this.tocarVideos();
      this.agendar();
    });
  }

  /** Os vídeos de fundo tocam sempre que aparecem, inclusive os recriados ao recomeçar a história (6bb245d8). */
  private tocarVideos(): void {
    for (const video of this.videos) void video.play().catch(() => undefined);
  }

  esconder(): void {
    this.visivel = false;
    for (const video of this.videos) video.pause();
  }

  /** "Início" no placar: a história volta ao capítulo de abertura. */
  voltarAoComeco(): void {
    // a entrada da abertura toca de novo até a primeira parada (com `irPara(0)` a história ficava parada no
    // segundo 0, com a abertura ainda vazia)
    this.controle.recomecar();
  }

  /** Um quadro: avança a história e desenha (público para os testes dirigirem o tempo). */
  passo(): void {
    if (!this.visivel) return;
    const lentoAntes = this.medidor.lento;
    const lentoAgora = this.medidor.registrar((this.opcoes.agoraMs ?? (() => performance.now()))());
    if (!lentoAntes && lentoAgora) this.cairParaCorteDireto();
    const tempo = this.controle.passo();
    if (tempo < this.ultimoTempo - 30) void this.trocarDeDesenho(); // recomeçou: outra volta, outro desenho
    this.ultimoTempo = tempo;
    this.navegacao.mostrarPara(capituloEm(tempo));
    this.marcarCenaVisivel(capituloEm(tempo));
    // com animação, enquanto ela carrega nada aparece: a abertura começa no fundo bege (spec "Abertura começa no
    // fundo bege"; antes a tela pronta piscava por 1 s e sumia quando a animação começava)
    if (this.animado) this.animacao?.time(tempo);
    else if (capituloEm(tempo) !== this.capituloMostrado) this.mostrarSo(capituloEm(tempo));
  }

  private agendar(): void {
    const pedir = this.opcoes.pedirQuadro ?? ((passo: () => void) => requestAnimationFrame(passo));
    const laco = (): void => {
      if (!this.visivel) return;
      this.passo();
      pedir(laco);
    };
    pedir(laco);
  }

  private async montar(): Promise<void> {
    const lista = this.conteudo.desenhos?.desenhos ?? [];
    this.desenhoAtual = proximoDesenho(lista.length, this.desenhoAtual, this.conteudo.sortear());
    const desenho = lista[this.desenhoAtual];
    this.pedidosDePalpite += desenho === undefined ? 0 : 1;
    const [palpites, daAbertura] = await Promise.all([
      desenho === undefined ? undefined : this.conteudo.palpitesDe(desenho.desenho),
      Promise.all(escolherDesenhosDaAbertura(lista, this.desenhoAtual).map((d) => this.rotular(d))),
    ]);
    this.construir(
      {
        desenho,
        fonteDosDesenhos: this.conteudo.desenhos?.fonte,
        palpites,
        resumo: this.conteudo.resumo,
        nomesDasCategorias: this.conteudo.nomesDasCategorias,
      },
      daAbertura,
    );
  }

  /** O que as redes acham de um desenho da abertura (spec "Abertura com o jogo à vista"). */
  private async rotular(item: DesenhoDaVitrine): Promise<DesenhoRotulado> {
    const palpites = await this.conteudo.palpitesDe(item.desenho);
    return {
      desenho: item.desenho,
      rotulo: rotuloDoPalpite(palpites, item.categoria, this.conteudo.nomesDasCategorias),
    };
  }

  private async trocarDeDesenho(): Promise<void> {
    if (!this.visivel) return;
    this.montagem = this.montar();
    await this.montagem;
    if (this.visivel && this.animado) this.tocarVideos();
  }

  private construir(dados: DadosDasCenas, daAbertura: readonly DesenhoRotulado[]): void {
    this.animacao?.revert();
    const abertura = cenaAbertura({
      desenhos: daAbertura,
      fonte: dados.fonteDosDesenhos,
      opcoesDoZe: this.opcoes,
      aoJogar: (botao) => {
        this.aoJogar(botao);
      },
      aoVerTutorial: () => {
        this.controle.avancarCapitulo();
      },
    });
    const jogo = cenaJogo(dados, this.opcoes);
    const ze = cenaZe(dados, this.opcoes);
    const convite = cenaConvite(this.opcoes, (botao) => {
      this.aoJogar(botao);
    });
    this.cenas = {
      abertura: abertura.cena,
      jogo: jogo.cena,
      desenho: cenaDesenho(dados),
      cnn: cenaCnn(dados),
      lstm: cenaLstm(dados),
      ze: ze.cena,
      destilacao: cenaDestilacao(dados),
      qlora: cenaQlora(dados),
      quantizacao: cenaQuantizacao(dados),
      engenharia: cenaEngenharia(dados),
      convite: convite.cena,
    };
    this.videos = [jogo.video, convite.video];
    this.zes = [convite.ze, jogo.ze, ze.ze, abertura.ze];
    this.palco.replaceChildren(...CAPITULOS.map(({ id }) => this.cenas[id]).filter((c) => c !== undefined));
    this.animacao = undefined;
    // com animação, só o fundo bege até o GSAP carregar; sem animação, corte direto com a abertura em repouso
    if (this.animado) {
      this.esconderCenas();
      void this.carregarAnimacao();
    } else this.mostrarSo(this.capitulo);
  }

  /** O GSAP só é carregado quando há animação (movimento reduzido e testes não o baixam). */
  private async carregarAnimacao(): Promise<void> {
    const cenas = this.cenas as Record<IdDoCapitulo, HTMLElement>;
    const criar = this.opcoes.criarAnimacao ?? animacaoComGsap;
    const animacao = await criar(cenas);
    if (this.cenas === cenas && this.animado) {
      this.animacao = animacao;
      // ainda na abertura: a entrada toca desde o começo, já que até aqui só o fundo bege apareceu
      if (this.controle.segundos <= (PARADAS_DOS_CAPITULOS[0] ?? 0)) this.controle.recomecar();
    } else animacao.revert();
    this.medidor.aquecer((this.opcoes.agoraMs ?? (() => performance.now()))());
  }

  /**
   * Abaixo de 30 fps: larga a animação no meio. Só `kill()` deixaria cada elemento onde a animação parou (as
   * letras do título invisíveis no meio da abertura); `revert()` devolve tudo ao estado final do CSS.
   */
  private cairParaCorteDireto(): void {
    this.capituloMostrado = undefined;
    this.animacao?.revert();
    this.animacao = undefined;
    for (const cena of Object.values(this.cenas))
      Object.assign(cena.style, { transform: "", clipPath: "", opacity: "" });
    for (const video of this.videos) video.pause();
  }

  /**
   * Corte direto: só o capítulo `id` aparece e a abertura fica em repouso (mancha pronta, título visível). Enquanto
   * o GSAP carrega, `pousar` é falso: senão a gota já começaria como mancha.
   */
  /** Só a cena do capítulo atual fica exposta ao leitor de tela; as outras, escondidas (achado 03). */
  private marcarCenaVisivel(id: IdDoCapitulo): void {
    // só quando o capítulo muda: mexer no DOM de todas as cenas a cada quadro pesava (e deixava testes lentos)
    if (id === this.cenaMarcada && this.cenas[id]?.getAttribute("aria-hidden") !== "true") return;
    this.cenaMarcada = id;
    for (const [nome, cena] of Object.entries(this.cenas)) {
      if (nome === id) cena.removeAttribute("aria-hidden");
      else cena.setAttribute("aria-hidden", "true");
    }
  }

  private esconderCenas(): void {
    this.capituloMostrado = undefined;
    for (const cena of Object.values(this.cenas)) {
      cena.style.visibility = "hidden";
      cena.style.opacity = "0";
    }
  }

  /** Sem animação, refazer as cenas só quando o capítulo muda (antes era a cada quadro, à toa). */
  private mostrarSo(id: IdDoCapitulo): void {
    this.capituloMostrado = id;
    if (!this.animacao) {
      if (this.cenas.abertura) pousarAbertura(this.cenas.abertura);
      pousarContadores(this.palco);
    }
    for (const [nome, cena] of Object.entries(this.cenas)) {
      cena.style.visibility = nome === id ? "visible" : "hidden";
      cena.style.opacity = nome === id ? "1" : "0";
    }
  }
}

/**
 * Carrega o GSAP sob demanda e embrulha a linha do tempo: ela tem um método `then` (espera a animação acabar), então
 * devolvê-la direto de uma função `async` faria o `await` esperar a história inteira terminar.
 */
async function animacaoComGsap(cenas: Record<IdDoCapitulo, HTMLElement>): Promise<AnimacaoDaVitrine> {
  const { montarAnimacao } = await import("./animacao-da-vitrine");
  const linha = montarAnimacao(cenas);
  return {
    time: (segundos) => linha.time(segundos),
    kill: () => linha.kill(),
    revert: () => linha.revert(),
  };
}
