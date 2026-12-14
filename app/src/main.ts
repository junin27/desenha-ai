/**
 * Raiz de composição (D-04): o único arquivo que conhece todas as camadas. Lê os arquivos do jogo, cria
 * os adaptadores reais, monta a partida, a conversa, a voz e o painel e liga a tela.
 */
// Todo o CSS, com as fontes, entra por uma folha só: a ordem da cascata fica em estilos.css (D5).
import "./estilos.css";
import { conferirParidade } from "./application/autoteste-de-paridade";
import { ClassificadorMedido } from "./application/classificador-medido";
import { contarFalasDaConversa, contarFalasDaPartida } from "./application/contador-de-falas";
import { type DicionarioPendente, esperarDicionario } from "./application/charada-da-rodada";
import type { BancoDeCharadas, Sorteador } from "./application/portas";
import { ConversaComOZe } from "./application/conversa-com-o-ze";
import { LeitorEmVoz } from "./application/leitor-em-voz";
import { MedicoesDaSessao } from "./application/medicoes-da-sessao";
import { NarradorAlternavel } from "./application/narrador-alternavel";
import { NarradorMedido } from "./application/narrador-medido";
import { Partida } from "./application/partida";
import type { ClassificadorDeDesenho, ModeloDoZe, Relogio } from "./application/portas";
import { buscarJson } from "./infrastructure/arquivos/buscar-json";
import { bancoVazio, carregarBancoDeCharadas } from "./infrastructure/banco/banco-de-arquivo";
import { carregarDicionario } from "./infrastructure/dicionario/dicionario-de-arquivo";
import { lerCasosDeParidade } from "./infrastructure/arquivos/casos-de-paridade";
import { lerClassesDoJogo, type ClassesDoJogo } from "./infrastructure/arquivos/classes-do-jogo";
import { lerArquivosDoTreino } from "./infrastructure/arquivos/arquivos-do-treino";
import { lerDesenhosDaVitrine } from "./infrastructure/arquivos/desenhos-da-vitrine";
import { palpitesDaVitrine } from "./application/palpites-da-vitrine";
import type { ResumoDaVitrine } from "./application/resumo-da-vitrine";
import type { ConteudoDaVitrine } from "./presentation/vitrine/tela-vitrine";
import { enderecosDoZe } from "./infrastructure/enderecos-do-ze";
import { NarradorLlamaServer, type Buscador } from "./infrastructure/narrador-llama-server";
import { carregarRedesNoNavegador } from "./infrastructure/onnx/redes-no-navegador";
import { PlacarLocalStorage } from "./infrastructure/placar-local-storage";
import { PreferenciasLocalStorage } from "./infrastructure/preferencias-local-storage";
import { RelogioDoNavegador } from "./infrastructure/relogio-do-navegador";
import {
  lerCharadasDeReserva,
  ReservaDeArquivo,
  type CharadasDeReserva,
} from "./infrastructure/reserva/reserva-de-arquivo";
import { SorteadorAleatorio } from "./infrastructure/sorteador-aleatorio";
import { criarVozDoNavegador } from "./infrastructure/voz-do-navegador";
import { instalarAtalhoDeZerarPlacar } from "./presentation/atalho-de-zerar";
import { instalarBloqueioDoMenuDeContexto } from "./presentation/bloqueio-do-menu-de-contexto";
import { criarBotaoDaVoz } from "./presentation/botao-da-voz";
import { criar } from "./presentation/dom";
import { mostrarErroDeCarregamento } from "./presentation/erro-de-carregamento";
import { PreferenciasDoDesenhoLocalStorage } from "./infrastructure/preferencias-do-desenho";
import { CameraDoNavegador, type DispositivosDeMidia } from "./infrastructure/mao/camera-do-navegador";
import { DetectorMediaPipe } from "./infrastructure/mao/detector-mediapipe";
import type { DependenciasDaMao } from "./presentation/mao/modo-mao";
import { ModoDeDesenhoAtual } from "./presentation/mao/seletor-de-modo";
import { FundoDeRabiscos } from "./presentation/fundo-de-rabiscos";
import { InterfaceDoJogo, type InformacoesDoJogo } from "./presentation/interface-do-jogo";
import { informacoesDoPlacar } from "./presentation/telas/informacoes-do-placar";
import { PainelTecnico } from "./presentation/painel-tecnico";

