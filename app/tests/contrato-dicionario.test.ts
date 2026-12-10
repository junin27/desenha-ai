import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { montarConsultaDoDicionario, type ConsultaDoDicionario } from "../src/domain/dicionario/consulta";
import { vaza } from "../src/domain/rodada/vazamento";

// Requisitos "Charada só com palavras do dicionário" e "Flexão da palavra secreta vaza" (D28, tarefa 3.60).
// Os contratos são gerados por `desenha_ml.contratos` (o Python é a referência).
interface CasoDoDicionario {
  palavra: string;
  raizes: string[];
  existe: boolean;
}

interface CasoDoVazamentoComDicionario {
  secreta: string;
  texto: string;
  vaza: boolean;
}

const RAIZ_DO_PROJETO = resolve(import.meta.dirname, "..", "..");
const PASTA_DO_DICIONARIO = resolve(RAIZ_DO_PROJETO, "app", "public", "modelos", "dicionario");

function lerTexto(arquivo: string): string {
  return readFileSync(resolve(PASTA_DO_DICIONARIO, arquivo), "utf8");
}

function carregarConsulta(): ConsultaDoDicionario {
  return montarConsultaDoDicionario({
    aff: lerTexto("pt_BR.aff"),
    dic: lerTexto("pt_BR.dic"),
    regionais: lerTexto("regionais.txt"),
  });
}

interface Contrato<T> {
  versao: number;
  casos: T[];
}

function lerContrato<T>(arquivo: string): Contrato<T> {
  const caminho = resolve(RAIZ_DO_PROJETO, "contratos", arquivo);
  return JSON.parse(readFileSync(caminho, "utf8")) as Contrato<T>;
}

const consulta = carregarConsulta();

describe("contrato do dicionário (Python → TypeScript)", () => {
  const contrato = lerContrato<CasoDoDicionario>("dicionario.json");

  it("raízes e existe dão a mesma resposta que o Python para cada palavra fixa", () => {
    expect(contrato.versao).toBe(1);
    for (const caso of contrato.casos) {
      const raizes = [...consulta.raizesDa(caso.palavra)].sort();
      expect(raizes, `raízes de "${caso.palavra}"`).toEqual(caso.raizes);
      expect(consulta.existe(caso.palavra), `existe("${caso.palavra}")`).toBe(caso.existe);
    }
  });
});

describe("contrato do vazamento com dicionário (Python → TypeScript)", () => {
  const contrato = lerContrato<CasoDoVazamentoComDicionario>("vazamento_do_dicionario.json");

  it("vaza com o dicionário dá a mesma resposta que o Python para cada charada fixa", () => {
    for (const caso of contrato.casos) {
      expect(vaza(caso.secreta, caso.texto, consulta), `${caso.secreta} / ${caso.texto}`).toBe(caso.vaza);
    }
  });
});
