"""Requisitos "Charada só com palavras do dicionário" e "Flexão da palavra secreta vaza" no contrato com o TypeScript.

`contratos/vazamento_do_dicionario.json` tem a resposta de `vaza` com o dicionário para cada caso fixo; o
TypeScript confere as mesmas respostas (D28, tarefa 3.60).
"""

import json
from pathlib import Path

from desenha_ml.contratos_vazamento_do_dicionario import (
    CASOS_DE_VAZAMENTO_COM_DICIONARIO,
    gerar_contrato_do_vazamento_com_dicionario,
)
from desenha_ml.dicionario import Dicionario, ler_afixos, ler_raizes, ler_regionais

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"
CONTRATO_VERSIONADO = Path(__file__).parents[2] / "contratos" / "vazamento_do_dicionario.json"
MINIMO_DE_CASOS = 12


def _dicionario() -> Dicionario:
    return Dicionario(
        afixos=ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8")),
        raizes=ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8")),
        regionais=ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8")),
    )


def test_contrato_do_vazamento_tem_palavras_erradas_flexoes_e_charadas_limpas() -> None:
    assert len(CASOS_DE_VAZAMENTO_COM_DICIONARIO) >= MINIMO_DE_CASOS
    respostas = {(secreta, texto): vaza for secreta, texto, vaza in CASOS_DE_VAZAMENTO_COM_DICIONARIO}
    assert any(vaza for _, _, vaza in CASOS_DE_VAZAMENTO_COM_DICIONARIO)
    assert any(not vaza for _, _, vaza in CASOS_DE_VAZAMENTO_COM_DICIONARIO)
    assert len(respostas) == len(CASOS_DE_VAZAMENTO_COM_DICIONARIO)


def test_contrato_do_vazamento_versionado_esta_atualizado() -> None:
    gerado = gerar_contrato_do_vazamento_com_dicionario(_dicionario())
    versionado = json.loads(CONTRATO_VERSIONADO.read_text(encoding="utf8"))
    assert versionado == json.loads(json.dumps(gerado, ensure_ascii=False))
