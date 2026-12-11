"""As cinco regras de disfarce do vazamento (spec vazamento-da-palavra-secreta, D29, 2d632162).

Máscara ("va!a"), inversão ("los"), composto ("girassol"), diminutivo ("luinha") e sinônimo ("luna").
Máscara, inversão, composto e diminutivo valem com e sem o dicionário. O sinônimo usa a raiz do dicionário
quando ele existe; sem o dicionário, vale a forma igual e o diminutivo. Espelha o TypeScript.
"""

import re

from desenha_ml.dicionario import Dicionario, normalizar, raizes_da_palavra
from desenha_ml.sinonimos_da_categoria import sinonimos_de
from desenha_ml.vazamento_do_dicionario import PREPOSICOES_IGNORADAS, palavras_da_charada
from desenha_ml.vazamento_normalizacao import (
    forma_da_palavra,
    juntadas_de_palavras_seguidas,
    minusculas_trocadas,
    sem_acento,
    tirar_marcas,
)

TAMANHO_MINIMO_DO_COMPOSTO = 3
# Sinônimo com três letras ou mais entra na máscara; abaixo disso, a máscara acharia palavras curtas demais
# (D30).
TAMANHO_MINIMO_DO_SINONIMO_DA_MASCARA = 3
# Pontuação de fim de frase: depois de palavra acentuada ("sô?") é dialeto, não máscara (D29).
PONTUACAO_DE_FIM_DE_FRASE = ".,!?;:" + chr(0x2026)
# Uma corrida de pontuação ("...", "!?") vira uma posição só da máscara, como o "*" do protótipo (D30).
PONTUACAO_CORRIDA = re.compile(r"[^\w\s]+|_+")
# Terminações de plural e diminutivo que saem antes de conferir o composto (D30): "minicasas" é "minicasa" +
# "s".
FLEXOES_DO_COMPOSTO = ("s", "es", "inho", "inha", "inhos", "inhas", "zinho", "zinha", "zinhos", "zinhas")
# Terminações que saem antes de conferir a inversão de derivado (D30): "losinho" é "los" + "inho" ao
# contrário.
SUFIXOS_DA_INVERSAO = ("s", "inho", "inha", "zinho", "zinha", "eco", "eca", "ucho", "ucha")
# Sufixos de diminutivo e aumentativo, já sem acento (o "ão" da lista do protótipo vira "ao").
SUFIXOS_DE_DIMINUTIVO = (
    "inho",
    "inha",
    "inhos",
    "inhas",
    "zinho",
    "zinha",
    "zinhos",
    "zinhas",
    "ao",
    "oes",
    "ona",
    "onas",
    "ito",
    "ita",
    "ico",
    "ica",
    "ote",
    "ota",
    "aco",
    "aca",
    # D30: "-eco" e "-ucho" com as flexões ("lareco", "larucho")
    "eco",
    "eca",
    "ecos",
    "ecas",
    "ucho",
    "ucha",
    "uchos",
    "uchas",
)
VOGAIS_FINAIS = "aeo"
# Palavra de letras com hífen interno ("vira-lata") é uma só, como no dicionário.
_PALAVRA_DE_LETRAS = re.compile("[a-z]+(?:-[a-z]+)*")


def vaza_por_disfarce(palavra_secreta: str, texto: str, dicionario: Dicionario | None) -> bool:
    return (
        mascara_vaza(palavra_secreta, texto)
        or inversao_vaza(palavra_secreta, texto)
        or composto_vaza(palavra_secreta, texto)
        or diminutivo_vaza(palavra_secreta, texto)
        or sinonimo_vaza(palavra_secreta, texto, dicionario)
    )


def mascara_vaza(palavra_secreta: str, texto: str) -> bool:
    """Uma palavra, ou palavras seguidas juntadas, do tamanho da secreta com pontuação no lugar de letras."""
    palavras = minusculas_trocadas(texto).split()
    # duas leituras: a pontuação final como máscara ("so!") e sem ela, para a colada não esconder a máscara
    # do meio ("cava/o,")
    leituras = (
        [_token_da_mascara(palavra) for palavra in palavras],
        [tirar_marcas(palavra).rstrip(PONTUACAO_DE_FIM_DE_FRASE) for palavra in palavras],
    )
    return any(_mascara_na_leitura(tokens, palavra_secreta) for tokens in leituras)


def _mascara_na_leitura(tokens: list[str], palavra_secreta: str) -> bool:
    colapsados = [PONTUACAO_CORRIDA.sub("*", token) for token in tokens]
    return any(
        _mascara_casa(juntada, alvo)
        for alvo in _alvos_da_mascara(palavra_secreta)
        for juntada in juntadas_de_palavras_seguidas(colapsados, len(alvo))
        if len(juntada) == len(alvo)
    )


def _alvos_da_mascara(palavra_secreta: str) -> list[str]:
    """As palavras da secreta e os sinônimos com três letras ou mais: a máscara vale para os dois (D30)."""
    sinonimos = [sem_acento(sinonimo) for sinonimo in sinonimos_de(palavra_secreta)]
    longos = [sinonimo for sinonimo in sinonimos if len(sinonimo) >= TAMANHO_MINIMO_DO_SINONIMO_DA_MASCARA]
    return [*_palavras_da_secreta(palavra_secreta), *longos]


