import type { ResumoDaVitrine } from "../../application/resumo-da-vitrine";
import { caminho, fracao, inteiroPositivo, positivo } from "./leitura-de-json";
import { lerAcertoDaRede } from "./metricas-do-treino";

/** O conteúdo já baixado dos três arquivos (`undefined` quando o arquivo falta ou não é JSON). */
export interface FontesDoResumo {
  readonly redes: unknown;
  readonly slm: unknown;
  readonly ficha: unknown;
}

/**
 * Números técnicos da vitrine (spec `vitrine-da-abertura`, "Números lidos das métricas"). Cada campo é opcional:
 * arquivo ausente, malformado ou campo fora do formato vira `undefined`, e a tela omite o número. Mora na
 * infraestrutura porque conhece o formato dos arquivos (change limpeza-da-revisao-de-codigo, D3).
 */
export function lerResumoDaVitrine(fontes: FontesDoResumo): ResumoDaVitrine {
  const resumo: Record<string, unknown> = {
    cnn: lerAcertoDaRede(fontes.redes, "CNN"),
    lstm: lerAcertoDaRede(fontes.redes, "LSTM"),
    ensemble: lerAcertoDaRede(fontes.redes, "Ensemble"),
    ensembleComMetade: fracao(caminho(fontes.redes, ["curva_antecipada", "Ensemble", "0.5"])),
    lora: lora(fontes.slm),
    exemplosDoZe: exemplosDoZe(fontes.slm),
    formato: formato(fontes.slm),
    quantizacao: quantizacao(fontes.slm),
    testes: testes(fontes.ficha),
  };
  return Object.fromEntries(Object.entries(resumo).filter(([, valor]) => valor !== undefined));
}

function lora(slm: unknown): ResumoDaVitrine["lora"] {
  const rank = inteiroPositivo(caminho(slm, ["lora", "r"]));
  const percentualTreinavel = positivo(caminho(slm, ["lora", "percentual"]));
  return rank === undefined || percentualTreinavel === undefined ? undefined : { rank, percentualTreinavel };
}

function exemplosDoZe(slm: unknown): number | undefined {
  const partes = ["treino", "validacao", "teste"].map((parte) =>
    inteiroPositivo(caminho(slm, ["dados", parte])),
  );
  return partes.some((parte) => parte === undefined)
    ? undefined
    : partes.reduce<number>((soma, parte) => soma + (parte ?? 0), 0);
}

function formato(slm: unknown): ResumoDaVitrine["formato"] {
  const base = fracao(caminho(slm, ["teste", "base", "formato"]));
  const destilado = fracao(caminho(slm, ["teste", "destilado", "formato"]));
  return base === undefined || destilado === undefined ? undefined : { base, destilado };
}

function quantizacao(slm: unknown): ResumoDaVitrine["quantizacao"] {
  const linhas = caminho(slm, ["quantizacao"]);
  if (!Array.isArray(linhas)) return undefined;
  const linha = (nome: string): unknown => linhas.find((item) => caminho(item, ["formato"]) === nome);
  const gb16Bits = positivo(caminho(linha("FP16/BF16"), ["teorico_gb"]));
  const gb8Bits = positivo(caminho(linha("INT8"), ["real_gb"]));
  return gb16Bits === undefined || gb8Bits === undefined ? undefined : { gb16Bits, gb8Bits };
}

function testes(ficha: unknown): ResumoDaVitrine["testes"] {
  const python = inteiroPositivo(caminho(ficha, ["testes", "python"]));
  const typescript = inteiroPositivo(caminho(ficha, ["testes", "typescript"]));
  return python === undefined || typescript === undefined ? undefined : { python, typescript };
}
