import type { ModeloDoZe } from "../application/portas";

/** Portas que a `demo-offline` usa para subir os dois `llama-server` (D6 da bancada-do-ze; conferidas em `contratos/demo.json`). */
const ENDERECOS_PADRAO: Readonly<Record<ModeloDoZe, string>> = {
  destilado: "http://127.0.0.1:8080",
  base: "http://127.0.0.1:8081",
};
const PARAMETRO_DO_MODELO: Readonly<Record<ModeloDoZe, string>> = { destilado: "ze", base: "zebase" };
/**
 * Só o próprio computador: a URL do jogo não pode mandar a pergunta do visitante para outro host (achado e383a77f).
 * A porta tem de ser numérica e o endereço não pode ter caminho; o que não casa cai no padrão.
 */
const ENDERECO_LOCAL = /^http:\/\/(127\.0\.0\.1|localhost):(\d{1,5})$/;
/** Faixa de portas TCP válidas (D24 do 14º ciclo): 0 não é porta de servidor e acima de 65535 não existe. */
const PORTA_MINIMA = 1;
const PORTA_MAXIMA = 65535;

function portaNaFaixa(pedido: string): boolean {
  const porta = Number(ENDERECO_LOCAL.exec(pedido)?.[2]);
  return porta >= PORTA_MINIMA && porta <= PORTA_MAXIMA;
}

/**
 * Endereços dos dois Zés, trocáveis pela URL do jogo sem rebuild (`?ze=` e `?zebase=`).
 *
 * @example
 * enderecosDoZe("?zebase=http://127.0.0.1:9090").base; // "http://127.0.0.1:9090"
 */
export function enderecosDoZe(busca: string): Readonly<Record<ModeloDoZe, string>> {
  const parametros = new URLSearchParams(busca);
  const endereco = (modelo: ModeloDoZe): string => {
    const pedido = (parametros.get(PARAMETRO_DO_MODELO[modelo]) ?? "").replace(/\/+$/, "");
    return ENDERECO_LOCAL.test(pedido) && portaNaFaixa(pedido) ? pedido : ENDERECOS_PADRAO[modelo];
  };
  return { destilado: endereco("destilado"), base: endereco("base") };
}
