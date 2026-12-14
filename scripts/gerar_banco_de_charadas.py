"""Gera e publica o banco de charadas do Zé (D31). Casca: rede e arquivo aqui, regras em `desenha_ml`.

Uso (a partir de `projeto_final/`, com o llama-server do GGUF Q8_0 do Zé no ar):
    ml/.venv/Scripts/python scripts/gerar_banco_de_charadas.py gerar --por-celula 8
    ml/.venv/Scripts/python scripts/gerar_banco_de_charadas.py publicar --gerado-em 2026-12-20
"""

import argparse
import datetime
import json
import sys
import urllib.request
from collections import Counter
from collections.abc import Sequence
from pathlib import Path
from typing import Final, Protocol

from desenha_ml.banco_de_charadas import (
    BancoDeCharadas,
    Candidata,
    PedidoDoLlama,
    candidatas_de_texto,
    candidatas_para_texto,
    corpo_do_pedido,
    ler_candidata,
    montar_banco,
    sem_repetidas,
)
from desenha_ml.banco_de_charadas_revisao import (
    aplicar_revisoes,
    celulas_a_completar,
    celulas_sem_aprovada,
    proxima_semente,
)
from desenha_ml.contratos import DICIONARIO_PADRAO, carregar_o_dicionario
from desenha_ml.conversa import NIVEIS
from desenha_ml.dicionario import Dicionario
from desenha_ml.resultado import Erro, Ok, Resultado

RAIZ = Path(__file__).resolve().parents[1]
CLASSES_PADRAO = RAIZ / "app" / "public" / "modelos" / "classes.json"
CANDIDATAS_PADRAO = (
    RAIZ / "notebooks" / "resultados" / "banco_de_charadas" / "candidatas.json"
)
BANCO_PADRAO = RAIZ / "app" / "public" / "modelos" / "charadas_do_ze.json"
ENDERECO_PADRAO: Final = "http://127.0.0.1:8090"
# D31: 8 candidatas por categoria e nível (30 × 3 × 8 = 720)
POR_CELULA_PADRAO: Final = 8
# segundos; em CPU uma charada leva dezenas de segundos
TEMPO_LIMITE_DO_PEDIDO: Final = 120
CAMINHO_DO_COMPLETION: Final = "/completion"


class ClienteDoLlama(Protocol):
    def completar(self, endereco: str, corpo: PedidoDoLlama) -> str: ...


