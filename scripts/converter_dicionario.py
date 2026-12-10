"""Converte o VERO pt_BR (ISO-8859-1, CRLF) para UTF-8 com LF, para o jogo ler sem depender da Adobe (D28).

Uso (a partir de `projeto_final/`), apontando para a pasta do Acrobat, que só é lida:
    ml/.venv/Scripts/python scripts/converter_dicionario.py "<pasta com pt_BR.dic e pt_BR.aff>"

O arquivo de hifenização da Adobe (hyph_pt_BR.dic) é proprietário e não é lido.
"""

import argparse
from pathlib import Path

DESTINO_PADRAO = (
    Path(__file__).resolve().parents[1] / "app" / "public" / "modelos" / "dicionario"
)
DECLARACAO_ISO = "SET ISO8859-1"
DECLARACAO_UTF8 = "SET UTF-8"
CODIFICACAO_DE_ORIGEM = "iso-8859-1"
TEXTO_DO_LEIAME = """Dicionário pt_BR (VERO, ortografia do português do Brasil)

Origem: VERO pt_BR do projeto BrOffice (verortografico), autor Raimundo Santos Moura
e colaboradores. Créditos: http://www.broffice.org.br/creditos
Cópia distribuída com o Adobe Acrobat (pasta Linguistics\\Providers\\...\\AdobeHunspellPlugin\\Dictionaries\\pt_BR).

Licença: GNU Lesser General Public License, versão 2.1 (LGPL 2.1).
Pendência: o texto integral da LGPL 2.1 deve acompanhar esta cópia. Ainda não está incluído;
depende de autorização do responsável pelo projeto para baixá-lo. Até lá, ficam este aviso e os créditos.

Conversão: os arquivos foram gravados em UTF-8 com fim de linha LF. No .aff, "SET ISO8859-1" virou
"SET UTF-8"; o conteúdo, sem acento ou com acento, não foi alterado.
O arquivo hyph_pt_BR.dic da Adobe é proprietário e não faz parte desta cópia.
"""


def converter_aff(texto_iso: str) -> str:
    """Troca a declaração de codificação: o jogo lê UTF-8, então o aff tem de dizer isso."""
    return texto_iso.replace(DECLARACAO_ISO, DECLARACAO_UTF8, 1).replace("\r\n", "\n")


def converter_texto(bruto_iso: bytes) -> str:
    """Decodifica ISO-8859-1 (o que o SET do VERO declara) e normaliza o fim de linha para LF."""
    return bruto_iso.decode(CODIFICACAO_DE_ORIGEM).replace("\r\n", "\n")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Converte o VERO pt_BR para UTF-8 com LF."
    )
    parser.add_argument(
        "origem", type=Path, help="pasta com pt_BR.dic e pt_BR.aff (só leitura)"
    )
    parser.add_argument(
        "--destino", type=Path, default=DESTINO_PADRAO, help="pasta de saída"
    )
    argumentos = parser.parse_args()
    argumentos.destino.mkdir(parents=True, exist_ok=True)
    dic = converter_texto((argumentos.origem / "pt_BR.dic").read_bytes())
    aff = converter_aff(
        (argumentos.origem / "pt_BR.aff").read_bytes().decode(CODIFICACAO_DE_ORIGEM)
    )
    _gravar(argumentos.destino / "pt_BR.dic", dic)
    _gravar(argumentos.destino / "pt_BR.aff", aff)
    _gravar(argumentos.destino / "LEIAME.txt", TEXTO_DO_LEIAME)


def _gravar(destino: Path, texto: str) -> None:
    destino.write_text(texto, encoding="utf8", newline="")
    print(f"{destino}: {destino.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
