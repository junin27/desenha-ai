"""Requisitos do lançador: só abre o quiosque no próprio servidor; servidor opcional não derruba.

Tudo com dublês: processos, navegador, tabela TCP, relógio e sondas. Nada de llama ou navegador real.
"""

import importlib.util
import struct
import types
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from registro_falso import RegistroEmMemoria

from desenha_ml.demo.dono_da_porta import ESTADO_ESCUTANDO
from desenha_ml.demo.manifesto import ArquivoDaDemo, Manifesto
from desenha_ml.demo.politicas import aplicar_politicas
from desenha_ml.demo.servidores import GIB, EntradasDoPlano
from desenha_ml.resultado import Erro, Ok, Resultado

PASTA_DOS_SCRIPTS = Path(__file__).parents[2] / "scripts"
LIMITE_DE_SONOS = 1000  # o laço real encerra antes; passar disto é laço sem fim
PID_DO_DESTILADO = 555
PID_DO_BASE = 556
PID_DO_OCUPANTE = 777
ARQUIVO_DO_MANIFESTO = ArquivoDaDemo("modelos/qwen3-1.7b-base-Q8_0.gguf", 1, "0")


def _carregar_script(nome: str) -> Any:  # módulo carregado do scripts/: os dublês entram como atributos
    especificacao = importlib.util.spec_from_file_location(nome, PASTA_DOS_SCRIPTS / f"{nome}.py")
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


class ProcessoFalso:
    """Um llama-server simulado: tem PID, responde poll e encerra com terminate."""

    def __init__(self, pid: int, porta: int) -> None:
        self.pid = pid
        self.porta = porta
        self.vivo = True
        self.terminado = False

    def poll(self) -> int | None:
        return None if self.vivo else 1

    def terminate(self) -> None:
        self.terminado = True
        self.vivo = False

    def kill(self) -> None:
        self.vivo = False

    def wait(self, timeout: float | None = None) -> int:
        return 0


class TravaFalsaDoQuiosque:
    """Trava do teclado de mentira: conta ligar e desligar, e pode recusar ao ligar (sem o gancho real)."""

    def __init__(self, erro: Erro | None = None) -> None:
        self.erro = erro
        self.ligadas = 0
        self.desligadas = 0

    def ligar(self) -> Resultado[None]:
        self.ligadas += 1
        return self.erro if self.erro is not None else Ok(None)

    def desligar(self) -> Resultado[None]:
        self.desligadas += 1
        return Ok(None)


class CenarioDoLancador:
    """Mundo simulado: relógio que avança com o sono, servidores que sobem e uma tabela TCP fixa."""

    def __init__(self, tabela: bytes | None, portas_livres: bool = True) -> None:
        self.tabela = tabela
        self.portas_livres = portas_livres
        # por padrão as políticas do quiosque já estão gravadas: só os testes de política mexem nisto
        self.registro = RegistroEmMemoria()
        aplicar_politicas(self.registro)
        self.navegador_localizado: tuple[str, str] = ("Chrome", "chrome.exe")
        self.agora = 0.0
        self.processos: list[ProcessoFalso] = []
        self.navegadores: list[ProcessoFalso] = []
        self.jobs_do_navegador: list[object] = []
        self.navegador_sai_logo = False
        self.navegador_falha = False
        self.trava = TravaFalsaDoQuiosque()
        self.job: object = None
        self.dormidas = 0
        self.aos_dormir: Callable[[CenarioDoLancador], None] = lambda _cenario: None

    def dormir(self, segundos: float) -> None:
        self.agora += segundos
        self.dormidas += 1
        if self.dormidas > LIMITE_DE_SONOS:
            raise RuntimeError("laço de supervisão sem fim nos dublês")
        self.aos_dormir(self)

    def processo_da_porta(self, porta: int) -> ProcessoFalso:
        return next(processo for processo in self.processos if processo.porta == porta)


def _tabela_com_donos(donos: dict[int, int]) -> bytes:
    """Tabela MIB_TCPTABLE_OWNER_PID com um listener em 127.0.0.1 por porta, no layout do Windows."""
    enderecos = int.from_bytes(bytes([127, 0, 0, 1]), "little")
    linhas = b"".join(
        struct.pack("<6I", ESTADO_ESCUTANDO, enderecos, ((porta & 0xFF) << 8) | (porta >> 8), 0, 0, pid)
        for porta, pid in donos.items()
    )
    return struct.pack("<I", len(donos)) + linhas


def _abrir_navegador_falso(cenario: CenarioDoLancador, job: object) -> ProcessoFalso:
    if cenario.navegador_falha:
        raise OSError("arquivo não encontrado")
    navegador = ProcessoFalso(999, 0)
    navegador.vivo = not cenario.navegador_sai_logo
    cenario.navegadores.append(navegador)
    cenario.jobs_do_navegador.append(job)
    return navegador


