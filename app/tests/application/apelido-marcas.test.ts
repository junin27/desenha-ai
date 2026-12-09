import { describe, expect, it } from "vitest";
import { apelidoAceito } from "../../src/application/apelido";

const codigo = (numero: number): string => String.fromCodePoint(numero);

// spec pontuacao-e-placar, "Apelido sem marca, controle ou caractere de substituição" (correcoes-da-passada-2-do-mantis,
// 13º ciclo, 54fcd906). Marca combinante sozinha ou empilhada (zalgo) aparecia em branco no pódio.
describe("Requisito: Apelido sem marca, controle ou caractere de substituição", () => {
  it.each([
    codigo(0x034f).repeat(3), // marca combinante sozinha (Mn default-ignorable)
    codigo(0xfe0f).repeat(4), // seletor de variação sozinho
    codigo(0xe0100) + codigo(0xe0101), // seletor de variação suplementar
    codigo(0x17b4) + codigo(0x17b5), // marcas invisíveis do khmer
    codigo(0x0301) + codigo(0x0302), // marca sem letra antes
    "a" + codigo(0x0301).repeat(15), // letra com pilha de marcas (zalgo), que sobe por cima do pódio
    "Ana " + codigo(0x030d).repeat(16), // marcas sem letra depois de espaço
  ])("test_apelido_so_com_marca_ou_pilha_de_marcas_e_recusado %s", (nome) => {
    expect(apelidoAceito(nome).ok).toBe(false);
  });

  it.each([
    "Ana\u0007", // BEL (controle Cc) no meio do placar
    "Ana\u0000", // NUL
    "Ze\u0085da", // NEL (controle C1)
    "\u0001",
  ])("test_apelido_com_controle_e_recusado %s", (nome) => {
    expect(apelidoAceito(nome).ok).toBe(false);
  });

  it.each(["Ana�", "�", "Z�é", "���"])(
    "test_apelido_com_caractere_de_substituicao_e_recusado %s",
    (nome) => {
      expect(apelidoAceito(nome).ok).toBe(false);
    },
  );

  it.each([
    "Zé da Roça",
    "Zé", // "Zé" decomposto (NFD): a marca tem letra antes e volta a ser composta
    "Cuscuz " + codigo(0x2764) + codigo(0xfe0f), // emoji de coração com seletor: tem letra visível
    "e" + codigo(0x0302) + codigo(0x0323), // duas marcas numa letra (vietnamita), dentro do limite
    "Ana Cecília",
  ])("test_apelido_com_marca_legitima_e_aceito %s", (nome) => {
    expect(apelidoAceito(nome).ok).toBe(true);
  });
});
