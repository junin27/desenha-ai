"""Casca compartilhada pelos scripts da demo: disco real, memória do Windows e leitura do manifesto."""

import ctypes
import os
import subprocess
import sys
import time
import zipfile
from pathlib import Path

from desenha_ml.demo.manifesto import Manifesto, manifesto_de_json, sha256_de_blocos
from desenha_ml.demo.navegador import PastasDoWindows
from desenha_ml.resultado import Erro, Ok, Resultado

RAIZ_DO_PROJETO = Path(__file__).resolve().parents[1]
PASTA_DA_DEMO = RAIZ_DO_PROJETO / "demo"
CAMINHO_DO_MANIFESTO = PASTA_DA_DEMO / "manifesto.json"
BYTES_POR_BLOCO = 8 * 1024 * 1024  # blocos grandes: o GGUF tem ~1 GB


def configurar_saida_em_utf8() -> None:
    """O console do Windows costuma estar em cp1252, que não tem ✓ ✗ ⚠ →; sem isso o print quebra."""
    for fluxo in (sys.stdout, sys.stderr):
        if hasattr(fluxo, "reconfigure"):
            fluxo.reconfigure(encoding="utf-8", errors="replace")


def sha256_do_arquivo(caminho: Path) -> str:
    with caminho.open("rb") as arquivo:
        return sha256_de_blocos(iter(lambda: arquivo.read(BYTES_POR_BLOCO), b""))


class DiscoReal:
    """O disco que a regra pura do manifesto consulta (protocolo `Disco`)."""

    def __init__(self, raiz: Path) -> None:
        self.raiz = raiz

    def tamanho(self, caminho: str) -> int | None:
        arquivo = self.raiz / caminho
        return arquivo.stat().st_size if arquivo.is_file() else None

    def sha256(self, caminho: str) -> str:
        return sha256_do_arquivo(self.raiz / caminho)


def ler_manifesto(caminho: Path = CAMINHO_DO_MANIFESTO) -> Resultado[Manifesto]:
    if not caminho.is_file():
        return Erro(
            "arquivo_ausente",
            f"{caminho} não existe; rode `python scripts/preparar_demo.py`",
        )
    lido = manifesto_de_json(caminho.read_text(encoding="utf8"))
    return Ok(lido.valor) if isinstance(lido, Ok) else lido


def memoria_livre_em_bytes() -> int:
    """`GlobalMemoryStatusEx` (Windows). Fora dele devolve 0, o que faz a demo subir só o destilado."""
    if sys.platform != "win32":
        return 0

    class EstadoDaMemoria(ctypes.Structure):
        _fields_ = [
            ("tamanho", ctypes.c_ulong),
            ("em_uso_percentual", ctypes.c_ulong),
            ("fisica_total", ctypes.c_ulonglong),
            ("fisica_livre", ctypes.c_ulonglong),
            ("arquivo_de_paginas_total", ctypes.c_ulonglong),
            ("arquivo_de_paginas_livre", ctypes.c_ulonglong),
            ("virtual_total", ctypes.c_ulonglong),
            ("virtual_livre", ctypes.c_ulonglong),
            ("estendida_livre", ctypes.c_ulonglong),
        ]

    estado = EstadoDaMemoria()
    estado.tamanho = ctypes.sizeof(EstadoDaMemoria)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(estado))  # type: ignore[attr-defined,unused-ignore]
    return int(estado.fisica_livre)


def membro_fora_da_pasta(pacote: zipfile.ZipFile, pasta: Path) -> str | None:
    """Nome do primeiro membro cujo caminho sai da pasta (`../`, absoluto): o zip todo é recusado (D15)."""
    raiz = pasta.resolve()
    for nome in pacote.namelist():
        if not (raiz / nome).resolve().is_relative_to(raiz):
            return nome
    return None


def problema_do_sha_ao_lado(gguf: Path) -> Erro | None:
    """O notebook 3 grava `<gguf>.sha256` ao lado do GGUF; sem ele ou diferente, a cópia é recusada (D15)."""
    arquivo_do_sha = gguf.with_name(gguf.name + ".sha256")
    if not arquivo_do_sha.is_file():
        return Erro(
            "arquivo_adulterado",
            f"falta {arquivo_do_sha.name} ao lado do GGUF; esperado o arquivo gerado pelo notebook 3",
        )
    campos = arquivo_do_sha.read_text(encoding="utf8").split()
    if not campos:
        return Erro(
            "arquivo_adulterado",
            f"{arquivo_do_sha.name} está vazio; esperado o SHA-256 de {gguf.name} em hexadecimal",
        )
    esperado = campos[0].lower()
    recebido = sha256_do_arquivo(gguf)
    if recebido != esperado:
        return Erro(
            "arquivo_adulterado",
            f"{gguf.name} tem SHA-256 {recebido}; esperado {esperado} ({arquivo_do_sha.name})",
        )
    return None


def encerrar(
    processos: list["subprocess.Popen[bytes]"], prazo_em_segundos: float
) -> None:
    """terminate() primeiro para sair limpo; o que não sair no prazo é morto."""
    for processo in processos:
        if processo.poll() is None:
            processo.terminate()
    limite = time.monotonic() + prazo_em_segundos
    for processo in processos:
        try:
            processo.wait(timeout=max(0.0, limite - time.monotonic()))
        except subprocess.TimeoutExpired:
            processo.kill()


def pastas_do_windows() -> PastasDoWindows:
    return PastasDoWindows(
        program_files=os.environ.get("ProgramFiles", r"C:\Program Files"),
        program_files_x86=os.environ.get(
            "ProgramFiles(x86)", r"C:\Program Files (x86)"
        ),
        local_app_data=os.environ.get("LOCALAPPDATA", ""),
    )
