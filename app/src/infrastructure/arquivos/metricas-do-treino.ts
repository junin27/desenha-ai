import type {
  LinhaDeQuantizacao,
  MetricaDeRede,
  MetricasDasRedes,
  MetricasDoSlm,
  ResumoDoSlm,
} from "../../application/metricas-do-treino";
import { caminho, fracao, numero, objeto, type Objeto } from "./leitura-de-json";

/*
 * Leitura tolerante das métricas do treino (D5 do design da bancada-do-ze): o painel é um extra, então
 * arquivo ausente ou fora do formato vira `undefined` (a tela mostra "—") em vez de erro. A vitrine lê os mesmos
 * campos por `lerAcertoDaRede` (change limpeza-da-revisao-de-codigo, D3).
 */
const REDES = ["CNN", "LSTM", "Ensemble"] as const;

/** `metricas_redes.json` do notebook 1. */
export function lerMetricasDasRedes(conteudo: unknown): MetricasDasRedes | undefined {
  const pesoDaCnn = numero(objeto(conteudo)?.["w_cnn"]);
  if (pesoDaCnn === undefined) return undefined;
  const redes = REDES.map((nome): MetricaDeRede | undefined => {
    const acerto = lerAcertoDaRede(conteudo, nome);
    return acerto === undefined ? undefined : { nome, ...acerto };
  });
  return redes.every((rede) => rede !== undefined) ? { redes, pesoDaCnn } : undefined;
}

/** Acurácia e top-3 de uma rede em `metricas_redes.json` (painel técnico e vitrine). */
export function lerAcertoDaRede(
  conteudo: unknown,
  nome: string,
): { readonly acuracia: number; readonly top3: number } | undefined {
  const acuracia = fracao(caminho(conteudo, ["teste", nome, "acuracia"]));
  const top3 = fracao(caminho(conteudo, ["teste", nome, "top3"]));
  return acuracia === undefined || top3 === undefined ? undefined : { acuracia, top3 };
}

/** `metricas_slm.json` do notebook 3. */
export function lerMetricasDoSlm(conteudo: unknown): MetricasDoSlm | undefined {
  const dados = objeto(conteudo);
  const teste = objeto(dados?.["teste"]);
  const base = resumoDoSlm(objeto(teste?.["base"]));
  const destilado = resumoDoSlm(objeto(teste?.["destilado"]));
  const quantizacao = linhasDeQuantizacao(dados?.["quantizacao"]);
  if (base === undefined || destilado === undefined || quantizacao === undefined) return undefined;
  return { ensaio: dados?.["ensaio"] === true, modelos: { base, destilado }, quantizacao };
}

function resumoDoSlm(dados: Objeto | undefined): ResumoDoSlm | undefined {
  const formato = fracao(dados?.["formato"]);
  const tarefas = objeto(dados?.["por_tarefa"]);
  if (formato === undefined || tarefas === undefined) return undefined;
  const porTarefa = Object.fromEntries(
    Object.entries(tarefas).flatMap(([tarefa, valor]) => {
      const acerto = numero(valor);
      return acerto === undefined ? [] : [[tarefa, acerto] as const];
    }),
  );
  return { formato, porTarefa };
}

function linhasDeQuantizacao(valor: unknown): LinhaDeQuantizacao[] | undefined {
  if (!Array.isArray(valor)) return undefined;
  const linhas = valor.map((item: unknown) => {
    const linha = objeto(item);
    const teoricoGb = numero(linha?.["teorico_gb"]);
    const formato = linha?.["formato"];
    if (teoricoGb === undefined || typeof formato !== "string") return undefined;
    return { formato, teoricoGb, realGb: numero(linha?.["real_gb"]) };
  });
  return linhas.every((linha) => linha !== undefined) ? linhas : undefined;
}
