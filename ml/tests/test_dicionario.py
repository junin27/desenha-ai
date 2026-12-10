"""Requisitos "Charada só com palavras do dicionário" e "Flexão da palavra secreta vaza" (D28).

A consulta lê o VERO pt_BR convertido para UTF-8 (tarefa 3.59) e confere cada palavra como o Hunspell
faz ao contrário.
"""

import time
from pathlib import Path

import pytest

from desenha_ml.dicionario import (
    Afixos,
    Raizes,
    existe,
    ler_afixos,
    ler_raizes,
    ler_regionais,
    raizes_da_palavra,
)

Dicionario = tuple[Afixos, Raizes, frozenset[str]]
PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"
CONSULTAS_DO_TEMPO = 1000
LIMITE_DO_TEMPO_EM_SEGUNDOS = 1.0


@pytest.fixture(scope="module")
def dicionario() -> Dicionario:
    afixos = ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8"))
    raizes = ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8"))
    regionais = ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8"))
    return afixos, raizes, regionais


def _existe(palavra: str, dicionario: Dicionario) -> bool:
    afixos, raizes, regionais = dicionario
    return existe(palavra, afixos, raizes, regionais)


def _raizes(palavra: str, dicionario: Dicionario) -> frozenset[str]:
    afixos, raizes, _ = dicionario
    return raizes_da_palavra(palavra, afixos, raizes)


def test_palavra_do_dicionario_existe_sem_acento_e_em_maiusculas(dicionario: Dicionario) -> None:
    assert _existe("vaca", dicionario)
    assert _existe("VACA", dicionario)
    assert _existe("cabeça", dicionario)


def test_raiz_sem_acento_e_chave_do_dicionario(dicionario: Dicionario) -> None:
    _, raizes, _ = dicionario
    assert "cabeca" in raizes
    assert "cabeça" not in raizes


def test_flexao_de_plural_compartilha_raiz_com_a_secreta_vaca(dicionario: Dicionario) -> None:
    """O VERO não traz 'vaca' como raiz: as duas vêm do verbo 'vacar', e a raiz em comum basta para vazar."""
    assert _raizes("vacas", dicionario) & _raizes("vaca", dicionario)
    assert "vacar" in _raizes("vacas", dicionario)


def test_flexao_de_verbo_com_prefixo_tem_a_raiz_do_verbo(dicionario: Dicionario) -> None:
    assert "cansar" in _raizes("descansa", dicionario)
    assert "cobrir" in _raizes("descobre", dicionario)


def test_flexao_de_feminino_compartilha_raiz_com_o_masculino(dicionario: Dicionario) -> None:
    assert _raizes("redonda", dicionario) & _raizes("redondo", dicionario)


def test_palavras_sem_acento_existem_como_nao_peao_cabeca(dicionario: Dicionario) -> None:
    for palavra in ("nao", "peao", "cabeca"):
        assert _existe(palavra, dicionario), palavra


def test_palavra_regional_da_lista_existe_bao(dicionario: Dicionario) -> None:
    assert _existe("bão", dicionario)


def test_palavra_com_hifen_existe_quando_cada_parte_existe(dicionario: Dicionario) -> None:
    assert _existe("zigue-zague", dicionario)


def test_palavras_escritas_errado_nao_existem_vaaca_acav_riavaca(dicionario: Dicionario) -> None:
    for palavra in ("vaaca", "acav", "riavaca"):
        assert not _existe(palavra, dicionario), palavra


def test_fragmentos_e_numeros_nao_existem_v_e_4(dicionario: Dicionario) -> None:
    assert not _existe("v", dicionario)
    assert not _existe("4", dicionario)


def test_ca_sem_acento_existe_porque_ca_com_acento_existe(dicionario: Dicionario) -> None:
    # "cá" existe no dicionário e a consulta ignora acento: "ca" também passa (decisão registrada no D28).
    assert _existe("ca", dicionario)


def test_mais_e_palavra_comum_que_faltava_no_vero_e_existe(dicionario: Dicionario) -> None:
    assert _existe("mais", dicionario)


def test_frizinho_e_motorada_existem_como_regionais_e_cochoada_nao(dicionario: Dicionario) -> None:
    assert _existe("frizinho", dicionario)
    assert _existe("motorada", dicionario)
    assert not _existe("cochoada", dicionario)


def test_elisao_com_uma_letra_antes_do_apostrofo_existe_quando_a_palavra_depois_existe(
    dicionario: Dicionario,
) -> None:
    assert _existe("d'água", dicionario)
    assert _existe("n\u2019água", dicionario)


def test_apostrofo_sem_elisao_valida_nao_existe(dicionario: Dicionario) -> None:
    assert not _existe("d'xyzzy", dicionario)
    assert not _existe("vacas'", dicionario)
    assert not _existe("ab'agua", dicionario)


def test_palavra_de_uma_letra_so_a_e_o_e_acentuadas_existem(dicionario: Dicionario) -> None:
    for palavra in ("a", "e", "o", "é", "à", "ô"):
        assert _existe(palavra, dicionario), palavra
    for palavra in ("á", "ó", "u", "i"):
        assert not _existe(palavra, dicionario), palavra


def test_consulta_de_mil_palavras_fica_abaixo_de_um_segundo(dicionario: Dicionario) -> None:
    base = ["vacas", "descansa", "vaaca", "nao", "zigue-zague", "bão", "riavaca"]
    palavras = base * (CONSULTAS_DO_TEMPO // len(base) + 1)
    inicio = time.perf_counter()
    for palavra in palavras[:CONSULTAS_DO_TEMPO]:
        _existe(palavra, dicionario)
    assert time.perf_counter() - inicio < LIMITE_DO_TEMPO_EM_SEGUNDOS