const PASTA_DOS_MODELOS = "modelos";
const buscar: Buscador = (url, init) => fetch(url, init);

/** Reserva com o dicionário quando ele carregou; sem ele, a reserva segue com a regra antiga (D28). */
async function montarReserva(
  sorteador: Sorteador,
  dicionario: DicionarioPendente,
): Promise<ReservaDeArquivo> {
  const pronto = await esperarDicionario(dicionario);
  if (!pronto.ok) console.warn("Dicionário indisponível:", pronto.erro.detalhe);
  return new ReservaDeArquivo(await lerCharadas(), sorteador, pronto.ok ? pronto.valor : undefined);
}

async function iniciar(raiz: HTMLElement): Promise<void> {
  const classes = await lerClasses();
  if (typeof classes === "string") {
    mostrarErroDeCarregamento(raiz, classes);
    return;
  }
  const redes = await carregarRedesNoNavegador(PASTA_DOS_MODELOS);
  if (!redes.ok) {
    mostrarErroDeCarregamento(raiz, redes.erro.detalhe);
    return;
  }
  const relogio = new RelogioDoNavegador();
  const medicoes = new MedicoesDaSessao();
  const sorteador = new SorteadorAleatorio();
  const placar = new PlacarLocalStorage(window.localStorage);
  const narrador = criarNarrador(relogio, medicoes);
  // O dicionário carrega em paralelo; a reserva espera o mesmo carregamento (D28).
  const dicionario = carregarDicionario(buscar, `${PASTA_DOS_MODELOS}/dicionario`);
  const reserva = await montarReserva(sorteador, dicionario);
  const banco = await montarBanco(sorteador);
  const classificador = new ClassificadorMedido(redes.valor, medicoes, relogio);
  const partida = new Partida(
    { classificador, narrador, placar, relogio, sorteador, reserva, banco, dicionario },
    { categorias: classes.nomesDasCategorias, pesoDaCnn: classes.pesoDaCnn },
  );
  const conversa = new ConversaComOZe(narrador, reserva, () => partida.estado.etapa === "inicio");
  // A voz assina antes da tela: ao trocar de tela, a fala é interrompida antes de a nova aparecer.
  const leitor = new LeitorEmVoz(
    criarVozDoNavegador(window),
    new PreferenciasLocalStorage(window.localStorage),
  );
  leitor.acompanharPartida(partida);
  leitor.acompanharConversa(conversa);
  contarFalasDaPartida(partida, medicoes);
  contarFalasDaConversa(conversa, medicoes);

  // Cada arquivo do treino é baixado uma vez e serve o painel e a vitrine (limpeza-da-revisao-de-codigo, D3).
  const metricas = await lerArquivosDoTreino(buscar, PASTA_DOS_MODELOS);
  // A vitrine usa as redes sem medição: os palpites dela não entram nas medições da partida (painel técnico).
  const vitrine = await lerConteudoDaVitrine(classes, redes.valor, metricas.resumo);
  const tela = ligarTela(raiz, partida, conversa, telaDoPlacar(classes, placar, metricas), vitrine);
  montarBarraDoEstande(leitor, medicoes, narrador, metricas);
  void conferirRedesAoAbrir(redes.valor, tela, medicoes);
  instalarAtalhoDeZerarPlacar(document, {
    podeZerar: () => partida.estado.etapa === "inicio",
    confirmar: (pergunta) => window.confirm(pergunta),
    zerar: () => {
      placar.zerar();
      tela.mostrar(partida.estado);
    },
  });
}

