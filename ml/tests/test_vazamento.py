"""Spec vazamento-da-palavra-secreta."""

import pytest

from desenha_ml.categorias import CATEGORIAS, Categoria
from desenha_ml.vazamento import forma_comparavel, vaza


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("Chapéu", ["chapeu"]),
        ("CHAPEU", ["chapeu"]),
        ("vaquinha", ["vacinha"]),
        ("aviões", ["aviao"]),
        ("sóis", ["sol"]),
        ("Xícara de café!", ["xicara", "de", "cafe"]),
        ("porquinho-da-índia", ["porcinho", "da", "india"]),
        ("guitarra", ["gitarra"]),
        ("pães e mãos", ["pao", "e", "mao"]),
    ],
)
def test_forma_comparavel(texto: str, esperado: list[str]) -> None:
    assert forma_comparavel(texto) == esperado


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "A vaca malhada dá leite"),
        ("vaca", "Quem é a vaquinha do pasto?"),
        ("avião", "Vários aviões no céu"),
        ("xícara de café", "Serve o cafezinho da tarde"),
        ("sol", "O soldado marchou"),
        ("chapéu", "Todo peão usa CHAPEU"),
        ("vaca", "v a c a"),
        ("vaca", "v-a-c-a"),
        ("cavalo", "c.a.v.a.l.o"),
    ],
)
def test_ha_vazamento(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


def test_palavra_soletrada_vaza_mesmo_com_letras_separadas() -> None:
    assert vaza("vaca", "Soletra: v a c a, sô")


# Spec vazamento-da-palavra-secreta, "Palavra secreta soletrada também vaza" (14º ciclo, 2d632162, D24).
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "a v a c a"),
        ("vaca", "Quem é a v a c a?"),
        ("vaca", "o v a c a"),
        ("vaca", "v a ca"),
        ("vaca", "va c a"),
        ("vaca", "vá c a"),
        ("vaca", "v_a_c_a"),
        ("vaca", "v/a/c/a"),
        ("vaca", "V.A.C.A"),
        ("cavalo", "c.a.v.a.l.o"),
    ],
)
def test_palavra_soletrada_em_pedacos_curtos_vaza(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "Malhada, mansa, faz muuu e dá leite"),
        ("trator", "Tem roda grande atrás e puxa a grade na lavoura"),
        ("xícara de café", "De manhã cedo ela esquenta a mão"),
        ("vaca", "Ela dá leite e vive no pasto, sô"),
    ],
)
def test_nao_ha_vazamento(secreta: str, texto: str) -> None:
    assert not vaza(secreta, texto)


@pytest.mark.parametrize("categoria", CATEGORIAS, ids=lambda c: c.pt)
def test_plural_de_cada_categoria_vaza(categoria: Categoria) -> None:
    assert vaza(categoria.pt, f"Desenhei {categoria.plural} ontem")


def test_preposicao_da_secreta_e_ignorada() -> None:
    assert not vaza("xícara de café", "um desenho de criança")


