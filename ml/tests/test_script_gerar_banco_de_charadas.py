"""Requisitos "Banco gerado pelo Zé e revisado" e "Charada da rodada vem do banco revisado" (D31): a casca.

O llama-server é um dublê (ServidorFalso) injetado no script: nenhum teste abre conexão de rede.
"""

import importlib.util
import json
import urllib.request
from collections.abc import Sequence
from pathlib import Path
from types import ModuleType

import pytest

from desenha_ml.banco_de_charadas import Candidata, PedidoDoLlama, candidatas_de_texto, candidatas_para_texto
from desenha_ml.resultado import Ok

CAMINHO_DO_SCRIPT = Path(__file__).parents[2] / "scripts" / "gerar_banco_de_charadas.py"
CAMINHO_DAS_CLASSES = Path(__file__).parents[2] / "app" / "public" / "modelos" / "classes.json"
CHARADA_QUE_VAZA = "Charada: Quem é a vaquinha do pasto?"


@pytest.fixture(scope="module")
def script() -> ModuleType:
    especificacao = importlib.util.spec_from_file_location("gerar_banco_de_charadas", CAMINHO_DO_SCRIPT)
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


class ServidorFalso:
    """Dublê do llama-server: a vaca responde com charada que vaza; as outras, com charada limpa e única."""

    def __init__(self, falhar_apos: int | None = None) -> None:
        self.pedidos: list[PedidoDoLlama] = []
        self._falhar_apos = falhar_apos

    def completar(self, endereco: str, corpo: PedidoDoLlama) -> str:
        if self._falhar_apos is not None and len(self.pedidos) >= self._falhar_apos:
            raise ConnectionError("servidor caiu no meio do banco")
        self.pedidos.append(corpo)
        palavra = corpo["prompt"].split("Palavra secreta: ")[1].split("\n")[0]
        charada = (
            CHARADA_QUE_VAZA if palavra == "vaca" else f"Charada: Quem é o bicho da vez {corpo['seed']}?"
        )
        return f"<pensamento>ok</pensamento>\n<resposta>{charada}</resposta>"


