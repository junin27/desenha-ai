import type { PreferenciasDoDesenho } from "../application/portas";
import type { ModoDeDesenho } from "../domain/rodada/modo-de-desenho";
import {
  criarDuracao,
  DURACAO_ILIMITADA,
  DURACAO_PADRAO,
  type DuracaoDaRodada,
} from "../domain/rodada/duracao";
import type { ArmazenamentoDoNavegador } from "./placar-local-storage";

/** Versão na chave, como no placar e na voz: formato novo não quebra a leitura do antigo. */
export const CHAVE_DO_DESENHO = "desenha-ai-so:desenho:v1";

interface Guardado {
  readonly som: boolean;
  readonly modo: ModoDeDesenho;
  readonly duracao: DuracaoDaRodada;
}

const PADRAO: Guardado = { som: true, modo: "mouse", duracao: DURACAO_PADRAO };
/** A duração vai como texto ("45" ou "ilimitada"), legível no armazenamento do navegador (D7). */
const TEXTO_DA_ILIMITADA = "ilimitada";

/**
 * Som do lápis, modo de desenho e duração da rodada no `localStorage`. Valor estranho vale o padrão (som
 * ligado, Mouse, 20 s); se o
 * navegador recusar gravar, a escolha vale em memória até a página fechar.
 *
 * @example
 * new PreferenciasDoDesenhoLocalStorage(window.localStorage).gravarModo("mao");
 */
export class PreferenciasDoDesenhoLocalStorage implements PreferenciasDoDesenho {
  private atual: Guardado;

  constructor(private readonly armazenamento: ArmazenamentoDoNavegador) {
    this.atual = lerGuardado(armazenamento.getItem(CHAVE_DO_DESENHO));
  }

  somLigado(): boolean {
    return this.atual.som;
  }

  gravarSomLigado(ligado: boolean): void {
    this.gravar({ ...this.atual, som: ligado });
  }

  modo(): ModoDeDesenho {
    return this.atual.modo;
  }

  gravarModo(modo: ModoDeDesenho): void {
    this.gravar({ ...this.atual, modo });
  }

  duracao(): DuracaoDaRodada {
    return this.atual.duracao;
  }

  gravarDuracao(duracao: DuracaoDaRodada): void {
    this.gravar({ ...this.atual, duracao });
  }

  private gravar(novo: Guardado): void {
    this.atual = novo;
    try {
      this.armazenamento.setItem(
        CHAVE_DO_DESENHO,
        JSON.stringify({ ...novo, duracao: textoDaDuracao(novo.duracao) }),
      );
    } catch (erro) {
      console.warn("Preferência do desenho não gravada no navegador; segue só em memória.", erro);
    }
  }
}

function lerGuardado(texto: string | null): Guardado {
  if (texto === null) return PADRAO;
  try {
    const valor: unknown = JSON.parse(texto);
    if (typeof valor !== "object" || valor === null) return PADRAO;
    const { som, modo, duracao } = valor as Record<string, unknown>;
    return {
      som: typeof som === "boolean" ? som : PADRAO.som,
      modo: modo === "mao" || modo === "mouse" ? modo : PADRAO.modo,
      duracao: duracaoDoTexto(duracao),
    };
  } catch {
    return PADRAO; // JSON quebrado: vale o padrão, como no placar
  }
}

function textoDaDuracao(duracao: DuracaoDaRodada): string {
  return duracao.tipo === "ilimitada" ? TEXTO_DA_ILIMITADA : String(duracao.segundos);
}

/** Só texto com inteiro de 5 a 300 ou "ilimitada"; o resto (inclusive número cru) vale 20 s. */
function duracaoDoTexto(guardado: unknown): DuracaoDaRodada {
  if (guardado === TEXTO_DA_ILIMITADA) return DURACAO_ILIMITADA;
  if (typeof guardado !== "string" || !/^\d+$/.test(guardado)) return PADRAO.duracao;
  const duracao = criarDuracao(Number(guardado));
  return duracao.ok ? duracao.valor : PADRAO.duracao;
}
