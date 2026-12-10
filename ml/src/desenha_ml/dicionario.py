"""Consulta de palavras no VERO pt_BR como o Hunspell faz ao contrário (D28 da passada 2 do Mantis).

O jogo leva só as raízes e as regras de afixo, e confere cada palavra da charada remontando a raiz:
a palavra inteira, um sufixo, dois sufixos, um prefixo ou prefixo com sufixo. Acento e maiúscula são
ignorados, porque o dataset tem palavras sem acento ("nao", "peao") e o modelo aprendeu assim.
"""

import re
import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass

Raizes = dict[str, frozenset[str]]
MARCA_VAZIA = "0"
CONDICAO_SEMPRE = "."
CABECALHO_DE_REGRAS = ("PFX", "SFX")
MARCA_CRUZADA = "Y"
# O VERO traz abreviaturas de uma letra ("v", volt); só estas são palavras da charada. Conferido antes de
# tirar o acento, porque "á" e "ó" virariam "a" e "o" e passariam como se fossem palavras.
PALAVRAS_DE_UMA_LETRA = frozenset({"a", "e", "o", "é", "à", "ô"})
# Elisão: "d'água" e "n\u2019água" são duas palavras; o apóstrofo separa (reto ou tipográfico).
PADRAO_DO_APOSTROFO = re.compile("['\u2019]")


@dataclass(frozen=True)
class Dicionario:
    """O que a consulta precisa: regras de afixo, raízes e a lista regional, já lidos dos arquivos."""

    afixos: "Afixos"
    raizes: Raizes
    regionais: frozenset[str]


@dataclass(frozen=True)
class CabecalhoDeRegras:
    tipo: str
    bandeira: str
    cruzada: bool


@dataclass(frozen=True)
class RegraDeSufixo:
    bandeira: str
    remove: str
    acrescenta: str
    condicao: re.Pattern[str]
    continuacao: frozenset[str]
    cruzada: bool


@dataclass(frozen=True)
class RegraDePrefixo:
    bandeira: str
    remove: str
    acrescenta: str
    condicao: re.Pattern[str]
    cruzada: bool


@dataclass(frozen=True)
class Afixos:
    sufixos_por_acrescimo: dict[str, tuple[RegraDeSufixo, ...]]
    prefixos_por_acrescimo: dict[str, tuple[RegraDePrefixo, ...]]
    sufixos_que_continuam: dict[str, dict[str, tuple[RegraDeSufixo, ...]]]
    tamanho_maximo_sufixo: int
    tamanho_maximo_prefixo: int


def normalizar(texto: str) -> str:
    """Minúscula e sem acento: a chave com que as raízes e as regras são comparadas."""
    decomposto = unicodedata.normalize("NFD", texto.lower())
    return "".join(letra for letra in decomposto if not unicodedata.combining(letra))


def ler_afixos(texto_aff: str) -> Afixos:
    """Lê as regras PFX/SFX do .aff. Cabeçalho tem 4 campos e o cruzamento Y/N; regra tem 4 ou 5."""
    sufixos: list[RegraDeSufixo] = []
    prefixos: list[RegraDePrefixo] = []
    cache: dict[str, re.Pattern[str]] = {}
    cabecalho = CabecalhoDeRegras("", "", False)
    for linha in texto_aff.splitlines():
        campos = linha.split()
        if _e_cabecalho(campos):
            cabecalho = CabecalhoDeRegras(campos[0], campos[1], campos[2] == MARCA_CRUZADA)
        elif len(campos) >= 4 and campos[0] in CABECALHO_DE_REGRAS:
            _acrescentar_regra(campos, cabecalho, cache, sufixos, prefixos)
    return _montar_afixos(sufixos, prefixos)


def _e_cabecalho(campos: list[str]) -> bool:
    return (
        len(campos) == 4
        and campos[0] in CABECALHO_DE_REGRAS
        and campos[2] in ("Y", "N")
        and campos[3].isdigit()
    )


def _acrescentar_regra(
    campos: list[str],
    cabecalho: CabecalhoDeRegras,
    cache: dict[str, re.Pattern[str]],
    sufixos: list[RegraDeSufixo],
    prefixos: list[RegraDePrefixo],
) -> None:
    if campos[0] != cabecalho.tipo:
        return
    remove = _sem_marca(campos[2])
    acrescenta_bruto, _, continuacao = campos[3].partition("/")
    acrescenta = _sem_marca(acrescenta_bruto)
    condicao = _padrao(campos[4] if len(campos) > 4 else CONDICAO_SEMPRE, cabecalho.tipo, cache)
    if cabecalho.tipo == "SFX":
        regra_de_sufixo = RegraDeSufixo(
            cabecalho.bandeira, remove, acrescenta, condicao, frozenset(continuacao), cabecalho.cruzada
        )
        sufixos.append(regra_de_sufixo)
    else:
        prefixos.append(RegraDePrefixo(cabecalho.bandeira, remove, acrescenta, condicao, cabecalho.cruzada))


def _sem_marca(texto: str) -> str:
    """O Hunspell escreve '0' para 'nada'; aqui vira string vazia."""
    return "" if texto == MARCA_VAZIA else normalizar(texto)


