"""Sondas dos servidores da demo, usadas pelo lançador e pela conferência (spec inicializacao-da-demo).

Saíram de iniciar_demo.py para o lançador e o conferir_demo.py dividirem as mesmas sondas sem um importar o
outro pelos detalhes de implementação.
"""

import socket
import urllib.error
import urllib.request
from pathlib import Path

from desenha_ml.demo.configuracao import HOST_LOCAL
from desenha_ml.demo.saude import (
    EstadoDoServidor,
    interpretar_health,
    modelo_do_props_confere,
)

SEGUNDOS_DA_SONDA = 2


def sondar_health(porta: int) -> EstadoDoServidor:
    """Um GET /health; qualquer falha de rede é "fora", e o 503 do carregamento é "carregando"."""
    try:
        with urllib.request.urlopen(
            f"http://{HOST_LOCAL}:{porta}/health", timeout=SEGUNDOS_DA_SONDA
        ) as resposta:
            return interpretar_health(
                resposta.status, resposta.read().decode("utf8", "replace")
            )
    except urllib.error.HTTPError as erro:
        return interpretar_health(erro.code, erro.read().decode("utf8", "replace"))
    except OSError:
        return interpretar_health(None, "")


def modelo_confere(porta: int, modelo_esperado: str | None) -> bool:
    """GET /props: o servidor que responde carrega o GGUF que esta demo pediu.

    /health sozinho não identifica o dono da porta: outro programa pode responder {"status":"ok"}.
    Sem modelo esperado não há como confirmar, então a resposta conta como de outro programa.
    """
    if modelo_esperado is None:
        return False
    try:
        with urllib.request.urlopen(
            f"http://{HOST_LOCAL}:{porta}/props", timeout=SEGUNDOS_DA_SONDA
        ) as resposta:
            return modelo_do_props_confere(
                resposta.read().decode("utf8", "replace"), modelo_esperado
            )
    except OSError:
        return False


def porta_livre(porta: int) -> bool:
    """Um bind de teste: se outro programa já escuta a porta, o bind falha e nenhum servidor novo sobe."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as teste:
            teste.bind((HOST_LOCAL, porta))
    except OSError:
        return False
    return True


def ler_registro(caminho: str) -> str:
    arquivo = Path(caminho)
    return (
        arquivo.read_text(encoding="utf8", errors="replace")
        if arquivo.is_file()
        else ""
    )
