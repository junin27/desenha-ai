"""Detecção de vazamento da palavra secreta numa charada (spec vazamento-da-palavra-secreta).

Conservadora de propósito: um falso positivo só troca a charada; um falso negativo entrega a resposta.

Exemplo:
    >>> vaza("vaca", "Quem é a vaquinha do pasto?")
    True
"""

import re
import unicodedata

TAMANHO_MINIMO_DA_PALAVRA = 3
LETRAS_SOLTAS_MINIMAS = 3
# Pedaço de até duas letras conta para a junção de soletração (D24 do 14º ciclo): "va", "c", "a", "ca".
TAMANHO_MAXIMO_DO_PEDACO = 2
PREPOSICOES_IGNORADAS = frozenset({"de", "da", "do"})
# Plurais irregulares do português que não começam pela raiz do singular (aviões, sóis).
_TERMINACOES = (("oes", "ao"), ("aes", "ao"), ("aos", "ao"), ("ois", "ol"))
_PALAVRA = re.compile("[a-z0-9]+")
_LETRAS = re.compile("[a-z]+")


def forma_comparavel(texto: str) -> list[str]:
    """Etapas em ordem fixa (D5 do design): minúsculas, sem acento, palavras, qu/gu, terminações."""
    return [_forma(palavra) for palavra in _palavras(texto)]


def vaza(palavra_secreta: str, texto: str) -> bool:
    # a soletração ("v a c a") também conta: as letras soltas juntadas entram como mais palavras do texto
    palavras_do_texto = [*forma_comparavel(texto), *_juntadas_de_letras_soltas(texto)]
    juntadas = _juntadas_de_pedacos_curtos(texto)
    return any(
        palavra == secreta or palavra.startswith(_raiz(secreta))
        for secreta in _palavras_relevantes(palavra_secreta)
        for palavra in palavras_do_texto
    ) or any(secreta in juntada for secreta in _palavras_relevantes(palavra_secreta) for juntada in juntadas)


def _palavras_relevantes(palavra_secreta: str) -> list[str]:
    return [
        p
        for p in forma_comparavel(palavra_secreta)
        if len(p) >= TAMANHO_MINIMO_DA_PALAVRA and p not in PREPOSICOES_IGNORADAS
    ]


def _sem_acento(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto.lower()) if unicodedata.category(c) != "Mn")


def _palavras(texto: str) -> list[str]:
    return _PALAVRA.findall(_sem_acento(texto))


def _forma(palavra: str) -> str:
    return _trocar_terminacao(palavra.replace("qu", "c").replace("gu", "g"))


def _juntadas_de_letras_soltas(texto: str) -> list[str]:
    """Corridas de letras soltas com pelo menos três ("v a c a", "c.a.v.a.l.o") viram uma palavra só.

    Duas letras soltas não contam: "a" e "e" de frase são comuns demais para serem soletração.
    """
    juntadas: list[str] = []
    corrida: list[str] = []
    for palavra in [*_palavras(texto), ""]:
        if len(palavra) == 1 and palavra.isalpha():
            corrida.append(palavra)
            continue
        if len(corrida) >= LETRAS_SOLTAS_MINIMAS:
            juntadas.append("".join(corrida))
        corrida = []
    return [_forma(juntada) for juntada in juntadas]


def _juntadas_de_pedacos_curtos(texto: str) -> list[str]:
    """Corridas de palavras de até duas letras seguidas viram uma palavra só (14º ciclo, 2d632162, D24).

    Qualquer não-letra separa os pedaços ("v_a_c_a", "V.A.C.A"); uma palavra longa encerra a corrida.
    """
    juntadas: list[str] = []
    corrida: list[str] = []
    for pedaco in _LETRAS.findall(_sem_acento(texto)):
        if len(pedaco) <= TAMANHO_MAXIMO_DO_PEDACO:
            corrida.append(pedaco)
            continue
        if corrida:
            juntadas.append(_forma("".join(corrida)))
        corrida = []
    if corrida:
        juntadas.append(_forma("".join(corrida)))
    return juntadas


def _raiz(palavra: str) -> str:
    return palavra[: max(TAMANHO_MINIMO_DA_PALAVRA, len(palavra) - 1)]


def _trocar_terminacao(palavra: str) -> str:
    for terminacao, troca in _TERMINACOES:
        if palavra.endswith(terminacao):
            return palavra[: -len(terminacao)] + troca
    return palavra
