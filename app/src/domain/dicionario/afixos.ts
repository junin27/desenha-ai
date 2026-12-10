/**
 * Regras PFX e SFX do .aff do VERO. A consulta remonta a raiz desfazendo cada regra: tira o que ela acrescentou e
 * devolve o que ela tinha tirado (espelha `desenha_ml.dicionario`).
 */
import { normalizar } from "./normalizar";

const MARCA_VAZIA = "0";
const CONDICAO_SEMPRE = ".";
const TIPO_SUFIXO = "SFX";
const TIPO_PREFIXO = "PFX";
const MARCA_CRUZADA = "Y";
const CAMPOS_DO_CABECALHO = 4;
const CAMPOS_MINIMOS_DA_REGRA = 4;
const CAMPO_DA_CONDICAO = 4;

export interface RegraDeSufixo {
  readonly bandeira: string;
  readonly remove: string;
  readonly acrescenta: string;
  readonly condicao: RegExp;
  readonly continuacao: ReadonlySet<string>;
  readonly cruzada: boolean;
}

export interface RegraDePrefixo {
  readonly bandeira: string;
  readonly remove: string;
  readonly acrescenta: string;
  readonly condicao: RegExp;
  readonly cruzada: boolean;
}

export interface Afixos {
  readonly sufixosPorAcrescimo: ReadonlyMap<string, readonly RegraDeSufixo[]>;
  readonly prefixosPorAcrescimo: ReadonlyMap<string, readonly RegraDePrefixo[]>;
  readonly sufixosQueContinuam: ReadonlyMap<string, ReadonlyMap<string, readonly RegraDeSufixo[]>>;
  readonly tamanhoMaximoSufixo: number;
  readonly tamanhoMaximoPrefixo: number;
}

interface Cabecalho {
  readonly tipo: string;
  readonly bandeira: string;
  readonly cruzada: boolean;
}

/** Lê as regras PFX/SFX do .aff. Cabeçalho tem 4 campos com o cruzamento Y/N; cada regra tem 4 ou 5 campos. */
export function lerAfixos(textoAff: string): Afixos {
  const sufixos: RegraDeSufixo[] = [];
  const prefixos: RegraDePrefixo[] = [];
  const cache = new Map<string, RegExp>();
  let cabecalho: Cabecalho = { tipo: "", bandeira: "", cruzada: false };
  for (const linha of textoAff.split(/\r?\n/)) {
    const campos = linha.split(/\s+/).filter((campo) => campo !== "");
    if (ehCabecalho(campos)) {
      cabecalho = {
        tipo: campo(campos, 0),
        bandeira: campo(campos, 1),
        cruzada: campo(campos, 2) === MARCA_CRUZADA,
      };
    } else if (
      campos.length >= CAMPOS_MINIMOS_DA_REGRA &&
      (campo(campos, 0) === TIPO_SUFIXO || campo(campos, 0) === TIPO_PREFIXO)
    ) {
      acrescentarRegra(campos, cabecalho, cache, sufixos, prefixos);
    }
  }
  return montarAfixos(sufixos, prefixos);
}

function campo(campos: readonly string[], indice: number): string {
  return campos[indice] ?? "";
}

function ehCabecalho(campos: readonly string[]): boolean {
  return (
    campos.length === CAMPOS_DO_CABECALHO &&
    (campo(campos, 0) === TIPO_SUFIXO || campo(campos, 0) === TIPO_PREFIXO) &&
    (campo(campos, 2) === "Y" || campo(campos, 2) === "N") &&
    /^\d+$/.test(campo(campos, 3))
  );
}

function acrescentarRegra(
  campos: readonly string[],
  cabecalho: Cabecalho,
  cache: Map<string, RegExp>,
  sufixos: RegraDeSufixo[],
  prefixos: RegraDePrefixo[],
): void {
  if (campo(campos, 0) !== cabecalho.tipo) return;
  const remove = semMarca(campo(campos, 2));
  const [acrescentaBruto, continuacao] = splitPrimeiro(campo(campos, 3), "/");
  const acrescenta = semMarca(acrescentaBruto);
  const condicao = padrao(
    campos.length > CAMPO_DA_CONDICAO ? campo(campos, CAMPO_DA_CONDICAO) : CONDICAO_SEMPRE,
    cabecalho.tipo,
    cache,
  );
  if (cabecalho.tipo === TIPO_SUFIXO) {
    sufixos.push({
      bandeira: cabecalho.bandeira,
      remove,
      acrescenta,
      condicao,
      continuacao: new Set(continuacao),
      cruzada: cabecalho.cruzada,
    });
  } else {
    prefixos.push({ bandeira: cabecalho.bandeira, remove, acrescenta, condicao, cruzada: cabecalho.cruzada });
  }
}

/** Divide no primeiro separador, como `str.partition` do Python: sem separador, a segunda parte é vazia. */
function splitPrimeiro(texto: string, separador: string): [string, string] {
  const indice = texto.indexOf(separador);
  if (indice === -1) return [texto, ""];
  return [texto.slice(0, indice), texto.slice(indice + separador.length)];
}

/** O Hunspell escreve "0" para "nada"; aqui vira string vazia. */
function semMarca(texto: string): string {
  return texto === MARCA_VAZIA ? "" : normalizar(texto);
}

/** Sufixo casa no fim da raiz, prefixo no início. Os padrões se repetem no .aff: vão para um cache. */
function padrao(condicao: string, tipo: string, cache: Map<string, RegExp>): RegExp {
  const chave = `${tipo}:${condicao}`;
  const existente = cache.get(chave);
  if (existente !== undefined) return existente;
  const semAcento = normalizar(condicao);
  const ancora = tipo === TIPO_SUFIXO ? `(?:${semAcento})$` : `^(?:${semAcento})`;
  const criado = new RegExp(ancora);
  cache.set(chave, criado);
  return criado;
}

function montarAfixos(sufixos: readonly RegraDeSufixo[], prefixos: readonly RegraDePrefixo[]): Afixos {
  const porAcrescimo = new Map<string, RegraDeSufixo[]>();
  const encadeaveis = new Map<string, Map<string, RegraDeSufixo[]>>();
  for (const sufixo of sufixos) {
    adicionar(porAcrescimo, sufixo.acrescenta, sufixo);
    for (const bandeiraSeguinte of sufixo.continuacao) {
      const porAcrescimoDaBandeira = encadeaveis.get(bandeiraSeguinte) ?? new Map<string, RegraDeSufixo[]>();
      adicionar(porAcrescimoDaBandeira, sufixo.acrescenta, sufixo);
      encadeaveis.set(bandeiraSeguinte, porAcrescimoDaBandeira);
    }
  }
  const prefixosPorAcrescimo = new Map<string, RegraDePrefixo[]>();
  for (const prefixo of prefixos) adicionar(prefixosPorAcrescimo, prefixo.acrescenta, prefixo);
  return {
    sufixosPorAcrescimo: porAcrescimo,
    prefixosPorAcrescimo,
    sufixosQueContinuam: encadeaveis,
    tamanhoMaximoSufixo: maiorTamanho(sufixos.map((regra) => regra.acrescenta)),
    tamanhoMaximoPrefixo: maiorTamanho(prefixos.map((regra) => regra.acrescenta)),
  };
}

function adicionar<T>(mapa: Map<string, T[]>, chave: string, valor: T): void {
  const lista = mapa.get(chave) ?? [];
  lista.push(valor);
  mapa.set(chave, lista);
}

function maiorTamanho(textos: readonly string[]): number {
  return textos.reduce((maior, texto) => Math.max(maior, texto.length), 0);
}
