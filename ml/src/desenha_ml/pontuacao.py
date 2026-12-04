"""Pontos da rodada, da partida e ordem do placar (spec pontuacao-e-placar).

Exemplo:
    >>> pontos_da_rodada("ACERTOU", segundos_gastos=10.0)
    125
"""

import math
import unicodedata
from collections.abc import Iterable, Sequence
from dataclasses import dataclass

from desenha_ml.resultado import Erro, Ok, Resultado
from desenha_ml.texto import normalizar_espacos
from desenha_ml.veredito import Veredito

# O bônus conta sobre 20 s em qualquer duração da rodada: escolher mais tempo não dá mais pontos.
SEGUNDOS_DE_REFERENCIA_DO_BONUS = 20.0
RODADAS_POR_PARTIDA = 3
PONTOS_ACERTOU = 100
PONTOS_QUASE = 30
BONUS_MAXIMO = 50
TAMANHO_DO_PLACAR = 10
TAMANHO_MAXIMO_DO_NOME = 16


@dataclass(frozen=True)
class PartidaNoPlacar:
    nome: str
    pontos: int
    terminada_em_ms: int  # milissegundos desde 1970 (UTC)


def pontos_da_rodada(veredito: Veredito, segundos_gastos: float) -> int:
    """Bônus pelos segundos gastos desde o primeiro traço, limitados a [0, 20].

    Piso no bônus: round() do Python e Math.round do JS divergem em empates (D3 do design de jogo-web).
    """
    if veredito == "QUASE":
        return PONTOS_QUASE
    if veredito == "ERROU":
        return 0
    gastos = min(max(segundos_gastos, 0.0), SEGUNDOS_DE_REFERENCIA_DO_BONUS)
    sobra = SEGUNDOS_DE_REFERENCIA_DO_BONUS - gastos
    return PONTOS_ACERTOU + math.floor(BONUS_MAXIMO * sobra / SEGUNDOS_DE_REFERENCIA_DO_BONUS)


def pontos_da_partida(pontos_das_rodadas: Iterable[int]) -> int:
    return sum(pontos_das_rodadas)


def sem_invisiveis(texto: str) -> str:
    """Tira os caracteres Cf (U+200B, U+202E...), que escondem ou invertem o apelido no placar."""
    return "".join(caractere for caractere in texto if unicodedata.category(caractere) != "Cf")


def limpar_nome(nome: str) -> Resultado[str]:
    """Tira os invisíveis (Unicode Cf) e os espaços das pontas e repetidos; o tamanho conta caracteres."""
    limpo = normalizar_espacos(sem_invisiveis(nome))
    if not 1 <= len(limpo) <= TAMANHO_MAXIMO_DO_NOME:
        detalhe = f"nome {limpo!r} com {len(limpo)} caracteres; esperado de 1 a {TAMANHO_MAXIMO_DO_NOME}"
        return Erro("nome_invalido", detalhe)
    return Ok(limpo)


def ordenar_placar(partidas: Sequence[PartidaNoPlacar]) -> list[PartidaNoPlacar]:
    """Mais pontos primeiro; empate fica com quem terminou antes; corta nas 10 melhores."""
    return sorted(partidas, key=lambda p: (-p.pontos, p.terminada_em_ms))[:TAMANHO_DO_PLACAR]
