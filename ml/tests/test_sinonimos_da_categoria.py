"""Spec vazamento-da-palavra-secreta, "Sinônimo e tradução da secreta vazam" (D29).

`contratos/sinonimos_da_categoria.json` é gerado pelo Python; o TypeScript confere a mesma lista.
"""

import json
from pathlib import Path

CONTRATO_VERSIONADO = Path(__file__).parents[2] / "contratos" / "sinonimos_da_categoria.json"


def test_sinonimo_e_traducao_da_secreta_contrato_versionado_esta_atualizado() -> None:
    from desenha_ml.contratos_sinonimos import gerar_contrato_dos_sinonimos

    gerado = gerar_contrato_dos_sinonimos()
    versionado = json.loads(CONTRATO_VERSIONADO.read_text(encoding="utf8"))
    assert versionado == json.loads(json.dumps(gerado, ensure_ascii=False))


def test_sinonimo_e_traducao_da_secreta_celeiro_nao_lista_paiol_nem_tulha() -> None:
    from desenha_ml.sinonimos_da_categoria import sinonimos_de

    assert "paiol" not in sinonimos_de("celeiro")
    assert "tulha" not in sinonimos_de("celeiro")


def test_sinonimo_e_traducao_da_secreta_violao_lista_violonista() -> None:
    from desenha_ml.sinonimos_da_categoria import sinonimos_de

    assert "violonista" in sinonimos_de("violão")
