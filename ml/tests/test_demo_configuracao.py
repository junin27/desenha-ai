"""Spec `inicializacao-da-demo`, "Configuração da demo numa fonte só" (limpeza-da-revisao-de-codigo, D4)."""

import importlib.util
import json
from pathlib import Path
from types import ModuleType

from desenha_ml.demo import checklist, configuracao, servidores
from desenha_ml.demo.configuracao import gerar_contrato_da_demo

RAIZ = Path(__file__).parents[2]


def _carregar_script(nome: str) -> ModuleType:
    especificacao = importlib.util.spec_from_file_location(nome, RAIZ / "scripts" / f"{nome}.py")
    assert especificacao is not None and especificacao.loader is not None
    modulo = importlib.util.module_from_spec(especificacao)
    especificacao.loader.exec_module(modulo)
    return modulo


def test_configuracao_da_demo_tem_os_valores_do_estande() -> None:
    assert configuracao.HOST_LOCAL == "127.0.0.1"
    assert (configuracao.PORTA_DO_DESTILADO, configuracao.PORTA_DO_BASE) == (8080, 8081)
    assert configuracao.MAXIMO_DE_TOKENS_POR_FALA == 300
    assert configuracao.TEMPERATURA == 0.3
    assert configuracao.PENALIDADE_DE_REPETICAO == 1.0
    assert configuracao.SEGUNDOS_MAXIMOS_DA_FALA == 25
    assert configuracao.CAMINHO_DO_GGUF_BASE == "modelos/qwen3-1.7b-base-Q8_0.gguf"
    assert configuracao.CAMINHO_DO_GGUF_DO_ZE == "modelos/zedorabisco-1.7b.gguf"


def test_servidores_e_checklist_usam_a_configuracao() -> None:
    entradas = servidores.EntradasDoPlano(
        "llama-server", "ze.gguf", 1, "base.gguf", 1, "jogo", 8 * servidores.GIB
    )
    plano = servidores.planejar_servidores(entradas)
    assert [servidor.porta for servidor in plano.servidores] == [
        configuracao.PORTA_DO_DESTILADO,
        configuracao.PORTA_DO_BASE,
    ]
    linha = plano.servidores[0].linha
    assert linha[linha.index("-n") + 1] == str(configuracao.MAXIMO_DE_TOKENS_POR_FALA)
    lenta = checklist.item_do_ze("x", configuracao.SEGUNDOS_MAXIMOS_DA_FALA + 1, 1)
    assert lenta.situacao == "falha"
    assert f"o limite é {configuracao.SEGUNDOS_MAXIMOS_DA_FALA} s" in lenta.detalhe


def test_scripts_com_os_mesmos_nomes_de_gguf() -> None:
    preparar = _carregar_script("preparar_demo")
    iniciar = _carregar_script("iniciar_demo")
    assert Path(configuracao.CAMINHO_DO_GGUF_BASE).name == preparar.NOME_DO_GGUF_BASE_NA_DEMO
    assert Path(configuracao.CAMINHO_DO_GGUF_DO_ZE).name == preparar.NOME_DO_GGUF_DO_ZE_NA_DEMO
    assert iniciar.NOME_DO_GGUF_BASE == configuracao.CAMINHO_DO_GGUF_BASE
    assert iniciar.NOME_DO_GGUF_DO_ZE == configuracao.CAMINHO_DO_GGUF_DO_ZE


def test_conferir_demo_pede_a_charada_com_a_temperatura_do_jogo() -> None:
    conferir = _carregar_script("conferir_demo")
    assert conferir.TEMPERATURA_DA_CHARADA == configuracao.TEMPERATURA
    assert conferir.PENALIDADE_DE_REPETICAO == configuracao.PENALIDADE_DE_REPETICAO


def test_contrato_da_demo_versionado_esta_atualizado() -> None:
    versionado = json.loads((RAIZ / "contratos" / "demo.json").read_text(encoding="utf8"))
    assert versionado == gerar_contrato_da_demo()
