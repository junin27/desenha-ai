"""Requisitos das políticas do quiosque no script (spec inicializacao-da-demo, 0cebfcf8, D23).

O script recebe o registro por parâmetro: aqui entra o dublê em memória. Nunca se chama main() nestes testes.
"""

import importlib.util
from pathlib import Path
from types import ModuleType

import pytest
from registro_falso import RegistroEmMemoria

from desenha_ml.demo.politicas import aplicar_politicas, politicas_faltando

CAMINHO_DO_SCRIPT = Path(__file__).parents[2] / "scripts" / "politicas_do_quiosque.py"


def _carregar_script() -> ModuleType:
    especificacao = importlib.util.spec_from_file_location("politicas_do_quiosque", CAMINHO_DO_SCRIPT)
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


def test_script_grava_as_politicas_sem_argumento_e_sai_com_zero(capsys: pytest.CaptureFixture[str]) -> None:
    script = _carregar_script()
    registro = RegistroEmMemoria()

    assert script.executar([], registro) == 0

    assert politicas_faltando(registro) == []
    assert "gravadas" in capsys.readouterr().out


def test_script_com_remover_apaga_as_politicas_e_sai_com_zero() -> None:
    """Requisito "Políticas removidas": a opção --remover desfaz o que o script gravou."""
    script = _carregar_script()
    registro = RegistroEmMemoria()
    aplicar_politicas(registro)

    assert script.executar(["--remover"], registro) == 0

    assert politicas_faltando(registro) != []


def test_argumento_desconhecido_sai_com_erro_sem_gravar_nada(capsys: pytest.CaptureFixture[str]) -> None:
    script = _carregar_script()
    registro = RegistroEmMemoria()

    assert script.executar(["--apagar-tudo"], registro) == 2

    assert registro.valores == {}
    assert "--apagar-tudo" in capsys.readouterr().err
