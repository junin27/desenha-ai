import { falha, type Resultado } from "../domain/resultado";
import type { ErroDeRegra } from "../domain/rodada/erros";
import { limparNome } from "../domain/rodada/pontuacao";
import { textoBloqueado } from "../domain/ze/bloqueio";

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
  if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
  return falha({
    codigo: "nome_bloqueado",
    detalhe: `apelido "${limpo.valor}" com palavra da lista de bloqueio`,
  });
}