def _preparar(script: Any, cenario: CenarioDoLancador) -> None:
    def spawn(job: object, linha: list[str], _registro: object) -> ProcessoFalso:
        if "--port" not in linha:  # o navegador não tem porta: sobe pelo mesmo caminho do Job Object
            return _abrir_navegador_falso(cenario, job)
        porta = int(linha[linha.index("--port") + 1])
        pid = PID_DO_DESTILADO if porta == 8080 else PID_DO_BASE
        processo = ProcessoFalso(pid, porta)
        cenario.processos.append(processo)
        return processo

    def popen_direto(_argumentos: list[str]) -> ProcessoFalso:
        raise AssertionError("o navegador tem de subir pelo Job Object, não por subprocess direto")

    cenario.job = types.SimpleNamespace(fechar=lambda: None)
    script.ler_manifesto = lambda: Ok(Manifesto("b12651", "x", False, (ARQUIVO_DO_MANIFESTO,)))
    script.criar_job_que_encerra_os_filhos = lambda: cenario.job
    script._entradas = lambda _manifesto: EntradasDoPlano(
        "llama-server.exe", "ze.gguf", 1, "base.gguf", 1, "jogo", 16 * GIB
    )
    script.iniciar_no_job = spawn
    script.TravaDeTeclado = lambda: cenario.trava  # o gancho real nunca é instalado num teste
    script.porta_livre = lambda _porta: cenario.portas_livres
    script.sondar_health = lambda _porta: "pronto"
    script.modelo_confere = lambda _porta, _modelo: True
    script.tabela_tcp_do_windows = lambda: cenario.tabela
    script.localizar_navegador = lambda _existe, _pastas: Ok(cenario.navegador_localizado)
    script.RegistroDoUsuario = lambda: cenario.registro
    script.subprocess = types.SimpleNamespace(Popen=popen_direto, TimeoutExpired=TimeoutError)
    script.time = types.SimpleNamespace(monotonic=lambda: cenario.agora, sleep=cenario.dormir)


def _destilado_morre_depois_de(sondas: int) -> Callable[[CenarioDoLancador], None]:
    def aos_dormir(cenario: CenarioDoLancador) -> None:
        if cenario.dormidas == sondas:
            cenario.processo_da_porta(8080).vivo = False

    return aos_dormir


def _navegador_fecha_depois_de(conferencias: int) -> Callable[[CenarioDoLancador], None]:
    """Conta as esperas a partir da primeira depois de abrir o navegador (a de 2 s), não as da subida."""
    inicio: list[int] = []

    def aos_dormir(cenario: CenarioDoLancador) -> None:
        if not cenario.navegadores:
            return
        if not inicio:
            inicio.append(cenario.dormidas)
        if cenario.dormidas - inicio[0] >= conferencias:
            cenario.navegadores[0].vivo = False

    return aos_dormir


def test_navegador_fechado_durante_a_demo_encerra_os_servidores_e_sai_com_zero(
    capsys: pytest.CaptureFixture[str],
) -> None:
    """Requisito "Navegador do quiosque encerrado com o lançador" (14º ciclo, 8daad04f): encerra a demo."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.aos_dormir = _navegador_fecha_depois_de(conferencias=3)
    _preparar(script, cenario)

    assert script.main() == 0
    assert all(processo.terminado for processo in cenario.processos)
    assert "navegador" in capsys.readouterr().out


def test_lancador_recusa_porta_ocupada_sem_subir_nenhum_servidor(capsys: pytest.CaptureFixture[str]) -> None:
    """Requisito "Lançador só abre o quiosque no próprio servidor": porta ocupada não sobe servidor."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=None, portas_livres=False)
    _preparar(script, cenario)

    assert script.main() == 1
    assert cenario.processos == []
    assert "já está em uso" in capsys.readouterr().err


def test_outro_programa_que_imita_props_nao_abre_o_navegador() -> None:
    """Requisito a1bd5767: o PID dono da porta é do ocupante, não do llama que o lançador subiu."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_OCUPANTE, 8081: PID_DO_BASE}))
    _preparar(script, cenario)

    assert script.main() == 1
    assert cenario.navegadores == []


def test_navegador_so_abre_com_o_dono_confirmado_e_e_encerrado_ao_sair() -> None:
    """Requisito "Lançador só abre o quiosque no próprio servidor": navegador fecha em qualquer saída."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.aos_dormir = _destilado_morre_depois_de(sondas=8)
    _preparar(script, cenario)

    assert script.main() == 1
    assert len(cenario.navegadores) == 1
    assert cenario.navegadores[0].terminado is True


