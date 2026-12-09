import { textoBloqueado } from "../domain/ze/bloqueio";
import type { LeituraParcial } from "../domain/ze/conversa";

/**
 * Caracteres novos entre duas checagens da fala ao vivo. Cada checagem passa o texto inteiro pelo bloqueio,
 * com custo proporcional ao tamanho: checar a cada token deixava o custo quadrático na thread da tela.
 * O passo cresce com o texto (dobra até o máximo) para a fala curta aparecer enquanto chega.
 */
const PASSO_MINIMO_ENTRE_CHECAGENS = 8;
const PASSO_MAXIMO_ENTRE_CHECAGENS = 100;

/**
 * Trava da fala ao vivo (D11 da partida, D2 do chat): só aparece o texto que já passou pelo bloqueio
 * inteiro. O que chega depois da última checagem fica fora da tela até a próxima, então um texto bloqueado
 * nunca é mostrado. Achou palavra bloqueada, a fala ao vivo some e não volta até `reiniciar()`. A checagem
 * final da fala completa continua a cargo de quem chama.
 *
 * @example
 * const trava = new TravaDaFalaAoVivo();
 * const visivel = trava.receber(leitura); // undefined até haver texto checado
 */
export class TravaDaFalaAoVivo {
  private bloqueada = false;
  private mostrada: LeituraParcial | undefined;
  private caracteresChecados = 0;

  /** Devolve a leitura que pode aparecer agora: a última verificada, ou `undefined` se nada é seguro. */
  receber(leitura: LeituraParcial): LeituraParcial | undefined {
    if (this.bloqueada) return undefined;
    const texto = textoDaLeitura(leitura);
    if (texto.length - this.caracteresChecados < this.passoAtual()) return this.mostrada;
    this.caracteresChecados = texto.length;
    this.bloqueada = textoBloqueado(texto);
    this.mostrada = this.bloqueada ? undefined : leitura;
    return this.mostrada;
  }

  /** Começa uma fala nova: a trava volta ao estado inicial. */
  reiniciar(): void {
    this.bloqueada = false;
    this.mostrada = undefined;
    this.caracteresChecados = 0;
  }

  private passoAtual(): number {
    return Math.min(
      PASSO_MAXIMO_ENTRE_CHECAGENS,
      Math.max(PASSO_MINIMO_ENTRE_CHECAGENS, this.caracteresChecados),
    );
  }
}

function textoDaLeitura(leitura: LeituraParcial): string {
  return `${leitura.pensamento} ${leitura.resposta}`;
}
