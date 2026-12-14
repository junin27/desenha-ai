"""Requisito "Banco gerado pelo Zé e revisado" (D31): revisão registrada por arquivo e células completadas."""

from desenha_ml.banco_de_charadas import Candidata
from desenha_ml.banco_de_charadas_revisao import (
    aplicar_revisoes,
    celulas_a_completar,
    celulas_sem_aprovada,
    chave_da_candidata,
    proxima_semente,
)
from desenha_ml.resultado import Erro, Ok


def _candidata(categoria: str, nivel: str, semente: int, revisao: str | None = None) -> Candidata:
    return Candidata(categoria, nivel, f"Charada {semente}?", "pensei", semente, revisao)


def test_chave_da_candidata_junta_categoria_nivel_e_semente() -> None:
    assert chave_da_candidata(_candidata("vaca", "fácil", 3)) == "vaca|fácil|3"


def test_aplicar_revisoes_grava_a_revisao_em_cada_candidata_citada() -> None:
    candidatas = [_candidata("vaca", "fácil", 0), _candidata("vaca", "fácil", 1)]
    revisadas = aplicar_revisoes(
        candidatas, {"vaca|fácil|0": "aprovada", "vaca|fácil|1": "recusada: confusa"}
    )
    assert isinstance(revisadas, Ok)
    assert [candidata.revisao for candidata in revisadas.valor] == ["aprovada", "recusada: confusa"]


def test_aplicar_revisoes_mantem_a_revisao_de_quem_nao_foi_citado() -> None:
    candidatas = [_candidata("vaca", "fácil", 0, "aprovada"), _candidata("vaca", "fácil", 1)]
    revisadas = aplicar_revisoes(candidatas, {"vaca|fácil|1": "recusada: vaga"})
    assert isinstance(revisadas, Ok)
    assert revisadas.valor[0].revisao == "aprovada"


def test_cenario_revisao_de_candidata_que_nao_existe_recusa_tudo_e_diz_qual() -> None:
    revisadas = aplicar_revisoes([_candidata("vaca", "fácil", 0)], {"vaca|fácil|9": "aprovada"})
    assert isinstance(revisadas, Erro)
    assert revisadas.codigo == "revisao_invalida"
    assert "vaca|fácil|9" in revisadas.detalhe


def test_aplicar_revisoes_recusa_revisao_recusada_sem_motivo() -> None:
    revisadas = aplicar_revisoes([_candidata("vaca", "fácil", 0)], {"vaca|fácil|0": "recusada:  "})
    assert isinstance(revisadas, Erro)
    assert revisadas.codigo == "revisao_invalida"


def test_cenario_celula_sem_aprovada_e_completada() -> None:
    candidatas = [
        _candidata("vaca", "fácil", 0, "aprovada"),
        _candidata("vaca", "médio", 1, "recusada: vaga"),
        _candidata("vaca", "difícil", 2),
    ]
    faltam = celulas_a_completar(candidatas, ["vaca", "gato"], ("fácil", "médio", "difícil"))
    assert faltam == [("vaca", "médio"), ("gato", "fácil"), ("gato", "médio"), ("gato", "difícil")]


def test_proxima_semente_vem_depois_da_maior_ja_usada() -> None:
    assert proxima_semente([_candidata("vaca", "fácil", 7), _candidata("gato", "fácil", 42)]) == 43
    assert proxima_semente([]) == 0


def test_cenario_celula_sem_aprovada_vai_para_a_reserva() -> None:
    candidatas = [
        _candidata("banana", "médio", 0, "aprovada"),
        _candidata("banana", "fácil", 1, "recusada: casca vermelha"),
        _candidata("banana", "difícil", 2),
    ]
    vazias = celulas_sem_aprovada(candidatas, ["banana"], ("fácil", "médio", "difícil"))
    assert vazias == [("banana", "fácil"), ("banana", "difícil")]