def inversao_vaza(palavra_secreta: str, texto: str) -> bool:
    """Uma palavra, ou palavras seguidas juntadas, lida de trás para frente é a secreta; ou uma palavra com
    terminação de plural ou diminutivo que, sem ela, lida de trás para frente é a secreta ("losinho", D30)."""
    palavras = _formas_de_letras(texto)
    return any(
        juntada[::-1] == secreta
        for secreta in _formas_da_secreta(palavra_secreta)
        for juntada in juntadas_de_palavras_seguidas(palavras, len(secreta))
        if len(juntada) == len(secreta)
    ) or any(
        _invertida_sem_derivado(palavra, secreta)
        for secreta in _formas_da_secreta(palavra_secreta)
        for palavra in palavras
    )


def _invertida_sem_derivado(palavra: str, secreta: str) -> bool:
    return any(
        palavra.endswith(sufixo) and palavra[: -len(sufixo)][::-1] == secreta
        for sufixo in SUFIXOS_DA_INVERSAO
    )


def composto_vaza(palavra_secreta: str, texto: str) -> bool:
    """Uma palavra que termina com a secreta inteira, com pelo menos três letras ("girassol"), também sem a
    terminação de plural ou diminutivo ("minicasas", D30)."""
    palavras = _formas_de_letras(texto)
    return any(
        len(secreta) >= TAMANHO_MINIMO_DO_COMPOSTO and _composto_de(palavra, secreta)
        for secreta in _formas_da_secreta(palavra_secreta)
        for palavra in palavras
    )


def _composto_de(palavra: str, secreta: str) -> bool:
    bases = [
        palavra,
        *(palavra[: -len(flexao)] for flexao in FLEXOES_DO_COMPOSTO if palavra.endswith(flexao)),
    ]
    return any(base != secreta and base.endswith(secreta) for base in bases)


def diminutivo_vaza(palavra_secreta: str, texto: str) -> bool:
    """A secreta, ou o tronco dela sem a vogal final, mais um sufixo de diminutivo ("luinha")."""
    palavras = _formas_de_letras(texto)
    return any(
        palavra in _diminutivos_de(secreta)
        for secreta in _formas_da_secreta(palavra_secreta)
        for palavra in palavras
    )


def sinonimo_vaza(palavra_secreta: str, texto: str, dicionario: Dicionario | None) -> bool:
    """Palavra igual a um sinônimo da categoria, ou da mesma raiz no dicionário, ou diminutivo dele."""
    sinonimos = sinonimos_de(palavra_secreta)
    formas = {forma_da_palavra(sem_acento(sinonimo)) for sinonimo in sinonimos}
    aceitas = formas | _diminutivos_de_todos(formas)
    palavras = _formas_de_letras(texto)
    if any(palavra in aceitas for palavra in palavras):
        return True
    if dicionario is None:
        return False
    raizes_dos_sinonimos = _raizes_de(sinonimos, dicionario)
    return any(
        raizes_da_palavra(palavra, dicionario.afixos, dicionario.raizes) & raizes_dos_sinonimos
        for palavra in palavras_da_charada(texto)
    )


def _mascara_casa(juntada: str, alvo: str) -> bool:
    """Corrida de pontuação ("*") no lugar de algumas letras, as demais iguais às do alvo, e mais letras que
    pontuação."""
    pontuacao = juntada.count("*")
    letras = len(juntada) - pontuacao
    return 0 < pontuacao < letras and all(
        letra == esperada for letra, esperada in zip(juntada, alvo, strict=True) if letra != "*"
    )


def _token_da_mascara(token: str) -> str:
    """Palavra acentuada perde a pontuação de fim de frase; sem acento, a pontuação conta como máscara."""
    sem_marcas = tirar_marcas(token)
    if sem_marcas == token:
        return token
    return sem_marcas.rstrip(PONTUACAO_DE_FIM_DE_FRASE)


def _palavras_da_secreta(palavra_secreta: str) -> list[str]:
    return [
        palavra for palavra in _letras_sem_marcas(palavra_secreta) if palavra not in PREPOSICOES_IGNORADAS
    ]


def _formas_da_secreta(palavra_secreta: str) -> list[str]:
    return [forma_da_palavra(palavra) for palavra in _palavras_da_secreta(palavra_secreta)]


def _formas_de_letras(texto: str) -> list[str]:
    return [forma_da_palavra(palavra) for palavra in _letras_sem_marcas(texto)]


def _letras_sem_marcas(texto: str) -> list[str]:
    return _PALAVRA_DE_LETRAS.findall(sem_acento(texto))


def _diminutivos_de(base: str) -> frozenset[str]:
    """Base e tronco dela (sem a vogal final) com cada sufixo de diminutivo."""
    tronco = base[:-1] if base and base[-1] in VOGAIS_FINAIS else base
    return frozenset(derivada for suf in SUFIXOS_DE_DIMINUTIVO for derivada in (base + suf, tronco + suf))


def _diminutivos_de_todos(bases: set[str]) -> frozenset[str]:
    return frozenset(derivada for base in bases for derivada in _diminutivos_de(base))


def _raizes_de(sinonimos: tuple[str, ...], dicionario: Dicionario) -> frozenset[str]:
    """Só a raiz que é o próprio sinônimo: "mora" divide com "morada" a raiz "morar" e não entrega a casa."""
    raizes: set[str] = set()
    for sinonimo in sinonimos:
        proprio = normalizar(sinonimo)
        raizes.update(
            raiz
            for raiz in raizes_da_palavra(sinonimo, dicionario.afixos, dicionario.raizes)
            if raiz == proprio
        )
    return frozenset(raizes)
