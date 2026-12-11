"""Forma de texto corrido e hífen inteiro do vazamento (spec vazamento-da-palavra-secreta, D30, rodada 8,
2d632162).

Pontuação só onde o texto corrido a escreve: fim de frase, vírgula e fecha aspas vêm colados depois de letra;
abre
aspas e parêntese vêm depois de espaço e antes de letra; traço ou barra de verso soltos entre espaços; barra
entre
letras só em "e/ou". Palavra com hífen tem de existir inteira no dicionário, ou ser verbo com pronome oblíquo
("dá-lo"); sem o dicionário, cada parte tem de ter duas letras ou mais. As duas regras valem com e sem o
dicionário.
Espelha app/src/domain/rodada/vazamento-por-texto-corrido.ts.
"""

import re
import unicodedata

from desenha_ml.dicionario import Dicionario, normalizar, raizes_da_palavra

TAMANHO_MINIMO_DA_PARTE_DO_HIFEN = 2
# Pronomes oblíquos que se prendem ao verbo com hífen ("dá-lo", "vê-se"); o dicionário não lista essas formas.
PRONOMES_OBLIQUOS = frozenset(
    [
        "o",
        "a",
        "os",
        "as",
        "lo",
        "la",
        "los",
        "las",
        "no",
        "na",
        "nos",
        "nas",
        "me",
        "te",
        "se",
        "lhe",
        "lhes",
        "vos",
    ]
)
_PALAVRA_COM_HIFEN = re.compile("[^\\W\\d_]+(?:-[^\\W\\d_]+)+")
_HIFEN = "-"
_BARRA = "/"
# A barra só vale como "e/ou" inteiro; "e" e "ou" são a palavra que a barra separa (D27).
_E_OU = "e/ou"
_TRAVESSAO_EM = chr(0x2014)
_TRAVESSAO_EN = chr(0x2013)
_TRACOS_LONGOS = frozenset([_TRAVESSAO_EM, _TRAVESSAO_EN])
_TRACOS_DO_VERSO = frozenset([_HIFEN, _TRAVESSAO_EM, _TRAVESSAO_EN])
# Aberturas: aspas (reta, curvas e francesas), parêntese e colchete.
_ABERTURAS = frozenset(["(", '"', "[", chr(0x201C), chr(0x2018), chr(0x00AB)])
# Fechamentos de fim de frase: pontuação, parêntese, aspas fechadas e reticências (U+2026).
_FECHAMENTOS = frozenset([".", ",", "!", "?", ";", ":", ")", '"', "]", chr(0x2026), chr(0x201D), chr(0x00BB)])
# Apóstrofo reto e fecha aspas simples: entram entre letras ("d'água") ou depois de letra.
_APOSTROFOS = frozenset(["'", chr(0x2019)])


def forma_de_texto_corrido(texto: str) -> bool:
    """Verdadeiro quando cada pontuação da charada está na posição que o texto corrido usa (D30)."""
    normal = unicodedata.normalize("NFC", texto)
    return _tokens_aceitos(normal) and all(_caractere_aceito(normal, indice) for indice in range(len(normal)))


def hifen_vaza(texto: str, dicionario: Dicionario | None) -> bool:
    """Verdadeiro quando uma palavra com hífen da charada não é aceita (D30)."""
    palavras = _PALAVRA_COM_HIFEN.findall(unicodedata.normalize("NFC", texto))
    return any(not _hifen_aceito(palavra, dicionario) for palavra in palavras)


def vaza_por_texto_corrido(texto: str, dicionario: Dicionario | None) -> bool:
    """Pontuação fora do texto corrido ou palavra com hífen inválida: a charada vaza (com e sem o
    dicionário)."""
    return not forma_de_texto_corrido(texto) or hifen_vaza(texto, dicionario)


def _tokens_aceitos(texto: str) -> bool:
    """Pontuação solta entre espaços só pode ser traço ou barra de verso; um token com letra passa."""
    return all(_token_aceito(token) for token in texto.split())


def _token_aceito(token: str) -> bool:
    return any(_eh_letra(caractere) for caractere in token) or all(
        caractere in _TRACOS_DO_VERSO or caractere == _BARRA for caractere in token
    )


def _caractere_aceito(texto: str, indice: int) -> bool:
    caractere = texto[indice]
    if _eh_letra(caractere) or caractere.isspace():
        return True
    return _pontuacao_aceita(texto, indice)


