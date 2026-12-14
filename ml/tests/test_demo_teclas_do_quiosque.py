"""Requisito "Teclas de saída presas no quiosque" (spec inicializacao-da-demo, D32): a regra pura de quais teclas morrem.

Os códigos virtuais das teclas do jogo e das de saída vêm do módulo, para o teste falar a mesma língua da regra.
"""

import pytest

from desenha_ml.demo.teclas_do_quiosque import (
    VK_CONTROL,
    VK_F1,
    VK_F2,
    VK_F12,
    VK_F4,
    VK_F5,
    VK_LWIN,
    VK_RWIN,
    VK_SHIFT,
    VK_Z,
    Modificadores,
    engolir_tecla,
)

VK_TAB = 0x09
VK_RETURN = 0x0D
VK_ESCAPE = 0x1B
VK_SPACE = 0x20
VK_LEFT = 0x25
VK_UP = 0x26
VK_RIGHT = 0x27
VK_DOWN = 0x28
VK_W = ord("W")
VK_N = ord("N")
VK_D = ord("D")
VK_A = ord("A")
VK_1 = ord("1")

ALT = Modificadores(alt=True)
CTRL = Modificadores(ctrl=True)
CTRL_SHIFT = Modificadores(ctrl=True, shift=True)
WIN = Modificadores(win=True)
SEM_MODIFICADOR = Modificadores()


@pytest.mark.parametrize(
    ("tecla", "modificadores"),
    [
        pytest.param(VK_F4, ALT, id="Alt+F4"),
        pytest.param(VK_TAB, ALT, id="Alt+Tab"),
        pytest.param(VK_ESCAPE, ALT, id="Alt+Esc"),
        pytest.param(VK_SPACE, ALT, id="Alt+Espaco"),
        pytest.param(VK_W, CTRL, id="Ctrl+W"),
        pytest.param(VK_F4, CTRL, id="Ctrl+F4"),
        pytest.param(VK_ESCAPE, CTRL, id="Ctrl+Esc"),
        pytest.param(VK_N, CTRL, id="Ctrl+N"),
        pytest.param(VK_Z, CTRL, id="Ctrl+Z (sem Shift zera nada)"),
        pytest.param(VK_LWIN, SEM_MODIFICADOR, id="tecla Win"),
        pytest.param(VK_RWIN, SEM_MODIFICADOR, id="tecla Win direita"),
        pytest.param(VK_D, WIN, id="Win+D"),
        pytest.param(VK_F1, SEM_MODIFICADOR, id="F1"),
        pytest.param(VK_F5, SEM_MODIFICADOR, id="F5"),
        pytest.param(VK_F12, SEM_MODIFICADOR, id="F12"),
        pytest.param(VK_F2, ALT, id="Alt+F2"),
    ],
)
def test_alt_f4_no_quiosque_engole_e_nao_chega_ao_navegador(tecla: int, modificadores: Modificadores) -> None:
    """Cenário "Alt+F4 no quiosque" (D32): a tecla de saída morre no gancho."""
    assert engolir_tecla(tecla, modificadores) is True


@pytest.mark.parametrize(
    ("tecla", "modificadores"),
    [
        pytest.param(VK_LEFT, SEM_MODIFICADOR, id="seta esquerda"),
        pytest.param(VK_UP, SEM_MODIFICADOR, id="seta cima"),
        pytest.param(VK_RIGHT, SEM_MODIFICADOR, id="seta direita"),
        pytest.param(VK_DOWN, SEM_MODIFICADOR, id="seta baixo"),
        pytest.param(VK_RETURN, SEM_MODIFICADOR, id="Enter"),
        pytest.param(VK_ESCAPE, SEM_MODIFICADOR, id="Esc"),
        pytest.param(VK_SPACE, SEM_MODIFICADOR, id="espaco"),
        pytest.param(VK_A, SEM_MODIFICADOR, id="letra sem modificador"),
        pytest.param(VK_1, SEM_MODIFICADOR, id="numero sem modificador"),
        pytest.param(VK_F2, SEM_MODIFICADOR, id="F2 (painel tecnico)"),
        pytest.param(VK_Z, CTRL_SHIFT, id="Ctrl+Shift+Z (zerar placar)"),
        pytest.param(VK_CONTROL, CTRL, id="Ctrl solta passa"),
        pytest.param(VK_SHIFT, Modificadores(shift=True), id="Shift solta passa"),
    ],
)
def test_teclas_do_jogo_passam_setas_enter_esc_f2_e_ctrl_shift_z(tecla: int, modificadores: Modificadores) -> None:
    """Cenário "Teclas do jogo passam" (D32): o que o jogo usa chega ao jogo como antes."""
    assert engolir_tecla(tecla, modificadores) is False
