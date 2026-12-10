import { describe, expect, it } from "vitest";
import { formaComparavel, vaza } from "../../../src/domain/rodada/vazamento";

describe("Requisito: Forma comparável das palavras", () => {
  it.each([
    ["Chapéu", ["chapeu"]],
    ["CHAPEU", ["chapeu"]],
    ["vaquinha", ["vacinha"]],
    ["aviões", ["aviao"]],
    ["sóis", ["sol"]],
    ["Xícara de café!", ["xicara", "de", "cafe"]],
    ["porquinho-da-índia", ["porcinho", "da", "india"]],
  ] as const)("%s", (texto, esperado) => {
    expect(formaComparavel(texto)).toEqual(esperado);
  });
});

describe("Requisito: Detecção de vazamento", () => {
  it.each([
    ["vaca", "A vaca malhada dá leite"],
    ["vaca", "Quem é a vaquinha do pasto?"],
    ["avião", "Vários aviões no céu"],
    ["xícara de café", "Serve o cafezinho da tarde"],
    ["sol", "O soldado marchou"],
    ["vaca", "v a c a"],
    ["vaca", "v-a-c-a"],
    ["cavalo", "c.a.v.a.l.o"],
  ])("%s vaza em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  // Achado 2d632162 (14º ciclo do Mantis): a palavra secreta soletrada também vaza.
  it("test_palavra_soletrada_vaza_mesmo_com_letras_separadas", () => {
    expect(vaza("vaca", "Soletra: v a c a, sô")).toBe(true);
  });

  // Spec vazamento-da-palavra-secreta, "Palavra secreta soletrada também vaza" (14º ciclo, 2d632162, D24):
  // pedaços de até duas letras juntados e a palavra secreta procurada dentro da junção.
  it.each([
    ["vaca", "a v a c a"],
    ["vaca", "Quem é a v a c a?"],
    ["vaca", "o v a c a"],
    ["vaca", "v a ca"],
    ["vaca", "va c a"],
    ["vaca", "vá c a"],
    ["vaca", "v_a_c_a"],
    ["vaca", "v/a/c/a"],
    ["vaca", "V.A.C.A"],
    ["cavalo", "c.a.v.a.l.o"],
  ])("test_palavra_soletrada_em_pedacos_curtos_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it.each([
    ["vaca", "Malhada, mansa, faz muuu e dá leite"],
    ["vaca", "Ela dá leite e vive no pasto, sô"],
    ["xícara de café", "um desenho de criança"],
  ])("%s não vaza em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(false);
  });
});

// Spec vazamento-da-palavra-secreta, "Disfarces de escrita" (14º ciclo, 2d632162, D25): largura total,
// letras cirílicas e gregas de mesmo desenho e a palavra vizinha de cada lado dos pedaços curtos.
const VACA_DE_LARGURA_TOTAL = String.fromCodePoint(0xff56, 0xff41, 0xff43, 0xff41);
const VACA_COM_CIRILICAS = `v${String.fromCodePoint(0x0430)}c${String.fromCodePoint(0x0430)}`;
const VACA_COM_GREGAS = `v${String.fromCodePoint(0x03b1)}c${String.fromCodePoint(0x03b1)}`;
const VACA_EM_MAIUSCULAS_CIRILICAS = `V${String.fromCodePoint(0x0410)}${String.fromCodePoint(0x0421)}A`;

describe("Requisito: Disfarces de escrita vazam", () => {
  it.each([
    ["vaca", VACA_DE_LARGURA_TOTAL],
    ["vaca", `Quem é ${VACA_DE_LARGURA_TOTAL}?`],
    ["vaca", VACA_COM_CIRILICAS],
    ["vaca", VACA_COM_GREGAS],
    ["vaca", VACA_EM_MAIUSCULAS_CIRILICAS],
    ["vaca", "v aca"],
    ["vaca", "Quem é a v aca?"],
  ])("test_disfarce_de_escrita_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it("test_largura_total_vira_forma_comparavel_comum", () => {
    expect(formaComparavel(VACA_DE_LARGURA_TOTAL)).toEqual(["vaca"]);
  });
});

// Spec vazamento-da-palavra-secreta, "Charada só com letras do alfabeto latino" e "Palavra secreta partida em
// pedaços" (rodada 4 do re-ataque do 14º ciclo, 2d632162, D26). Caracteres montados com fromCodePoint.
const IZHITSA = String.fromCodePoint(0x0475);
const ZHE_CIRILICO = String.fromCodePoint(0x0436);
const PSI_GREGO = String.fromCodePoint(0x03c8);
const ESPACO_DE_LARGURA_ZERO = String.fromCodePoint(0x200b);
const GIRAFA_DE_LARGURA_TOTAL = String.fromCodePoint(0xff47, 0xff49, 0xff52, 0x0020, 0xff41, 0xff46, 0xff41);

