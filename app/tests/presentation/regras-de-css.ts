import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Leitura simples de regras de CSS para os testes de layout: o happy-dom não calcula layout, então os testes
// provam que a regra existe; a geometria é medida em Chrome headless (docs/auditoria-ux/rodada-2/scripts).

/** Conteúdo de um arquivo de `src/`, ou texto vazio se ele não existir. */
export function lerCssDoApp(caminhoEmSrc: string): string {
  // caminho do Node, e não `new URL`: nos testes com happy-dom o URL global é outro e o `fs` não o aceita
  const caminho = resolve(import.meta.dirname, "../../src", caminhoEmSrc);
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

/** Folhas do app importadas pela entrada `estilos.css`, na ordem da cascata (caminhos a partir de `src/`). */
export function folhasNaOrdemDaCascata(): string[] {
  return [...lerCssDoApp("estilos.css").matchAll(/@import "\.\/([^"]+)";/g)].map((achado) => achado[1] ?? "");
}

/** As folhas cujo caminho começa com `prefixo`, juntas na ordem da cascata. */
function lerCssDasFolhas(prefixo: string): string {
  return folhasNaOrdemDaCascata()
    .filter((caminho) => caminho.startsWith(prefixo))
    .map(lerCssDoApp)
    .join("\n");
}

/** O antigo `estilo.css` (base e telas do jogo), que a D5 de limpeza-da-revisao-de-codigo dividiu em `estilos/`. */
export function lerCssDasTelas(): string {
  return lerCssDasFolhas("estilos/");
}

/** O antigo `vitrine.css`, dividido por grupo de capítulos (D5); a `abertura.css` fica de fora, como antes. */
export function lerCssDaVitrine(): string {
  return lerCssDasFolhas("presentation/vitrine/vitrine");
}
