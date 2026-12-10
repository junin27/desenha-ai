/**
 * Cancela o menu de contexto da página inteira (botão direito, tecla Menu, Shift+F10). O menu nativo do
 * navegador oferece Inspecionar, Salvar imagem e Imprimir, que levam ao DevTools e ao diálogo de arquivos do
 * notebook do estande; o modo `--kiosk` não desliga esse menu sozinho. A captura na fase de captura vale para
 * qualquer elemento, inclusive o quadro de desenho.
 *
 * @example
 * instalarBloqueioDoMenuDeContexto(document);
 */
export function instalarBloqueioDoMenuDeContexto(alvo: Document): void {
  alvo.addEventListener(
    "contextmenu",
    (evento) => {
      evento.preventDefault();
    },
    { capture: true },
  );
}
