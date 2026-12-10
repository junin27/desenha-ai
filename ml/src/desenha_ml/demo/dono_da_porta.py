"""Dono da porta TCP (spec inicializacao-da-demo, D20 do 13º ciclo, Mantis a1bd5767).

/props com o GGUF certo não prova quem respondeu: um processo local pode imitar a resposta. Por isso o
lançador confere também o PID que a tabela TCP do Windows dá como dono da porta em LISTEN, que tem de ser o
PID do llama-server que ele iniciou. A tabela chega como bytes da API GetExtendedTcpTable (casca em
scripts/tabela_tcp.py); ler e decidir ficam aqui, puros.

Exemplo:
    >>> dono_confere(4321, 4321)
    True
    >>> dono_confere(None, 4321)
    False
"""

import ipaddress
import os
import struct
from dataclasses import dataclass

ESTADO_ESCUTANDO = 2  # MIB_TCP_STATE_LISTEN
ENDERECO_TODOS = "0.0.0.0"  # listener em todos os endereços também ocupa a porta
TAMANHO_DO_CABECALHO = 4  # dwNumEntries
CAMPOS_DA_LINHA = 6  # dwState, dwLocalAddr, dwLocalPort, dwRemoteAddr, dwRemotePort, dwOwningPid
TAMANHO_DA_LINHA = CAMPOS_DA_LINHA * 4
BITS_POR_BYTE = 8
BYTE = 0xFF
PALAVRA_DE_16_BITS = 0xFFFF


@dataclass(frozen=True)
class LinhaDaTabelaTcp:
    endereco: str
    porta: int
    estado: int
    pid: int


def _porta_do_windows(campo: int) -> int:
    """A porta vem em ordem de rede (big-endian) nos 2 bytes baixos do DWORD: trocamos os bytes."""
    baixa = campo & PALAVRA_DE_16_BITS
    return ((baixa & BYTE) << BITS_POR_BYTE) | (baixa >> BITS_POR_BYTE)


def ler_tabela_tcp(dados: bytes) -> tuple[LinhaDaTabelaTcp, ...]:
    """Lê as linhas do MIB_TCPTABLE_OWNER_PID; linha incompleta no fim é ignorada, não quebra."""
    if len(dados) < TAMANHO_DO_CABECALHO:
        return ()
    (quantidade,) = struct.unpack_from("<I", dados, 0)
    linhas = []
    for indice in range(quantidade):
        deslocamento = TAMANHO_DO_CABECALHO + indice * TAMANHO_DA_LINHA
        if deslocamento + TAMANHO_DA_LINHA > len(dados):
            break
        estado, endereco, porta, _, _, pid = struct.unpack_from("<6I", dados, deslocamento)
        linhas.append(
            LinhaDaTabelaTcp(
                str(ipaddress.IPv4Address(endereco.to_bytes(4, "little"))),
                _porta_do_windows(porta),
                estado,
                pid,
            )
        )
    return tuple(linhas)


def pid_dono_da_porta(dados: bytes | None, endereco: str, porta: int) -> int | None:
    """O PID que escuta a porta em `endereco` ou em todos os endereços. Dois donos, ou nenhum, dão None."""
    if dados is None:
        return None
    donos = {
        linha.pid
        for linha in ler_tabela_tcp(dados)
        if linha.estado == ESTADO_ESCUTANDO
        and linha.porta == porta
        and linha.endereco in (endereco, ENDERECO_TODOS)
    }
    return donos.pop() if len(donos) == 1 else None


def dono_confere(pid_dono: int | None, pid_do_llama: int) -> bool:
    """Falha fechada: sem dono conhecido (API indisponível, porta sem listener, dois donos) não confere."""
    return pid_dono is not None and pid_dono == pid_do_llama


def porta_e_nossa(dados: bytes | None, endereco: str, porta: int, pid_do_llama: int) -> bool:
    return dono_confere(pid_dono_da_porta(dados, endereco, porta), pid_do_llama)


def dono_e_o_llama_da_demo(caminho_do_processo: str | None, caminho_do_llama_da_demo: str) -> bool:
    """Só o llama-server da pasta da demo conta: o caminho inteiro, sem diferença de maiúsculas (58459efb).

    Comparar só o nome aceitava um llama-server.exe de qualquer pasta. Sem o caminho do processo (API de
    processo indisponível) não confere.
    """
    if caminho_do_processo is None:
        return False
    return _normalizar_caminho(caminho_do_processo) == _normalizar_caminho(caminho_do_llama_da_demo)


def _normalizar_caminho(caminho: str) -> str:
    return os.path.normcase(os.path.abspath(caminho))
