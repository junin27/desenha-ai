/**
 * Cancela, na página inteira, o que tiraria o visitante do jogo no quiosque: o menu de contexto (Inspecionar,
 * Salvar imagem e Imprimir; o modo `--kiosk` não o desliga), arrastar e soltar arquivo ou texto na página
 * (navegaria para fora do jogo) e arrastar links e imagens. A captura na fase de captura vale para qualquer
 * elemento, inclusive o quadro de desenho.
 *
 * @example
 * instalarBloqueioDoMenuDeContexto(document);
 */
export function instalarBloqueioDoMenuDeContexto(alvo: Document): void {
  const cancelar = (evento: Event): void => {
    evento.preventDefault();
  };
  const opcoes = { capture: true };
  alvo.addEventListener("contextmenu", cancelar, opcoes);
  alvo.addEventListener("dragover", cancelar, opcoes);
  alvo.addEventListener("drop", cancelar, opcoes);
  alvo.addEventListener(
    "dragstart",
    (evento) => {
      if (evento.target instanceof Element && evento.target.closest("a, img") !== null)
        evento.preventDefault();
    },
    opcoes,
  );
}
