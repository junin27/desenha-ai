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
