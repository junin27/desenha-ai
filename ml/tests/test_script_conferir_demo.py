"""Scripts de conferência: leitura das vozes e pedido da fala real (spec checklist-do-evento)."""

import importlib.util
import io
import json
import struct
import sys
from collections.abc import Mapping, Sequence
from pathlib import Path
from types import ModuleType

import pytest
from registro_falso import RegistroEmMemoria

from desenha_ml.demo.checklist import VozInstalada, item_de_voz
from desenha_ml.demo.dono_da_porta import ESTADO_ESCUTANDO
from desenha_ml.demo.politicas import aplicar_politicas

CAMINHO_DO_SCRIPT = Path(__file__).parents[2] / "scripts" / "conferir_demo.py"
CHAVE_ONECORE = r"SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens"
CHAVE_SAPI = r"SOFTWARE\Microsoft\Speech\Voices\Tokens"
EXECUTAVEL_DA_DEMO = r"C:\Users\x\demo\llama\llama-server.exe"


def _carregar_script() -> ModuleType:
    especificacao = importlib.util.spec_from_file_location("conferir_demo", CAMINHO_DO_SCRIPT)
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


class RegistroFalso:
    """Registro do Windows simulado: chave -> subchaves, e (chave, valor) -> texto."""

    def __init__(
        self, subchaves: Mapping[str, Sequence[str]], valores: Mapping[tuple[str, str], str]
    ) -> None:
        self.subchaves_por_chave = subchaves
        self.valores = valores

    def subchaves(self, chave: str) -> list[str]:
        return list(self.subchaves_por_chave.get(chave, []))

    def valor(self, chave: str, nome: str) -> str | None:
        return self.valores.get((chave, nome))


def test_vozes_do_registro_junta_as_duas_chaves_com_nome_e_idioma() -> None:
    script = _carregar_script()
    registro = RegistroFalso(
        subchaves={CHAVE_ONECORE: ["MSTTS_V110_ptBR_Maria"], CHAVE_SAPI: ["TTS_MS_en-US_Zira_11.0"]},
        valores={
            (CHAVE_ONECORE + r"\MSTTS_V110_ptBR_Maria\Attributes", "Name"): "Microsoft Maria",
            (CHAVE_ONECORE + r"\MSTTS_V110_ptBR_Maria\Attributes", "Language"): "416",
            (CHAVE_SAPI + r"\TTS_MS_en-US_Zira_11.0\Attributes", "Name"): "Microsoft Zira",
            (CHAVE_SAPI + r"\TTS_MS_en-US_Zira_11.0\Attributes", "Language"): "409",
        },
    )

    vozes = script.vozes_do_registro(registro)

    assert VozInstalada("Microsoft Maria", "416") in vozes
    assert VozInstalada("Microsoft Zira", "409") in vozes
    assert item_de_voz(vozes).situacao == "ok"


def test_so_zira_em_ingles_vira_aviso() -> None:
    script = _carregar_script()
    registro = RegistroFalso(
        subchaves={CHAVE_SAPI: ["Zira"]},
        valores={
            (CHAVE_SAPI + r"\Zira\Attributes", "Language"): "409",
            (CHAVE_SAPI + r"\Zira\Attributes", "Name"): "Zira",
        },
    )

    assert item_de_voz(script.vozes_do_registro(registro)).situacao == "aviso"


def test_chave_sem_atributos_e_ignorada_sem_quebrar() -> None:
    script = _carregar_script()
    registro = RegistroFalso(subchaves={CHAVE_ONECORE: ["Quebrada"]}, valores={})

    assert script.vozes_do_registro(registro) == []


def test_pedido_da_charada_usa_o_prompt_do_qwen_e_a_parada() -> None:
    script = _carregar_script()

    corpo = json.loads(script.corpo_do_pedido_da_charada())

    assert corpo["prompt"].startswith("<|im_start|>system")
    assert "TAREFA: CHARADA" in corpo["prompt"]
    assert corpo["stop"] == ["<|im_end|>"]
    assert corpo["stream"] is False
    assert corpo["n_predict"] == 300


