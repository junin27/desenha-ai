"""Regra do dicionário no vazamento (requisitos "Charada só com palavras do dicionário" e "Flexão da palavra
secreta vaza", D28).

Duas perguntas, nesta ordem: toda palavra da charada existe no dicionário (ou na lista regional, ou é
elisão); e nenhuma palavra tem raiz em comum com a palavra secreta. A raiz pega a flexão ("vacas" tem a raiz
"vacar", que é a de "vaca"), e a forma exata pega a palavra secreta sem acento.
"""

import re

from desenha_ml.dicionario import Dicionario, existe, normalizar, raizes_da_palavra

PREPOSICOES_IGNORADAS = frozenset({"de", "da", "do"})
# Palavra com hífen ou apóstrofo interno ("vaca-brava", "d'água") é uma só; hífen solto (" - ") separa.
_PALAVRA_DA_CHARADA = re.compile(r"[^\W_]+(?:[\'\u2019-][^\W_]+)*")


def vaza_pelo_dicionario(palavra_secreta: str, texto: str, dicionario: Dicionario) -> bool:
    """Verdadeiro quando uma palavra da charada não existe ou tem raiz em comum com a secreta."""
    palavras = palavras_da_charada(texto)
    if any(not _existe_no_dicionario(palavra, dicionario) for palavra in palavras):
        return True
    raizes_da_secreta = _raizes_das_palavras(_palavras_de_conteudo(palavra_secreta), dicionario)
    formas_da_secreta = {normalizar(palavra) for palavra in _palavras_de_conteudo(palavra_secreta)}
    return any(
        normalizar(palavra) in formas_da_secreta
        or raizes_da_palavra(palavra, dicionario.afixos, dicionario.raizes) & raizes_da_secreta
        for palavra in palavras
    )


def palavras_da_charada(texto: str) -> list[str]:
    """Palavras como aparecem na charada, com acento e maiúscula: a consulta do dicionário cuida disso."""
    return _PALAVRA_DA_CHARADA.findall(texto)


def _palavras_de_conteudo(texto: str) -> list[str]:
    return [
        palavra for palavra in palavras_da_charada(texto) if normalizar(palavra) not in PREPOSICOES_IGNORADAS
    ]


def _existe_no_dicionario(palavra: str, dicionario: Dicionario) -> bool:
    return existe(palavra, dicionario.afixos, dicionario.raizes, dicionario.regionais)


def _raizes_das_palavras(palavras: list[str], dicionario: Dicionario) -> frozenset[str]:
    raizes: set[str] = set()
    for palavra in palavras:
        raizes.update(raizes_da_palavra(palavra, dicionario.afixos, dicionario.raizes))
    return frozenset(raizes)
