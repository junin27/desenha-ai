/*
 * Cancela, na página inteira, o que tiraria o visitante do jogo no quiosque:
 * - o menu de contexto (botão direito, tecla Menu, Shift+F10), que oferece Inspecionar, Salvar imagem e
 *   Imprimir, levando ao DevTools e ao diálogo de arquivos do notebook do estande; o modo `--kiosk` não o desliga;
 * - arrastar e soltar um arquivo ou um texto na página, que navegaria para fora do jogo (achado 0cebfcf8);
 * - arrastar um link ou uma imagem, que também leva para outro endereço.
 *
 * Script clássico, sem import e fora do módulo: roda enquanto o index.html ainda mostra "Carregando as redes…",
 * antes de o módulo do jogo carregar (e mesmo que ele não carregue). A mesma regra fica em
 * presentation/bloqueio-do-menu-de-contexto.ts, instalada pelo main.ts; as duas são idempotentes.
 */
/* global document, Element */
function cancelar(evento) {
  evento.preventDefault();
}

function cancelarArrastarDeLinkOuImagem(evento) {
  if (evento.target instanceof Element && evento.target.closest("a, img") !== null) evento.preventDefault();
}

document.addEventListener("contextmenu", cancelar, true);
document.addEventListener("dragover", cancelar, true);
document.addEventListener("drop", cancelar, true);
document.addEventListener("dragstart", cancelarArrastarDeLinkOuImagem, true);