/** Câmera do navegador e o MediaPipe, carregado só quando o visitante escolhe a Mão (D1 de desenho-com-a-mao). */
function dependenciasDaMao(): DependenciasDaMao {
  // fora de contexto seguro (http que não é localhost) o navegador não oferece mediaDevices
  const dispositivos: DispositivosDeMidia | undefined =
    "mediaDevices" in navigator ? navigator.mediaDevices : undefined;
  const camera = new CameraDoNavegador(dispositivos);
  return {
    camera,
    video: camera.video,
    criarDetector: () => DetectorMediaPipe.criar(camera.video),
  };
}

/** Monta a interface e a mantém em dia com a partida e a conversa. */
function ligarTela(
  raiz: HTMLElement,
  partida: Partida,
  conversa: ConversaComOZe,
  informacoes: InformacoesDoJogo,
  vitrine: ConteudoDaVitrine,
): InterfaceDoJogo {
  const preferencias = new PreferenciasDoDesenhoLocalStorage(window.localStorage);
  const tela = new InterfaceDoJogo(raiz, partida, informacoes, conversa, {
    atrasoDaTrocaMs: ATRASO_DA_TROCA_DE_TELA_MS,
    vitrine: {
      conteudo: vitrine,
      opcoes: {
        animar: true,
        movimentoReduzido: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      },
    },
    desenho: {
      somLigado: preferencias.somLigado(),
      aoMudarSom: (ligado) => {
        preferencias.gravarSomLigado(ligado);
      },
      modo: new ModoDeDesenhoAtual(preferencias.modo(), (modo) => {
        preferencias.gravarModo(modo);
      }),
      mao: dependenciasDaMao(),
    },
    duracao: {
      inicial: preferencias.duracao(),
      aoEscolher: (duracao) => {
        preferencias.gravarDuracao(duracao);
      },
    },
  });
  partida.aoMudar((estado) => {
    tela.mostrar(estado);
  });
  conversa.aoMudar((estado) => {
    tela.mostrarConversa(estado);
  });
  tela.mostrar(partida.estado);
  const fundo = new FundoDeRabiscos();
  document.body.prepend(fundo.raiz);
  fundo.comecar();
  return tela;
}

function telaDoPlacar(
  classes: ClassesDoJogo,
  placar: PlacarLocalStorage,
  metricas: MetricasDoTreino,
): InformacoesDoJogo {
  // A abertura mostra a acurácia de teste do ensemble só quando as métricas existem (spec tela-de-abertura).
  const ensemble = metricas.metricasDasRedes?.redes.find((rede) => rede.nome === "Ensemble");
  return informacoesDoPlacar(classes.nomesDasCategorias, placar, ensemble?.acuracia);
}

/** Botão da voz e "Bastidores" num canto fixo, fora das telas, e o painel técnico (bancada-do-ze). */
function montarBarraDoEstande(
  leitor: LeitorEmVoz,
  medicoes: MedicoesDaSessao,
  narrador: NarradorAlternavel,
  metricas: MetricasDoTreino,
): void {
  const painel = new PainelTecnico({ medicoes, narrador, ...metricas });
  painel.instalarAtalho(document);
  const barra = criar("div", { classe: "barra-do-estande" }, [criarBotaoDaVoz(leitor), painel.botao]);
  document.body.append(painel.raiz, barra);
}

/** Zé destilado e Qwen3 base, cada um medido, atrás do narrador alternável (bancada-do-ze). */
function criarNarrador(relogio: Relogio, medicoes: MedicoesDaSessao): NarradorAlternavel {
  const enderecos = enderecosDoZe(window.location.search);
  const medido = (modelo: ModeloDoZe): NarradorMedido => {
    const llama = new NarradorLlamaServer(buscar, relogio, { endereco: enderecos[modelo] });
    return new NarradorMedido(llama, modelo, medicoes, relogio);
  };
  return new NarradorAlternavel(medido("destilado"), medido("base"));
}