def _padrao(condicao: str, tipo: str, cache: dict[str, re.Pattern[str]]) -> re.Pattern[str]:
    """Sufixo casa no fim da raiz, prefixo no início. Os padrões se repetem no .aff: vão para um cache."""
    chave = f"{tipo}:{condicao}"
    if chave not in cache:
        condicao_sem_acento = normalizar(condicao)
        ancora = f"(?:{condicao_sem_acento})$" if tipo == "SFX" else f"^(?:{condicao_sem_acento})"
        cache[chave] = re.compile(ancora)
    return cache[chave]


def _montar_afixos(sufixos: list[RegraDeSufixo], prefixos: list[RegraDePrefixo]) -> Afixos:
    por_acrescimo: dict[str, list[RegraDeSufixo]] = {}
    encadeaveis: dict[str, dict[str, list[RegraDeSufixo]]] = {}
    for sufixo in sufixos:
        por_acrescimo.setdefault(sufixo.acrescenta, []).append(sufixo)
        for bandeira_seguinte in sufixo.continuacao:
            encadeaveis.setdefault(bandeira_seguinte, {}).setdefault(sufixo.acrescenta, []).append(sufixo)
    prefixos_indexados: dict[str, list[RegraDePrefixo]] = {}
    for prefixo in prefixos:
        prefixos_indexados.setdefault(prefixo.acrescenta, []).append(prefixo)
    return Afixos(
        sufixos_por_acrescimo={k: tuple(v) for k, v in por_acrescimo.items()},
        prefixos_por_acrescimo={k: tuple(v) for k, v in prefixos_indexados.items()},
        sufixos_que_continuam={b: {k: tuple(v) for k, v in d.items()} for b, d in encadeaveis.items()},
        tamanho_maximo_sufixo=max((len(s.acrescenta) for s in sufixos), default=0),
        tamanho_maximo_prefixo=max((len(p.acrescenta) for p in prefixos), default=0),
    )


def ler_raizes(texto_dic: str) -> Raizes:
    """Lê o .dic: uma palavra por linha, bandeiras depois de '/'. Colisões sem acento juntam as bandeiras."""
    raizes: dict[str, set[str]] = {}
    for indice, linha in enumerate(texto_dic.splitlines()):
        campos = linha.split()
        if not campos or (indice == 0 and campos[0].isdigit()):
            continue
        palavra, _, bandeiras = campos[0].partition("/")
        raizes.setdefault(normalizar(palavra), set()).update(bandeiras)
    return {chave: frozenset(bandeiras) for chave, bandeiras in raizes.items()}


def ler_regionais(texto: str) -> frozenset[str]:
    """Lista regional do jogo: uma palavra por linha; '#' começa comentário."""
    palavras = (linha.split("#", 1)[0].strip() for linha in texto.splitlines())
    return frozenset(normalizar(palavra) for palavra in palavras if palavra)


def raizes_da_palavra(palavra: str, afixos: Afixos, raizes: Raizes) -> frozenset[str]:
    """Raízes sem acento que geram a palavra; conjunto vazio quando ela não existe no dicionário."""
    forma = normalizar(palavra)
    if not forma:
        return frozenset()
    achadas: set[str] = set()
    if forma in raizes:
        achadas.add(forma)
    achadas.update(_por_sufixo(forma, afixos, raizes))
    achadas.update(_por_dois_sufixos(forma, afixos, raizes))
    achadas.update(_por_prefixo(forma, afixos, raizes))
    achadas.update(_por_prefixo_e_sufixo(forma, afixos, raizes))
    return frozenset(achadas)


def _tirar_e_repor(forma: str, acrescenta: str, remove: str) -> str:
    """Desfaz uma regra: tira o que ela acrescentou no fim e devolve o que ela tinha tirado da raiz."""
    return forma[: len(forma) - len(acrescenta)] + remove


def _regras_de_sufixo(
    forma: str, indice: dict[str, tuple[RegraDeSufixo, ...]], tamanho: int
) -> Iterable[RegraDeSufixo]:
    for tamanho_do_fim in range(min(tamanho, len(forma)) + 1):
        yield from indice.get(forma[len(forma) - tamanho_do_fim :], ())


def _regras_de_prefixo(
    forma: str, indice: dict[str, tuple[RegraDePrefixo, ...]], tamanho: int
) -> Iterable[RegraDePrefixo]:
    for tamanho_do_inicio in range(min(tamanho, len(forma)) + 1):
        yield from indice.get(forma[:tamanho_do_inicio], ())


def _raiz_tem_bandeira(candidata: str, bandeira: str, raizes: Raizes) -> bool:
    return bandeira in raizes.get(candidata, frozenset())


def _por_sufixo(forma: str, afixos: Afixos, raizes: Raizes) -> set[str]:
    achadas: set[str] = set()
    for regra in _regras_de_sufixo(forma, afixos.sufixos_por_acrescimo, afixos.tamanho_maximo_sufixo):
        raiz = _tirar_e_repor(forma, regra.acrescenta, regra.remove)
        if _raiz_tem_bandeira(raiz, regra.bandeira, raizes) and regra.condicao.search(raiz):
            achadas.add(raiz)
    return achadas


