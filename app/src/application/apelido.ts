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
  if (limpo.ok && temMarcaOuControleEstranho(limpo.valor)) {
    return falha({
      codigo: "nome_invalido",
      detalhe: `apelido "${limpo.valor}" com marca solta, controle ou caractere de substituição`,
    });
  }
  if (!limpo.ok || !textoBloqueado(limpo.valor)) return limpo;
  return falha({
    codigo: "nome_bloqueado",
    detalhe: `apelido "${limpo.valor}" com palavra da lista de bloqueio`,
  });
}

// Pilha de marcas sobre uma letra (zalgo) sobe por cima do pódio; duas bastam para o vietnamita (13º ciclo do
// Mantis, 54fcd906).
const MARCAS_POR_LETRA_MAXIMO = 2;
const CARACTERE_DE_SUBSTITUICAO = String.fromCodePoint(0xfffd);
const CONTROLE = /\p{Cc}/u;
const MARCA = /\p{M}/u;

/** Controle (Cc) ou caractere de substituição não é letra: sai como quadrado ou some no placar (54fcd906). */
function temControleOuSubstituicao(texto: string): boolean {
  return Array.from(texto).some((caractere) => CONTROLE.test(caractere) || caractere === CARACTERE_DE_SUBSTITUICAO);
}

/** Marca sem letra antes (início ou depois de espaço) ou com mais marcas que o limite sobre a mesma letra. */
function temMarcaSolta(texto: string): boolean {
  let marcasSeguidas = 0;
  let anteriorEhLetra = false;
  for (const caractere of texto.normalize("NFC")) {
    if (!MARCA.test(caractere)) {
      marcasSeguidas = 0;
      anteriorEhLetra = caractere.trim() !== "";
      continue;
    }
    marcasSeguidas += 1;
    if (!anteriorEhLetra || marcasSeguidas > MARCAS_POR_LETRA_MAXIMO) return true;
  }
  return false;
}

function temMarcaOuControleEstranho(texto: string): boolean {
  return temControleOuSubstituicao(texto) || temMarcaSolta(texto);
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
