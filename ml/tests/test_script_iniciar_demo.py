"""Requisito "Encerrar" (spec inicializacao-da-demo): o Job Object mata os filhos sem deixar órfãos."""

import importlib.util
import subprocess
import sys
import time
from pathlib import Path
from types import ModuleType

import pytest
from test_script_lancador_fakes import (
    PID_DO_BASE,
    PID_DO_DESTILADO,
    CenarioDoLancador,
    TravaFalsaDoQuiosque,
    _destilado_morre_depois_de,
    _navegador_fecha_depois_de,
    _preparar,
    _tabela_com_donos,
)

from desenha_ml.resultado import Erro

PASTA_DOS_SCRIPTS = Path(__file__).parents[2] / "scripts"
PRAZO_PARA_TERMINAR_EM_SEGUNDOS = 5
PROCESSO_DE_LONGA_DURACAO = "import time; time.sleep(120)"

pytestmark = pytest.mark.skipif(sys.platform != "win32", reason="Job Object é do Windows")


def _carregar_script(nome: str = "iniciar_demo") -> ModuleType:
    especificacao = importlib.util.spec_from_file_location(nome, PASTA_DOS_SCRIPTS / f"{nome}.py")
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


def _esperar_terminar(processo: subprocess.Popen[bytes]) -> bool:
    limite = time.monotonic() + PRAZO_PARA_TERMINAR_EM_SEGUNDOS
    while time.monotonic() < limite:
        if processo.poll() is not None:
            return True
        time.sleep(0.05)
    return False


def test_ctrl_c_fechar_o_job_encerra_o_processo_filho_em_ate_5_segundos() -> None:
    job_do_windows = _carregar_script("job_do_windows")
    job = job_do_windows.criar_job_que_encerra_os_filhos()
    filho = job_do_windows.iniciar_no_job(job, [sys.executable, "-c", PROCESSO_DE_LONGA_DURACAO], None)
    try:
        assert filho.poll() is None  # está rodando de verdade

        job.fechar()  # o que o Windows faz sozinho se o Python morrer (janela fechada)

        assert _esperar_terminar(filho)
    finally:
        if filho.poll() is None:
            filho.kill()


def test_encerrar_chama_terminate_e_o_filho_sai_limpo() -> None:
    script = _carregar_script()
    job_do_windows = _carregar_script("job_do_windows")
    job = job_do_windows.criar_job_que_encerra_os_filhos()
    filho = job_do_windows.iniciar_no_job(job, [sys.executable, "-c", PROCESSO_DE_LONGA_DURACAO], None)
    try:
        script.encerrar([filho], PRAZO_PARA_TERMINAR_EM_SEGUNDOS)

        assert filho.poll() is not None
    finally:
        job.fechar()
        if filho.poll() is None:
            filho.kill()


def test_sonda_de_health_sem_servidor_devolve_fora() -> None:
    script = _carregar_script()

    assert script.sondar_health(1) == "fora"  # porta 1: ninguém escuta


def test_registro_ausente_vira_texto_vazio(tmp_path: Path) -> None:
    script = _carregar_script()

    assert script.ler_registro(str(tmp_path / "nao_existe.log")) == ""


# --- Requisito "Teclas de saída presas no quiosque" (D32): a trava liga depois do navegador e sai sempre


def test_demo_encerrada_solta_o_teclado(capsys: pytest.CaptureFixture[str]) -> None:
    """Cenário "Demo encerrada solta o teclado": o navegador fechado pelo operador desliga a trava."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.aos_dormir = _navegador_fecha_depois_de(conferencias=3)
    _preparar(script, cenario)

    assert script.main() == 0
    assert cenario.trava.ligadas == 1
    assert cenario.trava.desligadas == 1


def test_demo_encerrada_por_erro_do_servidor_solta_o_teclado(capsys: pytest.CaptureFixture[str]) -> None:
    """Cenário "Demo encerrada solta o teclado": a queda do servidor do Zé, que é erro, também solta."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.aos_dormir = _destilado_morre_depois_de(sondas=3)
    _preparar(script, cenario)

    assert script.main() == 1
    assert cenario.trava.desligadas == 1


def test_ctrl_c_no_quiosque_solta_o_teclado(capsys: pytest.CaptureFixture[str]) -> None:
    """Cenário "Demo encerrada solta o teclado": Ctrl+C cai no finally e a trava sai também."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))

    def ctrl_c_quando_o_navegador_abre(cenario_do_teste: CenarioDoLancador) -> None:
        if cenario_do_teste.navegadores:
            raise KeyboardInterrupt

    cenario.aos_dormir = ctrl_c_quando_o_navegador_abre
    _preparar(script, cenario)

    assert script.main() == 0
    assert cenario.trava.desligadas == 1


def test_teclado_que_nao_instala_recusa_o_quiosque_e_encerra_tudo(capsys: pytest.CaptureFixture[str]) -> None:
    """Requisito D32: sem a trava o quiosque não fica no ar; o lançador sai com erro e encerra o que abriu."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.trava = TravaFalsaDoQuiosque(
        erro=Erro("teclado_sem_trava", "não consegui instalar a trava do teclado: Acesso negado. (erro 5)")
    )
    _preparar(script, cenario)

    assert script.main() == 1
    assert "teclado" in capsys.readouterr().err
    assert all(processo.terminado for processo in cenario.processos)
    assert all(navegador.terminado for navegador in cenario.navegadores)
    assert cenario.trava.desligadas == 1
