import type { EstadoDaConversa } from "../../application/conversa-com-o-ze";
import { botaoComIcone, comIcone } from "../icones";
import type { EstadoDaPartida } from "../../application/estado-da-partida";
import type { ErroDeRegra } from "../../domain/rodada/erros";
import { sortearApelidos } from "../../domain/rodada/apelidos-da-lista";
import { botao, criar } from "../dom";
import type { OpcoesDoPersonagem } from "../ze/personagem";
import type { PersonagemDoZe } from "../ze/personagem";
import { ModoDeDesenhoAtual, SeletorDeModo } from "../mao/seletor-de-modo";
import { type OpcoesDaDuracao, SeletorDeDuracao } from "./seletor-de-duracao";
import { TelaPergunta } from "./tela-pergunta";
import type { ComandosDaConversa, ComandosDoJogo, Tela } from "./tela";

/** Quantas opções de apelido aparecem de cada vez; "Outros" sorteia outras (D22 do 13º ciclo). */
const QUANTIDADE_DE_OPCOES_DE_APELIDO = 4;
const FRASE_SEM_APELIDO = "Escolha um apelido para começar";
/** O llama-server atende um pedido por vez: a charada esperaria a resposta e cairia na reserva (D1). */
const FRASE_ZE_RESPONDENDO = "Espere o Zé terminar de responder.";
const MENSAGENS_DO_APELIDO: Partial<Record<ErroDeRegra["codigo"], string>> = {
  // com a lista fechada (D22), nome inválido só aparece se a escolha não for da lista
  nome_invalido: "Escolha um apelido da lista, sô!",
  // apelido com palavra da lista de bloqueio (change correcoes-da-revisao-de-codigo)
  nome_bloqueado: "Esse apelido não vale, sô! Escolha outro.",
};
/**
 * Apelido: opções sorteadas da lista fechada, "Outros", "Começar partida", "Ver placar" e, ao lado, o Pergunte ao
 * Zé. Sem campo de texto (D22 do 13º ciclo): o visitante escolhe um botão e nada digitado chega à tela ou à voz.
 */
export class TelaInicio implements Tela {
  readonly raiz: HTMLElement;
  /** Apelido tocado; sem escolha, "Começar partida" fica desabilitado. */
  private escolhido: string | undefined;
  private readonly grupoDoApelido = criar("div", {
    classe: "sugestoes opcoes-de-apelido",
    dados: { grupo: "apelido" },
  });
  /** Título visível que também nomeia o grupo de opções para o leitor de tela (achado 04 da auditoria, WCAG 4.1.2). */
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
    this.prepararGrupo();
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
      this.grupoDoApelido,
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
    this.sortearOpcoes();
  }

  private prepararGrupo(): void {
    this.tituloDoApelido.id = "titulo-do-apelido";
    this.grupoDoApelido.setAttribute("role", "group");
    this.grupoDoApelido.setAttribute("aria-labelledby", this.tituloDoApelido.id);
  }

  /** O Zé do Pergunte ao Zé, para o vigia do tédio. */
  get personagem(): PersonagemDoZe {
    return this.pergunta.personagem;
  }

  atualizar(estado: EstadoDaPartida): void {
    this.erro.textContent = estado.erro === undefined ? "" : (MENSAGENS_DO_APELIDO[estado.erro.codigo] ?? "");
    if (estado.nome === "" && estado.erro === undefined) this.desfazerEscolha();
    this.liberarComecar();
  }

  mostrarConversa(estado: EstadoDaConversa): void {
    this.pergunta.atualizar(estado);
    this.zeRespondendo = estado.respondendo;
    this.liberarComecar();
  }

  /** Foco na primeira opção: é o que o teclado alcança primeiro na tela do apelido. */
  focar(): void {
    this.opcoes()[0]?.focus();
  }

  avisarRedesDivergentes(): void {
    this.aviso.hidden = false;
  }

  /** Monta os botões com quatro apelidos sorteados da lista; o sorteio real fica só na apresentação. */
  private sortearOpcoes(): void {
    const apelidos = sortearApelidos(QUANTIDADE_DE_OPCOES_DE_APELIDO, () => Math.random());
    this.grupoDoApelido.replaceChildren(
      ...apelidos.map((apelido) => this.botaoDeApelido(apelido)),
      botao("Outros", "outros-apelidos", () => {
        this.desfazerEscolha();
        this.sortearOpcoes();
      }),
    );
    this.liberarComecar();
  }

  private botaoDeApelido(apelido: string): HTMLButtonElement {
    const opcao = botao(apelido, "apelido-da-lista", () => {
      this.escolhido = apelido;
      this.marcarEscolhido();
      this.liberarComecar();
    });
    opcao.classList.add("chip");
    opcao.dataset["apelido"] = apelido;
    opcao.setAttribute("aria-pressed", "false");
    return opcao;
  }

  /** Marca a opção escolhida com aria-pressed, para o leitor de tela e para o visual. */
  private marcarEscolhido(): void {
    for (const opcao of this.opcoes()) {
      const marcada = opcao.dataset["apelido"] === this.escolhido;
      opcao.setAttribute("aria-pressed", String(marcada));
      opcao.classList.toggle("escolhido", marcada);
    }
  }

  private desfazerEscolha(): void {
    this.escolhido = undefined;
    this.marcarEscolhido();
  }

  private opcoes(): HTMLButtonElement[] {
    return [...this.grupoDoApelido.querySelectorAll<HTMLButtonElement>("[data-acao=apelido-da-lista]")];
  }

  /** "Começar partida" só com um apelido escolhido da lista e com o Zé livre. */
  private liberarComecar(): void {
    const semApelido = this.escolhido === undefined;
    this.comecar.disabled = semApelido || this.zeRespondendo || this.duracao.valor === undefined;
    // o Zé respondendo vem primeiro: é o único motivo que o visitante não resolve digitando
    this.faltaApelido.textContent = this.zeRespondendo ? FRASE_ZE_RESPONDENDO : FRASE_SEM_APELIDO;
    this.faltaApelido.hidden = !semApelido && !this.zeRespondendo;
  }

  private jogar(): void {
    const duracao = this.duracao.valor;
    if (duracao === undefined || this.escolhido === undefined) return;
    this.duracao.lembrar();
    void this.comandos.comecar(this.escolhido, { modo: this.modo.valor, duracao });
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
