"""Requisito "Lançador só abre o quiosque no próprio servidor" (D20): ler a tabela TCP falha fechado."""

import importlib.util
from pathlib import Path
from types import ModuleType

ERRO_BUFFER_INSUFICIENTE = 122  # ERROR_INSUFFICIENT_BUFFER: a API diz o tamanho que precisa
ERRO_DE_ACESSO = 5  # ERROR_ACCESS_DENIED: sem permissão, nenhuma tabela
PASTA_DOS_SCRIPTS = Path(__file__).parents[2] / "scripts"


def _carregar_script(nome: str) -> ModuleType:
    especificacao = importlib.util.spec_from_file_location(nome, PASTA_DOS_SCRIPTS / f"{nome}.py")
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


def test_tabela_lida_depois_de_pedir_o_tamanho_certo() -> None:
    script = _carregar_script("tabela_tcp")
    tamanhos_pedidos: list[int] = []

    def obter(tamanho: int) -> tuple[int, int, bytes]:
        tamanhos_pedidos.append(tamanho)
        if tamanho == 0:
            return ERRO_BUFFER_INSUFICIENTE, 4, b""
        return 0, 4, b"\x01\x00\x00\x00"

    assert script.ler_tabela_com(obter) == b"\x01\x00\x00\x00"
    assert tamanhos_pedidos[0] == 0 and tamanhos_pedidos[1] > 0


def test_api_que_recusa_devolve_nada_e_o_lancador_recusa_o_servidor() -> None:
    """Requisito a1bd5767: sem tabela não há dono confirmado, então nenhum navegador abre."""
    script = _carregar_script("tabela_tcp")

    assert script.ler_tabela_com(lambda _tamanho: (ERRO_DE_ACESSO, 0, b"")) is None


def test_fora_do_windows_nao_ha_tabela() -> None:
    script = _carregar_script("tabela_tcp")

    assert script.tabela_tcp_do_windows(plataforma="linux") is None
