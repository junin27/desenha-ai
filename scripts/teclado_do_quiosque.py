"""Trava do teclado do quiosque (spec inicializacao-da-demo, D32): um gancho WH_KEYBOARD_LL do Windows.

A decisão (quais teclas morrem) fica em desenha_ml.demo.teclas_do_quiosque. Aqui só a API do Windows via
ctypes. O gancho de baixo nível roda na thread que bombeia mensagens, por isso a trava tem a sua própria
thread daemon com um laço GetMessageW, e o ligar espera a instalação antes de responder.

Teclas que morrem no gancho não chegam ao estado do Windows: Alt e Win nunca ficam marcadas como
seguradas pelo sistema. A trava lembra sozinha quais dessas estão presas, senão Alt+F4 passaria.
"""

import ctypes
import threading
from collections.abc import Callable
from ctypes import wintypes
from dataclasses import dataclass
from typing import Final, Protocol, Self

from desenha_ml.demo.teclas_do_quiosque import (
    TECLAS_DA_WIN,
    TECLAS_DO_ALT,
    TECLAS_DO_CONTROL,
    TECLAS_DO_SHIFT,
    Modificadores,
    engolir_tecla,
)
from desenha_ml.resultado import Erro, Ok, Resultado

WH_KEYBOARD_LL = 13
WM_KEYDOWN = 0x0100
WM_SYSKEYDOWN = 0x0104
WM_QUIT = 0x0012
LLKHF_ALTDOWN = 0x20  # o Windows marca Alt segurada no evento, se ela chegou até ele
TECLA_SEGURADA = 0x8000  # bit alto de GetAsyncKeyState
ENGOLIR_A_TECLA = 1  # devolver 1 do gancho impede a tecla de seguir
TECLAS_PARA_BAIXO = (WM_KEYDOWN, WM_SYSKEYDOWN)
TECLAS_QUE_O_SISTEMA_NAO_VE = TECLAS_DO_ALT + TECLAS_DA_WIN
SEGUNDOS_PARA_INSTALAR = 5.0
SEGUNDOS_PARA_DESLIGAR = 5.0
# Alt ou Win segurada se repete sozinha bem antes disso; sem repetir, a subida se perdeu (Ctrl+Alt+Del, D32)
MILISSEGUNDOS_DA_TECLA_PRESA = 1500
VOLTA_DO_RELOGIO_DO_WINDOWS = 2**32  # o momento do evento é um DWORD em milissegundos
CODIGO_DE_ERRO_DA_TRAVA: Final = "teclado_sem_trava"

CallbackDeTecla = Callable[[int, int, int], int]


@dataclass(frozen=True)
class EventoDeTecla:
    vk: int
    alt_no_sistema: bool
    momento_ms: int = 0


class APIDoTeclado(Protocol):
    def instalar_gancho(self, procedimento: CallbackDeTecla) -> int: ...

    def proxima_tecla(
        self, gancho: int, codigo: int, wparam: int, lparam: int
    ) -> int: ...

    def remover_gancho(self, gancho: int) -> bool: ...

    def ler_evento(self, lparam: int) -> EventoDeTecla: ...

    def tecla_pressionada(self, vk: int) -> bool: ...

    def id_da_thread_atual(self) -> int: ...

    def laco_de_mensagens(self) -> None: ...

    def encerrar_laco(self, id_da_thread: int) -> bool: ...

    def ultimo_erro(self) -> int: ...

    def mensagem_do_erro(self, codigo: int) -> str: ...


