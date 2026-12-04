import type { MetricasDasRedes, MetricasDoSlm } from "../../application/metricas-do-treino";
import type { ResumoDaVitrine } from "../../application/resumo-da-vitrine";
import type { Buscador } from "../narrador-llama-server";
import { buscarJson } from "./buscar-json";
import { lerMetricasDasRedes, lerMetricasDoSlm } from "./metricas-do-treino";
import { lerResumoDaVitrine } from "./resumo-da-vitrine";

export interface ArquivosDoTreino {
  readonly metricasDasRedes: MetricasDasRedes | undefined;
  readonly metricasDoSlm: MetricasDoSlm | undefined;
  readonly resumo: ResumoDaVitrine;
}

/**
 * Baixa uma vez cada arquivo do treino e entrega o painel técnico e a vitrine lidos do mesmo conteúdo
 * (change limpeza-da-revisao-de-codigo, D3). Arquivo ausente vira "—" no painel e some da vitrine.
 *
 * @example
 * const { metricasDasRedes, resumo } = await lerArquivosDoTreino(fetch.bind(window), "modelos");
 */
export async function lerArquivosDoTreino(buscar: Buscador, pasta: string): Promise<ArquivosDoTreino> {
  const [redes, slm, ficha] = await Promise.all(
    ["metricas_redes", "metricas_slm", "ficha_da_vitrine"].map(async (nome) => {
      const lido = await buscarJson(buscar, `${pasta}/${nome}.json`);
      return lido.ok ? lido.valor : undefined;
    }),
  );
  return {
    metricasDasRedes: redes === undefined ? undefined : lerMetricasDasRedes(redes),
    metricasDoSlm: slm === undefined ? undefined : lerMetricasDoSlm(slm),
    resumo: lerResumoDaVitrine({ redes, slm, ficha }),
  };
}
