"""Download pelo botão "Salvar como" no Colab (limpeza-da-revisao-de-codigo, D8: sai dos três notebooks)."""

from pathlib import Path

from desenha_ml.colab import LIMITE_DO_BOTAO_EM_BYTES, baixar_com_menu


class SaidaFalsa:
    """`files.download` e `display(HTML(...))` do Colab simulados."""

    def __init__(self) -> None:
        self.baixados: list[str] = []
        self.exibidos: list[str] = []

    def baixar(self, caminho: str) -> None:
        self.baixados.append(caminho)

    def mostrar_html(self, html: str) -> None:
        self.exibidos.append(html)


def test_arquivo_pequeno_mostra_botao_que_abre_a_janela_de_salvar_como(tmp_path: Path) -> None:
    arquivo = tmp_path / "modelos_redes.zip"
    arquivo.write_bytes(b"conteudo")
    saida = SaidaFalsa()

    baixar_com_menu(arquivo, saida)

    assert len(saida.exibidos) == 1 and saida.baixados == []
    html = saida.exibidos[0]
    assert "showSaveFilePicker" in html and "modelos_redes.zip" in html
    assert "Y29udGV1ZG8=" in html  # base64 de "conteudo": o arquivo vai dentro do botão


def test_se_o_navegador_nao_abre_a_janela_o_botao_cai_no_download_normal(tmp_path: Path) -> None:
    arquivo = tmp_path / "metricas_slm.json"
    arquivo.write_bytes(b"{}")
    saida = SaidaFalsa()

    baixar_com_menu(arquivo, saida)

    assert "a.download" in saida.exibidos[0]  # plano B no próprio botão


def test_arquivo_grande_demais_para_o_botao_usa_o_download_normal(tmp_path: Path) -> None:
    arquivo = tmp_path / "grande.bin"
    arquivo.write_bytes(b"0" * 10)
    saida = SaidaFalsa()

    baixar_com_menu(arquivo, saida, limite_em_bytes=5)

    assert saida.baixados == [str(arquivo)] and saida.exibidos == []


def test_limite_do_botao_e_40_mb() -> None:
    assert LIMITE_DO_BOTAO_EM_BYTES == 40 * 1024 * 1024