def test_pedido_da_charada_gera_como_o_jogo() -> None:
    """A fala real do checklist usa a mesma geração do jogo (jogo-web D8: 0,3 e sem penalidade)."""
    corpo = json.loads(_carregar_script().corpo_do_pedido_da_charada())

    assert corpo["temperature"] == 0.3
    assert corpo["repeat_penalty"] == 1.0


def test_pedir_charada_sem_servidor_devolve_none(tmp_path: Path) -> None:
    script = _carregar_script()

    assert script.pedir_charada(1) is None


def test_saida_em_cp1252_passa_a_imprimir_os_simbolos_do_checklist(monkeypatch: pytest.MonkeyPatch) -> None:
    """Regressão achada rodando: o console do Windows em cp1252 quebrava no ✗ (UnicodeEncodeError)."""
    bytes_da_saida = io.BytesIO()
    monkeypatch.setattr(sys, "stdout", io.TextIOWrapper(bytes_da_saida, encoding="cp1252"))

    _carregar_script().configurar_saida_em_utf8()
    print("✓ ✗ ⚠ →")
    sys.stdout.flush()

    assert bytes_da_saida.getvalue().decode("utf8").strip() == "✓ ✗ ⚠ →"


def test_porta_do_destilado_ocupada_por_outro_programa_pula_a_fala_sem_subir_servidor() -> None:
    """Achado no ensaio: um Apache na 8080 fazia o servidor temporário falhar com um erro confuso."""
    script = _carregar_script()

    item = script.item_da_fala_pulada({8080: "outro", 8081: "livre"}, divergencias=[])

    assert item is not None and item.situacao == "falha"
    assert "8080" in item.detalhe and "não testada" in item.detalhe


def test_fala_so_e_testada_com_arquivos_integros_e_portas_livres_ou_da_demo() -> None:
    script = _carregar_script()

    assert script.item_da_fala_pulada({8080: "livre", 8081: "da_demo"}, divergencias=[]) is None
    pulada = script.item_da_fala_pulada({8080: "livre"}, divergencias=[object()])
    assert pulada is not None and "arquivos" in pulada.detalhe


class _SocketFalso:
    """socket.create_connection simulado: a porta ou está livre (recusa) ou alguém escuta."""

    def __init__(self, porta_aberta: bool) -> None:
        self.porta_aberta = porta_aberta

    def create_connection(self, _endereco: object, timeout: float | None = None) -> object:
        if not self.porta_aberta:
            raise ConnectionRefusedError("livre")
        return _ConexaoFalsa()


class _ConexaoFalsa:
    def __enter__(self) -> "_ConexaoFalsa":
        return self

    def __exit__(self, *_: object) -> None:
        return None


