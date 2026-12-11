"""Gera `contratos/sinonimos_da_categoria.json`: a lista de sinônimos de cada categoria, para o TypeScript.

D29; a lista fica em `desenha_ml.sinonimos_da_categoria` e a regra em `desenha_ml.vazamento_por_disfarce`.
"""

from typing import TypedDict

from desenha_ml.sinonimos_da_categoria import SINONIMOS_DA_CATEGORIA

VERSAO_DO_CONTRATO = 1


class ContratoDosSinonimos(TypedDict):
    versao: int
    categorias: dict[str, list[str]]


def gerar_contrato_dos_sinonimos() -> ContratoDosSinonimos:
    """Uma entrada por categoria, na ordem do Python; o TypeScript confere que a constante é igual."""
    return {
        "versao": VERSAO_DO_CONTRATO,
        "categorias": {categoria: list(sinonimos) for categoria, sinonimos in SINONIMOS_DA_CATEGORIA.items()},
    }
