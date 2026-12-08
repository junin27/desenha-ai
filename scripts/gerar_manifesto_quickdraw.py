"""Gera o manifesto SHA-256 do Quick Draw (change correcoes-da-passada-2-do-mantis, D16). Precisa de rede.

Lê o começo do arquivo de cada categoria (até 9000 desenhos do treino e 300 do ensaio) e grava o SHA-256 das
linhas lidas em ml/src/desenha_ml/manifesto_quickdraw.py. Rode uma vez, de projeto_final/:
    ml/.venv/Scripts/python scripts/gerar_manifesto_quickdraw.py
"""

from pathlib import Path

from desenha_ml.categorias import CATEGORIAS
from desenha_ml.fonte_quickdraw import sha256_das_linhas
from desenha_ml.manifesto_quickdraw import texto_do_manifesto

QUANTIDADES = (
    300,
    9_000,
)  # ensaio local (ensaio_treino_local.py) e treino (notebook 1)
ARQUIVO_DO_MANIFESTO = (
    Path(__file__).resolve().parents[1] / "ml/src/desenha_ml/manifesto_quickdraw.py"
)


def main() -> None:
    manifesto = {
        c.en: {q: sha256_das_linhas(c.en, q) for q in QUANTIDADES} for c in CATEGORIAS
    }
    atual = ARQUIVO_DO_MANIFESTO.read_text(encoding="utf8")
    inicio = atual.index("SHA256_DO_QUICKDRAW: ManifestoDoQuickDraw = ")
    fim = atual.index("\nFIM_DE_LINHA")
    gerado = texto_do_manifesto(manifesto).split("\n\n", 2)[
        2
    ]  # só o dicionário, sem o cabeçalho
    with ARQUIVO_DO_MANIFESTO.open("w", encoding="utf8", newline="") as arquivo:
        arquivo.write(atual[:inicio] + gerado + atual[fim:])
    print(f"OK: {len(manifesto)} categorias gravadas em {ARQUIVO_DO_MANIFESTO}")


if __name__ == "__main__":
    main()
