import {
  montarConsultaDoDicionario,
  type ConsultaDoDicionario,
  type ErroDeDicionario,
} from "../../domain/dicionario/consulta";
import { falha, ok, type Resultado } from "../../domain/resultado";
import type { Buscador } from "../narrador-llama-server";

const ARQUIVO_AFF = "pt_BR.aff";
const ARQUIVO_DIC = "pt_BR.dic";
const ARQUIVO_REGIONAIS = "regionais.txt";

/**
 * Lê os três arquivos do dicionário (VERO em UTF-8 e lista regional) e monta a consulta. Chamado uma vez na
 * inicialização; erro de rede, de HTTP ou de arquivo ausente vira falha com o endereço, sem derrubar o jogo.
 *
 * @example
 * await carregarDicionario(fetch.bind(window), "modelos/dicionario"); // ok(consulta) ou falha
 */
export async function carregarDicionario(
  buscar: Buscador,
  pasta: string,
): Promise<Resultado<ConsultaDoDicionario, ErroDeDicionario>> {
  const aff = await lerArquivo(buscar, `${pasta}/${ARQUIVO_AFF}`);
  const dic = await lerArquivo(buscar, `${pasta}/${ARQUIVO_DIC}`);
  const regionais = await lerArquivo(buscar, `${pasta}/${ARQUIVO_REGIONAIS}`);
  if (!aff.ok) return aff;
  if (!dic.ok) return dic;
  if (!regionais.ok) return regionais;
  return ok(montarConsultaDoDicionario({ aff: aff.valor, dic: dic.valor, regionais: regionais.valor }));
}

async function lerArquivo(buscar: Buscador, endereco: string): Promise<Resultado<string, ErroDeDicionario>> {
  try {
    const resposta = await buscar(endereco, {});
    if (!resposta.ok) return erro(`${endereco} respondeu HTTP ${resposta.status}; esperado 200`);
    return ok(await resposta.text());
  } catch (causa) {
    return erro(`${endereco} não pôde ser lido: ${String(causa)}`);
  }
}

function erro(detalhe: string): Resultado<never, ErroDeDicionario> {
  return falha({ codigo: "dicionario_indisponivel", detalhe });
}