def _pontuacao_aceita(texto: str, indice: int) -> bool:
    caractere = texto[indice]
    anterior = _vizinho(texto, indice - 1)
    proximo = _vizinho(texto, indice + 1)
    if caractere == _HIFEN:
        return _hifen_no_lugar(anterior, proximo)
    if caractere in _TRACOS_LONGOS:
        return _travessao_aceito(anterior, proximo)
    if caractere == _BARRA:
        return (anterior == " " and proximo == " ") or _e_ou(texto, indice)
    if caractere in _APOSTROFOS:
        return _apostrofo_aceito(anterior, proximo)
    if caractere in _ABERTURAS and _abre(anterior, proximo):
        return True
    return caractere in _FECHAMENTOS and _fecha(anterior, proximo)


def _hifen_no_lugar(anterior: str | None, proximo: str | None) -> bool:
    """Hífen entre letras (a palavra é conferida depois) ou traço solto entre espaços."""
    return (_eh_letra(anterior) and _eh_letra(proximo)) or (
        _limite_de_espaco(anterior) and _limite_de_espaco(proximo)
    )


def _travessao_aceito(anterior: str | None, proximo: str | None) -> bool:
    """Travessão depois de início, espaço ou fechamento, ou antes de espaço e fim."""
    return _limite_de_espaco(anterior) or anterior in _FECHAMENTOS or _limite_de_espaco(proximo)


def _apostrofo_aceito(anterior: str | None, proximo: str | None) -> bool:
    """Apóstrofo colado em letra antes (elisão "d'água", ou fecha aspas simples), ou abre antes de letra."""
    return _eh_letra(anterior) or (_limite_de_espaco(anterior) and _eh_letra(proximo))


def _abre(anterior: str | None, proximo: str | None) -> bool:
    """Abertura depois de espaço, início, outra abertura ou travessão, e antes de letra ou de outra
    abertura."""
    depois_de_espaco = _limite_de_espaco(anterior) or anterior in _ABERTURAS or anterior in _TRACOS_LONGOS
    return depois_de_espaco and proximo is not None and (_eh_letra(proximo) or proximo in _ABERTURAS)


def _fecha(anterior: str | None, proximo: str | None) -> bool:
    """Fechamento colado em letra ou em outro fechamento, e seguido de espaço, fim ou outra pontuação."""
    colado = _eh_letra(anterior) or anterior in _FECHAMENTOS
    return colado and (_limite_de_espaco(proximo) or proximo in _FECHAMENTOS or proximo in _TRACOS_LONGOS)


def _e_ou(texto: str, indice: int) -> bool:
    """Barra de "e/ou": "e" e "ou" soltos, sem letra antes do "e" nem depois do "ou" (D27, D30)."""
    inicio = indice - 1
    fim = inicio + len(_E_OU)
    if inicio < 0:
        return False
    antes_do_e = _vizinho(texto, inicio - 1)
    depois_do_ou = _vizinho(texto, fim)
    return texto[inicio:fim].lower() == _E_OU and not _eh_letra(antes_do_e) and not _eh_letra(depois_do_ou)


def _hifen_aceito(palavra: str, dicionario: Dicionario | None) -> bool:
    partes = normalizar(palavra).split(_HIFEN)
    if dicionario is None:
        return all(len(parte) >= TAMANHO_MINIMO_DA_PARTE_DO_HIFEN for parte in partes)
    return _existe_inteira(palavra, dicionario) or _verbo_com_pronome(partes, dicionario)


def _existe_inteira(palavra: str, dicionario: Dicionario) -> bool:
    return bool(raizes_da_palavra(normalizar(palavra), dicionario.afixos, dicionario.raizes))


def _verbo_com_pronome(partes: list[str], dicionario: Dicionario) -> bool:
    *verbo, pronome = partes
    return pronome in PRONOMES_OBLIQUOS and all(
        len(parte) >= TAMANHO_MINIMO_DA_PARTE_DO_HIFEN
        and bool(raizes_da_palavra(parte, dicionario.afixos, dicionario.raizes))
        for parte in verbo
    )


def _vizinho(texto: str, indice: int) -> str | None:
    return texto[indice] if 0 <= indice < len(texto) else None


def _eh_letra(caractere: str | None) -> bool:
    return caractere is not None and (caractere.isalpha() or caractere.isdigit())


def _limite_de_espaco(caractere: str | None) -> bool:
    return caractere is None or caractere.isspace()
