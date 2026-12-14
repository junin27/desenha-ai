"""Revisão do banco de charadas do Zé (D31): revisões por arquivo e células que ainda pedem candidatas.

Núcleo puro. A revisão chega como mapa `"categoria|nível|semente" -> "aprovada" | "recusada: motivo"`;
uma célula sem aprovada e sem candidata esperando revisão volta para o gerador.

Exemplo:
    >>> proxima_semente([])
    0
"""

from collections.abc import Mapping, Sequence
from dataclasses import replace

from desenha_ml.banco_de_charadas import REVISAO_APROVADA, Candidata, conferir_a_revisao
from desenha_ml.resultado import Erro, Ok, Resultado

SEPARADOR_DA_CHAVE = "|"


def chave_da_candidata(candidata: Candidata) -> str:
    return SEPARADOR_DA_CHAVE.join((candidata.categoria, candidata.nivel, str(candidata.semente)))


def aplicar_revisoes(
    candidatas: Sequence[Candidata], revisoes: Mapping[str, str]
) -> Resultado[list[Candidata]]:
    """Tudo ou nada: uma chave sem candidata ou uma revisão fora do formato recusa o lote inteiro."""
    chaves = {chave_da_candidata(candidata) for candidata in candidatas}
    faltando = sorted(chave for chave in revisoes if chave not in chaves)
    if faltando:
        return Erro("revisao_invalida", f"revisão de candidata que não existe: {', '.join(faltando)}")
    for revisao in revisoes.values():
        conferida = conferir_a_revisao(revisao)
        if isinstance(conferida, Erro):
            return conferida
    return Ok([_revisada(candidata, revisoes) for candidata in candidatas])


def _revisada(candidata: Candidata, revisoes: Mapping[str, str]) -> Candidata:
    revisao = revisoes.get(chave_da_candidata(candidata))
    return candidata if revisao is None else replace(candidata, revisao=revisao)


def celulas_a_completar(
    candidatas: Sequence[Candidata], categorias: Sequence[str], niveis: Sequence[str]
) -> list[tuple[str, str]]:
    """Células sem aprovada e sem candidata esperando revisão, na ordem das categorias e dos níveis."""
    cheias = {
        (candidata.categoria, candidata.nivel)
        for candidata in candidatas
        if candidata.revisao in (REVISAO_APROVADA, None)
    }
    return [
        (categoria, nivel) for categoria in categorias for nivel in niveis if (categoria, nivel) not in cheias
    ]


def celulas_sem_aprovada(
    candidatas: Sequence[Candidata], categorias: Sequence[str], niveis: Sequence[str]
) -> list[tuple[str, str]]:
    """Células sem nenhuma charada aprovada; no banco publicado elas vão para a reserva (D31)."""
    aprovadas = {(c.categoria, c.nivel) for c in candidatas if c.revisao == REVISAO_APROVADA}
    return [
        (categoria, nivel)
        for categoria in categorias
        for nivel in niveis
        if (categoria, nivel) not in aprovadas
    ]


def proxima_semente(candidatas: Sequence[Candidata]) -> int:
    """Semente nova depois da maior já usada: a mesma semente repetiria a charada."""
    return max((candidata.semente for candidata in candidatas), default=-1) + 1
