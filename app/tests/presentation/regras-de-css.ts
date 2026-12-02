import { existsSync, readFileSync } from "node:fs";

// Leitura simples de regras de CSS para os testes de layout: o happy-dom não calcula layout, então os testes
// provam que a regra existe; a geometria é medida em Chrome headless (docs/auditoria-ux/rodada-2/scripts).

/** Conteúdo de um arquivo de `src/`, ou texto vazio se ele não existir. */
export function lerCssDoApp(caminhoEmSrc: string): string {
  const caminho = new URL(`../../src/${caminhoEmSrc}`, import.meta.url);
  return existsSync(caminho) ? readFileSync(caminho, "utf8") : "";
}

/** Remove os comentários do CSS (um "}" ou uma vírgula dentro deles confundiria a leitura das regras). */
export function semComentarios(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Conteúdo do primeiro bloco `@media` cujo cabeçalho começa com `cabecalho` (chaves casadas), ou "". */
export function blocoDoMedia(css: string, cabecalho: string): string {
  const limpo = semComentarios(css);
  const inicio = limpo.indexOf(cabecalho);
  if (inicio < 0) return "";
  const abertura = limpo.indexOf("{", inicio);
  let nivel = 0;
  for (let posicao = abertura; posicao < limpo.length; posicao++) {
    if (limpo[posicao] === "{") nivel++;
    if (limpo[posicao] === "}" && --nivel === 0) return limpo.slice(abertura + 1, posicao);
  }
  return "";
}

/** Propriedades da primeira regra (fora de blocos aninhados) cujos seletores incluem `seletor`. */
export function regra(css: string, seletor: string): Map<string, string> {
  const limpo = semComentarios(css);
  const padrao = /([^{}]+)\{([^{}]*)\}/g;
  for (let achado = padrao.exec(limpo); achado; achado = padrao.exec(limpo)) {
    const seletores = (achado[1] ?? "").split(",").map((candidato) => candidato.trim());
    if (seletores.includes(seletor)) return propriedades(achado[2] ?? "");
  }
  return new Map();
}

/** Propriedades de um corpo de regra como mapa nome -> valor. */
function propriedades(corpo: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const linha of corpo.split(";")) {
    const separador = linha.indexOf(":");
    if (separador > 0) mapa.set(linha.slice(0, separador).trim(), linha.slice(separador + 1).trim());
  }
  return mapa;
}
