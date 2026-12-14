"""Teclas que o quiosque engole enquanto a demo está no ar (spec inicializacao-da-demo, D32).

Função pura: recebe o código virtual da tecla e os modificadores e diz se ela morre no gancho (True) ou
segue para o Windows e para o jogo (False). A casca que lê o teclado é scripts/teclado_do_quiosque.py.

Exemplo:
    >>> engolir_tecla(VK_F4, Modificadores(alt=True))
    True
    >>> engolir_tecla(VK_F2, Modificadores())
    False
"""

from dataclasses import dataclass

VK_SHIFT = 0x10
VK_CONTROL = 0x11
VK_MENU = 0x12  # a tecla Alt
VK_LSHIFT = 0xA0
VK_RSHIFT = 0xA1
VK_LCONTROL = 0xA2
VK_RCONTROL = 0xA3
VK_LMENU = 0xA4
VK_RMENU = 0xA5
VK_LWIN = 0x5B
VK_RWIN = 0x5C
VK_F1 = 0x70
VK_F2 = 0x71  # painel técnico do jogo: é a única tecla de função que passa
VK_F4 = 0x73
VK_F5 = 0x74
VK_F12 = 0x7B
VK_Z = ord("Z")  # Ctrl+Shift+Z zera o placar

TECLAS_DA_WIN = (VK_LWIN, VK_RWIN)
TECLAS_DO_ALT = (VK_MENU, VK_LMENU, VK_RMENU)
TECLAS_DO_CONTROL = (VK_CONTROL, VK_LCONTROL, VK_RCONTROL)
TECLAS_DO_SHIFT = (VK_SHIFT, VK_LSHIFT, VK_RSHIFT)


@dataclass(frozen=True)
class Modificadores:
    ctrl: bool = False
    alt: bool = False
    shift: bool = False
    win: bool = False


def engolir_tecla(tecla_virtual: int, modificadores: Modificadores) -> bool:
    """True: a tecla morre no gancho. False: ela passa para o Windows e para o jogo."""
    # Win e Alt morrem também soltas, nas duas direções. Se a descida passasse, o Windows
    # abriria o menu do navegador (Alt solta) ou o Menu Iniciar (Win solta), e a subida que
    # morresse deixaria a tecla presa no sistema. Morrendo sempre, nada fica pela metade.
    if tecla_virtual in TECLAS_DA_WIN or tecla_virtual in TECLAS_DO_ALT:
        return True
    # Ctrl e Shift soltas passam: não abrem nada no navegador, e o estado delas precisa chegar ao
    # Windows para que a leitura de Ctrl e Shift nas outras teclas continue certa.
    if tecla_virtual in TECLAS_DO_CONTROL or tecla_virtual in TECLAS_DO_SHIFT:
        return False
    if modificadores.win or modificadores.alt:
        return True
    if modificadores.ctrl:
        return not _e_zerar_o_placar(tecla_virtual, modificadores)
    return _e_tecla_de_funcao_bloqueada(tecla_virtual)


def _e_zerar_o_placar(tecla_virtual: int, modificadores: Modificadores) -> bool:
    return tecla_virtual == VK_Z and modificadores.shift


def _e_tecla_de_funcao_bloqueada(tecla_virtual: int) -> bool:
    return VK_F1 <= tecla_virtual <= VK_F12 and tecla_virtual != VK_F2
