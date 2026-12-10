import { partidasExibiveis } from "../../application/apelido";
import type { PartidaNoPlacar } from "../../domain/rodada/pontuacao";
import type { InformacoesDoJogo } from "./tela";

/** Quem guarda as partidas gravadas (o PlacarLocalStorage na composição). */
export interface LeitorDoPlacar {
  ler(): readonly PartidaNoPlacar[];
}

/**
 * Informações da tela do placar. O que a tela lê passa por `partidasExibiveis`: um apelido bloqueado gravado
 * antes da regra (ou um texto livre de versão antiga) não aparece, mesmo com o navegador cheio dele
 * (re-ataque do 14º ciclo, d48d4e70, D25).
 */
export function informacoesDoPlacar(
  nomesDasCategorias: readonly string[],
  leitor: LeitorDoPlacar,
  acuraciaDoEnsemble: number | undefined,
): InformacoesDoJogo {
  return {
    nomesDasCategorias,
    lerPlacar: () => partidasExibiveis(leitor.ler()),
    acuraciaDoEnsemble,
  };
}
