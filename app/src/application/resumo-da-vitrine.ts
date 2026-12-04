/**
 * Números técnicos da vitrine (spec `vitrine-da-abertura`, "Números lidos das métricas"; D6 do design).
 *
 * Vêm de `metricas_redes.json` (notebook 1), `metricas_slm.json` (notebook 3) e `ficha_da_vitrine.json` (gerada pela
 * verificação), lidos em `infrastructure/arquivos/resumo-da-vitrine.ts`. Cada campo é opcional: o que falta, a
 * tela omite. Nada é inventado nem fica escrito à mão.
 */

export interface AcertoDaRede {
  readonly acuracia: number;
  readonly top3: number;
}

export interface ResumoDaVitrine {
  readonly cnn?: AcertoDaRede;
  readonly lstm?: AcertoDaRede;
  readonly ensemble?: AcertoDaRede;
  /** Acerto do ensemble com 50% dos pontos do desenho (curva antecipada). */
  readonly ensembleComMetade?: number;
  readonly lora?: { readonly rank: number; readonly percentualTreinavel: number };
  /** Exemplos aprovados do dataset do Zé (treino + validação + teste). */
  readonly exemplosDoZe?: number;
  /** Fração das falas no formato certo, antes e depois da destilação. */
  readonly formato?: { readonly base: number; readonly destilado: number };
  /** Tamanho do Zé: teórico em 16 bits e o GGUF real de 8 bits. */
  readonly quantizacao?: { readonly gb16Bits: number; readonly gb8Bits: number };
  readonly testes?: { readonly python: number; readonly typescript: number };
}

const CASAS_DECIMAIS = 1;

/** 0,9241 -> "92,4%" (uma casa decimal, vírgula). */
export function formatarPorcentagem(fracao: number): string {
  return `${(fracao * 100).toFixed(CASAS_DECIMAIS).replace(".", ",")}%`;
}
