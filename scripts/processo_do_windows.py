"""Casca do Windows para o executável de um processo (spec inicializacao-da-demo, 14º ciclo do Mantis, 58459efb).

A decisão (se é o llama-server) fica em desenha_ml.demo.dono_da_porta. Aqui só a chamada à API
OpenProcess + QueryFullProcessImageNameW via ctypes. Sem a API, devolve None e a conferência não confirma o dono
(falha fechada).
"""

import ctypes
import sys
from ctypes import wintypes

# PROCESS_QUERY_LIMITED_INFORMATION: basta para ler o caminho do executável
PERMISSAO_DE_CONSULTA = 0x1000
# caminhos do Windows cabem em 32 KB, mas o nome do executável cabe bem nisto
TAMANHO_DO_CAMINHO = 1024
PLATAFORMA_WINDOWS = "win32"


def caminho_do_executavel(pid: int, plataforma: str = sys.platform) -> str | None:
    if plataforma != PLATAFORMA_WINDOWS:
        return None
    try:
        kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)  # type: ignore[attr-defined,unused-ignore]
    except OSError:
        return None
    kernel32.OpenProcess.restype = wintypes.HANDLE
    kernel32.OpenProcess.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
    kernel32.QueryFullProcessImageNameW.argtypes = (
        wintypes.HANDLE,
        wintypes.DWORD,
        wintypes.LPWSTR,
        ctypes.POINTER(wintypes.DWORD),
    )
    kernel32.CloseHandle.argtypes = (wintypes.HANDLE,)
    processo = kernel32.OpenProcess(PERMISSAO_DE_CONSULTA, False, pid)
    if not processo:
        return None
    try:
        buffer = ctypes.create_unicode_buffer(TAMANHO_DO_CAMINHO)
        tamanho = wintypes.DWORD(TAMANHO_DO_CAMINHO)
        if not kernel32.QueryFullProcessImageNameW(
            processo, 0, buffer, ctypes.byref(tamanho)
        ):
            return None
        return buffer.value
    finally:
        kernel32.CloseHandle(processo)
