"""Download por streaming do Quick, Draw! simplified (casca de I/O; o abridor de URL é injetável).

Cada categoria é um ndjson de até centenas de MB no Google Cloud Storage público; lemos linha a linha e
paramos ao juntar a quantidade pedida de desenhos reconhecidos.

Exemplo (com rede):
    >>> len(baixar_desenhos("sun", quantidade=2))  # doctest: +SKIP
    2
"""

import hashlib
import urllib.parse
import urllib.request
from collections.abc import Callable
from typing import IO

from desenha_ml.desenho import Desenho
from desenha_ml.leitura_quickdraw import ler_desenhos_ndjson
from desenha_ml.manifesto_quickdraw import SHA256_DO_QUICKDRAW, ManifestoDoQuickDraw

URL_BASE = "https://storage.googleapis.com/quickdraw_dataset/full/simplified/"
TEMPO_LIMITE_SEGUNDOS = 60.0

AbridorDeUrl = Callable[..., IO[bytes]]


def url_da_categoria(categoria_en: str) -> str:
    return URL_BASE + urllib.parse.quote(categoria_en) + ".ndjson"


def baixar_desenhos(
    categoria_en: str,
    quantidade: int,
    abrir: AbridorDeUrl = urllib.request.urlopen,
    manifesto: ManifestoDoQuickDraw = SHA256_DO_QUICKDRAW,
) -> list[Desenho]:
    """Os primeiros `quantidade` desenhos reconhecidos, na ordem do arquivo, conferidos (D16)."""
    sha_esperado = _sha_do_manifesto(categoria_en, quantidade, manifesto)
    desenhos, sha_recebido = _ler_ate_a_quantidade(categoria_en, quantidade, abrir)
    if sha_recebido != sha_esperado:
        raise ValueError(
            f"categoria {categoria_en!r}: SHA-256 {sha_recebido} das {quantidade} primeiras "
            f"reconhecidas; esperado {sha_esperado} (manifesto_quickdraw.py)"
        )
    return desenhos


def sha256_das_linhas(
    categoria_en: str, quantidade: int, abrir: AbridorDeUrl = urllib.request.urlopen
) -> str:
    """SHA-256 das linhas lidas até juntar `quantidade` desenhos: o valor que o manifesto guarda."""
    return _ler_ate_a_quantidade(categoria_en, quantidade, abrir)[1]


def _sha_do_manifesto(categoria_en: str, quantidade: int, manifesto: ManifestoDoQuickDraw) -> str:
    por_quantidade = manifesto.get(categoria_en)
    if por_quantidade is None:
        raise ValueError(
            f"categoria {categoria_en!r} fora do manifesto do Quick Draw; "
            "rode scripts/gerar_manifesto_quickdraw.py"
        )
    sha = por_quantidade.get(quantidade)
    if sha is None:
        raise ValueError(
            f"categoria {categoria_en!r}: pedidos {quantidade} desenhos; esperado {sorted(por_quantidade)}"
        )
    return sha


def _ler_ate_a_quantidade(
    categoria_en: str, quantidade: int, abrir: AbridorDeUrl
) -> tuple[list[Desenho], str]:
    desenhos: list[Desenho] = []
    resumo = hashlib.sha256()
    with abrir(url_da_categoria(categoria_en), timeout=TEMPO_LIMITE_SEGUNDOS) as resposta:
        for linha in resposta:
            resumo.update(linha)
            lidos = ler_desenhos_ndjson([linha.decode("utf8")], somente_reconhecidos=True)
            desenhos.extend(desenho for _, desenho in lidos)
            if len(desenhos) >= quantidade:
                return desenhos[:quantidade], resumo.hexdigest()
    raise ValueError(
        f"categoria {categoria_en!r} tem só {len(desenhos)} desenhos reconhecidos; esperado {quantidade}"
    )
