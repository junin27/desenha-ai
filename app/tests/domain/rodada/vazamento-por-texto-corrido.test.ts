import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  montarConsultaDoDicionario,
  type ConsultaDoDicionario,
} from "../../../src/domain/dicionario/consulta";
import { vaza } from "../../../src/domain/rodada/vazamento";

// Requisitos "Pontuação só em posição de texto corrido" e "Palavra com hífen só se existir inteira" (D30, rodada 8
// do 14º ciclo, 2d632162). Espelha `ml/tests/test_vazamento_por_texto_corrido.py`: cada caso roda nos dois modos.
const PASTA_DO_DICIONARIO = resolve(import.meta.dirname, "..", "..", "..", "public", "modelos", "dicionario");
const RETICENCIAS = String.fromCodePoint(0x2026);
const ASPAS_ABERTA = String.fromCodePoint(0x201c);
const ASPAS_FECHADA = String.fromCodePoint(0x201d);
const TRAVESSAO = String.fromCodePoint(0x2014);

function carregarConsulta(): ConsultaDoDicionario {
  const lerTexto = (arquivo: string): string => readFileSync(resolve(PASTA_DO_DICIONARIO, arquivo), "utf8");
  return montarConsultaDoDicionario({
    aff: lerTexto("pt_BR.aff"),
    dic: lerTexto("pt_BR.dic"),
    regionais: lerTexto("regionais.txt"),
  });
}

const consulta = carregarConsulta();

describe("Requisito: Pontuação só em posição de texto corrido", () => {
  it.each([
    ["vaca", `Quem é a va${RETICENCIAS}a do pasto?`],
    ["vaca", "Quem é a va...a do pasto?"],
    ["vaca", "Quem é a va ! a! do pasto?"],
    ["cavalo", "Monta no (c-valo), sô"],
    ["cobra", '"c-bra" é o bicho, sô'],
    ["gato", "Ronrona no fel/no, sô"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect([vaza(secreta, texto), vaza(secreta, texto, consulta)]).toEqual([true, true]);
  });

  it.each([
    ["sol", "Brilha forte lá no alto (bem alto), adivinha quem é, sô?"],
    ["aranha", "Tece rede sem tear / Caçadora de padrão"],
    ["vaca", "Vem de leite e/ou pasto, sô"],
    ["vaca", "Quem mora no pasto e faz leite?"],
    ["vaca", `${ASPAS_ABERTA}Mu${ASPAS_FECHADA}, ela diz ${TRAVESSAO} e vai pro pasto${RETICENCIAS}`],
  ])("%s não vaza por texto corrido em %j", (secreta, texto) => {
    expect([vaza(secreta, texto), vaza(secreta, texto, consulta)]).toEqual([false, false]);
  });
});

describe("Requisito: Palavra com hífen só se existir inteira", () => {
  it.each([
    ["sol", "Quem é o l-o-s que aquece?"],
    ["vaca", "Quem é o mu-ca do pasto?"],
    ["cavalo", "Monta no cor-el, sô"],
  ])("%s vaza com o dicionário em %j", (secreta, texto) => {
    expect(vaza(secreta, texto, consulta)).toBe(true);
  });

  it("palavra com hífen de uma letra vaza sem o dicionário", () => {
    expect(vaza("sol", "Quem é o l-o-s que aquece?")).toBe(true);
  });

  it.each([
    ["vaca", "Quem é o mu-ca do pasto?"],
    ["cavalo", "Monta no cor-el, sô"],
  ])("partes de duas letras não vazam sem o dicionário em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(false);
  });

  it.each([
    ["vaca", "Desenha um guarda-chuva no pasto, sô"],
    ["vaca", "Olha o beija-flor no pasto, sô"],
    ["vaca", "Quem dá-lo ao pasto, sô"],
  ])("palavra inteira do dicionário não vaza em %j", (secreta, texto) => {
    expect([vaza(secreta, texto), vaza(secreta, texto, consulta)]).toEqual([false, false]);
  });
});
