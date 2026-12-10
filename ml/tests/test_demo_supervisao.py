"""Requisito "Servidor opcional não derruba o jogo" (spec inicializacao-da-demo, 0d49cd42, 13º ciclo)."""

from desenha_ml.demo.configuracao import PORTA_DO_BASE, PORTA_DO_DESTILADO
from desenha_ml.demo.supervisao import supervisar


def test_servidor_base_que_cai_nao_encerra_o_jogo() -> None:
    """Requisito "Servidor opcional não derruba o jogo": a 8081 caiu, a 8080 segue servindo o jogo."""
    supervisao = supervisar({PORTA_DO_DESTILADO: True, PORTA_DO_BASE: False}, PORTA_DO_DESTILADO)

    assert supervisao.encerrar_a_demo is False
    assert supervisao.opcionais_caidos == (PORTA_DO_BASE,)


def test_servidor_destilado_que_cai_encerra_a_demo() -> None:
    supervisao = supervisar({PORTA_DO_DESTILADO: False, PORTA_DO_BASE: True}, PORTA_DO_DESTILADO)

    assert supervisao.encerrar_a_demo is True
    assert supervisao.opcionais_caidos == ()


def test_tudo_vivo_nao_encerra_nem_avisa() -> None:
    supervisao = supervisar({PORTA_DO_DESTILADO: True, PORTA_DO_BASE: True}, PORTA_DO_DESTILADO)

    assert supervisao.encerrar_a_demo is False
    assert supervisao.opcionais_caidos == ()


def test_destilado_ausente_do_mapa_encerra_a_demo_por_seguranca() -> None:
    supervisao = supervisar({PORTA_DO_BASE: True}, PORTA_DO_DESTILADO)

    assert supervisao.encerrar_a_demo is True


def test_navegador_fechado_durante_a_demo_encerra_a_demo() -> None:
    """Requisito "Navegador do quiosque encerrado com o lançador" (14º ciclo, 8daad04f): navegador que sai encerra."""
    supervisao = supervisar(
        {PORTA_DO_DESTILADO: True, PORTA_DO_BASE: True}, PORTA_DO_DESTILADO, navegador_vivo=False
    )

    assert supervisao.encerrar_a_demo is True
    assert supervisao.navegador_fechou is True
    assert supervisao.servidor_essencial_caiu is False


def test_servidor_destilado_caido_e_navegador_fechado_marcam_os_dois() -> None:
    supervisao = supervisar({PORTA_DO_DESTILADO: False}, PORTA_DO_DESTILADO, navegador_vivo=False)

    assert supervisao.servidor_essencial_caiu is True
    assert supervisao.navegador_fechou is True


def test_navegador_vivo_nao_marca_fechamento() -> None:
    supervisao = supervisar({PORTA_DO_DESTILADO: True}, PORTA_DO_DESTILADO)

    assert supervisao.navegador_fechou is False
