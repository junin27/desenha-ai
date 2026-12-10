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
# Letras cirílicas e gregas de mesmo desenho que as latinas, por code point (espelha o TypeScript).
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
    """NFKC antes de tudo (largura total vira letra comum); depois as letras parecidas viram latinas
    e só então sai a acentuação.

    A ordem é fixa e igual à do TypeScript (app/src/domain/rodada/vazamento.ts): trocar antes do NFD.
    """
    compativel = unicodedata.normalize("NFKC", texto).lower()
    trocada = "".join(_LETRAS_PARECIDAS_COM_LATINAS.get(letra, letra) for letra in compativel)
    return "".join(c for c in unicodedata.normalize("NFD", trocada) if unicodedata.category(c) != "Mn")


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
    pedacos = _LETRAS.findall(_sem_acento(texto))
    juntadas: list[str] = []
    inicio = 0
    while inicio < len(pedacos):
        if not _pedaco_curto(pedacos, inicio):
            inicio += 1
            continue
        fim = inicio
        while fim < len(pedacos) and _pedaco_curto(pedacos, fim):
            fim += 1
        # a palavra longa de cada lado entra na junção: "v aca" vira "vaca", e a secreta pode começar nela
        esquerda = pedacos[inicio - 1] if inicio > 0 else ""
        direita = pedacos[fim] if fim < len(pedacos) else ""
        juntadas.append(_forma(esquerda + "".join(pedacos[inicio:fim]) + direita))
        inicio = fim
    return juntadas


def _pedaco_curto(pedacos: list[str], indice: int) -> bool:
    return len(pedacos[indice]) <= TAMANHO_MAXIMO_DO_PEDACO


def _raiz(palavra: str) -> str:
    return palavra[: max(TAMANHO_MINIMO_DA_PALAVRA, len(palavra) - 1)]


def _trocar_terminacao(palavra: str) -> str:
    for terminacao, troca in _TERMINACOES:
        if palavra.endswith(terminacao):
            return palavra[: -len(terminacao)] + troca
    return palavra
