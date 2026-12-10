"""Requisitos "Políticas do navegador do quiosque" (spec inicializacao-da-demo, 0cebfcf8, D23).

O registro é um dublê em memória (registro_falso.py): o teste nunca escreve no registro desta máquina.
"""

from registro_falso import RegistroEmMemoria

from desenha_ml.demo.configuracao import HOST_LOCAL, PORTA_DO_DESTILADO
from desenha_ml.demo.politicas import aplicar_politicas, politicas_faltando, remover_politicas

CHAVE_DO_CHROME = r"Software\Policies\Google\Chrome"
CHAVE_DO_EDGE = r"Software\Policies\Microsoft\Edge"
CHAVE_DA_LISTA_DE_BLOQUEIO = CHAVE_DO_CHROME + r"\URLBlocklist"
CHAVE_DA_LISTA_DE_PERMISSAO = CHAVE_DO_CHROME + r"\URLAllowlist"
ENDERECO_DO_JOGO = f"http://{HOST_LOCAL}:{PORTA_DO_DESTILADO}/*"
ENDERECO_DO_JOGO_POR_NOME = f"http://localhost:{PORTA_DO_DESTILADO}/*"


def test_politicas_do_quiosque_bloqueiam_ferramentas_downloads_e_impressao() -> None:
    """Requisito "Políticas do navegador do quiosque": ferramentas, downloads e impressão bloqueados."""
    registro = RegistroEmMemoria()

    aplicar_politicas(registro)

    for chave in (CHAVE_DO_CHROME, r"Software\Policies\Microsoft\Edge"):
        assert registro.ler(chave, "DeveloperToolsAvailability") == 2
        assert registro.ler(chave, "DownloadRestrictions") == 3
        assert registro.ler(chave, "PrintingEnabled") == 0
    assert registro.ler(CHAVE_DA_LISTA_DE_BLOQUEIO, "1") == "*"
    assert registro.ler(CHAVE_DA_LISTA_DE_PERMISSAO, "1") == ENDERECO_DO_JOGO
    assert registro.ler(CHAVE_DA_LISTA_DE_PERMISSAO, "2") == ENDERECO_DO_JOGO_POR_NOME


def test_politicas_aplicadas_aparecem_na_conferencia() -> None:
    """Requisito "Políticas do navegador do quiosque": a conferência lista o que falta, depois nada."""
    registro = RegistroEmMemoria()
    assert "Chrome: DeveloperToolsAvailability" in politicas_faltando(registro)
    assert "Edge: URLAllowlist" in politicas_faltando(registro)

    aplicar_politicas(registro)

    assert politicas_faltando(registro) == []


def test_politicas_removidas_somem_e_as_outras_chaves_nao_mudam() -> None:
    """Requisito "Políticas do navegador do quiosque": remover apaga só as gravadas pelo script."""
    registro = RegistroEmMemoria(
        {
            (CHAVE_DO_CHROME, "HomepageLocation"): "https://exemplo.test",
            (CHAVE_DA_LISTA_DE_BLOQUEIO, "9"): "http://outro.test/*",
        }
    )
    aplicar_politicas(registro)

    remover_politicas(registro)

    assert registro.ler(CHAVE_DO_CHROME, "DeveloperToolsAvailability") is None
    assert registro.ler(CHAVE_DO_CHROME, "HomepageLocation") == "https://exemplo.test"
    assert registro.ler(CHAVE_DA_LISTA_DE_BLOQUEIO, "1") is None
    assert registro.ler(CHAVE_DA_LISTA_DE_BLOQUEIO, "9") == "http://outro.test/*"
    assert CHAVE_DA_LISTA_DE_BLOQUEIO not in registro.chaves_apagadas
    assert CHAVE_DA_LISTA_DE_PERMISSAO in registro.chaves_apagadas


def test_remover_sem_politicas_gravadas_nao_quebra() -> None:
    registro = RegistroEmMemoria()

    remover_politicas(registro)

    assert politicas_faltando(registro) != []


def test_politicas_faltando_do_navegador_escolhido_ignora_o_outro() -> None:
    """Requisito "Políticas do navegador do quiosque" (14º ciclo, 0cebfcf8): o lançador confere só o que abrirá."""
    registro = RegistroEmMemoria()
    aplicar_politicas(registro)
    registro.apagar(CHAVE_DO_CHROME, "PrintingEnabled")

    faltando_no_chrome = politicas_faltando(registro, "Chrome")

    assert faltando_no_chrome == ["Chrome: PrintingEnabled"]
    assert politicas_faltando(registro, "Edge") == []