def test_ocupacao_de_outro_programa_com_health_ok_e_props_sem_o_gguf_nao_e_da_demo(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Requisito "Lançador só abre o quiosque no próprio servidor": quem imita /health não é a demo."""
    script = _carregar_script()
    monkeypatch.setattr(script, "socket", _SocketFalso(porta_aberta=True))
    monkeypatch.setattr(script, "sondar_health", lambda _porta: "pronto")
    monkeypatch.setattr(script, "modelo_confere", lambda _porta, _modelo: False)

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "outro"


def test_ocupacao_da_demo_exige_health_props_com_o_gguf_e_porta_livre_quando_nada_escuta(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    script = _carregar_script()
    _preparar_porta_que_responde(monkeypatch, script, pid_dono=PID_DO_IMITADOR)
    monkeypatch.setattr(script, "caminho_do_executavel", lambda _pid: EXECUTAVEL_DA_DEMO, raising=False)

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "da_demo"

    monkeypatch.setattr(script, "socket", _SocketFalso(porta_aberta=False))

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "livre"


PID_DO_IMITADOR = 777


def _tabela_com_dono_na_8080(pid: int) -> bytes:
    """Tabela TCP com um listener em todos os endereços na porta 8080 (layout MIB_TCPROW_OWNER_PID)."""
    porta_de_rede = ((8080 & 0xFF) << 8) | (8080 >> 8)
    linha = struct.pack("<6I", ESTADO_ESCUTANDO, 0, porta_de_rede, 0, 0, pid)
    return struct.pack("<I", 1) + linha


def _preparar_porta_que_responde(monkeypatch: pytest.MonkeyPatch, script: ModuleType, pid_dono: int) -> None:
    monkeypatch.setattr(script, "socket", _SocketFalso(porta_aberta=True))
    monkeypatch.setattr(script, "sondar_health", lambda _porta: "pronto")
    monkeypatch.setattr(script, "modelo_confere", lambda _porta, _modelo: True)
    monkeypatch.setattr(script, "tabela_tcp_do_windows", lambda: _tabela_com_dono_na_8080(pid_dono))


def test_imitador_com_health_e_props_mas_outro_executavel_e_outro_programa(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Requisito "Conferência da demo confere o dono da porta" (14º ciclo, 58459efb): só llama conta."""
    script = _carregar_script()
    _preparar_porta_que_responde(monkeypatch, script, pid_dono=PID_DO_IMITADOR)
    monkeypatch.setattr(script, "caminho_do_executavel", lambda _pid: r"C:\Python\python.exe", raising=False)

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "outro"


def test_dono_llama_server_com_health_e_props_e_da_demo(monkeypatch: pytest.MonkeyPatch) -> None:
    script = _carregar_script()
    _preparar_porta_que_responde(monkeypatch, script, pid_dono=PID_DO_IMITADOR)
    monkeypatch.setattr(
        script,
        "caminho_do_executavel",
        lambda _pid: EXECUTAVEL_DA_DEMO,
        raising=False,
    )

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "da_demo"


def test_sem_a_api_de_processo_a_porta_nao_e_confirmada_como_da_demo(monkeypatch: pytest.MonkeyPatch) -> None:
    """Falha fechada: sem o nome do executável (API indisponível), a porta conta como de outro programa."""
    script = _carregar_script()
    _preparar_porta_que_responde(monkeypatch, script, pid_dono=PID_DO_IMITADOR)
    monkeypatch.setattr(script, "caminho_do_executavel", lambda _pid: None, raising=False)

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "outro"


def test_politicas_do_quiosque_faltando_avisam_na_conferencia() -> None:
    """Requisito "Políticas do navegador do quiosque": a conferência avisa, com o script a rodar."""
    script = _carregar_script()

    item = script.item_das_politicas(RegistroEmMemoria())

    assert item.situacao == "aviso"
    assert "politicas_do_quiosque.py" in item.acao


def test_politicas_do_quiosque_presentes_deixam_a_conferencia_ok() -> None:
    script = _carregar_script()
    registro = RegistroEmMemoria()
    aplicar_politicas(registro)

    assert script.item_das_politicas(registro).situacao == "ok"


def test_llama_server_de_outra_pasta_e_outro_programa_mesmo_com_health_e_props(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Requisito "Conferência da demo confere o dono da porta" (14º ciclo, 58459efb): outra pasta não é a demo."""
    script = _carregar_script()
    _preparar_porta_que_responde(monkeypatch, script, pid_dono=PID_DO_IMITADOR)
    monkeypatch.setattr(
        script,
        "caminho_do_executavel",
        lambda _pid: r"C:\Users\visitante\Downloads\llama-server.exe",
        raising=False,
    )

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "outro"


def test_caminho_da_demo_com_maiusculas_diferentes_ainda_e_da_demo(monkeypatch: pytest.MonkeyPatch) -> None:
    """Requisito "Conferência da demo confere o dono da porta": caminho igual sem diferença de maiúsculas."""
    script = _carregar_script()
    _preparar_porta_que_responde(monkeypatch, script, pid_dono=PID_DO_IMITADOR)
    monkeypatch.setattr(
        script,
        "caminho_do_executavel",
        lambda _pid: EXECUTAVEL_DA_DEMO.upper(),
        raising=False,
    )

    assert script.ocupacao_da_porta(8080, "ze.gguf", EXECUTAVEL_DA_DEMO) == "da_demo"
