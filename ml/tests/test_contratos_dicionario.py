"""Requisito "Charada só com palavras do dicionário" no contrato com o TypeScript (tarefa 3.59, D28)."""

import json
from pathlib import Path

import pytest

from desenha_ml.contratos_dicionario import CASOS_DO_DICIONARIO, gerar_contrato_do_dicionario
from desenha_ml.dicionario import Afixos, Raizes, ler_afixos, ler_raizes, ler_regionais

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"
CONTRATO_VERSIONADO = Path(__file__).parents[2] / "contratos" / "dicionario.json"
MINIMO_DE_CASOS = 80


@pytest.fixture(scope="module")
def dicionario_carregado() -> tuple[Afixos, Raizes, frozenset[str]]:
    afixos = ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8"))
    raizes = ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8"))
    regionais = ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8"))
    return afixos, raizes, regionais


def test_contrato_do_dicionario_tem_casos_de_existentes_inexistentes_e_regionais() -> None:
    assert len(CASOS_DO_DICIONARIO) >= MINIMO_DE_CASOS
    palavras = set(CASOS_DO_DICIONARIO)
    assert {"vacas", "nao", "peão", "bão", "zigue-zague", "vaaca", "acav", "riavaca", "v", "4"} <= palavras


def test_cada_caso_traz_raizes_ordenadas_e_a_resposta_de_existe(
    dicionario_carregado: tuple[Afixos, Raizes, frozenset[str]],
) -> None:
    contrato = gerar_contrato_do_dicionario(*dicionario_carregado)
    assert contrato["versao"] == 1
    for caso in contrato["casos"]:
        assert set(caso) == {"palavra", "raizes", "existe"}
        assert caso["raizes"] == sorted(caso["raizes"])


def test_contrato_do_dicionario_versionado_esta_atualizado(
    dicionario_carregado: tuple[Afixos, Raizes, frozenset[str]],
) -> None:
    gerado = gerar_contrato_do_dicionario(*dicionario_carregado)
    versionado = json.loads(CONTRATO_VERSIONADO.read_text(encoding="utf8"))
    assert versionado == json.loads(json.dumps(gerado, ensure_ascii=False))
