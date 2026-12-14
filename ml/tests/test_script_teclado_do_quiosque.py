"""Requisito "Teclas de saída presas no quiosque" (spec inicializacao-da-demo, D32): a casca da trava.

Tudo com API falsa injetada: nenhum gancho real é instalado, nenhuma tecla é apertada de verdade.
"""

import threading
from collections.abc import Callable
from typing import Any

import pytest
from test_script_lancador_fakes import _carregar_script

from desenha_ml.demo.teclas_do_quiosque import VK_CONTROL, VK_F4, VK_SHIFT, VK_Z
from desenha_ml.resultado import Erro, Ok

VK_MENU = 0x12
VK_LWIN = 0x5B
VK_LEFT = 0x25
VK_L = ord("L")
GANCHO_FALSO = 77
RESULTADO_DO_PROXIMO_GANCHO = 42
CODIGO_DE_FALHA_DO_WINDOWS = 5
MENSAGEM_DE_ACESSO_NEGADO = "Acesso negado."
ENTRADA_SEM_CODIGO_DE_ACAO = 0  # nCode 0: o Windows entregou uma tecla de verdade


class APIFalsaDoTeclado:
    """Stand-in da API do Windows: guarda as chamadas e devolve o que o teste configurar."""

    def __init__(self, codigo_de_falha: int = 0) -> None:
        self.codigo_de_falha = codigo_de_falha
        self.ganchos: list[int] = []
        self.removidos: list[int] = []
        self.procedimento: Any = None
        self.eventos: dict[int, Any] = {}
        self.proximas: list[tuple[int, int, int]] = []
        self.pressionadas: set[int] = set()
        self.laco_encerrado = False
        self.sair = threading.Event()

    def instalar_gancho(self, procedimento: Callable[[int, int, int], int]) -> int:
        if self.codigo_de_falha:
            return 0
        self.procedimento = procedimento
        self.ganchos.append(GANCHO_FALSO)
        return GANCHO_FALSO

    def proxima_tecla(self, gancho: int, codigo: int, wparam: int, lparam: int) -> int:
        self.proximas.append((codigo, wparam, lparam))
        return RESULTADO_DO_PROXIMO_GANCHO

    def remover_gancho(self, gancho: int) -> bool:
        self.removidos.append(gancho)
        return True

    def ler_evento(self, lparam: int) -> Any:
        return self.eventos[lparam]

    def tecla_pressionada(self, vk: int) -> bool:
        return vk in self.pressionadas

    def id_da_thread_atual(self) -> int:
        return 4321

    def laco_de_mensagens(self) -> None:
        self.sair.wait()

    def encerrar_laco(self, id_da_thread: int) -> bool:
        self.laco_encerrado = True
        self.sair.set()
        return True

    def ultimo_erro(self) -> int:
        return self.codigo_de_falha

    def mensagem_do_erro(self, codigo: int) -> str:
        return MENSAGEM_DE_ACESSO_NEGADO


@pytest.fixture
def script() -> Any:
    return _carregar_script("teclado_do_quiosque")


@pytest.fixture
def api() -> APIFalsaDoTeclado:
    return APIFalsaDoTeclado()


@pytest.fixture
def trava_ligada(script: Any, api: APIFalsaDoTeclado) -> Any:
    trava = script.TravaDeTeclado(api)
    assert isinstance(trava.ligar(), Ok)
    yield trava
    trava.desligar()


def test_ligar_instala_o_gancho_de_baixo_nivel_do_quiosque(script: Any, api: APIFalsaDoTeclado) -> None:
    """Requisito D32: ligar instala o WH_KEYBOARD_LL, e o gancho é o que a trava vai remover depois."""
    trava = script.TravaDeTeclado(api)

    assert isinstance(trava.ligar(), Ok)
    assert api.ganchos == [GANCHO_FALSO]
    trava.desligar()


def test_alt_f4_no_quiosque_e_engolido_mesmo_sem_o_flag_do_windows(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """Cenário "Alt+F4 no quiosque": a Alt que morreu não marca o flag; a trava lembra que ela está presa."""
    api.eventos[1] = script.EventoDeTecla(vk=VK_MENU, alt_no_sistema=False)
    api.eventos[2] = script.EventoDeTecla(vk=VK_F4, alt_no_sistema=False)

    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, 1) == 1
    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, 2) == 1
    assert api.proximas == []


def test_flag_alt_do_windows_tambem_engole_o_f4(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """Cenário "Alt+F4 no quiosque": com o LLKHF_ALTDOWN marcado pelo Windows, a tecla também morre."""
    api.eventos[1] = script.EventoDeTecla(vk=VK_F4, alt_no_sistema=True)

    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, 1) == 1


def test_win_no_quiosque_engole_a_letra_que_vem_com_ela(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """Cenário "Alt+F4 no quiosque" (tecla Win): a Win que morreu também marca a letra seguinte."""
    api.eventos[1] = script.EventoDeTecla(vk=VK_LWIN, alt_no_sistema=False)
    api.eventos[2] = script.EventoDeTecla(vk=VK_L, alt_no_sistema=False)

    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_KEYDOWN, 1) == 1
    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_KEYDOWN, 2) == 1


