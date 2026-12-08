import { describe, expect, it } from "vitest";
import { textoBloqueado } from "../../../src/domain/ze/bloqueio";

// Spec `pergunte-ao-ze`, requisito "Bloqueio de perguntas ofensivas".
describe("bloqueio de perguntas ofensivas", () => {
  it.each(["Qual é a PÓRRA desse jogo?", "seu Zé, vc é um otário", "Que merda é essa?", "vai se foder"])(
    "palavra bloqueada com acento e maiúscula: %s",
    (pergunta) => {
      expect(textoBloqueado(pergunta)).toBe(true);
    },
  );

  it.each([
    "Como o computador reconhece o desenho?",
    "Cuscuz é comida de Goiás?",
    "O que é uma rede neural convolucional?",
    "Qual a capital de Massachusetts, Boston?",
    "O viaduto é desenhável?",
  ])("pergunta normal com palavra parecida não é bloqueada: %s", (pergunta) => {
    expect(textoBloqueado(pergunta)).toBe(false);
  });

  it("pergunta vazia não é bloqueada (o limite de tamanho cuida dela)", () => {
    expect(textoBloqueado("   ")).toBe(false);
  });
});

// spec pergunte-ao-ze, "Lista de bloqueio resiste a disfarces simples" (change correcoes-da-passada-2-do-mantis, B3)
describe("Requisito: Lista de bloqueio resiste a disfarces simples", () => {
  it.each(["p o r r a", "p.o.r.r.a", "p0rra", "m3rda", "Ô P-O-R-R-A, sô"])(
    "test_disfarce_simples_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each(["O Zé e a vaca", "Cuscuz é bão, sô", "Tenho 10 anos e 1 gato", "a b c d e"])(
    "test_frase_inocente_com_letras_soltas_nao_e_bloqueada %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Lista de bloqueio ignora invisíveis, símbolo e outros alfabetos" (correcoes-da-passada-2-do-mantis, D4)
describe("Requisito: Lista de bloqueio ignora invisíveis, símbolo e outros alfabetos", () => {
  const invisivel = String.fromCharCode(0x200b);
  const cirilico = String.fromCharCode(0x0440) + String.fromCharCode(0x043e); // "р" e "о"
  it.each([`po${invisivel}rra`, `m${invisivel}e${invisivel}rda`, "p@rra", `${cirilico}rra`])(
    "test_invisivel_simbolo_ou_homoglifo_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each(["comer da panela"])("test_palavras_vizinhas_que_nao_formam_palavrao_passam %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(false);
  });
});

// spec pergunte-ao-ze, "Lista de bloqueio ignora invisíveis, símbolo e outros alfabetos" (correcoes-da-passada-2-do-mantis, D5)
describe("Requisito: Lista de bloqueio ignora invisíveis, símbolo e outros alfabetos (3º ciclo)", () => {
  const largas = Array.from("porra", (letra) => String.fromCharCode(letra.charCodeAt(0) + 0xfee0)).join("");
  it.each([largas, "8ost4", "bo$ta", "p!roca", "p|roca", "o+ario"])(
    "test_letras_largas_digitos_e_simbolos_extras_sao_bloqueados %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each(["Tenho 2 cachorros e 9 gatos!", "Custa R$ 8, sô!", "C# é linguagem?", "1 + 1 = 2"])(
    "test_frase_inocente_com_digitos_e_simbolos_nao_e_bloqueada %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Lista de bloqueio ignora invisíveis, símbolo e outros alfabetos" (correcoes-da-passada-2-do-mantis, D6)
describe("Requisito: Lista de bloqueio ignora invisíveis, símbolo e outros alfabetos (4º ciclo)", () => {
  const codigo = (numero: number): string => String.fromCodePoint(numero);
  it.each([
    `po${codigo(0x3164)}rra`,
    `m${codigo(0x2800)}erda`,
    `c${codigo(0x0251)}ralho`,
    `p${codigo(0x0585)}rra`,
    `imbec${codigo(0x0131)}l`,
    `p${codigo(0x0660)}rra`,
    `b${codigo(0x0966)}sta`,
  ])("test_preenchedor_letra_parecida_ou_digito_de_outro_alfabeto_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });
});

// spec pergunte-ao-ze, "Lista de bloqueio só lê o alfabeto latino" (correcoes-da-passada-2-do-mantis, D7)
describe("Requisito: Lista de bloqueio só lê o alfabeto latino", () => {
  const codigo = (numero: number): string => String.fromCodePoint(numero);
  it.each([
    `po${codigo(0x1f525)}rra`,
    `me${codigo(0x6f22)}rda`,
    `ca${codigo(0x2605)}ralho`,
    `b${codigo(0x05d0)}osta`,
  ])("test_emoji_ou_letra_de_outro_alfabeto_no_meio_da_palavra_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each([`Cuscuz é bão demais ${codigo(0x1f600)}`, `Olá ${codigo(0x4f60)}${codigo(0x597d)}, sô!`])(
    "test_frase_inocente_com_emoji_ou_outro_alfabeto_nao_e_bloqueada %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Letra latina fora do português bloqueia o texto" (correcoes-da-passada-2-do-mantis, D8)
describe("Requisito: Letra latina fora do português bloqueia o texto", () => {
  const codigo = (numero: number): string => String.fromCodePoint(numero);
  it.each([`c${codigo(0x1d1c)}`, `p${codigo(0x1d0f)}rra`, `me${codigo(0x0280)}da`])(
    "test_versalete_no_lugar_de_letra_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each(["Müller", "Ñandu", "ação", "Pão de queijo é bão, sô!"])(
    "test_nome_com_acento_de_outra_lingua_nao_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Palavra com alfabetos misturados bloqueia o texto" (correcoes-da-passada-2-do-mantis, D9)
describe("Requisito: Palavra com alfabetos misturados bloqueia o texto", () => {
  const codigo = (numero: number): string => String.fromCodePoint(numero);
  it.each([
    `ca${codigo(0x03c4)}alho`,
    `bos${codigo(0x0442)}a`,
    `${codigo(0x0432)}osta`,
    `fo${codigo(0x0501)}a`,
  ])("test_letra_de_outro_alfabeto_no_meio_da_palavra_e_bloqueada %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  const russo = [0x043f, 0x0440, 0x0438, 0x0432, 0x0435, 0x0442].map(codigo).join("");
  it.each([`Olá ${codigo(0x4f60)}${codigo(0x597d)}`, `Olá ${russo}, sô!`])(
    "test_palavra_inteira_de_outro_alfabeto_nao_e_bloqueada %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Lista de bloqueio pega derivados e grafias comuns" (correcoes-da-passada-2-do-mantis, D10)
describe("Requisito: Lista de bloqueio pega derivados e grafias comuns", () => {
  it.each([
    "cuzinho",
    "Que cuzão!",
    "viadinho",
    "viadagem",
    "corninho",
    "bostinha",
    "idiotinha",
    "fdpzinho",
    "boceta",
    "xoxota",
    "vou te fuder",
    "fudido",
  ])("test_derivado_ou_grafia_comum_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each(["cuscuz", "viaduto", "Boston", "cuidado", "cuia", "cultura", "idiomas"])(
    "test_palavra_inocente_parecida_nao_e_bloqueada %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Lista de bloqueio junta pedaços separados" (correcoes-da-passada-2-do-mantis, D12)
describe("Requisito: Lista de bloqueio junta pedaços separados", () => {
  it.each(["Qual é a po.rra do jogo?", "ca.ralho", "idi-ota", "Qual é a po rra do jogo?", "p*rra", "c*"])(
    "test_pedaco_separado_ou_asterisco_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each(["comer da vaca", "o tarifa", "guarda-chuva", "e-mail", "Nota* de rodapé", "pau-de-arara"])(
    "test_palavras_vizinhas_inocentes_nao_sao_bloqueadas %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});

// spec pergunte-ao-ze, "Lista de bloqueio sem falso positivo de nome e de letra estrangeira" (D13)
describe("Requisito: Lista de bloqueio sem falso positivo de nome e de letra estrangeira", () => {
  it.each(["Putin", "putz", "puts", "Søren", "Straße", "Ærø"])(
    "test_nome_ou_letra_estrangeira_passa %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );

  it.each(["puta", "putinha", "putaria", "puto", "puteiro", "pørra"])(
    "test_puta_e_disfarce_estrangeiro_bloqueados %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );
});

// spec pergunte-ao-ze, "Pedaços separados sem falso positivo" (correcoes-da-passada-2-do-mantis, D17)
describe("Requisito: Pedaços separados sem falso positivo", () => {
  it.each(["p o rr a", "p o r ra", "ca ra lh o", "ca r al ho", "a rr o m b a do", "a rr o m b a d o s"])(
    "test_palavrao_em_muitos_pedacos_e_bloqueado %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(true);
    },
  );

  it.each([
    "Qual é a cor no céu?",
    "Pinte de cor no azul",
    "porrete",
    "Tomei um porre",
    "Jogar porrinha",
    "cacetete",
    "pão cacetinho",
    "babaçu",
    "10 μg de sal",
    `10 ${String.fromCodePoint(0xb5)}g de sal`,
  ])("test_frase_inocente_nao_e_bloqueada %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(false);
  });
});

// spec pergunte-ao-ze, "Plurais, conjugações e símbolo no lugar de letra" (correcoes-da-passada-2-do-mantis, D18)
describe("Requisito: Plurais, conjugações e símbolo no lugar de letra", () => {
  const coco = String.fromCodePoint(0x1f4a9);
  it.each([
    "Mandaram viadinhos",
    "putinhas",
    "cuzinhos",
    "viadagens",
    "cuzudo",
    "cornudos",
    "fu deu",
    "f u deu",
    "fo de u",
    `p${coco}rra`,
    `po${coco}rra`,
  ])("test_plural_conjugacao_ou_emoji_e_bloqueado %s", (texto) => {
    expect(textoBloqueado(texto)).toBe(true);
  });

  it.each(["Toco corno inglês", "Quero um brownie de fudge", `Oi ${coco} tudo bem?`, `bolo${coco}gostoso`])(
    "test_instrumento_doce_e_emoji_inocente_passam %s",
    (texto) => {
      expect(textoBloqueado(texto)).toBe(false);
    },
  );
});
