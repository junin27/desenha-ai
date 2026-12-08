"""SHA-256 das linhas do Quick Draw lidas por categoria (change correcoes-da-passada-2-do-mantis, D16).

O arquivo de cada categoria tem centenas de MB e o treino lê só o começo, então o SHA cobre as linhas lidas
até juntar a quantidade pedida. Gerado com rede por `scripts/gerar_manifesto_quickdraw.py`; não edite à mão.
"""

from collections.abc import Mapping

ManifestoDoQuickDraw = Mapping[str, Mapping[int, str]]
"""Categoria em inglês → quantidade de desenhos → SHA-256 das linhas lidas (9000 no treino, 300 no ensaio)."""

SHA256_DO_QUICKDRAW: ManifestoDoQuickDraw = {}

FIM_DE_LINHA = chr(10)
CABECALHO_DO_ARQUIVO = (
    "from collections.abc import Mapping",
    "",
    "ManifestoDoQuickDraw = Mapping[str, Mapping[int, str]]",
    "",
)


def texto_do_manifesto(manifesto: ManifestoDoQuickDraw) -> str:
    """Código Python com o dicionário do manifesto, que o gerador grava no lugar do dicionário vazio.

    >>> "SHA256_DO_QUICKDRAW" in texto_do_manifesto({"sun": {300: "0" * 64}})
    True
    """
    linhas = [f"    {categoria!r}: {_shas_em_texto(shas)}," for categoria, shas in sorted(manifesto.items())]
    corpo = ["SHA256_DO_QUICKDRAW: ManifestoDoQuickDraw = {", *linhas, "}", ""]
    return FIM_DE_LINHA.join([*CABECALHO_DO_ARQUIVO, *corpo])


def _shas_em_texto(shas: Mapping[int, str]) -> str:
    pares = ", ".join(f"{quantidade}: {sha!r}" for quantidade, sha in sorted(shas.items()))
    return "{" + pares + "}"
