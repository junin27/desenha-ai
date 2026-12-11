"""Normalização compartilhada da conferência de vazamento.

Espelha app/src/domain/rodada/vazamento-normalizacao.ts. A ordem é fixa e igual nas duas linguagens (D5 do
design): NFKC e minúsculas, depois as letras cirílicas e gregas de mesmo desenho viram latinas, e só então sai
a acentuação. Trocar antes do NFD deixaria a letra parecida sem chance de casar.
"""

import unicodedata
from collections.abc import Iterator

# Letras cirílicas e gregas de mesmo desenho que as latinas, por code point (sem o caractere cru no código).
# Maiúsculas não precisam de linha própria, porque o minúsculo acontece antes da troca.
_TABELA_DE_LETRAS_PARECIDAS = (
    (0x0430, "a"),
    (0x0441, "c"),
    (0x0435, "e"),
    (0x043E, "o"),
    (0x0440, "p"),
    (0x0445, "x"),
    (0x0443, "y"),
    (0x043A, "k"),
    (0x043C, "m"),
    (0x0442, "t"),
    (0x0432, "b"),
    (0x043D, "h"),
    (0x0456, "i"),
    (0x0458, "j"),
    (0x0455, "s"),
    (0x03B1, "a"),
    (0x03BF, "o"),
    (0x03C1, "p"),
    (0x03BD, "v"),
    (0x03BA, "k"),
    (0x03C4, "t"),
    (0x03B9, "i"),
    (0x03B5, "e"),
)
_LETRAS_PARECIDAS_COM_LATINAS = {chr(codigo): latina for codigo, latina in _TABELA_DE_LETRAS_PARECIDAS}
# Plurais irregulares do português que não começam pela raiz do singular (aviões, sóis).
_TERMINACOES = (("oes", "ao"), ("aes", "ao"), ("aos", "ao"), ("ois", "ol"))


def minusculas_trocadas(texto: str) -> str:
    """NFKC (largura total vira letra comum), minúsculas e letras parecidas em latinas; o acento fica."""
    compativel = unicodedata.normalize("NFKC", texto).lower()
    return "".join(_LETRAS_PARECIDAS_COM_LATINAS.get(letra, letra) for letra in compativel)


def tirar_marcas(texto: str) -> str:
    """Tira as marcas de acento (categoria Mn) depois de decompor em NFD."""
    return "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn")


def sem_acento(texto: str) -> str:
    return tirar_marcas(minusculas_trocadas(texto))


def forma_da_palavra(palavra: str) -> str:
    """qu→c, gu→g e as terminações irregulares; a palavra já tem de estar sem acento."""
    return _trocar_terminacao(palavra.replace("qu", "c").replace("gu", "g"))


def juntadas_de_palavras_seguidas(palavras: list[str], comprimento: int) -> Iterator[str]:
    """Juntadas de palavras seguidas, de até `comprimento` letras; quem chama confere a igualdade.

    Para ao passar do comprimento, porque palavras só crescem a juntada.
    """
    for inicio in range(len(palavras)):
        juntada = ""
        for palavra in palavras[inicio:]:
            juntada += palavra
            if len(juntada) > comprimento:
                break
            yield juntada


def _trocar_terminacao(palavra: str) -> str:
    for terminacao, troca in _TERMINACOES:
        if palavra.endswith(terminacao):
            return palavra[: -len(terminacao)] + troca
    return palavra
