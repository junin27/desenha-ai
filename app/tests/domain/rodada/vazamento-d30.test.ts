import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  montarConsultaDoDicionario,
  type ConsultaDoDicionario,
} from "../../../src/domain/dicionario/consulta";
import { SINONIMOS_DA_CATEGORIA } from "../../../src/domain/rodada/sinonimos-da-categoria";
import { vaza } from "../../../src/domain/rodada/vazamento";

// Requisitos do D30 sobre as regras de disfarce (rodada 8 do 14º ciclo, 2d632162). Espelha
// `ml/tests/test_vazamento_por_disfarce_d30.py`: cada caso roda nos dois modos.
const PASTA_DO_DICIONARIO = resolve(import.meta.dirname, "..", "..", "..", "public", "modelos", "dicionario");
const RETICENCIAS = String.fromCodePoint(0x2026);

function carregarConsulta(): ConsultaDoDicionario {
  const lerTexto = (arquivo: string): string => readFileSync(resolve(PASTA_DO_DICIONARIO, arquivo), "utf8");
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

describe("Requisito: Máscara com corrida de pontuação e nos sinônimos", () => {
  it.each([
    ["sol", "Quem é o so!? do céu?"],
    ["sol", "Quem é o so?. do céu?"],
    ["vaca", `Quem é a va${RETICENCIAS}a do pasto?`],
    ["vaca", "Quem é a va...a do pasto?"],
  ])("%s vaza com corrida de pontuação em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });

  it.each([
    ["cachorro", "Quem é o pe?ro do sítio?"],
    ["gato", "Ronrona no fel/no, sô"],
  ])("%s vaza por máscara num sinônimo em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });

  it("sô? com acento de fim de frase não é máscara", () => {
    expect(vazaNosDoisModos("sol", "adivinha quem é, sô?")).toEqual([false, false]);
  });
});

describe("Requisito: Composto flexionado e inversão de derivado vazam", () => {
  it.each([
    ["casa", "Ela mora numa minicasas do sítio"],
    ["vaca", "Ela tem minivacas no pasto"],
    ["sol", "Quem é o losinho que aquece?"],
  ])("%s vaza com composto ou inversão flexionada em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });
});

describe("Requisito: Sinônimos regionais, tipos do objeto e sufixos novos", () => {
  it.each([
    ["cachorro", "Quem é o cusco do sítio?"],
    ["cobra", "Quem é a naja do capim?"],
    ["chapéu", "Põe a cartola na cabeça, sô"],
    ["sol", "Quem é o astro-rei do céu?"],
    ["casa", "Ela mora numa lareco no mato"],
    ["casa", "Ela mora numa larucho no mato"],
  ])("%s vaza com sinônimo ou sufixo novo em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });

  it.each([
    ["chapéu", "Usa boné na cabeça, sô"],
    ["óculos", "Ajuda a ver longe com binóculo"],
    ["casa", "Fica em cabana no mato, sô"],
  ])("objeto diferente da mesma área não vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([false, false]);
  });

  it.each([
    ["cachorro", "cusco"],
    ["cavalo", "rocim"],
    ["cobra", "naja"],
    ["sol", "astro-rei"],
    ["chapéu", "cartola"],
  ])("a lista de %s traz %s", (categoria, sinonimo) => {
    expect(SINONIMOS_DA_CATEGORIA[categoria]).toContain(sinonimo);
  });
});

// Requisito "Sinônimo e tradução da secreta vazam" (D29/D30): a raiz do sinônimo no dicionário só vale quando é o
// próprio sinônimo; verbo comum que divide raiz com ele não entrega a resposta.
describe("Requisito: Sinônimo e tradução da secreta vazam, sem verbo comum da mesma raiz", () => {
  it.each([
    ["passarinho", "Quem sabe cantar de manhã, sô?"],
    ["passarinho", "Você sabia que ele canta no galho?"],
    ["fogueira", "Quem fala alto no frio da noite?"],
    ["fogueira", "Eu falo do calor no meio do terreiro."],
    ["casa", "Onde a gente mora, sô?"],
    ["peixe", "Vive na água e a gente vai pescar, sô."],
    ["bicicleta", "Vou revelar: tem duas rodas."],
  ])("%s não vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([false, false]);
  });
});

// Requisito "Sinônimo e tradução da secreta vazam" (rodada 9, D31): "anana" para abacaxi e "plane" para avião.
describe("Requisito: Sinônimo e tradução da secreta vazam, anana e plane", () => {
  it.each([
    ["abacaxi", "É uma anana do sítio."],
    ["avião", "Quem é o plane do céu?"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vazaNosDoisModos(secreta, texto)).toEqual([true, true]);
  });
});
