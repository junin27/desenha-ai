/**
 * Consulta de palavras do dicionário do jogo: "a palavra existe?" e "de quais raízes ela vem?". É o mesmo
 * contrato de `desenha_ml.dicionario` (`existe`, `raizes_da_palavra`), conferido por `contratos/dicionario.json`.
 */
import { lerAfixos, type Afixos } from "./afixos";
import { CLASSE_DO_APOSTROFO } from "./apostrofo";
import { normalizar } from "./normalizar";
import { raizesDaPalavra } from "./raizes-da-palavra";
import { lerRaizes, lerRegionais, type Raizes } from "./raizes";

/** Os três arquivos do dicionário já como texto: o domínio não lê arquivo (quem lê é a infraestrutura). */
export interface TextosDoDicionario {
  readonly aff: string;
  readonly dic: string;
  readonly regionais: string;
}

/** Falha esperada ao carregar o dicionário: o jogo cai na reserva (falha fechada, D28). */
export interface ErroDeDicionario {
  readonly codigo: "dicionario_indisponivel";
  readonly detalhe: string;
}

export interface ConsultaDoDicionario {
  existe(palavra: string): boolean;
  raizesDa(palavra: string): ReadonlySet<string>;
}

/** Palavras de uma letra que são palavras da charada. Conferido antes de tirar o acento: "á" e "ó" ficam de fora. */
const PALAVRAS_DE_UMA_LETRA: ReadonlySet<string> = new Set(["a", "e", "o", "é", "à", "ô"]);
const PADRAO_DO_APOSTROFO = new RegExp(`[${CLASSE_DO_APOSTROFO}]`);
const PADRAO_DO_HIFEN = "-";

/** Monta a consulta a partir dos textos. Quem carrega os arquivos é a infraestrutura (uma vez, na inicialização). */
export function montarConsultaDoDicionario(textos: TextosDoDicionario): ConsultaDoDicionario {
  const afixos = lerAfixos(textos.aff);
  const raizes = lerRaizes(textos.dic);
  const regionais = lerRegionais(textos.regionais);
  return new ConsultaDeRaizes(afixos, raizes, regionais);
}

class ConsultaDeRaizes implements ConsultaDoDicionario {
  constructor(
    private readonly afixos: Afixos,
    private readonly raizes: Raizes,
    private readonly regionais: ReadonlySet<string>,
  ) {}

  raizesDa(palavra: string): ReadonlySet<string> {
    return raizesDaPalavra(palavra, this.afixos, this.raizes);
  }

  existe(palavra: string): boolean {
    if (Array.from(palavra).length === 1) return PALAVRAS_DE_UMA_LETRA.has(palavra.toLowerCase());
    const partesDoApostrofo = palavra.split(PADRAO_DO_APOSTROFO);
    if (partesDoApostrofo.length > 1) return this.existeComElisao(partesDoApostrofo);
    return this.existeSemApostrofo(palavra);
  }

  /** Só uma letra antes do apóstrofo é elisão ("d", "n"); a palavra depois tem de existir sozinha. */
  private existeComElisao(partes: readonly string[]): boolean {
    const [antes = "", depois = ""] = partes;
    if (partes.length !== 2 || Array.from(antes).length !== 1 || depois === "") return false;
    return this.existeSemApostrofo(depois);
  }

  private existeSemApostrofo(palavra: string): boolean {
    const forma = normalizar(palavra);
    if (forma === "") return false;
    if (this.regionais.has(forma) || this.raizesDa(forma).size > 0) return true;
    const partes = forma.split(PADRAO_DO_HIFEN);
    if (partes.length < 2) return false;
    return partes.every(
      (parte) => parte !== "" && (this.regionais.has(parte) || this.raizesDa(parte).size > 0),
    );
  }
}
