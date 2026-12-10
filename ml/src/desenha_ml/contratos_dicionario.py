"""Gera `contratos/dicionario.json`: a consulta de referência de palavras, para o TypeScript (D28)."""

from typing import TypedDict

from desenha_ml.dicionario import Afixos, Raizes, existe, raizes_da_palavra

VERSAO_DO_CONTRATO = 1

# Casos fixos: existentes, inexistentes, regionais, sem acento, maiúsculas e com hífen. A lista é do contrato,
# então o TypeScript confere exatamente estas palavras; mudar a lista muda o contrato.
CASOS_DO_DICIONARIO: tuple[str, ...] = (
    # existem pela raiz ou por flexão
    "vaca",
    "vacas",
    "vacaria",
    "cavalo",
    "gato",
    "gatos",
    "casa",
    "casas",
    "sol",
    "lua",
    "luas",
    "boi",
    "descansa",
    "descobre",
    "redonda",
    "redondo",
    "redondinho",
    "calorão",
    "corguinho",
    "cabeça",
    "peão",
    "peões",
    "vaca-brava",
    "mão-de-vaca",
    "guarda-chuva",
    "zigue-zague",
    "bem-vindo",
    # sem acento e em maiúsculas
    "nao",
    "não",
    "peao",
    "cabeca",
    "CABEÇA",
    "VACA",
    "Nao",
    "calorao",
    # palavras de uma letra: só a, e, o são palavras
    "a",
    "e",
    "o",
    "ô",
    "á",
    "é",
    "v",
    # abreviaturas e números: não são palavras da charada
    "4",
    "10",
    "v.",
    "v(ca",
    "v 4 c 4",
    # regionais da lista do jogo, com e sem acento
    "bão",
    "bao",
    "zóio",
    "zoio",
    "peãozada",
    "peaozada",
    "peonzada",
    "galhinhos",
    # erros de escrita da palavra secreta e de digitação do dataset
    "vaaca",
    "acav",
    "riavaca",
    "tertear",
    "aalada",
    "barcaza",
    "cips",
    "descapis",
    "pedaleia",
    # fora do dicionário, com hífen ou sem
    "xyzzy",
    "zzqw",
    "vaca-xyzzy",
    "xyzzy-vaca",
    "zigue-xyzzy",
    "xyzzy-zague",
    "vaca-",
    "-vaca",
    "--",
    "mais",
    "d",
    "frizinho",
    "cochoada",
    "motorada",
    "segita",
    # vazio e espaço não são palavras
    "",
    " ",
)


class CasoDoDicionario(TypedDict):
    palavra: str
    raizes: list[str]
    existe: bool


class ContratoDoDicionario(TypedDict):
    versao: int
    casos: list[CasoDoDicionario]


def gerar_contrato_do_dicionario(
    afixos: Afixos, raizes: Raizes, regionais: frozenset[str]
) -> ContratoDoDicionario:
    """Uma entrada por palavra fixa: raízes ordenadas e a resposta de `existe`, para o TypeScript comparar."""
    return {
        "versao": VERSAO_DO_CONTRATO,
        "casos": [_caso(palavra, afixos, raizes, regionais) for palavra in CASOS_DO_DICIONARIO],
    }


def _caso(palavra: str, afixos: Afixos, raizes: Raizes, regionais: frozenset[str]) -> CasoDoDicionario:
    return {
        "palavra": palavra,
        "raizes": sorted(raizes_da_palavra(palavra, afixos, raizes)),
        "existe": existe(palavra, afixos, raizes, regionais),
    }
