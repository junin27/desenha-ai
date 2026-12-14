import type { BancoDeCharadas, CharadaDoBanco, ModeloDoZe, Sorteador } from "../../application/portas";
import { falha, ok, type Resultado } from "../../domain/resultado";
import { NIVEIS, type Nivel } from "../../domain/ze/conversa";
import { buscarJson } from "../arquivos/buscar-json";
import type { Buscador } from "../narrador-llama-server";

/** Modelos que o banco pode registrar: o destilado publicado ou o base, para comparação (D31, bancada-do-ze). */
const MODELOS_ACEITOS: readonly ModeloDoZe[] = ["destilado", "base"];
const FORMATO =
  'esperado {"modelo": "destilado" ou "base", "gerado_em": "AAAA-MM-DD", "charadas": {"categoria": {"fácil": ["charada", ...]}}}';

export interface ErroDeBanco {
  readonly codigo: "banco_invalido";
  readonly detalhe: string;
}

/** O conteúdo de `charadas_do_ze.json` já conferido, com os nomes do jogo. */
export interface BancoLido {
  readonly modelo: ModeloDoZe;
  readonly geradoEm: string;
  readonly charadas: Readonly<Record<string, Readonly<Partial<Record<Nivel, readonly string[]>>>>>;
}

/**
 * Banco de charadas lido do arquivo publicado. Sorteia com o `Sorteador` do jogo, para a rodada ter uma ordem de
 * tentativas quando a primeira vazar.
 *
 * @example
 * new BancoDeArquivo(lido, sorteador).charadas("vaca", "fácil"); // [{ texto, modelo: "destilado" }, ...]
 */
export class BancoDeArquivo implements BancoDeCharadas {
  constructor(
    private readonly banco: BancoLido,
    private readonly sorteador: Sorteador,
  ) {}

  charadas(categoria: string, nivel: Nivel): readonly CharadaDoBanco[] {
    const textos = this.banco.charadas[categoria]?.[nivel] ?? [];
    return this.sorteador.embaralhar(textos).map((texto) => ({ texto, modelo: this.banco.modelo }));
  }
}

/** Banco sem nenhuma charada: a rodada cai na reserva. Usado quando o arquivo não carrega. */
export function bancoVazio(sorteador: Sorteador): BancoDeArquivo {
  return new BancoDeArquivo({ modelo: "destilado", geradoEm: "", charadas: {} }, sorteador);
}

/** Lê o endereço, confere o formato e devolve o banco que sorteia; ausente ou inválido vira falha com o motivo. */
export async function carregarBancoDeCharadas(
  buscar: Buscador,
  endereco: string,
  sorteador: Sorteador,
): Promise<Resultado<BancoDeArquivo, ErroDeBanco>> {
  const arquivo = await buscarJson(buscar, endereco);
  if (!arquivo.ok) return falha({ codigo: "banco_invalido", detalhe: arquivo.erro.detalhe });
  const lido = lerBancoDeCharadas(arquivo.valor);
  if (!lido.ok) return lido;
  return ok(new BancoDeArquivo(lido.valor, sorteador));
}

/** Confere o JSON antes de usá-lo; a falha diz o que veio e o formato esperado (spec da change, D31). */
export function lerBancoDeCharadas(conteudo: unknown): Resultado<BancoLido, ErroDeBanco> {
  const problema = problemaDoBanco(conteudo);
  if (problema !== undefined) {
    return falha({
      codigo: "banco_invalido",
      detalhe: `banco de charadas inválido: ${problema}; ${FORMATO}`,
    });
  }
  const { modelo, gerado_em: geradoEm, charadas } = conteudo as Record<string, unknown>;
  return ok({
    modelo: modelo as ModeloDoZe,
    geradoEm: geradoEm as string,
    charadas: charadas as BancoLido["charadas"],
  });
}

function problemaDoBanco(conteudo: unknown): string | undefined {
  if (!ehObjeto(conteudo)) return `recebido ${tipoDe(conteudo)}`;
  if (!(MODELOS_ACEITOS as readonly unknown[]).includes(conteudo.modelo)) {
    return `modelo ${JSON.stringify(conteudo.modelo)} fora de ${MODELOS_ACEITOS.join(" e ")}`;
  }
  if (typeof conteudo.gerado_em !== "string")
    return `gerado_em ${JSON.stringify(conteudo.gerado_em)} não é texto`;
  return problemaDasCharadas(conteudo.charadas);
}

function problemaDasCharadas(charadas: unknown): string | undefined {
  if (!ehObjeto(charadas)) return `"charadas" recebido ${tipoDe(charadas)}, esperado objeto por categoria`;
  for (const [categoria, niveis] of Object.entries(charadas)) {
    const problema = problemaDosNiveis(categoria, niveis);
    if (problema !== undefined) return problema;
  }
  return undefined;
}

function problemaDosNiveis(categoria: string, niveis: unknown): string | undefined {
  if (!ehObjeto(niveis))
    return `categoria "${categoria}" recebido ${tipoDe(niveis)}, esperado objeto por nível`;
  for (const [nivel, lista] of Object.entries(niveis)) {
    if (!(NIVEIS as readonly string[]).includes(nivel)) {
      return `categoria "${categoria}" com nível "${nivel}" fora de ${NIVEIS.join(", ")}`;
    }
    if (!Array.isArray(lista) || !lista.every((texto) => typeof texto === "string")) {
      return `categoria "${categoria}", nível "${nivel}" recebido ${tipoDe(lista)}, esperado lista de texto`;
    }
  }
  return undefined;
}

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function tipoDe(valor: unknown): string {
  if (Array.isArray(valor)) return "lista";
  return valor === null ? "null" : typeof valor;
}
