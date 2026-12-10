"""Registro do Windows em memória: nada é gravado no registro de verdade nos testes.

Chave e nome formam a posição; o valor é int (REG_DWORD) ou str (REG_SZ), como o winreg devolve.
"""

from collections.abc import Mapping


class RegistroEmMemoria:
    def __init__(self, valores: Mapping[tuple[str, str], int | str] | None = None) -> None:
        self.valores: dict[tuple[str, str], int | str] = dict(valores or {})
        self.chaves_apagadas: list[str] = []

    def gravar(self, chave: str, nome: str, valor: int | str) -> None:
        self.valores[(chave, nome)] = valor

    def ler(self, chave: str, nome: str) -> int | str | None:
        return self.valores.get((chave, nome))

    def apagar(self, chave: str, nome: str) -> None:
        self.valores.pop((chave, nome), None)

    def nomes_de_valores(self, chave: str) -> list[str]:
        return [nome for (caminho, nome) in self.valores if caminho == chave]

    def apagar_chave(self, chave: str) -> None:
        self.chaves_apagadas.append(chave)