def test_gerar_grava_so_as_candidatas_validas_e_imprime_os_descartes_por_motivo(
    script: ModuleType, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    saida = tmp_path / "candidatas.json"
    script.gerar_candidatas("http://127.0.0.1:8090", 2, saida, ServidorFalso(), ["vaca", "gato"], None)
    candidatas = candidatas_de_texto(saida.read_text(encoding="utf8"))
    assert isinstance(candidatas, Ok)
    assert {candidata.categoria for candidata in candidatas.valor} == {"gato"}
    assert len(candidatas.valor) == 6
    assert "charada_vazou=6" in capsys.readouterr().out


def test_gerar_retomado_pula_a_categoria_e_o_nivel_que_ja_tem_candidatas(
    script: ModuleType, tmp_path: Path
) -> None:
    saida = tmp_path / "candidatas.json"
    ja_existente = Candidata("gato", "fácil", "Quem mia e caça rato?", "ok", 0, None)
    saida.write_text(candidatas_para_texto([ja_existente]), encoding="utf8")
    servidor = ServidorFalso()
    script.gerar_candidatas("http://127.0.0.1:8090", 2, saida, servidor, ["gato"], None)
    assert len(servidor.pedidos) == 4
    assert all("Nível: fácil" not in pedido["prompt"] for pedido in servidor.pedidos)
    retomadas = candidatas_de_texto(saida.read_text(encoding="utf8"))
    assert isinstance(retomadas, Ok)
    assert retomadas.valor[0] == ja_existente


def test_gerar_grava_o_arquivo_a_cada_celula_e_nao_engole_a_falha_do_servidor(
    script: ModuleType, tmp_path: Path
) -> None:
    saida = tmp_path / "candidatas.json"
    servidor = ServidorFalso(falhar_apos=2)
    with pytest.raises(ConnectionError):
        script.gerar_candidatas("http://127.0.0.1:8090", 2, saida, servidor, ["gato"], None)
    gravadas = candidatas_de_texto(saida.read_text(encoding="utf8"))
    assert isinstance(gravadas, Ok)
    assert len(gravadas.valor) == 2


def test_gerar_pede_com_sementes_diferentes_em_cada_pedido(script: ModuleType, tmp_path: Path) -> None:
    servidor = ServidorFalso()
    script.gerar_candidatas("http://127.0.0.1:8090", 2, tmp_path / "c.json", servidor, ["vaca", "gato"], None)
    sementes = [pedido["seed"] for pedido in servidor.pedidos]
    assert len(sementes) == 12
    assert len(set(sementes)) == 12


def test_gerar_percorre_as_30_categorias_do_jogo_e_os_3_niveis(script: ModuleType, tmp_path: Path) -> None:
    categorias = script.categorias_do_jogo(CAMINHO_DAS_CLASSES)
    assert len(categorias) == 30
    servidor = ServidorFalso()
    script.gerar_candidatas("http://127.0.0.1:8090", 1, tmp_path / "c.json", servidor, categorias, None)
    assert len(servidor.pedidos) == 30 * 3


def test_publicar_leva_so_as_aprovadas_e_grava_o_banco_publicado(script: ModuleType, tmp_path: Path) -> None:
    entrada, saida = tmp_path / "candidatas.json", tmp_path / "charadas_do_ze.json"
    entrada.write_text(
        candidatas_para_texto(_candidatas_com_revisoes(["aprovada", None, "recusada: entrega a resposta"])),
        encoding="utf8",
    )
    classes = tmp_path / "classes.json"
    classes.write_text(json.dumps({"categorias": [{"pt": "gato"}]}), encoding="utf8")
    argumentos = [
        "publicar",
        "--candidatas",
        str(entrada),
        "--saida",
        str(saida),
        "--gerado-em",
        "2026-11-20",
    ]
    codigo = script.main([*argumentos, "--classes", str(classes)])
    assert codigo == 0
    assert json.loads(saida.read_text(encoding="utf8")) == {
        "modelo": "destilado",
        "gerado_em": "2026-11-20",
        "charadas": {"gato": {"fácil": ["Quem mia e caça rato?"]}},
        "na_reserva": [["gato", "médio"], ["gato", "difícil"]],
    }


def test_publicar_com_revisao_recusada_sem_motivo_da_erro_e_nao_grava(
    script: ModuleType, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    entrada, saida = tmp_path / "candidatas.json", tmp_path / "charadas_do_ze.json"
    entrada.write_text(candidatas_para_texto(_candidatas_com_revisoes(["recusada"])), encoding="utf8")
    codigo = script.main(
        ["publicar", "--candidatas", str(entrada), "--saida", str(saida), "--gerado-em", "2026-11-20"]
    )
    assert codigo == 1
    assert not saida.exists()
    assert "revisao_invalida" in capsys.readouterr().out


def test_cliente_http_envia_o_pedido_para_completion_e_le_o_content(
    script: ModuleType, monkeypatch: pytest.MonkeyPatch
) -> None:
    enviados: list[urllib.request.Request] = []

    class RespostaFalsa:
        def __enter__(self) -> "RespostaFalsa":
            return self

        def __exit__(self, *_: object) -> None:
            return None

        def read(self) -> bytes:
            return json.dumps({"content": "<resposta>x</resposta>"}).encode("utf8")

    def abrir_falso(requisicao: urllib.request.Request, timeout: float) -> RespostaFalsa:
        enviados.append(requisicao)
        return RespostaFalsa()

    monkeypatch.setattr(urllib.request, "urlopen", abrir_falso)
    corpo = PedidoDoLlama(
        prompt="p",
        n_predict=300,
        stop=["x"],
        temperature=0.6,
        repeat_penalty=1.0,
        seed=5,
        stream=False,
        cache_prompt=True,
    )
    texto = script.ClienteDoLlamaHttp().completar("http://127.0.0.1:8090", corpo)
    assert texto == "<resposta>x</resposta>"
    assert enviados[0].full_url == "http://127.0.0.1:8090/completion"
    dados = enviados[0].data
    assert isinstance(dados, bytes)
    assert json.loads(dados)["seed"] == 5


def _candidatas_com_revisoes(revisoes: Sequence[str | None]) -> list[Candidata]:
    charadas = ["Quem mia e caça rato?", "Quem ronrona no sofá?", "Quem dorme o dia todo?"]
    return [
        Candidata("gato", "fácil", charada, "ok", indice, revisao)
        for indice, (charada, revisao) in enumerate(zip(charadas, revisoes, strict=False))
    ]


def test_revisar_grava_as_revisoes_no_arquivo_de_candidatas(script: ModuleType, tmp_path: Path) -> None:
    candidatas = tmp_path / "candidatas.json"
    candidatas.write_text(
        candidatas_para_texto([Candidata("gato", "fácil", "Quem mia?", "p", 5, None)]), encoding="utf8"
    )
    revisoes = tmp_path / "revisoes.json"
    revisoes.write_text(json.dumps({"gato|fácil|5": "aprovada"}), encoding="utf8")
    assert script.main(["revisar", "--candidatas", str(candidatas), "--revisoes", str(revisoes)]) == 0
    lidas = candidatas_de_texto(candidatas.read_text(encoding="utf8"))
    assert isinstance(lidas, Ok) and lidas.valor[0].revisao == "aprovada"


def test_revisar_com_candidata_inexistente_nao_grava_nada(script: ModuleType, tmp_path: Path) -> None:
    candidatas = tmp_path / "candidatas.json"
    original = candidatas_para_texto([Candidata("gato", "fácil", "Quem mia?", "p", 5, None)])
    candidatas.write_text(original, encoding="utf8")
    revisoes = tmp_path / "revisoes.json"
    revisoes.write_text(json.dumps({"gato|fácil|6": "aprovada"}), encoding="utf8")
    assert script.main(["revisar", "--candidatas", str(candidatas), "--revisoes", str(revisoes)]) == 1
    assert candidatas.read_text(encoding="utf8") == original


def test_completar_pede_so_as_celulas_sem_aprovada_com_sementes_novas(
    script: ModuleType, tmp_path: Path
) -> None:
    saida = tmp_path / "candidatas.json"
    existentes = [
        Candidata("gato", "fácil", "Quem mia?", "p", 30, "aprovada"),
        Candidata("gato", "médio", "Quem caça rato?", "p", 31, "recusada: vaga"),
        Candidata("gato", "difícil", "Quem tem sete vidas?", "p", 32, None),
    ]
    saida.write_text(candidatas_para_texto(existentes), encoding="utf8")
    servidor = ServidorFalso()
    script.completar_candidatas("http://127.0.0.1:8090", 2, saida, servidor, ["gato"], None)
    assert [pedido["seed"] for pedido in servidor.pedidos] == [33, 34]
    lidas = candidatas_de_texto(saida.read_text(encoding="utf8"))
    assert isinstance(lidas, Ok)
    assert [(c.nivel, c.semente) for c in lidas.valor[3:]] == [("médio", 33), ("médio", 34)]
