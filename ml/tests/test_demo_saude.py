"""Requisito "Espera por saúde antes do navegador" (spec inicializacao-da-demo)."""

from collections.abc import Callable

from desenha_ml.demo.saude import (
    LINHAS_DO_REGISTRO_NO_ERRO,
    PRAZO_EM_SEGUNDOS,
    EstadoDoServidor,
    ServidorEsperado,
    esperar_servidores,
    interpretar_health,
    modelo_do_props_confere,
    ultimas_linhas,
)
from desenha_ml.resultado import Erro, Ok

DESTILADO = ServidorEsperado(nome="Zé destilado", porta=8080, registro="demo/registros/destilado.log")
BASE = ServidorEsperado(nome="Qwen3 base", porta=8081, registro="demo/registros/base.log")


class RelogioFalso:
    """Tempo simulado: dormir avança o relógio, então o teste de 90 s roda instantâneo."""

    def __init__(self) -> None:
        self.agora_em_segundos = 0.0

    def agora(self) -> float:
        return self.agora_em_segundos

    def dormir(self, segundos: float) -> None:
        self.agora_em_segundos += segundos


def _registro_de(linhas: int) -> Callable[[str], str]:
    texto = "\n".join(f"linha {numero}" for numero in range(1, linhas + 1))
    return lambda _caminho: texto


def test_health_200_com_status_ok_e_pronto() -> None:
    assert interpretar_health(200, '{"status":"ok"}') == "pronto"


def test_health_503_e_modelo_ainda_carregando() -> None:
    assert interpretar_health(503, '{"error":{"message":"Loading model"}}') == "carregando"


def test_health_sem_conexao_ou_resposta_estranha_e_fora() -> None:
    assert interpretar_health(None, "") == "fora"
    assert interpretar_health(500, "erro") == "fora"
    assert interpretar_health(200, "<html>outra coisa na porta</html>") == "fora"


def test_servidores_que_ficam_prontos_liberam_o_navegador() -> None:
    relogio = RelogioFalso()
    tentativas: dict[int, int] = {8080: 0, 8081: 0}

    def sondar(porta: int) -> EstadoDoServidor:
        tentativas[porta] += 1
        return "pronto" if tentativas[porta] >= 3 else "carregando"

    resultado = esperar_servidores([DESTILADO, BASE], sondar, relogio.agora, relogio.dormir, _registro_de(0))

    assert resultado == Ok(None)


def test_servidor_que_nao_sobe_mostra_o_nome_a_porta_e_as_ultimas_20_linhas() -> None:
    relogio = RelogioFalso()

    def sondar(porta: int) -> EstadoDoServidor:
        return "pronto" if porta == 8081 else "fora"

    resultado = esperar_servidores([DESTILADO, BASE], sondar, relogio.agora, relogio.dormir, _registro_de(30))

    assert isinstance(resultado, Erro)
    assert resultado.codigo == "servidor_sem_resposta"
    assert "Zé destilado não respondeu na porta 8080" in resultado.detalhe
    assert "Qwen3 base" not in resultado.detalhe
    assert "linha 30" in resultado.detalhe and "linha 11" in resultado.detalhe
    assert "linha 10\n" not in resultado.detalhe + "\n"
    assert relogio.agora_em_segundos >= PRAZO_EM_SEGUNDOS


def test_o_prazo_e_de_90_segundos() -> None:
    assert PRAZO_EM_SEGUNDOS == 90
    assert LINHAS_DO_REGISTRO_NO_ERRO == 20


def test_ultimas_linhas_ignora_linhas_vazias_do_fim() -> None:
    assert ultimas_linhas("a\nb\nc\n\n", 2) == "b\nc"
    assert ultimas_linhas("", 20) == ""


def _servidor_com(
    confirmar: Callable[[], bool] | None = None, encerrou: Callable[[], bool] | None = None
) -> ServidorEsperado:
    return ServidorEsperado(
        nome="Zé destilado",
        porta=8080,
        registro="demo/registros/destilado.log",
        encerrou=encerrou,
        confirmar=confirmar,
    )


def test_servidor_que_responde_health_sem_o_nosso_modelo_nao_fica_pronto() -> None:
    """Requisito "Lançador só abre o quiosque no próprio servidor": /health de outro programa não basta."""
    relogio = RelogioFalso()

    resultado = esperar_servidores(
        [_servidor_com(confirmar=lambda: False)],
        lambda _porta: "pronto",
        relogio.agora,
        relogio.dormir,
        _registro_de(0),
    )

    assert isinstance(resultado, Erro)
    assert "Zé destilado não respondeu na porta 8080" in resultado.detalhe
    assert relogio.agora_em_segundos >= PRAZO_EM_SEGUNDOS


def test_servidor_confirmado_e_vivo_libera_o_navegador() -> None:
    relogio = RelogioFalso()

    resultado = esperar_servidores(
        [_servidor_com(confirmar=lambda: True, encerrou=lambda: False)],
        lambda _porta: "pronto",
        relogio.agora,
        relogio.dormir,
        _registro_de(0),
    )

    assert resultado == Ok(None)


def test_processo_que_ja_saiu_falha_logo_sem_esperar_o_prazo() -> None:
    """Requisito "Lançador só abre o quiosque no próprio servidor": llama sem a porta falha logo."""
    relogio = RelogioFalso()

    resultado = esperar_servidores(
        [_servidor_com(encerrou=lambda: True)],
        lambda _porta: "carregando",
        relogio.agora,
        relogio.dormir,
        _registro_de(3),
    )

    assert isinstance(resultado, Erro)
    assert "encerrou antes de ficar pronto" in resultado.detalhe
    assert relogio.agora_em_segundos < PRAZO_EM_SEGUNDOS


def test_processo_que_morre_depois_da_resposta_nao_conta_como_pronto() -> None:
    relogio = RelogioFalso()
    sondas: list[bool] = []

    def encerrou() -> bool:
        sondas.append(True)
        return len(sondas) > 1  # vivo na checagem inicial e morto logo depois de responder

    resultado = esperar_servidores(
        [_servidor_com(encerrou=encerrou)],
        lambda _porta: "pronto",
        relogio.agora,
        relogio.dormir,
        _registro_de(0),
    )

    assert isinstance(resultado, Erro)


def test_props_com_o_nosso_gguf_confere_mesmo_com_outra_caixa_e_separador() -> None:
    corpo = '{"model_path": "C:\\\\Demo\\\\ze.gguf", "status": "ok"}'

    assert modelo_do_props_confere(corpo, "c:/demo/ZE.gguf") is True


def test_props_sem_model_path_ou_com_outro_gguf_nao_confere() -> None:
    assert modelo_do_props_confere('{"status":"ok"}', "C:/demo/ze.gguf") is False
    assert modelo_do_props_confere('{"model_path": "D:/outro.gguf"}', "C:/demo/ze.gguf") is False
    assert modelo_do_props_confere("<html>outra coisa</html>", "C:/demo/ze.gguf") is False
