"""Vozes pt-BR e en instaladas no Windows, lidas do registro para o checklist (spec checklist-do-evento).

Só leitura: HKLM nunca é gravado. Saiu de conferir_demo.py para o script ficar abaixo de 300 linhas; quem
decide se a voz serve é o núcleo (desenha_ml.demo.checklist.item_de_voz).
"""

from typing import Protocol

from desenha_ml.demo.checklist import VozInstalada

CHAVES_DE_VOZES = (
    r"SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens",
    r"SOFTWARE\Microsoft\Speech\Voices\Tokens",
)


class Registro(Protocol):
    def subchaves(self, chave: str) -> list[str]: ...

    def valor(self, chave: str, nome: str) -> str | None: ...


class RegistroDoWindows:
    """HKLM só para leitura: nada é gravado."""

    def subchaves(self, chave: str) -> list[str]:
        import winreg

        try:
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, chave) as aberta:
                quantidade = winreg.QueryInfoKey(aberta)[0]
                return [winreg.EnumKey(aberta, indice) for indice in range(quantidade)]
        except OSError:
            return []

    def valor(self, chave: str, nome: str) -> str | None:
        import winreg

        try:
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, chave) as aberta:
                return str(winreg.QueryValueEx(aberta, nome)[0])
        except OSError:
            return None


def vozes_do_registro(registro: Registro) -> list[VozInstalada]:
    """As vozes locais que o Chrome e o Edge enxergam: SAPI e OneCore, com nome e idioma."""
    vozes = []
    for chave in CHAVES_DE_VOZES:
        for token in registro.subchaves(chave):
            atributos = f"{chave}\\{token}\\Attributes"
            idioma = registro.valor(atributos, "Language")
            if idioma is not None:
                vozes.append(
                    VozInstalada(registro.valor(atributos, "Name") or token, idioma)
                )
    return vozes
