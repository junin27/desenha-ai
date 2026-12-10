/*
 * Cancela o menu de contexto da página inteira (botão direito, tecla Menu, Shift+F10): o menu nativo oferece
 * Inspecionar, Salvar imagem e Imprimir, que levam ao DevTools e ao diálogo de arquivos do notebook do estande.
 * O modo `--kiosk` não desliga esse menu sozinho.
 *
 * Script clássico, sem import e fora do módulo: roda enquanto o index.html ainda mostra "Carregando as
 * redes…", antes de o módulo do jogo carregar (e mesmo que ele não carregue). A mesma regra fica em
 * presentation/bloqueio-do-menu-de-contexto.ts, instalada pelo main.ts; as duas são idempotentes.
 */
/* global document */
document.addEventListener(
  "contextmenu",
  function (evento) {
    evento.preventDefault();
  },
  true,
);
