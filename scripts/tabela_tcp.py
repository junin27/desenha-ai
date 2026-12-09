"""Casca do Windows para a tabela TCP com o PID dono de cada porta (spec inicializacao-da-demo, D20 do 13º ciclo).

A decisão (quem é o dono, se confere) fica em desenha_ml.demo.dono_da_porta. Aqui só a chamada à API
GetExtendedTcpTable (iphlpapi) via ctypes. Sem a API, devolve None e o lançador recusa o servidor (falha fechada).
"""

import ctypes
import sys
from collections.abc import Callable

AF_INET = 2
TCP_TABLE_OWNER_PID_LISTENER = 3  # só os listeners, que são os que ocupam a porta
# a primeira chamada com 0 bytes descobre o tamanho que a API precisa
TAMANHO_INICIAL = 0
ERRO_BUFFER_INSUFICIENTE = 122  # ERROR_INSUFFICIENT_BUFFER
SUCESSO = 0
PLATAFORMA_WINDOWS = "win32"


def ler_tabela_com(obter: Callable[[int], tuple[int, int, bytes]]) -> bytes | None:
    """`obter(tamanho)` devolve (código, tamanho necessário, dados); sem sucesso, None (sem dono confirmado)."""
    codigo, tamanho, dados = obter(TAMANHO_INICIAL)
    if codigo == ERRO_BUFFER_INSUFICIENTE:
        codigo, _, dados = obter(tamanho)
    return dados if codigo == SUCESSO else None


def _obter_do_windows(iphlpapi: ctypes.WinDLL, tamanho: int) -> tuple[int, int, bytes]:  # type: ignore[name-defined,unused-ignore]
    buffer = ctypes.create_string_buffer(tamanho)
    tamanho_ref = ctypes.c_ulong(tamanho)
    codigo = iphlpapi.GetExtendedTcpTable(
        buffer,
        ctypes.byref(tamanho_ref),
        False,
        AF_INET,
        TCP_TABLE_OWNER_PID_LISTENER,
        0,
    )
    dados = buffer.raw[: tamanho_ref.value] if codigo == SUCESSO else b""
    return codigo, tamanho_ref.value, dados


def tabela_tcp_do_windows(plataforma: str = sys.platform) -> bytes | None:
    if plataforma != PLATAFORMA_WINDOWS:
        return None
    try:
        iphlpapi = ctypes.WinDLL("iphlpapi")  # type: ignore[attr-defined,unused-ignore]
    except OSError:
        return None
    return ler_tabela_com(lambda tamanho: _obter_do_windows(iphlpapi, tamanho))
