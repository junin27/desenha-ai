"""Laço de supervisão da demo (spec inicializacao-da-demo, 0d49cd42 do 13º ciclo, 8daad04f do 14º).

Só o servidor do Zé (8080) sustenta o jogo: se ele cai, a demo encerra. O servidor base (8081) é opcional: a
queda dele só desliga as respostas livres, e não pode derrubar o servidor do jogo.
O navegador do quiosque também é vigiado: se ele sai depois de aberto, a demo inteira encerra, porque sem a
tela do jogo os servidores não têm para quem servir.

Exemplo:
    >>> supervisar({8080: True, 8081: False}, 8080).encerrar_a_demo
    False
    >>> supervisar({8080: True}, 8080, navegador_vivo=False).navegador_fechou
    True
"""

from collections.abc import Mapping
from dataclasses import dataclass


@dataclass(frozen=True)
class Supervisao:
    servidor_essencial_caiu: bool
    navegador_fechou: bool
    opcionais_caidos: tuple[int, ...]

    @property
    def encerrar_a_demo(self) -> bool:
        return self.servidor_essencial_caiu or self.navegador_fechou


def supervisar(
    vivos_por_porta: Mapping[int, bool], porta_essencial: int, navegador_vivo: bool = True
) -> Supervisao:
    """Portas opcionais caídas são devolvidas em ordem para o aviso; a essencial, se não vive, encerra."""
    caidos = tuple(
        porta for porta, vivo in sorted(vivos_por_porta.items()) if not vivo and porta != porta_essencial
    )
    return Supervisao(
        servidor_essencial_caiu=not vivos_por_porta.get(porta_essencial, False),
        navegador_fechou=not navegador_vivo,
        opcionais_caidos=caidos,
    )
