"""Download por streaming do Quick, Draw! com o abridor de URL injetado (sem rede nos testes)."""

import hashlib
import io
import json
from typing import IO

import pytest

from desenha_ml.fonte_quickdraw import URL_BASE, baixar_desenhos, sha256_das_linhas, url_da_categoria
from desenha_ml.manifesto_quickdraw import texto_do_manifesto


def test_url_escapa_espacos() -> None:
    assert url_da_categoria("pickup truck") == URL_BASE + "pickup%20truck.ndjson"


class AbridorFalso:
    """Simula o GCS: devolve um ndjson em memória e registra as URLs pedidas."""

    def __init__(self, linhas: list[dict[str, object]]) -> None:
        self.conteudo = "\n".join(json.dumps(linha) for linha in linhas).encode("utf8")
        self.urls: list[str] = []

    def __call__(self, url: str, timeout: float) -> IO[bytes]:
        self.urls.append(url)
        return io.BytesIO(self.conteudo)


def _linha(reconhecido: bool, x: int) -> dict[str, object]:
    return {"word": "cow", "recognized": reconhecido, "drawing": [[[0, x], [0, x]]]}


def test_para_ao_juntar_a_quantidade_e_pula_nao_reconhecidos() -> None:
    abridor = AbridorFalso([_linha(True, 1), _linha(False, 2), _linha(True, 3), _linha(True, 4)])
    manifesto = {"cow": {2: sha256_das_linhas("cow", 2, abrir=abridor)}}
    desenhos = baixar_desenhos("cow", quantidade=2, abrir=abridor, manifesto=manifesto)
    assert [d.tracos[0][1][0] for d in desenhos] == [1.0, 3.0]
    assert abridor.urls == [URL_BASE + "cow.ndjson"] * 2


def test_falha_se_o_arquivo_acabar_antes() -> None:
    with pytest.raises(ValueError, match=r"cow.*1.*esperado 5"):
        baixar_desenhos(
            "cow", quantidade=5, abrir=AbridorFalso([_linha(True, 1)]), manifesto={"cow": {5: "0" * 64}}
        )


# spec download-do-dataset, "Desenhos do Quick Draw conferidos por SHA" (D16)
def _sha_das_linhas_lidas(abridor: AbridorFalso, quantidade_de_linhas: int) -> str:
    linhas = abridor.conteudo.split(b"\n")[:quantidade_de_linhas]
    return hashlib.sha256(b"".join(linha + b"\n" for linha in linhas)).hexdigest()


def test_desenhos_adulterados_sao_recusados_com_os_dois_sha() -> None:
    abridor = AbridorFalso([_linha(True, 1), _linha(True, 2)])
    esperado = "0" * 64
    with pytest.raises(ValueError, match=rf"cow.*{esperado}"):
        baixar_desenhos("cow", quantidade=2, abrir=abridor, manifesto={"cow": {2: esperado}})


def test_desenhos_integros_sao_devolvidos() -> None:
    abridor = AbridorFalso([_linha(True, 1), _linha(False, 2), _linha(True, 3), _linha(True, 4)])
    manifesto = {"cow": {2: sha256_das_linhas("cow", 2, abrir=abridor)}}
    desenhos = baixar_desenhos("cow", quantidade=2, abrir=abridor, manifesto=manifesto)
    assert len(desenhos) == 2


def test_sha_cobre_as_linhas_lidas_ate_a_quantidade() -> None:
    abridor = AbridorFalso([_linha(True, 1), _linha(False, 2), _linha(True, 3), _linha(True, 4)])
    assert sha256_das_linhas("cow", 2, abrir=abridor) == _sha_das_linhas_lidas(abridor, 3)


def test_categoria_fora_do_manifesto_e_recusada() -> None:
    with pytest.raises(ValueError, match=r"cow.*manifesto"):
        baixar_desenhos("cow", quantidade=2, abrir=AbridorFalso([_linha(True, 1)]), manifesto={})


def test_quantidade_diferente_do_manifesto_e_recusada() -> None:
    with pytest.raises(ValueError, match=r"cow.*3.*esperado \[2\]"):
        baixar_desenhos(
            "cow", quantidade=3, abrir=AbridorFalso([_linha(True, 1)]), manifesto={"cow": {2: "0" * 64}}
        )


def test_texto_do_manifesto_volta_ao_mesmo_dicionario() -> None:
    manifesto = {"cow": {300: "a" * 64, 9000: "b" * 64}, "sun": {300: "c" * 64}}
    modulo: dict[str, object] = {}
    exec(texto_do_manifesto(manifesto), modulo)
    assert modulo["SHA256_DO_QUICKDRAW"] == manifesto
