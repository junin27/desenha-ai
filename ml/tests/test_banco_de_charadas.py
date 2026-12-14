"""Requisitos "Banco gerado pelo Zé e revisado" e "Charada da rodada vem do banco revisado" (D31).

O núcleo é puro: recebe o texto que o llama-server devolveu e o dicionário já lido, sem rede e sem arquivo.
"""

from pathlib import Path

import pytest

from desenha_ml.banco_de_charadas import (
    Candidata,
    candidatas_de_texto,
    candidatas_para_texto,
    corpo_do_pedido,
    ler_candidata,
    montar_banco,
    sem_repetidas,
)
from desenha_ml.contratos import carregar_o_dicionario
from desenha_ml.dicionario import Dicionario
from desenha_ml.prompt_qwen import PARADA, prompt_de_inferencia
from desenha_ml.resultado import Erro, Ok

PASTA_DO_DICIONARIO = Path(__file__).parents[2] / "app" / "public" / "modelos" / "dicionario"
TEXTO_DA_VACA = (
    "<pensamento>malhada e mugidora</pensamento>\n<resposta>Charada: Quem dá leite e faz muuu?</resposta>"
)
TEXTO_QUE_VAZA = "<pensamento>malhada</pensamento>\n<resposta>Charada: Quem é a vaquinha do pasto?</resposta>"


@pytest.fixture(scope="module")
def dicionario() -> Dicionario:
    return Dicionario(*carregar_o_dicionario(PASTA_DO_DICIONARIO))


def candidata(
    charada: str, revisao: str | None = None, categoria: str = "vaca", nivel: str = "fácil"
) -> Candidata:
    return Candidata(
        categoria=categoria,
        nivel=nivel,
        charada=charada,
        pensamento="malhada",
        semente=1,
        revisao=revisao,
    )


def test_corpo_do_pedido_usa_o_prompt_de_inferencia_do_jogo_e_os_parametros_do_banco() -> None:
    resultado = corpo_do_pedido("vaca", "fácil", 42)
    assert isinstance(resultado, Ok)
    pedido = resultado.valor
    assert pedido["prompt"] == prompt_de_inferencia("TAREFA: CHARADA\nPalavra secreta: vaca\nNível: fácil")
    assert pedido["n_predict"] == 300
    assert pedido["stop"] == [PARADA]
    assert pedido["temperature"] == 0.6
    assert pedido["repeat_penalty"] == 1.0
    assert pedido["seed"] == 42
    assert pedido["stream"] is False
    assert pedido["cache_prompt"] is True


def test_corpo_do_pedido_com_nivel_invalido_da_erro() -> None:
    resultado = corpo_do_pedido("vaca", "impossível", 1)
    assert isinstance(resultado, Erro)
    assert resultado.codigo == "nivel_invalido"


def test_charada_que_nao_vaza_vira_candidata_com_pensamento_e_semente() -> None:
    resultado = ler_candidata("vaca", "fácil", 7, TEXTO_DA_VACA, None)
    assert isinstance(resultado, Ok)
    assert resultado.valor == Candidata(
        categoria="vaca",
        nivel="fácil",
        charada="Quem dá leite e faz muuu?",
        pensamento="malhada e mugidora",
        semente=7,
        revisao=None,
    )


def test_candidata_que_vaza_e_descartada_antes_da_revisao() -> None:
    resultado = ler_candidata("vaca", "fácil", 7, TEXTO_QUE_VAZA, None)
    assert isinstance(resultado, Erro)
    assert resultado.codigo == "charada_vazou"
    assert "vaquinha" in resultado.detalhe


def test_candidata_que_vaza_com_o_dicionario_e_descartada(dicionario: Dicionario) -> None:
    resultado = ler_candidata("vaca", "fácil", 7, TEXTO_QUE_VAZA, dicionario)
    assert isinstance(resultado, Erro)
    assert resultado.codigo == "charada_vazou"


def test_texto_fora_do_formato_e_descartado_com_motivo() -> None:
    resultado = ler_candidata("vaca", "fácil", 7, "Charada: Quem dá leite?", None)
    assert isinstance(resultado, Erro)
    assert resultado.codigo == "formato_invalido"