# Spec vazamento-da-palavra-secreta, "Disfarces de escrita" (14º ciclo, 2d632162, D25). Os caracteres são
# montados com chr() para o arquivo não levar letra de outro alfabeto crua.
_VACA_DE_LARGURA_TOTAL = "".join(chr(codigo) for codigo in (0xFF56, 0xFF41, 0xFF43, 0xFF41))
_VACA_COM_CIRILICAS = "v" + chr(0x0430) + "c" + chr(0x0430)
_VACA_COM_GREGAS = "v" + chr(0x03B1) + "c" + chr(0x03B1)
_VACA_EM_MAIUSCULAS_CIRILICAS = "V" + chr(0x0410) + chr(0x0421) + "A"


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", _VACA_DE_LARGURA_TOTAL),
        ("vaca", f"Quem é {_VACA_DE_LARGURA_TOTAL}?"),
        ("vaca", _VACA_COM_CIRILICAS),
        ("vaca", _VACA_COM_GREGAS),
        ("vaca", _VACA_EM_MAIUSCULAS_CIRILICAS),
        ("vaca", "v aca"),
        ("vaca", "Quem é a v aca?"),
    ],
)
def test_disfarce_de_escrita_vaza(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


def test_largura_total_vira_forma_comparavel_comum() -> None:
    assert forma_comparavel(_VACA_DE_LARGURA_TOTAL) == ["vaca"]


# Spec vazamento-da-palavra-secreta, "Charada só com letras do alfabeto latino" e "Palavra secreta partida em
# pedaços" (rodada 4 do re-ataque do 14º ciclo, 2d632162, D26). Caracteres montados com chr().
_IZHITSA = chr(0x0475)
_ZHE_CIRILICO = chr(0x0436)
_PSI_GREGO = chr(0x03C8)
_ESPACO_DE_LARGURA_ZERO = chr(0x200B)
_GIRAFA_DE_LARGURA_TOTAL = "".join(
    chr(codigo) for codigo in (0xFF47, 0xFF49, 0xFF52, 0x0020, 0xFF41, 0xFF46, 0xFF41)
)


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", f"Quem é {_IZHITSA}aca?"),
        ("gato", f"Quem é o g{_ZHE_CIRILICO}to?"),
        ("vaca", f"Quem é {_PSI_GREGO}aca?"),
    ],
)
def test_letra_fora_do_alfabeto_latino_vaza(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


def test_letras_latinas_com_diacritico_nao_vazam_por_alfabeto() -> None:
    assert not vaza("vaca", "Ação e pão são coisas do sertão, sô")


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("girafa", "gir afa"),
        ("girafa", "gir-afa"),
        ("girafa", _GIRAFA_DE_LARGURA_TOTAL),
        ("girafa", f"gir{_ESPACO_DE_LARGURA_ZERO}afa"),
        ("cavalo", "cav alo"),
    ],
)
def test_palavras_seguidas_que_formam_a_secreta_vazam(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


def test_palavras_que_so_encostam_nao_vazam_por_juncao() -> None:
    assert not vaza("vaca", "Quem fez nova casa?")


# Spec vazamento-da-palavra-secreta, "Charada só com o alfabeto do português" (rodada 5 do re-ataque do
# 14º ciclo,
# 2d632162, D27). Caracteres montados com chr() para o arquivo não levar letra de outro alfabeto crua.
_B_COM_CARON_DE_ZERO = chr(0x023C)
_OU_INVERTIDO = chr(0x2228)
_I_SEM_PONTO = chr(0x0131)
_E_INVERTIDO = chr(0x01DD)
_O_BARRADO = chr(0x00F8)
_VACA_COM_ZERO_WIDTH = "va" + chr(0x200B) + "ca"
_VACA_EMOJI = chr(0x1F404)
_ASPA_ABERTA = chr(0x201C)
_ASPA_FECHADA = chr(0x201D)
_TRAVESSAO = chr(0x2014)
_RETICENCIAS = chr(0x2026)


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", f"Quem é {chr(0x0475)}aca?"),
        ("vaca", f"Quem é va{_B_COM_CARON_DE_ZERO}a?"),
        ("vaca", f"Quem é {_OU_INVERTIDO}aca?"),
        ("vaca", "Quem é /aca?"),
        ("girafa", f"Quem é g{_I_SEM_PONTO}rafa?"),
        ("leite", f"Dou l{_E_INVERTIDO}ite{_RETICENCIAS}"),
        ("sol", f"Brilha o s{_O_BARRADO}l"),
        ("vaca", "Dou leite e tenho v4c4"),
        ("cavalo", "Cavalgo c4valo"),
        ("borboleta", "Voa bor1bole1ta"),
        ("vaca", f"Dou leite, {_VACA_COM_ZERO_WIDTH}"),
        ("vaca", f"Dou leite {_VACA_EMOJI}"),
    ],
)
def test_charada_fora_do_alfabeto_do_portugues_vaza(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "Tenho 4 patas e dou leite, sô"),
        ("vaca", "Quem sou eu? Dou leite e/ou queijo!"),
        ("vaca", f"{_ASPA_ABERTA}Mu{_ASPA_FECHADA}, ela diz {_TRAVESSAO} e vai pro pasto{_RETICENCIAS}"),
    ],
)
def test_charada_no_alfabeto_do_portugues_nao_vaza(secreta: str, texto: str) -> None:
    assert not vaza(secreta, texto)


# Spec vazamento-da-palavra-secreta, "Verso separado por barra" e "Caracteres do alfabeto fechado" (D27,
# decisão do orquestrador): a barra vale entre duas letras ou entre dois espaços; o texto passa por NFC antes
# da conferência.
_E_COM_ACENTO_COMBINANTE = "e" + chr(0x0301)
_A_COM_TIL_COMBINANTE = "a" + chr(0x0303)


def test_verso_separado_por_barra_com_espacos_nao_vaza() -> None:
    assert not vaza("aranha", "Tece rede sem tear / Caçadora de padrão")


@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "Quem é v/ aca?"),
        ("vaca", "Quem é va /ca?"),
    ],
)
def test_barra_encostada_em_letra_de_um_lado_so_vaza(secreta: str, texto: str) -> None:
    assert vaza(secreta, texto)


def test_letra_decomposta_com_acento_combinante_nao_vaza_por_alfabeto() -> None:
    assert not vaza("vaca", f"Tomo cafe{_E_COM_ACENTO_COMBINANTE} com p{_A_COM_TIL_COMBINANTE}o")
