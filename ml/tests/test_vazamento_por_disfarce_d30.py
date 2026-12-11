"""Requisitos do D30 sobre as regras de disfarce (rodada 8 do 14º ciclo, 2d632162).

Máscara com corrida de pontuação e nos sinônimos; composto flexionado e inversão de derivado; sinônimos
regionais,
tipos do objeto e sufixos novos. Cada caso roda com e sem o dicionário, como no D29.
"""

from pathlib import Path

import pytest

from desenha_ml.dicionario import Dicionario, ler_afixos, ler_raizes, ler_regionais
from desenha_ml.sinonimos_da_categoria import SINONIMOS_DA_CATEGORIA
from desenha_ml.vazamento import vaza

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"
RETICENCIAS = chr(0x2026)


@pytest.fixture(scope="module")
def dicionario() -> Dicionario:
    return Dicionario(
        afixos=ler_afixos((PASTA_DO_DICIONARIO / "pt_BR.aff").read_text(encoding="utf8")),
        raizes=ler_raizes((PASTA_DO_DICIONARIO / "pt_BR.dic").read_text(encoding="utf8")),
        regionais=ler_regionais((PASTA_DO_DICIONARIO / "regionais.txt").read_text(encoding="utf8")),
    )


# Spec "Máscara com corrida de pontuação e nos sinônimos" (D30): corrida de pontuação conta como uma posição.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("sol", "Quem é o so!? do céu?"),
        ("sol", "Quem é o so?. do céu?"),
        ("vaca", f"Quem é a va{RETICENCIAS}a do pasto?"),
        ("vaca", "Quem é a va...a do pasto?"),
    ],
)
def test_mascara_com_corrida_de_pontuacao_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec "Máscara com corrida de pontuação e nos sinônimos" (D30): a máscara também vale para sinônimos de 3+
# letras.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [("cachorro", "Quem é o pe?ro do sítio?"), ("gato", "Ronrona no fel/no, sô")],
)
def test_mascara_nos_sinonimos_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec "Máscara com corrida de pontuação e nos sinônimos" (D30) e regra do acento da D29: "sô?" não é máscara.
def test_mascara_com_corrida_respeita_o_fim_de_frase_com_acento(dicionario: Dicionario) -> None:
    assert not vaza("sol", "adivinha quem é, sô?")
    assert not vaza("sol", "adivinha quem é, sô?", dicionario)


# Spec "Composto flexionado e inversão de derivado vazam" (D30): composto no plural e inversão com diminutivo.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("casa", "Ela mora numa minicasas do sítio"),
        ("vaca", "Ela tem minivacas no pasto"),
        ("sol", "Quem é o losinho que aquece?"),
    ],
)
def test_composto_flexionado_e_inversao_de_derivado_vazam(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec "Sinônimos regionais, tipos do objeto e sufixos novos" (D30): regional, tipo e sufixo novo vazam.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("cachorro", "Quem é o cusco do sítio?"),
        ("cobra", "Quem é a naja do capim?"),
        ("chapéu", "Põe a cartola na cabeça, sô"),
        ("sol", "Quem é o astro-rei do céu?"),
        ("casa", "Ela mora numa lareco no mato"),
        ("casa", "Ela mora numa larucho no mato"),
    ],
)
def test_sinonimos_regionais_tipos_do_objeto_e_sufixos_novos_vazam(
    secreta: str, texto: str, dicionario: Dicionario
) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)


# Spec "Sinônimos regionais, tipos do objeto e sufixos novos" (D30): palavra de objeto diferente da mesma
# área passa.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("chapéu", "Usa boné na cabeça, sô"),
        ("óculos", "Ajuda a ver longe com binóculo"),
        ("casa", "Fica em cabana no mato, sô"),
    ],
)
def test_objeto_diferente_da_mesma_area_nao_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert not vaza(secreta, texto)
    assert not vaza(secreta, texto, dicionario)


# Spec "Sinônimos regionais, tipos do objeto e sufixos novos" (D30): a lista do Python traz os itens novos.
@pytest.mark.parametrize(
    ("categoria", "sinonimo"),
    [
        ("cachorro", "cusco"),
        ("cavalo", "rocim"),
        ("cobra", "naja"),
        ("sol", "astro-rei"),
        ("chapéu", "cartola"),
    ],
)
def test_sinonimos_regionais_e_tipos_entram_na_lista(categoria: str, sinonimo: str) -> None:
    assert sinonimo in SINONIMOS_DA_CATEGORIA[categoria]


# Spec "Sinônimo e tradução da secreta vazam" (D29/D30): a raiz do sinônimo no dicionário só vale quando é o
# próprio sinônimo; verbo comum que divide raiz com ele ("sabe" e sabiá, "fala" e falò, "mora" e morada,
# "pescar" e pescado) não entrega a resposta.
@pytest.mark.parametrize(
    ("secreta", "texto"),
    [
        ("passarinho", "Quem sabe cantar de manhã, sô?"),
        ("passarinho", "Você sabia que ele canta no galho?"),
        ("fogueira", "Quem fala alto no frio da noite?"),
        ("fogueira", "Eu falo do calor no meio do terreiro."),
        ("casa", "Onde a gente mora, sô?"),
        ("peixe", "Vive na água e a gente vai pescar, sô."),
        ("bicicleta", "Vou revelar: tem duas rodas."),
    ],
)
def test_verbo_comum_com_raiz_de_sinonimo_nao_vaza(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert not vaza(secreta, texto)
    assert not vaza(secreta, texto, dicionario)


# Spec "Sinônimo e tradução da secreta vazam" (rodada 9, D31): "anana" para abacaxi e "plane" para avião.
@pytest.mark.parametrize(
    ("secreta", "texto"), [("abacaxi", "É uma anana do sítio."), ("avião", "Quem é o plane do céu?")]
)
def test_anana_e_plane_vazam(secreta: str, texto: str, dicionario: Dicionario) -> None:
    assert vaza(secreta, texto)
    assert vaza(secreta, texto, dicionario)