class TravaDeTeclado:
    def __init__(self, api: APIDoTeclado | None = None) -> None:
        self._api: APIDoTeclado = api if api is not None else APIDoWindows()
        self._thread: threading.Thread | None = None
        self._gancho = 0
        self._id_da_thread = 0
        self._codigo_de_falha = 0
        self._instalada = threading.Event()
        self._teclas_presas: dict[int, int] = {}

    def ligar(self) -> Resultado[None]:
        self._thread = threading.Thread(target=self._executar, daemon=True)
        self._thread.start()
        if not self._instalada.wait(SEGUNDOS_PARA_INSTALAR) or self._gancho == 0:
            return Erro(CODIGO_DE_ERRO_DA_TRAVA, self._detalhe_da_falha())
        return Ok(None)

    def desligar(self) -> Resultado[None]:
        if self._thread is None or self._gancho == 0:
            return Ok(None)
        removido = self._api.remover_gancho(self._gancho)
        self._gancho = 0
        self._api.encerrar_laco(self._id_da_thread)
        self._thread.join(SEGUNDOS_PARA_DESLIGAR)
        self._thread = None
        if not removido:
            return Erro(
                CODIGO_DE_ERRO_DA_TRAVA,
                "não consegui tirar a trava do teclado; o Windows a solta ao fechar",
            )
        return Ok(None)

    def __enter__(self) -> Self:
        resultado = self.ligar()
        if isinstance(resultado, Erro):
            raise OSError(resultado.detalhe)
        return self

    def __exit__(self, tipo: object, valor: object, rastro: object) -> None:
        resultado = self.desligar()
        # sem exceção em curso, a falha de desligar não pode sumir; com exceção, ela já é a causa que importa
        if isinstance(resultado, Erro) and tipo is None:
            raise OSError(resultado.detalhe)

    def _executar(self) -> None:
        self._id_da_thread = self._api.id_da_thread_atual()
        self._gancho = self._api.instalar_gancho(self._ao_receber_tecla)
        if self._gancho == 0:
            self._codigo_de_falha = self._api.ultimo_erro()
        self._instalada.set()
        if self._gancho != 0:
            self._api.laco_de_mensagens()

    def _detalhe_da_falha(self) -> str:
        if not self._instalada.is_set():
            return (
                "a trava do teclado não respondeu a tempo; o quiosque não abre sem ela"
            )
        mensagem = self._api.mensagem_do_erro(self._codigo_de_falha)
        return f"não consegui instalar a trava do teclado: {mensagem} (erro {self._codigo_de_falha})"

    def _ao_receber_tecla(self, codigo: int, wparam: int, lparam: int) -> int:
        if codigo < 0:
            return self._proxima_tecla(codigo, wparam, lparam)
        evento = self._api.ler_evento(lparam)
        self._lembrar_alt_e_win(evento, wparam)
        if engolir_tecla(evento.vk, self._modificadores(evento)):
            return ENGOLIR_A_TECLA
        return self._proxima_tecla(codigo, wparam, lparam)

    def _proxima_tecla(self, codigo: int, wparam: int, lparam: int) -> int:
        return self._api.proxima_tecla(self._gancho, codigo, wparam, lparam)

    def _lembrar_alt_e_win(self, evento: EventoDeTecla, wparam: int) -> None:
        if evento.vk not in TECLAS_QUE_O_SISTEMA_NAO_VE:
            return
        if wparam in TECLAS_PARA_BAIXO:
            self._teclas_presas[evento.vk] = evento.momento_ms
        else:
            self._teclas_presas.pop(evento.vk, None)

    def _modificadores(self, evento: EventoDeTecla) -> Modificadores:
        return Modificadores(
            ctrl=self._segurada(TECLAS_DO_CONTROL, evento.momento_ms),
            alt=evento.alt_no_sistema
            or self._segurada(TECLAS_DO_ALT, evento.momento_ms),
            shift=self._segurada(TECLAS_DO_SHIFT, evento.momento_ms),
            win=self._segurada(TECLAS_DA_WIN, evento.momento_ms),
        )

    def _segurada(self, grupo: tuple[int, ...], agora_ms: int) -> bool:
        return any(
            self._presa_ha_pouco(vk, agora_ms) or self._api.tecla_pressionada(vk)
            for vk in grupo
        )

    def _presa_ha_pouco(self, vk: int, agora_ms: int) -> bool:
        """A descida lembrada só vale enquanto a tecla segurada ainda se repetiria (D32)."""
        descida = self._teclas_presas.get(vk)
        if descida is None:
            return False
        decorrido = (agora_ms - descida) % VOLTA_DO_RELOGIO_DO_WINDOWS
        return decorrido <= MILISSEGUNDOS_DA_TECLA_PRESA


class _KbdllHookStruct(ctypes.Structure):
    _fields_ = (
        ("vkCode", wintypes.DWORD),
        ("scanCode", wintypes.DWORD),
        ("flags", wintypes.DWORD),
        ("time", wintypes.DWORD),
        ("dwExtraInfo", ctypes.c_size_t),
    )


