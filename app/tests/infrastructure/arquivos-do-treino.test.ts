import { describe, expect, it } from "vitest";
import { lerArquivosDoTreino } from "../../src/infrastructure/arquivos/arquivos-do-treino";
import type { Buscador } from "../../src/infrastructure/narrador-llama-server";

// Change limpeza-da-revisao-de-codigo, D3 (achado 7): cada arquivo do treino é baixado uma vez e lido por um
// leitor só, que serve o painel técnico e a vitrine.
const ARQUIVOS: Readonly<Record<string, unknown>> = {
  "modelos/metricas_redes.json": {
    w_cnn: 0.5,
    teste: {
      CNN: { acuracia: 0.9241, top3: 0.9876 },
      LSTM: { acuracia: 0.9278, top3: 0.9893 },
      Ensemble: { acuracia: 0.947, top3: 0.9931 },
    },
    curva_antecipada: { Ensemble: { "0.5": 0.7857 } },
  },
  "modelos/metricas_slm.json": {
    lora: { r: 16, percentual: 1.0132 },
    dados: { treino: 363, validacao: 46, teste: 46 },
    teste: {
      base: { formato: 0.7826, por_tarefa: { CHARADA: 0.5 } },
      destilado: { formato: 1, por_tarefa: { CHARADA: 0.9 } },
    },
    quantizacao: [
      { formato: "FP16/BF16", teorico_gb: 3.441, real_gb: null },
      { formato: "INT8", teorico_gb: 1.72, real_gb: 1.834 },
    ],
  },
  "modelos/ficha_da_vitrine.json": { testes: { python: 483, typescript: 664 } },
};

function buscadorEspiao(pedidos: string[]): Buscador {
  return (url) => {
    pedidos.push(url);
    const conteudo = ARQUIVOS[url];
    return Promise.resolve(
      conteudo === undefined ? new Response("", { status: 404 }) : new Response(JSON.stringify(conteudo)),
    );
  };
}

describe("um leitor por arquivo do treino (achado 7)", () => {
  it("test_cada_arquivo_do_treino_e_baixado_uma_vez", async () => {
    const pedidos: string[] = [];
    await lerArquivosDoTreino(buscadorEspiao(pedidos), "modelos");
    expect([...pedidos].sort()).toEqual(Object.keys(ARQUIVOS).sort());
  });

  it("test_painel_e_vitrine_mostram_o_mesmo_numero", async () => {
    const lidos = await lerArquivosDoTreino(buscadorEspiao([]), "modelos");
    const cnnNoPainel = lidos.metricasDasRedes?.redes.find((rede) => rede.nome === "CNN");
    expect(lidos.resumo.cnn?.acuracia).toBe(cnnNoPainel?.acuracia);
    expect(lidos.resumo.formato?.destilado).toBe(lidos.metricasDoSlm?.modelos.destilado.formato);
    expect(lidos.resumo.ensembleComMetade).toBe(0.7857);
    expect(lidos.resumo.testes).toEqual({ python: 483, typescript: 664 });
  });

  it("test_arquivo_ausente_some_da_tela_sem_erro", async () => {
    const lidos = await lerArquivosDoTreino(
      () => Promise.resolve(new Response("", { status: 404 })),
      "modelos",
    );
    expect(lidos).toEqual({ metricasDasRedes: undefined, metricasDoSlm: undefined, resumo: {} });
  });
});
