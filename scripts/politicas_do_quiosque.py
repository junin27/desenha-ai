"""Grava (ou remove) as políticas do Chrome e do Edge do quiosque (spec inicializacao-da-demo, 0cebfcf8, D23).

Uso (a partir de `projeto_final/`): rode antes do evento; `--remover` depois, para voltar o navegador ao normal:
    ml/.venv/Scripts/python scripts/politicas_do_quiosque.py
    ml/.venv/Scripts/python scripts/politicas_do_quiosque.py --remover
Só grava em HKCU, o registro do usuário: não pede administrador e não toca no HKLM. O Chrome e o Edge
só leem as políticas ao abrir, então feche e abra o navegador depois de rodar.
"""

import sys
from collections.abc import Sequence
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from demo_comum import configurar_saida_em_utf8
from desenha_ml.demo.politicas import (
    RegistroDePoliticas,
    aplicar_politicas,
    remover_politicas,
)

ARGUMENTO_REMOVER = "--remover"
CODIGO_DE_USO_ERRADO = 2


class RegistroDoUsuario:
    """O HKCU do usuário atual. O winreg é importado dentro dos métodos: o núcleo não depende dele."""

    def gravar(self, chave: str, nome: str, valor: int | str) -> None:
        import winreg

        tipo = winreg.REG_DWORD if isinstance(valor, int) else winreg.REG_SZ
        with winreg.CreateKeyEx(
            winreg.HKEY_CURRENT_USER, chave, 0, winreg.KEY_SET_VALUE
        ) as aberta:
            winreg.SetValueEx(aberta, nome, 0, tipo, valor)

    def ler(self, chave: str, nome: str) -> int | str | None:
        """Chave ou valor ausente é o estado "política não gravada", não erro."""
        import winreg

        try:
            with winreg.OpenKey(
                winreg.HKEY_CURRENT_USER, chave, 0, winreg.KEY_READ
            ) as aberta:
                valor = winreg.QueryValueEx(aberta, nome)[0]
        except FileNotFoundError:
            return None
        return valor if isinstance(valor, int | str) else None

    def apagar(self, chave: str, nome: str) -> None:
        import winreg

        try:
            with winreg.OpenKey(
                winreg.HKEY_CURRENT_USER, chave, 0, winreg.KEY_SET_VALUE
            ) as aberta:
                winreg.DeleteValue(aberta, nome)
        except FileNotFoundError:  # já apagado: remover de novo não é erro
            return

    def nomes_de_valores(self, chave: str) -> list[str]:
        import winreg

        try:
            with winreg.OpenKey(
                winreg.HKEY_CURRENT_USER, chave, 0, winreg.KEY_READ
            ) as aberta:
                quantidade = winreg.QueryInfoKey(aberta)[1]
                return [
                    winreg.EnumValue(aberta, indice)[0] for indice in range(quantidade)
                ]
        except FileNotFoundError:
            return []

    def apagar_chave(self, chave: str) -> None:
        import winreg

        try:
            winreg.DeleteKey(winreg.HKEY_CURRENT_USER, chave)
        except FileNotFoundError:
            return


def executar(argumentos: Sequence[str], registro: RegistroDePoliticas) -> int:
    """Sem argumento grava; com --remover apaga. Qualquer outra coisa é erro de uso, sem tocar no registro."""
    if not argumentos:
        aplicar_politicas(registro)
        print(
            "Políticas do quiosque gravadas (Chrome e Edge). Feche e abra o navegador para valerem."
        )
        return 0
    if list(argumentos) == [ARGUMENTO_REMOVER]:
        remover_politicas(registro)
        print(
            "Políticas do quiosque removidas; as outras do navegador ficaram como estavam."
        )
        return 0
    print(
        f"ERRO: argumento {list(argumentos)!r} desconhecido; use {ARGUMENTO_REMOVER} ou nenhum argumento.",
        file=sys.stderr,
    )
    return CODIGO_DE_USO_ERRADO


def main() -> int:
    configurar_saida_em_utf8()
    return executar(sys.argv[1:], RegistroDoUsuario())


if __name__ == "__main__":
    sys.exit(main())