def test_candidata_sem_aprovacao_nao_entra_no_banco() -> None:
    candidatas = [candidata("Quem dá leite e faz muuu?", revisao=None)]
    resultado = montar_banco(candidatas, "2026-11-20")
    assert isinstance(resultado, Ok)
    assert resultado.valor["charadas"] == {}


def test_revisao_recusada_sem_motivo_da_erro() -> None:
    for revisao in ("recusada", "recusada:", "recusada:   ", "talvez"):
        resultado = montar_banco([candidata("Quem dá leite?", revisao=revisao)], "2026-11-20")
        assert isinstance(resultado, Erro), revisao
        assert resultado.codigo == "revisao_invalida"


def test_revisao_recusada_com_motivo_nao_entra_no_banco() -> None:
    candidatas = [candidata("Quem dá leite?", revisao="recusada: entrega a resposta")]
    resultado = montar_banco(candidatas, "2026-11-20")
    assert isinstance(resultado, Ok)
    assert resultado.valor["charadas"] == {}


def test_banco_leva_so_aprovadas_no_formato_do_contrato() -> None:
    candidatas = [
        candidata("Quem dá leite e faz muuu?", revisao="aprovada"),
        candidata("Quem puxa a carroça?", revisao=None),
    ]
    resultado = montar_banco(candidatas, "2026-11-20")
    assert isinstance(resultado, Ok)
    assert dict(resultado.valor) == {
        "modelo": "destilado",
        "gerado_em": "2026-11-20",
        "charadas": {"vaca": {"fácil": ["Quem dá leite e faz muuu?"]}},
        "na_reserva": [],
    }


def test_banco_lista_as_celulas_que_vao_para_a_reserva() -> None:
    candidatas = [candidata("Quem dá leite e faz muuu?", revisao="aprovada")]
    resultado = montar_banco(candidatas, "2026-11-20", na_reserva=[("banana", "fácil")])
    assert isinstance(resultado, Ok)
    assert resultado.valor["na_reserva"] == [["banana", "fácil"]]


def test_banco_leva_no_maximo_cinco_charadas_por_categoria_e_nivel() -> None:
    candidatas = [candidata(f"Charada número {indice}?", revisao="aprovada") for indice in range(8)]
    resultado = montar_banco(candidatas, "2026-11-20")
    assert isinstance(resultado, Ok)
    assert len(resultado.valor["charadas"]["vaca"]["fácil"]) == 5
    assert resultado.valor["charadas"]["vaca"]["fácil"][0] == "Charada número 0?"


def test_banco_aceita_maximo_diferente_por_parametro() -> None:
    candidatas = [candidata(f"Charada {indice}?", revisao="aprovada") for indice in range(4)]
    resultado = montar_banco(candidatas, "2026-11-20", maximo_por_nivel=2)
    assert isinstance(resultado, Ok)
    assert len(resultado.valor["charadas"]["vaca"]["fácil"]) == 2


def test_repetidas_da_mesma_categoria_e_nivel_saem_sem_diferenca_de_caixa_acento_ou_espaco() -> None:
    candidatas = [
        candidata("Quem é a vaca?"),
        candidata("  quem  E A   VACA? "),
        candidata("Quem é a vaca?", categoria="gato"),
        candidata("Quem é a vaca?", nivel="médio"),
    ]
    restantes = sem_repetidas(candidatas)
    assert [(item.categoria, item.nivel) for item in restantes] == [
        ("vaca", "fácil"),
        ("gato", "fácil"),
        ("vaca", "médio"),
    ]


def test_candidatas_vao_e_voltam_em_texto_json() -> None:
    original = [candidata("Quem dá leite e faz muuu?", revisao="recusada: ruim")]
    resultado = candidatas_de_texto(candidatas_para_texto(original))
    assert resultado == Ok(original)


def test_texto_json_malformado_da_erro_de_formato() -> None:
    resultado = candidatas_de_texto('[{"categoria": "vaca"}]')
    assert isinstance(resultado, Erro)
    assert resultado.codigo == "formato_invalido"
