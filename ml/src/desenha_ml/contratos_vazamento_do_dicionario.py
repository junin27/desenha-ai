"""Gera `contratos/vazamento_do_dicionario.json`: a resposta de `vaza` com o dicionário, para o TypeScript.

D28 do 14º ciclo; a regra do dicionário fica em `desenha_ml.vazamento_do_dicionario`.
"""

from typing import TypedDict

from desenha_ml.dicionario import Dicionario
from desenha_ml.vazamento import vaza

VERSAO_DO_CONTRATO = 1

# Casos fixos: palavra secreta escrita errada, flexão, regional, elisão, sem acento e charadas limpas. A lista
# é do contrato, então o TypeScript confere exatamente estes pares; mudar a lista muda o contrato.
CASOS_DE_VAZAMENTO_COM_DICIONARIO: tuple[tuple[str, str], ...] = (
    ("vaca", "Quem é a vaaca do pasto?"),
    ("vaca", "Quem é a acav do pasto?"),
    ("vaca", "Quem é a riavaca do pasto?"),
    ("vaca", "Quem é o v(ca do pasto?"),
    ("vaca", "Quem é o v 4 c 4 do pasto?"),
    ("vaca", "Quem são as vacas do pasto?"),
    ("vaca", "Quem é a vaquinha?"),
    ("vaca", "Quem é o xyzzy do pasto?"),
    ("vaca", "Nao e peao, mas e bão demais, sô"),
    ("vaca", "Bebe d'água e dá leite, sô"),
    ("vaca", "Tem leite e pasto, sô"),
    ("cabeça", "Pensa com a cabeca, sô"),
    ("xícara de café", "Tomo café na xícara do vovô"),
    ("xícara de café", "Tomo chá numa caneca de louça"),
)


class CasoDeVazamentoComDicionario(TypedDict):
    secreta: str
    texto: str
    vaza: bool


class ContratoDoVazamentoComDicionario(TypedDict):
    versao: int
    casos: list[CasoDeVazamentoComDicionario]


def gerar_contrato_do_vazamento_com_dicionario(dicionario: Dicionario) -> ContratoDoVazamentoComDicionario:
    """Uma entrada por par fixo, com a resposta de `vaza` com o dicionário, para o TypeScript comparar."""
    return {
        "versao": VERSAO_DO_CONTRATO,
        "casos": [
            {"secreta": secreta, "texto": texto, "vaza": vaza(secreta, texto, dicionario)}
            for secreta, texto in CASOS_DE_VAZAMENTO_COM_DICIONARIO
        ],
    }