def test_callback_passa_a_seta_do_jogo_pelo_proximo_gancho(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """Cenário "Teclas do jogo passam": a seta não é engolida e segue pelo CallNextHookEx."""
    api.eventos[3] = script.EventoDeTecla(vk=VK_LEFT, alt_no_sistema=False)

    resultado = api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_KEYDOWN, 3)

    assert resultado == RESULTADO_DO_PROXIMO_GANCHO
    assert api.proximas == [(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_KEYDOWN, 3)]


def test_ctrl_shift_z_chega_ao_jogo_para_zerar_o_placar(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """Cenário "Teclas do jogo passam": Ctrl+Shift+Z é a única combinação com Ctrl que passa."""
    api.pressionadas |= {VK_CONTROL, VK_SHIFT}
    api.eventos[4] = script.EventoDeTecla(vk=VK_Z, alt_no_sistema=False)

    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_KEYDOWN, 4) == RESULTADO_DO_PROXIMO_GANCHO


def test_desligar_remove_o_gancho_e_encerra_o_laco(script: Any, api: APIFalsaDoTeclado) -> None:
    """Requisito D32: desligar faz UnhookWindowsHookEx e posta WM_QUIT na thread do laço."""
    trava = script.TravaDeTeclado(api)
    assert isinstance(trava.ligar(), Ok)

    assert isinstance(trava.desligar(), Ok)
    assert api.removidos == [GANCHO_FALSO]
    assert api.laco_encerrado is True


def test_context_manager_desliga_o_gancho_mesmo_com_excecao(script: Any, api: APIFalsaDoTeclado) -> None:
    """Requisito D32: a trava sai em toda saída, inclusive a que levanta exceção."""
    with pytest.raises(RuntimeError, match="laço caiu"), script.TravaDeTeclado(api):
        raise RuntimeError("laço caiu")

    assert api.removidos == [GANCHO_FALSO]
    assert api.laco_encerrado is True


def test_falha_ao_instalar_o_gancho_vira_erro_com_a_mensagem_do_windows(script: Any) -> None:
    """Requisito D32: sem a trava o quiosque não abre; o erro traz a mensagem que o Windows deu."""
    api = APIFalsaDoTeclado(codigo_de_falha=CODIGO_DE_FALHA_DO_WINDOWS)
    trava = script.TravaDeTeclado(api)

    resultado = trava.ligar()

    assert isinstance(resultado, Erro)
    assert resultado.codigo == "teclado_sem_trava"
    assert MENSAGEM_DE_ACESSO_NEGADO in resultado.detalhe
    assert str(CODIGO_DE_FALHA_DO_WINDOWS) in resultado.detalhe
    assert api.ganchos == []


def test_context_manager_com_falha_ao_instalar_levanta_oserror(script: Any) -> None:
    """Requisito D32: quem entra no `with` sem a trava recebe OSError com a mensagem do Windows."""
    api = APIFalsaDoTeclado(codigo_de_falha=CODIGO_DE_FALHA_DO_WINDOWS)

    with pytest.raises(OSError, match="Acesso negado"), script.TravaDeTeclado(api):
        pytest.fail("o bloco não pode rodar sem a trava")


def test_cenario_alt_perdida_nao_prende_o_jogo(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """A subida da Alt sumiu (Ctrl+Alt+Del): passado o tempo de repetição, a seta volta a chegar ao jogo."""
    api.eventos[1] = script.EventoDeTecla(vk=VK_MENU, alt_no_sistema=False, momento_ms=10_000)
    api.eventos[2] = script.EventoDeTecla(vk=VK_LEFT, alt_no_sistema=False, momento_ms=12_000)

    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, 1) == 1
    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_KEYDOWN, 2) != 1


def test_alt_segurada_que_se_repete_continua_engolindo_o_f4(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """Cenário "Alt+F4 no quiosque": a Alt segurada se repete, e o F4 dentro da janela continua morrendo."""
    api.eventos[1] = script.EventoDeTecla(vk=VK_MENU, alt_no_sistema=False, momento_ms=10_000)
    api.eventos[2] = script.EventoDeTecla(vk=VK_MENU, alt_no_sistema=False, momento_ms=11_400)
    api.eventos[3] = script.EventoDeTecla(vk=VK_F4, alt_no_sistema=False, momento_ms=12_000)

    for evento in (1, 2, 3):
        assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, evento) == 1


def test_relogio_do_windows_que_da_a_volta_nao_solta_a_alt_segurada(
    trava_ligada: Any, api: APIFalsaDoTeclado, script: Any
) -> None:
    """O momento do evento é de 32 bits e volta a zero a cada 49 dias; a diferença conta a volta."""
    api.eventos[1] = script.EventoDeTecla(vk=VK_MENU, alt_no_sistema=False, momento_ms=2**32 - 100)
    api.eventos[2] = script.EventoDeTecla(vk=VK_F4, alt_no_sistema=False, momento_ms=200)

    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, 1) == 1
    assert api.procedimento(ENTRADA_SEM_CODIGO_DE_ACAO, script.WM_SYSKEYDOWN, 2) == 1
