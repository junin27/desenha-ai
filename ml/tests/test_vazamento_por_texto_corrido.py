"""Requisitos "Pontuação só em posição de texto corrido" e "Palavra com hífen só se existir inteira" (D30).

Rodada 8 do 14º ciclo, 2d632162. A forma de texto corrido vale com e sem o dicionário. O hífen também: sem o
dicionário, cada parte tem de ter duas letras ou mais; com ele, a palavra tem de existir inteira ou ser verbo
com pronome oblíquo ("dá-lo").
"""

from pathlib import Path

import pytest

from desenha_ml.dicionario import Dicionario, ler_afixos, ler_raizes, ler_regionais
from desenha_ml.vazamento import vaza

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"
RETICENCIAS = chr(0x2026)
ASPAS_ABERTA = chr(0x201C)
ASPAS_FECHADA = chr(0x201D)
TRAVESSAO = chr(0x2014)


@pytest.fixture(scope="module")
def dicionario() -> Dicionario:
    return Dicionario(
        afixos=ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8")),
        raizes=ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8")),
        regionais=ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8")),
    )


# Spec vazamento-da-palavra-secreta, "Pontuação só em posição de texto corrido" (D30): vaza com e sem
# dicionário.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", f"Quem é a va{RETICENCIAS}a do pasto?"),
        ("vaca", "Quem é a va...a do pasto?"),
        ("vaca", "Quem é a va ! a! do pasto?"),
        ("cavalo", "Monta no (c-valo), sô"),
        ("cobra", '"c-bra" é o bicho, sô'),
        ("gato", "Ronrona no fel/no, sô"),
    ],
)
def test_pontuacao_so_em_posicao_de_texto_corrido_vaza(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec "Pontuação só em posição de texto corrido": pontuação de texto normal não vaza, com e sem dicionário.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("sol", "Brilha forte lá no alto (bem alto), adivinha quem é, sô?"),
        ("aranha", "Tece rede sem tear / Caçadora de padrão"),
        ("vaca", "Vem de leite e/ou pasto, sô"),
        ("vaca", "Quem mora no pasto e faz leite?"),
        ("vaca", f"{ASPAS_ABERTA}Mu{ASPAS_FECHADA}, ela diz {TRAVESSAO} e vai pro pasto{RETICENCIAS}"),
    ],
)
def test_pontuacao_de_texto_normal_nao_vaza_por_texto_corrido(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert not vaza(secreta, texto)
    assert not vaza(secreta, texto, dicionario)


# Spec "Palavra com hífen só se existir inteira" (D30): com o dicionário, partes que não formam palavra vazam.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("sol", "Quem é o l-o-s que aquece?"),
        ("vaca", "Quem é o mu-ca do pasto?"),
        ("cavalo", "Monta no cor-el, sô"),
    ],
)
def test_palavra_com_hifen_so_se_existir_inteira_vaza_com_dicionario(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert vaza(secreta, texto, dicionario)


# Spec "Palavra com hífen só se existir inteira" (D30): sem o dicionário, só partes de uma letra vazam pelo
# hífen.
def test_palavra_com_hifen_de_uma_letra_vaza_sem_dicionario() -> None:
    assert vaza("sol", "Quem é o l-o-s que aquece?")


# Spec "Palavra com hífen só se existir inteira" (D30): sem o dicionário, partes de duas letras passam pelo
# hífen.
# ("mu-ca" e "cor-el" vazam pela máscara dos sinônimos "mucca" e "corcel", por isso não entram aqui.)
@pytest.mark.parametrize(("secreta", "texto"), [("vaca", "Quem é o pa-to do pasto?")])
def test_hifen_com_partes_de_duas_letras_nao_vaza_sem_dicionario(secreta: str, texto: str) -> None:
    assert not vaza(secreta, texto)


# Spec "Palavra com hífen só se existir inteira" (D30): palavra com hífen do dicionário, ou verbo com
# pronome, passa.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "Desenha um guarda-chuva no pasto, sô"),
        ("vaca", "Olha o beija-flor no pasto, sô"),
        ("vaca", "Quem dá-lo ao pasto, sô"),
    ],
)
def test_palavra_com_hifen_inteira_do_dicionario_nao_vaza(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert not vaza(secreta, texto)
    assert not vaza(secreta, texto, dicionario)