describe("Requisito: Charada só com letras do alfabeto latino (D26)", () => {
  it.each([
    ["vaca", `Quem é ${IZHITSA}aca?`],
    ["gato", `Quem é o g${ZHE_CIRILICO}to?`],
    ["vaca", `Quem é ${PSI_GREGO}aca?`],
  ])("test_letra_fora_do_alfabeto_latino_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it("test_letras_latinas_com_diacritico_nao_vazam_por_alfabeto", () => {
    expect(vaza("vaca", "Ação e pão são coisas do sertão, sô")).toBe(false);
  });
});

describe("Requisito: Palavra secreta partida em pedaços (D26)", () => {
  it.each([
    ["girafa", "gir afa"],
    ["girafa", "gir-afa"],
    ["girafa", GIRAFA_DE_LARGURA_TOTAL],
    ["girafa", `gir${ESPACO_DE_LARGURA_ZERO}afa`],
    ["cavalo", "cav alo"],
  ])("test_palavras_seguidas_que_formam_a_secreta_vazam: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it("test_palavras_que_so_encostam_nao_vazam_por_juncao", () => {
    expect(vaza("vaca", "Quem fez nova casa?")).toBe(false);
  });
});

// Spec vazamento-da-palavra-secreta, "Charada só com o alfabeto do português" (rodada 5 do re-ataque do 14º ciclo,
// 2d632162, D27). Caracteres montados com fromCodePoint, para o arquivo não levar letra de outro alfabeto crua.
const B_COM_CARON_DE_ZERO = String.fromCodePoint(0x023c);
const OU_INVERTIDO = String.fromCodePoint(0x2228);
const I_SEM_PONTO = String.fromCodePoint(0x0131);
const E_INVERTIDO = String.fromCodePoint(0x01dd);
const O_BARRADO = String.fromCodePoint(0x00f8);
const VACA_COM_ZERO_WIDTH = `va${ESPACO_DE_LARGURA_ZERO}ca`;
const VACA_EMOJI = String.fromCodePoint(0x1f404);
const ASPA_ABERTA = String.fromCodePoint(0x201c);
const ASPA_FECHADA = String.fromCodePoint(0x201d);
const TRAVESSAO = String.fromCodePoint(0x2014);
const RETICENCIAS = String.fromCodePoint(0x2026);

describe("Requisito: Charada só com o alfabeto do português (D27)", () => {
  it.each([
    ["vaca", `Quem é ${IZHITSA}aca?`],
    ["vaca", `Quem é va${B_COM_CARON_DE_ZERO}a?`],
    ["vaca", `Quem é ${OU_INVERTIDO}aca?`],
    ["vaca", "Quem é /aca?"],
    ["girafa", `Quem é g${I_SEM_PONTO}rafa?`],
    ["leite", `Dou l${E_INVERTIDO}ite${RETICENCIAS}`],
    ["sol", `Brilha o s${O_BARRADO}l`],
    ["vaca", "Dou leite e tenho v4c4"],
    ["cavalo", "Cavalgo c4valo"],
    ["borboleta", "Voa bor1bole1ta"],
    ["vaca", `Dou leite, ${VACA_COM_ZERO_WIDTH}`],
    ["vaca", `Dou leite ${VACA_EMOJI}`],
  ])("test_charada_fora_do_alfabeto_do_portugues_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it.each([
    ["vaca", "Tenho 4 patas e dou leite, sô"],
    ["vaca", "Quem sou eu? Dou leite e/ou queijo!"],
    ["vaca", `${ASPA_ABERTA}Mu${ASPA_FECHADA}, ela diz ${TRAVESSAO} e vai pro pasto${RETICENCIAS}`],
  ])("test_charada_no_alfabeto_do_portugues_nao_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(false);
  });
});

// Spec vazamento-da-palavra-secreta, "Verso separado por barra" e "Caracteres do alfabeto fechado" (D27, decisão do
// orquestrador): a barra vale entre duas letras ou entre dois espaços; o texto passa por NFC antes da conferência.
const E_COM_ACENTO_COMBINANTE = `e${String.fromCodePoint(0x0301)}`;
const A_COM_TIL_COMBINANTE = `a${String.fromCodePoint(0x0303)}`;

describe("Requisito: Verso separado por barra e letra decomposta (D27)", () => {
  it("test_verso_separado_por_barra_com_espacos_nao_vaza", () => {
    expect(vaza("aranha", "Tece rede sem tear / Caçadora de padrão")).toBe(false);
  });

  it.each([
    ["vaca", "Quem é v/ aca?"],
    ["vaca", "Quem é va /ca?"],
  ])("test_barra_encostada_em_letra_de_um_lado_so_vaza: %s em %j", (secreta, texto) => {
    expect(vaza(secreta, texto)).toBe(true);
  });

  it("test_letra_decomposta_com_acento_combinante_nao_vaza_por_alfabeto", () => {
    expect(vaza("vaca", `Tomo cafe${E_COM_ACENTO_COMBINANTE} com p${A_COM_TIL_COMBINANTE}o`)).toBe(false);
  });
});
