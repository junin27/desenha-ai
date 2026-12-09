"""Laço de supervisão da demo (spec inicializacao-da-demo, 0d49cd42 do 13º ciclo).

Só o servidor do Zé (8080) sustenta o jogo: se ele cai, a demo encerra. O servidor base (8081) é opcional: a
queda dele só desliga as respostas livres, e não pode derrubar o servidor do jogo.

Exemplo:
    >>> supervisar({8080: True, 8081: False}, 8080).encerrar_a_demo
    False
"""

from collections.abc import Mapping
from dataclasses import dataclass


@dataclass(frozen=True)
class Supervisao:
    encerrar_a_demo: bool
    opcionais_caidos: tuple[int, ...]


def supervisar(vivos_por_porta: Mapping[int, bool], porta_essencial: int) -> Supervisao:
    """Portas opcionais caídas são devolvidas em ordem para o aviso; a essencial, se não vive, encerra."""
    caidos = tuple(
        porta
        for porta, vivo in sorted(vivos_por_porta.items())
        if not vivo and porta != porta_essencial
    )
    return Supervisao(
        encerrar_a_demo=not vivos_por_porta.get(porta_essencial, False),
        opcionais_caidos=caidos,
    )
