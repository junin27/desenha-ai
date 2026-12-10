"""Requisitos "Charada só com palavras do dicionário" e "Flexão da palavra secreta vaza" (D28).

A regra do dicionário entra em `vaza` como parâmetro opcional: com o dicionário, toda palavra da charada
tem de existir e nenhuma pode ter raiz em comum com a palavra secreta. Sem ele, vale o comportamento antigo.
"""

from pathlib import Path

import pytest

from desenha_ml.dicionario import Dicionario, ler_afixos, ler_raizes, ler_regionais
from desenha_ml.vazamento import vaza

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"


@pytest.fixture(scope="module")
def dicionario() -> Dicionario:
    return Dicionario(
        afixos=ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8")),
        raizes=ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8")),
        regionais=ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8")),
    )


@pytest.mark.parametrize(
    "texto",
    [
        "Quem é a vaaca do pasto?",
        "Quem é a acav do pasto?",
        "Quem é a riavaca do pasto?",
        "Quem é o v(ca do pasto?",
        "Quem é o v 4 c 4 do pasto?",
    ],
)
def test_palavra_secreta_escrita_errada_vaza_com_dicionario(texto: str, dicionario: Dicionario) -> None:
    assert vaza("vaca", texto, dicionario)


@pytest.mark.parametrize("texto", ["Quem são as vacas do pasto?", "Quem é a vaquinha?"])
def test_flexao_da_secreta_vaza_com_dicionario(texto: str, dicionario: Dicionario) -> None:
    assert vaza("vaca", texto, dicionario)


def test_palavra_sem_acento_e_regional_nao_vaza_com_dicionario(dicionario: Dicionario) -> None:
    assert not vaza("vaca", "Nao e peao, mas e bão demais, sô", dicionario)


def test_elisao_com_palavra_existente_nao_vaza_com_dicionario(dicionario: Dicionario) -> None:
    assert not vaza("vaca", "Bebe d'água e dá leite, sô", dicionario)


def test_palavra_fora_do_dicionario_vaza_com_dicionario(dicionario: Dicionario) -> None:
    assert vaza("vaca", "Quem é o xyzzy do pasto?", dicionario)


def test_palavra_secreta_sem_acento_vaza_com_dicionario(dicionario: Dicionario) -> None:
    assert vaza("cabeça", "Pensa com a cabeca, sô", dicionario)


def test_sem_dicionario_o_comportamento_antigo_nao_pega_vaaca() -> None:
    assert not vaza("vaca", "Quem é a vaaca do pasto?")
