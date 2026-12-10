/**
 * Consulta ao contrário, como o Hunspell faz: a palavra inteira, um sufixo, dois sufixos, um prefixo ou prefixo com
 * sufixo. Espelha `raizes_da_palavra` do Python (desenha_ml.dicionario); cada função corresponde a uma função de lá.
 */
import type { Afixos, RegraDePrefixo, RegraDeSufixo } from "./afixos";
import { normalizar } from "./normalizar";
import type { Raizes } from "./raizes";

export function raizesDaPalavra(palavra: string, afixos: Afixos, raizes: Raizes): ReadonlySet<string> {
  const forma = normalizar(palavra);
  if (forma === "") return new Set();
  const achadas = new Set<string>();
  if (raizes.has(forma)) achadas.add(forma);
  for (const raiz of [
    ...porSufixo(forma, afixos, raizes),
    ...porDoisSufixos(forma, afixos, raizes),
    ...porPrefixo(forma, afixos, raizes),
    ...porPrefixoESufixo(forma, afixos, raizes),
  ]) {
    achadas.add(raiz);
  }
  return achadas;
}

/** Desfaz uma regra: tira o que ela acrescentou no fim e devolve o que ela tinha tirado da raiz. */
function tirarERepor(forma: string, acrescenta: string, remove: string): string {
  return forma.slice(0, forma.length - acrescenta.length) + remove;
}

function* regrasDeSufixo(
  forma: string,
  indice: ReadonlyMap<string, readonly RegraDeSufixo[]>,
  tamanho: number,
): Generator<RegraDeSufixo> {
  for (let tamanhoDoFim = 0; tamanhoDoFim <= Math.min(tamanho, forma.length); tamanhoDoFim++) {
    yield* indice.get(forma.slice(forma.length - tamanhoDoFim)) ?? [];
  }
}

function* regrasDePrefixo(
  forma: string,
  indice: ReadonlyMap<string, readonly RegraDePrefixo[]>,
  tamanho: number,
): Generator<RegraDePrefixo> {
  for (let tamanhoDoInicio = 0; tamanhoDoInicio <= Math.min(tamanho, forma.length); tamanhoDoInicio++) {
    yield* indice.get(forma.slice(0, tamanhoDoInicio)) ?? [];
  }
}

function raizTemBandeira(candidata: string, bandeira: string, raizes: Raizes): boolean {
  const bandeiras = raizes.get(candidata) ?? "";
  return bandeira !== "" && bandeiras.includes(bandeira);
}

function porSufixo(forma: string, afixos: Afixos, raizes: Raizes): Set<string> {
  const achadas = new Set<string>();
  for (const regra of regrasDeSufixo(forma, afixos.sufixosPorAcrescimo, afixos.tamanhoMaximoSufixo)) {
    const raiz = tirarERepor(forma, regra.acrescenta, regra.remove);
    if (raizTemBandeira(raiz, regra.bandeira, raizes) && regra.condicao.test(raiz)) achadas.add(raiz);
  }
  return achadas;
}

/** Sufixo externo sai primeiro; o intermediário vem de uma regra que aceita a bandeira externa. */
function porDoisSufixos(forma: string, afixos: Afixos, raizes: Raizes): Set<string> {
  const achadas = new Set<string>();
  for (const externo of regrasDeSufixo(forma, afixos.sufixosPorAcrescimo, afixos.tamanhoMaximoSufixo)) {
    const intermediaria = tirarERepor(forma, externo.acrescenta, externo.remove);
    if (!externo.condicao.test(intermediaria)) continue;
    const encadeaveis =
      afixos.sufixosQueContinuam.get(externo.bandeira) ?? new Map<string, readonly RegraDeSufixo[]>();
    for (const raiz of raizDeEncadeados(intermediaria, encadeaveis, afixos, raizes)) achadas.add(raiz);
  }
  return achadas;
}

function raizDeEncadeados(
  intermediaria: string,
  encadeaveis: ReadonlyMap<string, readonly RegraDeSufixo[]>,
  afixos: Afixos,
  raizes: Raizes,
): Set<string> {
  const achadas = new Set<string>();
  for (const interno of regrasDeSufixo(intermediaria, encadeaveis, afixos.tamanhoMaximoSufixo)) {
    const raiz = tirarERepor(intermediaria, interno.acrescenta, interno.remove);
    if (raizTemBandeira(raiz, interno.bandeira, raizes) && interno.condicao.test(raiz)) achadas.add(raiz);
  }
  return achadas;
}

function porPrefixo(forma: string, afixos: Afixos, raizes: Raizes): Set<string> {
  const achadas = new Set<string>();
  for (const regra of regrasDePrefixo(forma, afixos.prefixosPorAcrescimo, afixos.tamanhoMaximoPrefixo)) {
    const raiz = regra.remove + forma.slice(regra.acrescenta.length);
    if (raizTemBandeira(raiz, regra.bandeira, raizes) && regra.condicao.test(raiz)) achadas.add(raiz);
  }
  return achadas;
}

/** Só vale quando as duas regras têm cruzamento Y: a raiz tem de carregar as duas bandeiras. */
function porPrefixoESufixo(forma: string, afixos: Afixos, raizes: Raizes): Set<string> {
  const achadas = new Set<string>();
  for (const prefixo of regrasDePrefixo(forma, afixos.prefixosPorAcrescimo, afixos.tamanhoMaximoPrefixo)) {
    if (!prefixo.cruzada) continue;
    const semPrefixo = prefixo.remove + forma.slice(prefixo.acrescenta.length);
    for (const sufixo of regrasDeSufixo(semPrefixo, afixos.sufixosPorAcrescimo, afixos.tamanhoMaximoSufixo)) {
      const raiz = tirarERepor(semPrefixo, sufixo.acrescenta, sufixo.remove);
      if (cruza(prefixo, sufixo, raiz, raizes) && sufixo.condicao.test(raiz)) achadas.add(raiz);
    }
  }
  return achadas;
}

function cruza(prefixo: RegraDePrefixo, sufixo: RegraDeSufixo, raiz: string, raizes: Raizes): boolean {
  return (
    sufixo.cruzada &&
    prefixo.condicao.test(raiz) &&
    raizTemBandeira(raiz, prefixo.bandeira, raizes) &&
    raizTemBandeira(raiz, sufixo.bandeira, raizes)
  );
}