def test_servidor_base_que_cai_nao_derruba_o_jogo(capsys: pytest.CaptureFixture[str]) -> None:
    """Requisito "Servidor opcional não derruba o jogo": a 8081 cai e a 8080 segue até o fim."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))

    def base_cai_e_destilado_morre(mundo: CenarioDoLancador) -> None:
        if mundo.dormidas == 3:
            mundo.processo_da_porta(8081).vivo = False
        if mundo.dormidas == 10:
            mundo.processo_da_porta(8080).vivo = False

    cenario.aos_dormir = base_cai_e_destilado_morre
    _preparar(script, cenario)

    assert script.main() == 1
    # o lançador não encerrou o 8080: ele só saiu quando o próprio destilado morreu (sonho 10 sondas depois)
    assert cenario.processo_da_porta(8080).terminado is False
    assert cenario.dormidas >= 10
    assert "8081" in capsys.readouterr().out


def test_navegador_que_nao_abre_vira_erro_e_encerra_os_servidores(capsys: pytest.CaptureFixture[str]) -> None:
    """Requisito "Lançador só abre o quiosque no próprio servidor": navegador que falha sai com erro."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.navegador_falha = True
    _preparar(script, cenario)

    assert script.main() == 1
    assert "navegador" in capsys.readouterr().err
    assert all(processo.terminado for processo in cenario.processos)


def test_navegador_entra_no_job_do_lancador_para_morrer_com_ele() -> None:
    """Requisito "Navegador do quiosque encerrado com o lançador" (14º ciclo, 8daad04f): mesmo grupo."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.aos_dormir = _destilado_morre_depois_de(sondas=8)
    _preparar(script, cenario)

    assert script.main() == 1
    assert len(cenario.jobs_do_navegador) == 1
    assert cenario.jobs_do_navegador[0] is cenario.job


def test_navegador_que_encerra_logo_depois_de_aberto_e_erro_e_encerra_os_servidores(
    capsys: pytest.CaptureFixture[str],
) -> None:
    """Requisito "Navegador do quiosque encerrado com o lançador": navegador que sai logo é erro."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.navegador_sai_logo = True
    _preparar(script, cenario)

    assert script.main() == 1
    assert "navegador" in capsys.readouterr().err
    assert all(processo.terminado for processo in cenario.processos)


def test_lancador_sem_politicas_do_quiosque_nao_sobe_nada_e_diz_qual_script_rodar(
    capsys: pytest.CaptureFixture[str],
) -> None:
    """Requisito "Políticas do navegador do quiosque" (14º ciclo, 0cebfcf8): sem elas, não abre."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.registro = RegistroEmMemoria()
    _preparar(script, cenario)

    assert script.main() == 1
    assert cenario.processos == []
    assert cenario.navegadores == []
    assert "politicas_do_quiosque.py" in capsys.readouterr().err


def test_lancador_confere_so_as_politicas_do_navegador_que_vai_abrir(
    capsys: pytest.CaptureFixture[str],
) -> None:
    """Requisito "Políticas do navegador do quiosque": o Edge com políticas não libera o Chrome."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.registro = RegistroEmMemoria()
    aplicar_politicas(cenario.registro)
    cenario.registro.apagar(r"Software\Policies\Google\Chrome", "PrintingEnabled")
    _preparar(script, cenario)

    assert script.main() == 1
    assert cenario.processos == []
    assert "politicas_do_quiosque.py" in capsys.readouterr().err


def test_lancador_com_politicas_do_navegador_localizado_segue_e_abre_o_quiosque() -> None:
    """Requisito "Políticas do navegador do quiosque": com as políticas gravadas, o quiosque abre."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    cenario.navegador_localizado = ("Edge", "msedge.exe")
    cenario.registro = RegistroEmMemoria()
    aplicar_politicas(cenario.registro)
    cenario.aos_dormir = _destilado_morre_depois_de(sondas=8)
    _preparar(script, cenario)

    assert script.main() == 1
    assert len(cenario.navegadores) == 1


def test_servidor_que_nao_abre_encerra_os_ja_abertos_e_sai_com_erro(
    capsys: pytest.CaptureFixture[str],
) -> None:
    """Requisito "Servidor que não sobe encerra a demo como erro": sem exceção crua e sem servidor órfão."""
    script = _carregar_script("iniciar_demo")
    cenario = CenarioDoLancador(tabela=_tabela_com_donos({8080: PID_DO_DESTILADO, 8081: PID_DO_BASE}))
    _preparar(script, cenario)
    abrir_de_verdade = script.iniciar_no_job

    def abrir_falhando_na_8081(job: object, linha: list[str], registro: object) -> object:
        if "8081" in linha:
            raise OSError("acesso negado")
        return abrir_de_verdade(job, linha, registro)

    script.iniciar_no_job = abrir_falhando_na_8081

    assert script.main() == 1
    assert "8081" in capsys.readouterr().err
    assert cenario.navegadores == []
    assert all(processo.terminado for processo in cenario.processos)
