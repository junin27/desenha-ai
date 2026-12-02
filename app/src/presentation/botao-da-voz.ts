import { botao, criar } from "./dom";
import { criarIcone } from "./icones";

/** O que o botão precisa da voz (o `LeitorEmVoz` da aplicação satisfaz). */
export interface ControleDaVoz {
  readonly ligada: boolean;
  readonly disponivel: boolean;
  alternar(): void;
  aoMudar(ouvinte: () => void): () => void;
}

const SEM_VOZ = "Voz pt-BR não instalada";

/** Texto do botão: o estado ("ligada"/"desligada") vai num <span> para o CSS pintar de verde ou vermelho. */
function conteudoDoBotao(controle: ControleDaVoz): Node[] {
  if (!controle.disponivel) return [document.createTextNode(SEM_VOZ)];
  const estado = controle.ligada ? "ligada" : "desligada";
  return [
    document.createTextNode("Voz do Zé: "),
    criar("span", { classe: `estado-da-voz ${estado}`, texto: estado }),
  ];
}

/**
 * Botão liga/desliga da voz do Zé (spec `voz-do-ze`). Sem voz local em português, fica desativado e
 * diz por quê; quando as vozes terminam de carregar, ele se atualiza sozinho.
 *
 * @example
 * document.body.append(criarBotaoDaVoz(leitorEmVoz));
 */
export function criarBotaoDaVoz(controle: ControleDaVoz): HTMLButtonElement {
  const elemento = botao("", "voz", () => {
    controle.alternar();
  });
  const atualizar = (): void => {
    elemento.disabled = !controle.disponivel;
    elemento.replaceChildren(criarIcone("alto-falante"), ...conteudoDoBotao(controle));
  };
  controle.aoMudar(atualizar);
  atualizar();
  return elemento;
}