/** Autoteste de paridade (spec `palpites-ao-vivo`): avisa na tela de início, mas não impede o jogo. */
async function conferirRedesAoAbrir(
  redes: ClassificadorDeDesenho,
  tela: InterfaceDoJogo,
  medicoes: MedicoesDaSessao,
): Promise<void> {
  const arquivo = await buscarJson(buscar, `${PASTA_DOS_MODELOS}/teste_paridade_redes.json`);
  const casos = arquivo.ok ? lerCasosDeParidade(arquivo.valor) : arquivo;
  const paridade = casos.ok ? await conferirParidade(redes, casos.valor) : undefined;
  if (paridade !== undefined) medicoes.registrarParidade(paridade);
  if (paridade?.passou === true) {
    console.info(`Paridade das redes conferida em ${paridade.casos} desenhos.`, paridade);
    return;
  }
  console.warn("Redes divergentes do treino.", casos.ok ? paridade : casos.erro.detalhe);
  tela.avisarRedesDivergentes();
}

/** Devolve as classes ou a mensagem de erro para a tela. */
async function lerClasses(): Promise<ClassesDoJogo | string> {
  const arquivo = await buscarJson(buscar, `${PASTA_DOS_MODELOS}/classes.json`);
  const classes = arquivo.ok ? lerClassesDoJogo(arquivo.valor) : arquivo;
  return classes.ok ? classes.valor : classes.erro.detalhe;
}

/** Sem o banco publicado o jogo segue: a rodada cai na reserva, e o aviso vai para o console (D31). */
async function montarBanco(sorteador: Sorteador): Promise<BancoDeCharadas> {
  const banco = await carregarBancoDeCharadas(buscar, `${PASTA_DOS_MODELOS}/charadas_do_ze.json`, sorteador);
  if (banco.ok) return banco.valor;
  console.warn("Banco de charadas indisponível:", banco.erro.detalhe);
  return bancoVazio(sorteador);
}

/** Sem o arquivo de charadas o jogo segue: a reserva usa a charada genérica (e avisa no console). */
async function lerCharadas(): Promise<CharadasDeReserva> {
  const arquivo = await buscarJson(buscar, `${PASTA_DOS_MODELOS}/charadas_reserva.json`);
  const charadas = arquivo.ok ? lerCharadasDeReserva(arquivo.valor) : arquivo;
  if (charadas.ok) return charadas.valor;
  console.warn("Charadas de reserva indisponíveis:", charadas.erro.detalhe);
  return {};
}

type MetricasDoTreino = Pick<
  ConstructorParameters<typeof PainelTecnico>[0],
  "metricasDasRedes" | "metricasDoSlm"
>;

/** Quando a pincelada cobre a tela e a troca acontece (spec `identidade-visual`). */
const ATRASO_DA_TROCA_DE_TELA_MS = 450;

/** Vitrine (change vitrine-viva): desenhos reais, números das métricas e da ficha; o que faltar some da tela. */
async function lerConteudoDaVitrine(
  classes: ClassesDoJogo,
  redes: ClassificadorDeDesenho,
  resumo: ResumoDaVitrine,
): Promise<ConteudoDaVitrine> {
  const desenhos = await buscarJson(buscar, `${PASTA_DOS_MODELOS}/vitrine_tracos.json`);
  const lidos = desenhos.ok ? lerDesenhosDaVitrine(desenhos.valor) : desenhos;
  if (!lidos.ok) console.warn("Vitrine sem desenhos reais:", lidos.erro.detalhe);
  return {
    desenhos: lidos.ok ? lidos.valor : undefined,
    resumo,
    nomesDasCategorias: classes.nomesDasCategorias,
    palpitesDe: (desenho) => palpitesDaVitrine(desenho, redes, classes.pesoDaCnn),
    sortear: () => Math.random(),
  };
}

// Antes de qualquer tela (carregamento, erro e a própria partida): o kiosk não desliga o menu de contexto,
// e o botão direito abriria Inspecionar e Salvar imagem. Fica fora do async de iniciar(), que é tarde demais.
instalarBloqueioDoMenuDeContexto(document);
const raiz = document.querySelector<HTMLElement>("#jogo");
if (raiz === null) throw new Error('index.html sem o elemento <main id="jogo">');
void iniciar(raiz);
