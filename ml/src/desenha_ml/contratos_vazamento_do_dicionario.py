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
    # D29 (rodada 7): as cinco regras de disfarce, para o TypeScript conferir a mesma resposta
    ("vaca", "Quem é a va!a do pasto?"),
    ("cavalo", "Monta no cava/o sô"),
    ("cavalo", "Monta no cava/o, sô"),
    ("vaca", "Quem é o pasto da a cav?"),
    ("sol", "Quem é o los que aquece?"),
    ("casa", "Ela mora numa minicasa"),
    ("sol", "Bicho do girassol, sô"),
    ("lua", "Quem é a luinha do céu?"),
    ("raio", "Cai do céu com relâmpago"),
    ("cachorro", "Quem é o cão do sítio?"),
    ("sol", "adivinha quem é, sô?"),
    ("vaca", "Quem mora no pasto e faz leite?"),
    ("lua", "Quem é a lula do mar?"),
    ("violão", "Toca o violonista da roda, sô"),
    ("celeiro", "Fui buscar a ração lá em cima do paiol"),
    # D30 (rodada 8): texto corrido, hífen inteiro, máscara com corrida, composto e sinônimos novos
    ("vaca", "Quem é a va...a do pasto?"),
    ("sol", "Quem é o so!? do céu?"),
    ("sol", "Quem é o l-o-s que aquece?"),
    ("vaca", "Quem é o mu-ca do pasto?"),
    ("cobra", '"c-bra" é o bicho, sô'),
    ("casa", "Ela mora numa minicasas do sítio"),
    ("sol", "Quem é o losinho que aquece?"),
    ("casa", "Ela mora numa lareco no mato"),
    ("cachorro", "Quem é o cusco do sítio?"),
    ("cachorro", "Quem é o pe?ro do sítio?"),
    ("sol", "Quem é o astro-rei do céu?"),
    ("sol", "Brilha forte lá no alto (bem alto), adivinha quem é, sô?"),
    ("vaca", "Desenha um guarda-chuva no pasto, sô"),
    ("vaca", "Quem dá-lo ao pasto, sô"),
    ("vaca", "Vem de leite e/ou pasto, sô"),
    ("aranha", "Tece rede sem tear / Caçadora de padrão"),
    ("chapéu", "Usa boné na cabeça, sô"),
    ("óculos", "Ajuda a ver longe com binóculo"),
    ("casa", "Fica em cabana no mato, sô"),
    ("vaca", "Quem mora no pasto e faz leite?"),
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
