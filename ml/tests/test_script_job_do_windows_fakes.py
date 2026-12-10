"""Requisito "Navegador do quiosque encerrado com o lançador" (re-ataque do 14º ciclo, 8daad04f, D25).

Quando o Windows recusa pôr um processo já aberto no Job Object, o processo não pode continuar vivo
fora do grupo: tem de ser encerrado antes de o erro sair. Tudo com dublês; nada de processo real.
"""

import subprocess
from typing import Any

import pytest
from test_script_lancador_fakes import _carregar_script

PID_DO_NAVEGADOR = 4242


class ProcessoFalsoDoJob:
    """Processo aberto pelo Popen: responde poll, terminate, wait e kill; pode ignorar o terminate."""

    def __init__(self, pid: int, sai_ao_terminar: bool = True) -> None:
        self.pid = pid
        self.sai_ao_terminar = sai_ao_terminar
        self.terminado = False
        self.morto = False
        self.saiu = False

    def poll(self) -> int | None:
        return 1 if self.saiu else None

    def terminate(self) -> None:
        self.terminado = True
        self.saiu = self.sai_ao_terminar

    def kill(self) -> None:
        self.morto = True
        self.saiu = True

    def wait(self, timeout: float | None = None) -> int:
        if not self.saiu:
            raise subprocess.TimeoutExpired(cmd="navegador", timeout=timeout or 0.0)
        return 1


class JobQueRecusa:
    """Job Object que o Windows recusa: AssignProcessToJobObject devolve falso."""

    def adicionar(self, processo: ProcessoFalsoDoJob) -> None:
        raise OSError(f"não consegui colocar o processo {processo.pid} no Job Object (erro 5)")


def _abrir_com_popen_falso(monkeypatch: pytest.MonkeyPatch, processo: ProcessoFalsoDoJob) -> None:
    def popen_falso(*_argumentos: Any, **_opcoes: Any) -> ProcessoFalsoDoJob:
        return processo

    monkeypatch.setattr(subprocess, "Popen", popen_falso)


def test_navegador_que_nao_entra_no_job_e_encerrado_antes_do_erro(monkeypatch: pytest.MonkeyPatch) -> None:
    """Requisito "Navegador do quiosque encerrado com o lançador" (8daad04f, D25): sem grupo, sem navegador vivo."""
    job_do_windows = _carregar_script("job_do_windows")
    navegador = ProcessoFalsoDoJob(PID_DO_NAVEGADOR)
    _abrir_com_popen_falso(monkeypatch, navegador)

    with pytest.raises(OSError, match="Job Object"):
        job_do_windows.iniciar_no_job(JobQueRecusa(), ["chrome.exe"], None)

    assert navegador.terminado is True
    assert navegador.saiu is True


def test_navegador_que_nao_sai_com_o_terminate_e_morto_no_prazo(monkeypatch: pytest.MonkeyPatch) -> None:
    """Requisito "Navegador do quiosque encerrado com o lançador": o que ignora o terminate é morto."""
    job_do_windows = _carregar_script("job_do_windows")
    navegador = ProcessoFalsoDoJob(PID_DO_NAVEGADOR, sai_ao_terminar=False)
    _abrir_com_popen_falso(monkeypatch, navegador)

    with pytest.raises(OSError):
        job_do_windows.iniciar_no_job(JobQueRecusa(), ["chrome.exe"], None)

    assert navegador.terminado is True
    assert navegador.morto is True
