"""O .gitignore ignora as pastas geradas da raiz, não o código (change correcoes-da-revisao-de-codigo, D5).

A regra solta `demo/` também pegava `ml/src/desenha_ml/demo/`: um módulo novo ali ficava fora dos commits.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[2]
GIT = shutil.which("git")


def _ignorado(caminho: str) -> bool:
    assert GIT is not None
    resultado = subprocess.run([GIT, "check-ignore", "-q", "--no-index", caminho], cwd=RAIZ, check=False)
    return resultado.returncode == 0


@pytest.mark.skipif(GIT is None, reason="git não instalado")
@pytest.mark.parametrize(
    "caminho",
    ["ml/src/desenha_ml/demo/modulo_novo.py", "ml/src/desenha_ml/modelos/modulo_novo.py"],
)
def test_codigo_em_pasta_demo_ou_modelos_nao_e_ignorado(caminho: str) -> None:
    assert not _ignorado(caminho)


@pytest.mark.skipif(GIT is None, reason="git não instalado")
@pytest.mark.parametrize(
    "caminho",
    [
        "demo/perfil/x",
        "modelos/ze.gguf",
        "modelos/x.json",
        "app/public/modelos/vitrine_tracos.json",
        "app/public/modelos/ficha_da_vitrine.json",
    ],
)
def test_pastas_geradas_continuam_ignoradas(caminho: str) -> None:
    assert _ignorado(caminho)