def _por_dois_sufixos(forma: str, afixos: Afixos, raizes: Raizes) -> set[str]:
    """Sufixo externo sai primeiro; o intermediário vem de uma regra que aceita a bandeira externa."""
    achadas: set[str] = set()
    for externo in _regras_de_sufixo(forma, afixos.sufixos_por_acrescimo, afixos.tamanho_maximo_sufixo):
        intermediaria = _tirar_e_repor(forma, externo.acrescenta, externo.remove)
        if not externo.condicao.search(intermediaria):
            continue
        encadeaveis = afixos.sufixos_que_continuam.get(externo.bandeira, {})
        achadas.update(_raiz_de_encadeados(intermediaria, encadeaveis, afixos, raizes))
    return achadas


def _raiz_de_encadeados(
    intermediaria: str, encadeaveis: dict[str, tuple[RegraDeSufixo, ...]], afixos: Afixos, raizes: Raizes
) -> set[str]:
    achadas: set[str] = set()
    for interno in _regras_de_sufixo(intermediaria, encadeaveis, afixos.tamanho_maximo_sufixo):
        raiz = _tirar_e_repor(intermediaria, interno.acrescenta, interno.remove)
        if _raiz_tem_bandeira(raiz, interno.bandeira, raizes) and interno.condicao.search(raiz):
            achadas.add(raiz)
    return achadas


def _por_prefixo(forma: str, afixos: Afixos, raizes: Raizes) -> set[str]:
    achadas: set[str] = set()
    for regra in _regras_de_prefixo(forma, afixos.prefixos_por_acrescimo, afixos.tamanho_maximo_prefixo):
        raiz = regra.remove + forma[len(regra.acrescenta) :]
        if _raiz_tem_bandeira(raiz, regra.bandeira, raizes) and regra.condicao.search(raiz):
            achadas.add(raiz)
    return achadas


def _por_prefixo_e_sufixo(forma: str, afixos: Afixos, raizes: Raizes) -> set[str]:
    """Só vale quando as duas regras têm cruzamento Y: a raiz tem de carregar as duas bandeiras."""
    achadas: set[str] = set()
    for prefixo in _regras_de_prefixo(forma, afixos.prefixos_por_acrescimo, afixos.tamanho_maximo_prefixo):
        if not prefixo.cruzada:
            continue
        sem_prefixo = prefixo.remove + forma[len(prefixo.acrescenta) :]
        for sufixo in _regras_de_sufixo(
            sem_prefixo, afixos.sufixos_por_acrescimo, afixos.tamanho_maximo_sufixo
        ):
            raiz = _tirar_e_repor(sem_prefixo, sufixo.acrescenta, sufixo.remove)
            if _cruza(prefixo, sufixo, raiz, raizes) and sufixo.condicao.search(raiz):
                achadas.add(raiz)
    return achadas


def _cruza(prefixo: RegraDePrefixo, sufixo: RegraDeSufixo, raiz: str, raizes: Raizes) -> bool:
    return (
        sufixo.cruzada
        and prefixo.condicao.search(raiz) is not None
        and _raiz_tem_bandeira(raiz, prefixo.bandeira, raizes)
        and _raiz_tem_bandeira(raiz, sufixo.bandeira, raizes)
    )


def existe(palavra: str, afixos: Afixos, raizes: Raizes, regionais: frozenset[str] = frozenset()) -> bool:
    """Palavra existe se está na lista regional ou gera raiz; com hífen ou apóstrofo, cada parte existe.

    Uma palavra de uma letra só existe se for a, e, o, é, à ou ô (conferido antes de tirar o acento).
    """
    if len(palavra) == 1:
        return palavra.lower() in PALAVRAS_DE_UMA_LETRA
    partes_do_apostrofo = PADRAO_DO_APOSTROFO.split(palavra)
    if len(partes_do_apostrofo) > 1:
        return _existe_com_elisao(partes_do_apostrofo, afixos, raizes, regionais)
    return _existe_sem_apostrofo(palavra, afixos, raizes, regionais)


def _existe_com_elisao(partes: list[str], afixos: Afixos, raizes: Raizes, regionais: frozenset[str]) -> bool:
    """Só uma letra antes do apóstrofo é elisão ("d", "n"); a palavra depois tem de existir sozinha."""
    if len(partes) != 2 or len(partes[0]) != 1 or not partes[1]:
        return False
    return _existe_sem_apostrofo(partes[1], afixos, raizes, regionais)


def _existe_sem_apostrofo(palavra: str, afixos: Afixos, raizes: Raizes, regionais: frozenset[str]) -> bool:
    forma = normalizar(palavra)
    if not forma:
        return False
    if forma in regionais or raizes_da_palavra(forma, afixos, raizes):
        return True
    partes = forma.split("-")
    if len(partes) < 2:
        return False
    return all(parte and (parte in regionais or raizes_da_palavra(parte, afixos, raizes)) for parte in partes)
