import { falha, type Resultado } from "../domain/resultado";
import { apelidoDaLista } from "../domain/rodada/apelidos-da-lista";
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
 * Só as partidas cujo nome é um apelido da lista fechada (D22 do 13º ciclo, spec "Placar só com apelidos da
 * lista"). O que foi gravado com texto livre, antes da lista, fica de fora. Nada é apagado do navegador.
 * A regra do apelido continua valendo como segunda checagem (spec pontuacao-e-placar, D2 da passada 2).
 *
 * @example
 * partidasExibiveis([{ nome: "Tatu Ligeiro", pontos: 1, terminadaEmMs: 1, modo: "mouse" }]).length; // 1
 */
export function partidasExibiveis(partidas: readonly PartidaNoPlacar[]): PartidaNoPlacar[] {
  return partidas.filter((partida) => apelidoDaLista(partida.nome) && apelidoAceito(partida.nome).ok);
}
