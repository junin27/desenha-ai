"""Spec vazamento-da-palavra-secreta: as cinco regras de disfarce (D29, rodada 7 do 14º ciclo, 2d632162).

Cada regra vale com e sem o dicionário, então cada caso roda nos dois modos.
"""

from pathlib import Path

import pytest

from desenha_ml.dicionario import Dicionario, ler_afixos, ler_raizes, ler_regionais
from desenha_ml.vazamento import vaza

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"


@pytest.fixture(scope="module")
def dicionario() -> Dicionario:
    return Dicionario(
        afixos=ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8")),
        raizes=ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8")),
        regionais=ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8")),
    )


# Spec vazamento-da-palavra-secreta, "Letra trocada por pontuação vaza" (D29).
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "va!a"),
        ("vaca", "(aca"),
        ("vaca", "v-ca"),
        ("cavalo", "cava/o"),
        ("cavalo", "Monta no cava/o, sô"),
        ("vaca", "Olha a va!a."),
        ("sol", "so!"),
        ("sol", "so("),
    ],
)
def test_letra_trocada_por_pontuacao_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec vazamento-da-palavra-secreta, "Letra trocada por pontuação vaza": fim de frase com acento não conta.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("sol", "adivinha quem é, sô?"),
        ("sol", "sô?"),
        ("sol", "sou"),
    ],
)
def test_pontuacao_de_fim_de_frase_com_acento_nao_vaza_por_mascara(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert not vaza(secreta, texto)
    assert not vaza(secreta, texto, dicionario)


# Spec vazamento-da-palavra-secreta, "Palavra secreta de trás para frente vaza" (D29).
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "a cav"),
        ("sol", "los"),
        ("leite", "e ti el"),
    ],
)
def test_palavra_secreta_de_tras_para_frente_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec vazamento-da-palavra-secreta, "Composto com a secreta vaza" (D29).
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("casa", "minicasa"),
        ("sol", "girassol"),
        ("avião", "hidroavião"),
        ("cobra", "supercobra"),
    ],
)
def test_composto_com_a_secreta_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec vazamento-da-palavra-secreta, "Diminutivo e aumentativo da secreta vazam" (D29).
def test_diminutivo_fora_do_dicionario_de_raizes_vaza(dicionario: Dicionario) -> None:
    assert vaza("lua", "luinha")
    assert vaza("lua", "luinha", dicionario)


# Spec vazamento-da-palavra-secreta, "Sinônimo e tradução da secreta vazam" (D29).
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("casa", "lar"),
        ("cobra", "serpente"),
        ("lua", "luna"),
        ("cachorro", "cão"),
        ("cachorro", "cães"),
        ("abacaxi", "ananás"),
        ("raio", "relâmpago"),
        ("violão", "violonista"),
    ],
)
def test_sinonimo_e_traducao_da_secreta_vazam(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec vazamento-da-palavra-secreta, controles das cinco regras: palavra só parecida não vaza.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("vaca", "vaga"),
        ("vaca", "Quem mora no pasto e faz leite?"),
        ("vaca", "nova casa"),
        ("cavalo", "calvo"),
        ("lua", "lula"),
        ("caminhonete", "caminhão"),
        ("violão", "violino"),
        ("celeiro", "Fui buscar a ração lá em cima do paiol"),
    ],
)
def test_palavra_so_parecida_ou_da_mesma_area_nao_vaza(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert not vaza(secreta, texto)
    assert not vaza(secreta, texto, dicionario)
