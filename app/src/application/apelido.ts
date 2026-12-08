import { falha, type Resultado } from "../domain/resultado";
import type { ErroDeRegra } from "../domain/rodada/erros";
import { limparNome, type PartidaNoPlacar } from "../domain/rodada/pontuacao";
import { temCaractereVisivel, textoBloqueado } from "../domain/ze/bloqueio";

/**
 * Nome limpo pela regra do placar e sem palavra da lista de bloqueio do Pergunte ao Zé (spec pontuacao-e-placar,
 * D3 da change correcoes-da-revisao-de-codigo). A lista mora em `domain/ze`, que já importa `domain/rodada`; por
 * isso a checagem fica aqui e não em `limparNome`.
 *
 * @example
 * apelidoAceito("  Zé  da Roça "); // { ok: true, valor: "Zé da Roça" }
 */
export function apelidoAceito(nome: string): Resultado<string, ErroDeRegra> {
  const limpo = limparNome(nome);
  if (limpo.ok && !temCaractereVisivel(limpo.valor)) {
    // só preenchedores fora de Cf (U+3164, U+2800…): apareceria em branco no placar (7º ciclo do Mantis)
    return falha({
      codigo: "nome_invalido",
      detalhe: "apelido sem caractere visível; esperado ao menos uma letra",
    });
  }
  if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
  return falha({
    codigo: "nome_bloqueado",
    detalhe: `apelido "${limpo.valor}" com palavra da lista de bloqueio`,
  });
}

/**
 * Só as partidas cujo nome passa pela regra do apelido (spec pontuacao-e-placar, "Placar sem apelido bloqueado
 * gravado", change correcoes-da-passada-2-do-mantis, D2): o que foi gravado antes da lista de bloqueio, ou no
 * placar v1 migrado, não aparece. Nada é apagado do navegador.
 *
 * @example
 * partidasExibiveis([{ nome: "Ana", pontos: 1, terminadaEmMs: 1, modo: "mouse" }]).length; // 1
 */
export function partidasExibiveis(partidas: readonly PartidaNoPlacar[]): PartidaNoPlacar[] {
  return partidas.filter((partida) => apelidoAceito(partida.nome).ok);
}
