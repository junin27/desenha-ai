import type { ReservaDoZe, Sorteador } from "../../application/portas";
import type { ConsultaDoDicionario } from "../../domain/dicionario/consulta";
import { falha, ok, type Resultado } from "../../domain/resultado";
import { vaza } from "../../domain/rodada/vazamento";
import type { Veredito } from "../../domain/rodada/veredito";
import { textoBloqueado } from "../../domain/ze/bloqueio";
import { NARRACOES_MODELO, RESPOSTA_BLOQUEADA, RESPOSTAS_MODELO } from "./narracoes";

/** Conteúdo de `charadas_reserva.json` (change dataset-do-ze): categoria em português → charadas. */
export type CharadasDeReserva = Readonly<Record<string, readonly string[]>>;

export interface ErroDeReserva {
  readonly codigo: "reserva_invalida";
  readonly detalhe: string;
}

// Último recurso, se nenhuma charada da categoria passar na conferência: a frase não tem o nome da categoria,
// porque "Desenhe: <categoria>" entregaria a palavra secreta na tela (achado d39a88e6, 14º ciclo do Mantis).
const CHARADA_SEM_RESERVA = "O Zé ficou sem charada, sô! Desenha o que vier na cabeça.";

/**
 * Reserva do Zé lida do arquivo de charadas do dataset e das narrações-modelo (D6).
 *
 * @example
 * new ReservaDeArquivo({ vaca: ["Malhada e mansa, quem é?"] }, sorteador).charada("vaca");
 */
export class ReservaDeArquivo implements ReservaDoZe {
  constructor(
    private readonly charadas: CharadasDeReserva,
    private readonly sorteador: Sorteador,
    // com o dicionário, a reserva também recusa palavra fora dele; sem ele, vale a regra antiga (D28)
    private readonly consulta?: ConsultaDoDicionario,
  ) {}

  /** A primeira charada sorteada que não é bloqueada nem vaza a palavra; sem nenhuma, a frase genérica. */
  charada(categoria: string): string {
    const candidatas = this.sorteador.embaralhar(this.charadas[categoria] ?? []);
    const limpa = candidatas.find(
      (charada) => !textoBloqueado(charada) && !vaza(categoria, charada, this.consulta),
    );
    return limpa ?? CHARADA_SEM_RESERVA;
  }

  narracao(veredito: Veredito, desafio: string, primeiroPalpite: string): string {
    const modelo = this.sorteador.embaralhar(NARRACOES_MODELO[veredito])[0] ?? "{desafio}";
    const texto = modelo.replaceAll("{desafio}", desafio).replaceAll("{palpite}", primeiroPalpite);
    return comMaiusculaNoInicioDasFrases(texto);
  }

  resposta(): string {
    return this.sorteador.embaralhar(RESPOSTAS_MODELO)[0] ?? RESPOSTA_BLOQUEADA;
  }

  respostaBloqueada(): string {
    return RESPOSTA_BLOQUEADA;
  }
}

/** Confere o formato do JSON antes de usá-lo; erro traz o que veio e o que se esperava. */
export function lerCharadasDeReserva(conteudo: unknown): Resultado<CharadasDeReserva, ErroDeReserva> {
  const esperado = 'esperado {"categoria": ["charada", ...]}';
  if (typeof conteudo !== "object" || conteudo === null || Array.isArray(conteudo)) {
    return falha({ codigo: "reserva_invalida", detalhe: `recebido ${tipoDe(conteudo)}; ${esperado}` });
  }
  for (const [categoria, lista] of Object.entries(conteudo)) {
    if (!Array.isArray(lista) || !lista.every((item) => typeof item === "string")) {
      const detalhe = `categoria "${categoria}" com ${tipoDe(lista)}; ${esperado}`;
      return falha({ codigo: "reserva_invalida", detalhe });
    }
  }
  return ok(conteudo as CharadasDeReserva);
}

function tipoDe(valor: unknown): string {
  if (Array.isArray(valor)) return "lista";
  return valor === null ? "null" : typeof valor;
}

/** As frases-modelo podem começar pelo desafio ("banana apareceu…"): sobe a primeira letra de cada frase. */
function comMaiusculaNoInicioDasFrases(texto: string): string {
  return texto.replace(
    /(^|[.!?]\s+)(\p{Ll})/gu,
    (_, antes: string, letra: string) => antes + letra.toUpperCase(),
  );
}
