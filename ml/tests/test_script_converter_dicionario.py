"""Conversão do VERO pt_BR de ISO-8859-1/CRLF para UTF-8/LF (tarefa 3.59 do D28)."""

import importlib.util
from pathlib import Path
from types import ModuleType

CAMINHO_DO_SCRIPT = Path(__file__).parents[2] / "scripts" / "converter_dicionario.py"


def _carregar_script() -> ModuleType:
    especificacao = importlib.util.spec_from_file_location("converter_dicionario", CAMINHO_DO_SCRIPT)
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


def test_aff_declara_utf8_no_lugar_de_iso_8859_1() -> None:
    convertido = _carregar_script().converter_aff("SET ISO8859-1\r\nTRY áàã\r\n")
    assert convertido.startswith("SET UTF-8\n")
    assert "ISO8859" not in convertido


def test_texto_iso_vira_utf8_com_fim_de_linha_lf() -> None:
    bruto = "vaca/Ý\r\ncabeça\r\n".encode("iso-8859-1")
    assert _carregar_script().converter_texto(bruto) == "vaca/Ý\ncabeça\n"
