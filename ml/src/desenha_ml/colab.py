"""Download dos resultados no Colab por um botão "Salvar como" (change limpeza-da-revisao-de-codigo, D8).

Antes era um bloco copiado nos três notebooks e testado só no primeiro. Aqui é a casca do notebook:
lê o arquivo e mostra o HTML. O Colab só é importado dentro de `_SaidaDoColab`, então o pacote continua
sem depender dele, e os testes passam uma `SaidaDoNotebook` falsa.

Exemplo (no Colab, depois do `pip install` do pacote):
    >>> from desenha_ml.colab import baixar_com_menu
    >>> # baixar_com_menu("/content/modelos_redes.zip")
"""

import base64
from pathlib import Path
from typing import Protocol

# O arquivo vai dentro do botão; acima disso usa o download normal.
LIMITE_DO_BOTAO_EM_BYTES = 40 * 1024 * 1024
BYTES_POR_MB = 1e6


class SaidaDoNotebook(Protocol):
    """O que o download precisa do Colab: o download normal e a exibição de HTML na célula."""

    def baixar(self, caminho: str) -> None: ...

    def mostrar_html(self, html: str) -> None: ...


MODELO_DO_BOTAO = """
<button id="salvar" style="padding:8px 14px;font-size:14px;cursor:pointer">
💾 Salvar __NOME__ (__TAMANHO__ MB) em…</button>
<span id="aviso" style="margin-left:10px"></span>
<script>
const nome = "__NOME__";
const blob = new Blob([Uint8Array.from(atob("__DADOS__"), c => c.charCodeAt(0))]);
const aviso = (texto) => { document.getElementById("aviso").textContent = texto; };
document.getElementById("salvar").onclick = async () => {
  try {
    const destino = await window.showSaveFilePicker({suggestedName: nome});
    const escrita = await destino.createWritable();
    await escrita.write(blob);
    await escrita.close();
    aviso("Salvo.");
  } catch (erro) {
    if (erro.name === "AbortError") { aviso("Cancelado."); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    a.click();
    aviso("Seu navegador não abriu a janela de escolha; baixei pelo método normal.");
  }
};
</script>
"""


class _SaidaDoColab:
    def baixar(self, caminho: str) -> None:
        from google.colab import files  # noqa: PLC0415 - só existe no Colab

        files.download(caminho)

    def mostrar_html(self, html: str) -> None:
        from IPython.display import HTML, display  # noqa: PLC0415 - só existe no Colab

        display(HTML(html))


def saida_do_colab() -> SaidaDoNotebook:
    """A saída real: `files.download` e `display(HTML(...))` do Colab."""
    return _SaidaDoColab()


def baixar_com_menu(
    caminho: str | Path,
    saida: SaidaDoNotebook | None = None,
    *,
    limite_em_bytes: int = LIMITE_DO_BOTAO_EM_BYTES,
) -> None:
    """Mostra um botão que abre a janela "Salvar como" para escolher onde guardar o arquivo.

    Funciona no Chrome e no Edge; em outro navegador (ou se ele bloquear a janela dentro do Colab) o botão
    baixa pelo método normal. Arquivos grandes demais para ir dentro do botão usam o download normal.
    """
    arquivo = Path(caminho)
    destino = saida or saida_do_colab()
    tamanho = arquivo.stat().st_size
    if tamanho > limite_em_bytes:
        print(f"{arquivo.name} é grande ({tamanho / BYTES_POR_MB:.0f} MB): download normal.")
        destino.baixar(str(arquivo))
        return
    dados = base64.b64encode(arquivo.read_bytes()).decode()
    botao = (
        MODELO_DO_BOTAO.replace("__NOME__", arquivo.name)
        .replace("__TAMANHO__", f"{tamanho / BYTES_POR_MB:.1f}")
        .replace("__DADOS__", dados)
    )
    destino.mostrar_html(botao)