class ClienteDoLlamaHttp:
    """Adaptador de rede: POST em /completion do llama-server e devolve o campo `content`."""

    def completar(self, endereco: str, corpo: PedidoDoLlama) -> str:
        requisicao = urllib.request.Request(
            endereco + CAMINHO_DO_COMPLETION,
            data=json.dumps(corpo).encode("utf8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(
            requisicao, timeout=TEMPO_LIMITE_DO_PEDIDO
        ) as resposta:
            return str(json.loads(resposta.read())["content"])


def categorias_do_jogo(caminho: Path) -> list[str]:
    classes = json.loads(caminho.read_text(encoding="utf8"))
    return [str(categoria["pt"]) for categoria in classes["categorias"]]


def gerar_candidatas(
    endereco: str,
    por_celula: int,
    saida: Path,
    cliente: ClienteDoLlama,
    categorias: Sequence[str],
    dicionario: Dicionario | None,
) -> None:
    """Pula as células que já têm candidatas no arquivo (retomada) e grava depois de cada célula."""
    candidatas = _ler_se_existir(saida)
    descartes_totais: Counter[str] = Counter()
    for indice_categoria, categoria in enumerate(categorias):
        for indice_nivel, nivel in enumerate(NIVEIS):
            if _ja_tem(candidatas, categoria, nivel):
                continue
            sementes = _sementes_da_celula(indice_categoria, indice_nivel, por_celula)
            novas, descartes = _gerar_celula(
                endereco, categoria, nivel, sementes, cliente, dicionario
            )
            descartes_totais.update(descartes)
            candidatas = _juntar_e_gravar(
                saida, candidatas, novas, descartes, f"{categoria} {nivel}"
            )
    print(f"total de descartes por motivo: {_resumo(descartes_totais)}")


def completar_candidatas(
    endereco: str,
    por_celula: int,
    saida: Path,
    cliente: ClienteDoLlama,
    categorias: Sequence[str],
    dicionario: Dicionario | None,
) -> None:
    """Pede candidatas só para as células sem aprovada e sem candidata esperando revisão (D31)."""
    candidatas = _ler_se_existir(saida)
    semente = proxima_semente(candidatas)
    for categoria, nivel in celulas_a_completar(candidatas, categorias, NIVEIS):
        sementes = range(semente, semente + por_celula)
        semente += por_celula
        novas, descartes = _gerar_celula(
            endereco, categoria, nivel, sementes, cliente, dicionario
        )
        candidatas = _juntar_e_gravar(
            saida, candidatas, novas, descartes, f"{categoria} {nivel}"
        )


def _juntar_e_gravar(
    saida: Path,
    candidatas: Sequence[Candidata],
    novas: Sequence[Candidata],
    descartes: Counter[str],
    celula: str,
) -> list[Candidata]:
    """Grava depois de cada célula, para a geração retomar de onde parou."""
    juntas = sem_repetidas([*candidatas, *novas])
    _gravar(saida, juntas)
    print(f"{celula}: {len(novas)} aceitas; descartes: {_resumo(descartes)}")
    return juntas


def _revisar(candidatas_caminho: Path, revisoes_caminho: Path) -> int:
    candidatas = candidatas_de_texto(candidatas_caminho.read_text(encoding="utf8"))
    revisoes: dict[str, str] = json.loads(revisoes_caminho.read_text(encoding="utf8"))
    revisadas = (
        candidatas
        if isinstance(candidatas, Erro)
        else aplicar_revisoes(candidatas.valor, revisoes)
    )
    if isinstance(revisadas, Erro):
        return _falhou(revisadas)
    _gravar(candidatas_caminho, revisadas.valor)
    print(f"{candidatas_caminho}: {len(revisoes)} revisões gravadas")
    return 0


def _ler_se_existir(saida: Path) -> list[Candidata]:
    if not saida.exists():
        return []
    lidas = candidatas_de_texto(saida.read_text(encoding="utf8"))
    if isinstance(lidas, Ok):
        return lidas.valor
    raise ValueError(f"{saida}: {lidas.detalhe}")


def _ja_tem(candidatas: Sequence[Candidata], categoria: str, nivel: str) -> bool:
    return any(
        candidata.categoria == categoria and candidata.nivel == nivel
        for candidata in candidatas
    )


def _sementes_da_celula(
    indice_categoria: int, indice_nivel: int, por_celula: int
) -> range:
    """Sementes distintas em todas as células: a mesma semente daria a mesma charada."""
    inicio = (indice_categoria * len(NIVEIS) + indice_nivel) * por_celula
    return range(inicio, inicio + por_celula)


def _gerar_celula(
    endereco: str,
    categoria: str,
    nivel: str,
    sementes: range,
    cliente: ClienteDoLlama,
    dicionario: Dicionario | None,
) -> tuple[list[Candidata], Counter[str]]:
    novas: list[Candidata] = []
    descartes: Counter[str] = Counter()
    for semente in sementes:
        resultado = _uma_candidata(
            endereco, categoria, nivel, semente, cliente, dicionario
        )
        if isinstance(resultado, Erro):
            descartes[resultado.codigo] += 1
        else:
            novas.append(resultado.valor)
    return novas, descartes


def _uma_candidata(
    endereco: str,
    categoria: str,
    nivel: str,
    semente: int,
    cliente: ClienteDoLlama,
    dicionario: Dicionario | None,
) -> Resultado[Candidata]:
    corpo = corpo_do_pedido(categoria, nivel, semente)
    if isinstance(corpo, Erro):
        return corpo
    texto = cliente.completar(endereco, corpo.valor)
    return ler_candidata(categoria, nivel, semente, texto, dicionario)


def _gravar(saida: Path, candidatas: Sequence[Candidata]) -> None:
    saida.parent.mkdir(parents=True, exist_ok=True)
    with saida.open("w", encoding="utf8", newline="\n") as arquivo:
        arquivo.write(candidatas_para_texto(candidatas))


def _resumo(descartes: Counter[str]) -> str:
    itens = sorted(descartes.items())
    return (
        " ".join(f"{codigo}={quantidade}" for codigo, quantidade in itens) or "nenhum"
    )


def _publicar(argumentos: argparse.Namespace) -> int:
    """Células sem aprovada entram em `na_reserva`: a rodada delas usa a reserva (D31)."""
    candidatas = candidatas_de_texto(argumentos.candidatas.read_text(encoding="utf8"))
    if isinstance(candidatas, Erro):
        return _falhou(candidatas)
    categorias = categorias_do_jogo(argumentos.classes)
    vazias = celulas_sem_aprovada(candidatas.valor, categorias, NIVEIS)
    banco = montar_banco(candidatas.valor, argumentos.gerado_em, na_reserva=vazias)
    if isinstance(banco, Erro):
        return _falhou(banco)
    _gravar_banco(argumentos.saida, banco.valor)
    return 0


def _gravar_banco(saida: Path, banco: BancoDeCharadas) -> None:
    saida.parent.mkdir(parents=True, exist_ok=True)
    with saida.open("w", encoding="utf8", newline="\n") as arquivo:
        arquivo.write(json.dumps(banco, ensure_ascii=False, indent=2) + "\n")
    celulas = banco["charadas"].values()
    total = sum(len(lista) for niveis in celulas for lista in niveis.values())
    print(f"{saida}: {total} aprovadas; {len(banco['na_reserva'])} células na reserva")


def _falhou(erro: Erro) -> int:
    print(f"erro {erro.codigo}: {erro.detalhe}")
    return 1


def _data_iso(texto: str) -> str:
    return datetime.date.fromisoformat(texto).isoformat()


def _construir_argumentos() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Gera e publica o banco de charadas do Zé (D31)."
    )
    subcomandos = parser.add_subparsers(dest="comando", required=True)
    for comando, ajuda in (
        ("gerar", "pede candidatas ao llama-server e grava o arquivo"),
        ("completar", "pede candidatas para as células sem aprovada"),
    ):
        geracao = subcomandos.add_parser(comando, help=ajuda)
        geracao.add_argument("--endereco", default=ENDERECO_PADRAO)
        geracao.add_argument("--por-celula", type=int, default=POR_CELULA_PADRAO)
        geracao.add_argument("--saida", type=Path, default=CANDIDATAS_PADRAO)
        geracao.add_argument("--classes", type=Path, default=CLASSES_PADRAO)
    revisar = subcomandos.add_parser("revisar", help="grava as revisões nas candidatas")
    revisar.add_argument("--candidatas", type=Path, default=CANDIDATAS_PADRAO)
    revisar.add_argument("--revisoes", type=Path, required=True)
    publicar = subcomandos.add_parser(
        "publicar", help="monta o banco só com as aprovadas"
    )
    publicar.add_argument("--candidatas", type=Path, default=CANDIDATAS_PADRAO)
    publicar.add_argument("--saida", type=Path, default=BANCO_PADRAO)
    publicar.add_argument("--classes", type=Path, default=CLASSES_PADRAO)
    publicar.add_argument(
        "--gerado-em", type=_data_iso, required=True, help="AAAA-MM-DD"
    )
    return parser


def main(
    argv: Sequence[str] | None = None, cliente: ClienteDoLlama | None = None
) -> int:
    argumentos = _construir_argumentos().parse_args(argv)
    if argumentos.comando == "publicar":
        return _publicar(argumentos)
    if argumentos.comando == "revisar":
        return _revisar(argumentos.candidatas, argumentos.revisoes)
    dicionario = Dicionario(*carregar_o_dicionario(DICIONARIO_PADRAO))
    gerador = (
        completar_candidatas if argumentos.comando == "completar" else gerar_candidatas
    )
    gerador(
        argumentos.endereco,
        argumentos.por_celula,
        argumentos.saida,
        cliente or ClienteDoLlamaHttp(),
        categorias_do_jogo(argumentos.classes),
        dicionario,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
