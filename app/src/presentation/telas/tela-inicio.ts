import type { EstadoDaConversa } from "../../application/conversa-com-o-ze";
import { botaoComIcone, comIcone } from "../icones";
import type { EstadoDaPartida } from "../../application/estado-da-partida";
import type { ErroDeRegra } from "../../domain/rodada/erros";
import { limparNome } from "../../domain/rodada/pontuacao";
import { botao, criar } from "../dom";
import type { OpcoesDoPersonagem } from "../ze/personagem";
import type { PersonagemDoZe } from "../ze/personagem";
import { ModoDeDesenhoAtual, SeletorDeModo } from "../mao/seletor-de-modo";
import { type OpcoesDaDuracao, SeletorDeDuracao } from "./seletor-de-duracao";
import { TelaPergunta } from "./tela-pergunta";
import type { ComandosDaConversa, ComandosDoJogo, Tela } from "./tela";

const TAMANHO_MAXIMO_DO_APELIDO = 16;
const FRASE_SEM_APELIDO = "Escolha um apelido para começar";
/** O llama-server atende um pedido por vez: a charada esperaria a resposta e cairia na reserva (D1). */
const FRASE_ZE_RESPONDENDO = "Espere o Zé terminar de responder.";
const MENSAGENS_DO_APELIDO: Partial<Record<ErroDeRegra["codigo"], string>> = {
  nome_invalido: "Escolha um apelido de 1 a 16 letras, sô!",
  // apelido com palavra da lista de bloqueio (change correcoes-da-revisao-de-codigo)
  nome_bloqueado: "Esse apelido não vale, sô! Escolha outro.",
};
/** Sugestões que preenchem o apelido com um toque (spec `tela-de-abertura`). */
export const SUGESTOES_DE_APELIDO = ["Peão Veloz", "Rabisco de Ouro", "Lápis Ligeiro", "Traço Fino"];

/** Apelido: campo, sugestões, "Começar partida", "Ver placar" e, ao lado, o Pergunte ao Zé. */
export class TelaInicio implements Tela {
  readonly raiz: HTMLElement;
  private readonly campo = criar("input", { classe: "campo", dados: { campo: "apelido" } });
  /** Título visível que também nomeia o campo para o leitor de tela (achado 04 da auditoria, WCAG 4.1.2). */
  private readonly tituloDoApelido = criar("h2", { texto: "Qual é o seu apelido?" });
  private readonly erro = criar("p", { classe: "erro", dados: { texto: "erro" } });
  private readonly comecar: HTMLButtonElement;
  /** Diz por que "Começar partida" está desabilitado (achado 06 da auditoria de UX; Nielsen 1 e 5). */
  private readonly faltaApelido = criar("p", {
    classe: "dica falta-apelido",
    texto: FRASE_SEM_APELIDO,
    dados: { texto: "falta-apelido" },
  });
  private readonly pergunta: TelaPergunta;
  private zeRespondendo = false;
  private readonly duracao: SeletorDeDuracao;
  private readonly aviso = criar("p", {
    classe: "aviso",
    texto: "Redes divergentes do treino: confira os arquivos dos modelos.",
    dados: { texto: "aviso-redes" },
  });