class APIDoWindows:
    """Chamadas reais do Windows via ctypes. Não é testada aqui: os testes usam APIFalsaDoTeclado."""

    def __init__(self) -> None:
        self._user32 = ctypes.WinDLL("user32", use_last_error=True)  # type: ignore[attr-defined,unused-ignore]
        self._kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)  # type: ignore[attr-defined,unused-ignore]
        # o ctypes não guarda o callback sozinho: sem esta lista o coletor de lixo o apagaria e o Windows travaria
        self._procedimentos: list[object] = []
        self._declarar_assinaturas()

    def _declarar_assinaturas(self) -> None:
        """Sem restype o ctypes devolve int de 32 bits e trunca handles de 64 bits (o gancho é ponteiro)."""
        usuario = self._user32
        usuario.SetWindowsHookExW.restype = ctypes.c_void_p
        usuario.SetWindowsHookExW.argtypes = (
            ctypes.c_int,
            ctypes.c_void_p,
            ctypes.c_void_p,
            wintypes.DWORD,
        )
        usuario.CallNextHookEx.restype = ctypes.c_ssize_t
        usuario.CallNextHookEx.argtypes = (
            ctypes.c_void_p,
            ctypes.c_int,
            wintypes.WPARAM,
            wintypes.LPARAM,
        )
        usuario.UnhookWindowsHookEx.argtypes = (ctypes.c_void_p,)
        usuario.GetAsyncKeyState.restype = ctypes.c_short
        usuario.GetAsyncKeyState.argtypes = (ctypes.c_int,)
        usuario.GetMessageW.restype = ctypes.c_int
        usuario.GetMessageW.argtypes = (
            ctypes.POINTER(wintypes.MSG),
            ctypes.c_void_p,
            wintypes.UINT,
            wintypes.UINT,
        )
        usuario.PostThreadMessageW.argtypes = (
            wintypes.DWORD,
            wintypes.UINT,
            wintypes.WPARAM,
            wintypes.LPARAM,
        )
        self._kernel32.GetModuleHandleW.restype = ctypes.c_void_p
        self._kernel32.GetModuleHandleW.argtypes = (wintypes.LPCWSTR,)

    def instalar_gancho(self, procedimento: CallbackDeTecla) -> int:
        tipo_do_procedimento = ctypes.WINFUNCTYPE(
            ctypes.c_ssize_t, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM
        )
        funcao = tipo_do_procedimento(procedimento)
        self._procedimentos.append(funcao)
        modulo = self._kernel32.GetModuleHandleW(None)
        gancho = self._user32.SetWindowsHookExW(WH_KEYBOARD_LL, funcao, modulo, 0)
        return int(gancho or 0)

    def proxima_tecla(self, gancho: int, codigo: int, wparam: int, lparam: int) -> int:
        return int(self._user32.CallNextHookEx(gancho, codigo, wparam, lparam))

    def remover_gancho(self, gancho: int) -> bool:
        return bool(self._user32.UnhookWindowsHookEx(gancho))

    def ler_evento(self, lparam: int) -> EventoDeTecla:
        estrutura = ctypes.cast(lparam, ctypes.POINTER(_KbdllHookStruct)).contents
        return EventoDeTecla(
            vk=int(estrutura.vkCode),
            alt_no_sistema=bool(estrutura.flags & LLKHF_ALTDOWN),
            momento_ms=int(estrutura.time),
        )

    def tecla_pressionada(self, vk: int) -> bool:
        return bool(self._user32.GetAsyncKeyState(vk) & TECLA_SEGURADA)

    def id_da_thread_atual(self) -> int:
        return int(self._kernel32.GetCurrentThreadId())

    def laco_de_mensagens(self) -> None:
        mensagem = wintypes.MSG()
        while self._user32.GetMessageW(ctypes.byref(mensagem), None, 0, 0) > 0:
            pass

    def encerrar_laco(self, id_da_thread: int) -> bool:
        return bool(self._user32.PostThreadMessageW(id_da_thread, WM_QUIT, 0, 0))

    def ultimo_erro(self) -> int:
        return ctypes.get_last_error()

    def mensagem_do_erro(self, codigo: int) -> str:
        return ctypes.FormatError(codigo).strip()
