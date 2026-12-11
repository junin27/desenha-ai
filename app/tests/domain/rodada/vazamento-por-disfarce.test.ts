import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { montarConsultaDoDicionario, type ConsultaDoDicionario } from "../../../src/domain/dicionario/consulta";
import { vaza } from "../../../src/domain/rodada/vazamento";

// Spec vazamento-da-palavra-secreta: as cinco regras de disfarce (D29, rodada 7 do 14º ciclo, 2d632162).
// Cada regra vale com e sem o dicionário, então cada caso roda nos dois modos.
const PASTA_DO_DICIONARIO = resolve(import.meta.dirname, "..", "..", "..", "..", "app", "public", "modelos", "dicionario");
const PASTA_DO_DICIONARIO_DO_PROJETO = resolve(import.meta.dirname, "..", "..", "..", "public", "modelos", "dicionario");

function carregarConsulta(): ConsultaDoDicionario {
  const lerTexto = (arquivo: string): string => readFileSync(resolve(PASTA_DO_DICIONARIO_DO_PROJETO, arquivo), "utf8");
  return montarConsultaDoDicionario({
    aff: lerTexto("pt_BR.aff"),
    dic: lerTexto("pt_BR.dic"),
    regionais: lerTexto("regionais.txt"),
  });
}

const consulta = carregarConsulta();

function vazaNosDoisModos(secreta: string, texto: string): boolean[] {
  return [vaza(secreta, texto), vaza(secreta, texto, consulta)];
}

describe("Requisito: Letra trocada por pontuação vaza", () => {
  it.each([
    ["vaca", "va!a"],
    ["vaca", "(aca"],
    ["vaca", "v-ca"],
    ["cavalo", "cava/o"],
    ["sol", "so!"],
    ["sol", "so("],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });

  it.each([
    ["sol", "adivinha quem é, sô?"],
    ["sol", "sô?"],
    ["sol", "sou"],
  ])("%s não vaza por máscara em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([false, false]);
  });
});

describe("Requisito: Palavra secreta de trás para frente vaza", () => {
  it.each([
    ["vaca", "a cav"],
    ["sol", "los"],
    ["leite", "e ti el"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });
});

describe("Requisito: Composto com a secreta vaza", () => {
  it.each([
    ["casa", "minicasa"],
    ["sol", "girassol"],
    ["avião", "hidroavião"],
    ["cobra", "supercobra"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });
});

describe("Requisito: Diminutivo e aumentativo da secreta vazam", () => {
  it("lua vaza em luinha", () => {
    expect(vazaNosDoisModos("lua", "luinha")).toEqual([true, true]);
  });
});

describe("Requisito: Sinônimo e tradução da secreta vazam", () => {
  it.each([
    ["casa", "lar"],
    ["cobra", "serpente"],
    ["lua", "luna"],
    ["cachorro", "cão"],
    ["cachorro", "cães"],
    ["abacaxi", "ananás"],
    ["raio", "relâmpago"],
    ["violão", "violonista"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });
});

describe("Requisito: Palavra só parecida ou da mesma área não vaza (controles das cinco regras)", () => {
  it.each([
    ["vaca", "vaga"],
    ["vaca", "Quem mora no pasto e faz leite?"],
    ["vaca", "nova casa"],
    ["cavalo", "calvo"],
    ["lua", "lula"],
    ["caminhonete", "caminhão"],
    ["violão", "violino"],
    ["celeiro", "Fui buscar a ração lá em cima do paiol"],
  ])("%s não vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([false, false]);
  });
});