  constructor(
    private readonly comandos: ComandosDoJogo,
    conversa: ComandosDaConversa,
    aoVerPlacar: () => void,
    opcoesDoZe: OpcoesDoPersonagem = {},
    private readonly modo: ModoDeDesenhoAtual = new ModoDeDesenhoAtual("mouse"),
    aoVoltarAHistoria?: () => void,
    opcoesDaDuracao: OpcoesDaDuracao = {},
  ) {
    this.pergunta = new TelaPergunta(conversa, opcoesDoZe);
    this.duracao = new SeletorDeDuracao(opcoesDaDuracao, () => {
      this.liberarComecar();
    });
    this.prepararCampo();
    this.aviso.hidden = true;
    this.comecar = botaoComIcone("jogar", "Começar partida", "jogar", () => {
      this.jogar();
    });
    this.comecar.classList.add("principal");
    this.faltaApelido.id = "falta-apelido";
    this.comecar.setAttribute("aria-describedby", this.faltaApelido.id);
    const verPlacar = botaoComIcone("trofeu", "Ver placar", "ver-placar", aoVerPlacar);
    verPlacar.classList.add("secundario");
    const apelido = criar("div", { classe: "cartao apelido" }, [
      comIcone("chapeu", this.tituloDoApelido),
      this.campo,
      this.criarSugestoes(),
      criar("div", { classe: "linha escolha-do-modo" }, [
        criar("span", { classe: "dica", texto: "Desenhar com:" }),
        new SeletorDeModo(modo).raiz,
      ]),
      this.duracao.raiz,
      this.duracao.erro,
      // a frase vai na linha do "Ver placar", onde sobra espaço: numa linha própria ela empurrava o cartão
      // para fora da tela em 1280x600
      criar("div", { classe: "linha" }, [this.comecar, verPlacar, this.faltaApelido]),
      this.erro,
      criar("p", { classe: "dica", texto: "3 rodadas · acertou rápido vale mais · quase (top 3) vale 30" }),
      this.aviso,
    ]);
    const voltar = botaoDeVoltarAHistoria(aoVoltarAHistoria);
    this.raiz = criar("section", { classe: "tela tela-inicio", dados: { tela: "inicio" } }, [
      ...voltar,
      apelido,
      this.pergunta.raiz,
    ]);
    this.liberarComecar();
  }

  private prepararCampo(): void {
    this.campo.maxLength = TAMANHO_MAXIMO_DO_APELIDO;
    this.campo.placeholder = "Ex.: Peão Veloz";
    this.tituloDoApelido.id = "titulo-do-apelido";
    this.campo.setAttribute("aria-labelledby", this.tituloDoApelido.id);
    this.campo.autocomplete = "off";
    this.campo.addEventListener("input", () => {
      this.liberarComecar();
    });
    this.campo.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter" && !this.comecar.disabled) this.jogar();
    });
  }

  /** O Zé do Pergunte ao Zé, para o vigia do tédio. */
  get personagem(): PersonagemDoZe {
    return this.pergunta.personagem;
  }

  atualizar(estado: EstadoDaPartida): void {
    this.erro.textContent = estado.erro === undefined ? "" : (MENSAGENS_DO_APELIDO[estado.erro.codigo] ?? "");
    if (estado.nome === "" && estado.erro === undefined) this.campo.value = "";
    this.liberarComecar();
  }

  mostrarConversa(estado: EstadoDaConversa): void {
    this.pergunta.atualizar(estado);
    this.zeRespondendo = estado.respondendo;
    this.liberarComecar();
  }

  focar(): void {
    this.campo.focus();
  }

  avisarRedesDivergentes(): void {
    this.aviso.hidden = false;
  }

  private criarSugestoes(): HTMLElement {
    return criar(
      "div",
      { classe: "sugestoes" },
      SUGESTOES_DE_APELIDO.map((sugestao) => {
        const chip = botao(sugestao, "sugestao-de-apelido", () => {
          this.campo.value = sugestao;
          this.liberarComecar();
        });
        chip.classList.add("chip");
        return chip;
      }),
    );
  }

  /** "Começar partida" só com nome válido pela regra de `pontuacao-e-placar` e com o Zé livre. */
  private liberarComecar(): void {
    const semApelido = !limparNome(this.campo.value).ok;
    this.comecar.disabled = semApelido || this.zeRespondendo || this.duracao.valor === undefined;
    // o Zé respondendo vem primeiro: é o único motivo que o visitante não resolve digitando
    this.faltaApelido.textContent = this.zeRespondendo ? FRASE_ZE_RESPONDENDO : FRASE_SEM_APELIDO;
    this.faltaApelido.hidden = !semApelido && !this.zeRespondendo;
  }

  private jogar(): void {
    const duracao = this.duracao.valor;
    if (duracao === undefined) return;
    this.duracao.lembrar();
    void this.comandos.comecar(this.campo.value, { modo: this.modo.valor, duracao });
  }
}

/** Vindo da vitrine (change vitrine-viva): desfaz o portal e volta ao capítulo de onde o visitante saiu. */
function botaoDeVoltarAHistoria(aoVoltar: (() => void) | undefined): HTMLElement[] {
  if (aoVoltar === undefined) return [];
  const botao = criar("button", {
    classe: "voltar-a-historia",
    texto: "‹ Voltar à história",
    dados: { acao: "voltar-a-historia" },
  });
  botao.addEventListener("click", aoVoltar);
  return [botao];
}
