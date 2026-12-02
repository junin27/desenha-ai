import type { IdDoCapitulo } from "../../domain/vitrine/capitulos";
import { criar } from "../dom";
import { criarIcone } from "../icones";
import type { ControleDaHistoria } from "./controle-da-historia";

/**
 * Botões que ficam por cima da história (D1h): "Jogar agora" no canto e "‹ Voltar"/"Próximo ›" embaixo, para
 * não depender só da rodinha. Na abertura nenhum deles aparece: ali o "Jogar!" grande e o "Ver tutorial" fazem
 * o mesmo papel. No convite, último capítulo, não há "Próximo ›".
 */
export class NavegacaoDaHistoria {
  readonly pular: HTMLButtonElement;
  readonly barra: HTMLElement;
  private readonly voltar: HTMLButtonElement;
  private readonly proximo: HTMLButtonElement;

  constructor(controle: ControleDaHistoria, aoJogar: (origem: HTMLElement) => void) {
    this.pular = criarBotao("pular-vitrine", "Jogar agora", "jogar-agora", () => {
      aoJogar(this.pular);
    });
    // Mesmo ícone do "Jogar" da abertura.
    this.pular.prepend(criarIcone("jogar"));
    this.voltar = criarBotao("navegar-vitrine", "‹ Voltar", "voltar-capitulo", () => {
      controle.voltarCapitulo();
    });
    this.proximo = criarBotao("navegar-vitrine", "Próximo ›", "proximo-capitulo", () => {
      controle.avancarCapitulo();
    });
    this.barra = criar("nav", { classe: "navegacao-vitrine", dados: { parte: "navegacao" } }, [
      this.voltar,
      this.proximo,
    ]);
    this.mostrarPara("abertura");
  }

  /** Mostra só os botões que fazem sentido no capítulo em que a história está. */
  mostrarPara(capitulo: IdDoCapitulo): void {
    const naAbertura = capitulo === "abertura";
    this.pular.hidden = naAbertura;
    this.voltar.hidden = naAbertura;
    this.proximo.hidden = naAbertura || capitulo === "convite";
  }
}

function criarBotao(classe: string, texto: string, acao: string, aoClicar: () => void): HTMLButtonElement {
  const botao = criar("button", { classe, texto, dados: { acao } });
  botao.type = "button";
  botao.addEventListener("click", aoClicar);
  return botao;
}
