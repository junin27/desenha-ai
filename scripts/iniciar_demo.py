"""Inicia a demo SEM internet: servidores do Zé, espera por saúde e jogo em tela cheia (spec inicializacao-da-demo).

Uso (a partir de `projeto_final/`), normalmente pelo `Iniciar Desenha Aí.bat`:
    ml/.venv/Scripts/python scripts/iniciar_demo.py
Ctrl+C ou fechar a janela encerra os servidores.
"""

import os
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from collections.abc import Callable, Sequence
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from demo_comum import (
    PASTA_DA_DEMO,
    configurar_saida_em_utf8,
    ler_manifesto,
    memoria_livre_em_bytes,
)
from desenha_ml.demo.configuracao import (
    CAMINHO_DO_GGUF_BASE,
    CAMINHO_DO_GGUF_DO_ZE,
    HOST_LOCAL,
    PORTA_DO_DESTILADO,
)
from desenha_ml.demo.dono_da_porta import porta_e_nossa
from desenha_ml.demo.manifesto import Manifesto
from desenha_ml.demo.navegador import (
    PastasDoWindows,
    argumentos_do_navegador,
    localizar_navegador,
)
from desenha_ml.demo.politicas import politicas_faltando
from desenha_ml.demo.saude import (
    EstadoDoServidor,
    ServidorEsperado,
    esperar_servidores,
    interpretar_health,
    modelo_do_props_confere,
)
from desenha_ml.demo.servidores import (
    EntradasDoPlano,
    ServidorPlanejado,
    planejar_servidores,
)
from desenha_ml.demo.supervisao import supervisar
from desenha_ml.resultado import Erro, Ok, Resultado
from job_do_windows import JobDoWindows, criar_job_que_encerra_os_filhos, iniciar_no_job
from politicas_do_quiosque import RegistroDoUsuario
from tabela_tcp import tabela_tcp_do_windows

COMANDO_DO_SCRIPT_DE_POLITICAS = (
    r"ml\.venv\Scripts\python scripts\politicas_do_quiosque.py"
)

NOME_DO_GGUF_BASE = CAMINHO_DO_GGUF_BASE
NOME_DO_GGUF_DO_ZE = CAMINHO_DO_GGUF_DO_ZE
SEGUNDOS_DA_SONDA = 2
SEGUNDOS_PARA_ENCERRAR = 5
SEGUNDOS_ENTRE_CONFERENCIAS = 1.0
SEGUNDOS_PARA_O_NAVEGADOR_SUBIR = 2.0


def sondar_health(porta: int) -> EstadoDoServidor:
    """Um GET /health; qualquer falha de rede é "fora", e o 503 do carregamento é "carregando"."""
    try:
        with urllib.request.urlopen(
            f"http://{HOST_LOCAL}:{porta}/health", timeout=SEGUNDOS_DA_SONDA
        ) as resposta:
            return interpretar_health(
                resposta.status, resposta.read().decode("utf8", "replace")
            )
    except urllib.error.HTTPError as erro:
        return interpretar_health(erro.code, erro.read().decode("utf8", "replace"))
    except OSError:
        return interpretar_health(None, "")


def modelo_confere(porta: int, modelo_esperado: str | None) -> bool:
    """GET /props: o servidor que responde carrega o GGUF que esta demo pediu.

    /health sozinho não identifica o dono da porta: outro programa pode responder {"status":"ok"}.
    Sem modelo esperado não há como confirmar, então a resposta conta como de outro programa.
    """
    if modelo_esperado is None:
        return False
    try:
        with urllib.request.urlopen(
            f"http://{HOST_LOCAL}:{porta}/props", timeout=SEGUNDOS_DA_SONDA
        ) as resposta:
            return modelo_do_props_confere(
                resposta.read().decode("utf8", "replace"), modelo_esperado
            )
    except OSError:
        return False


def porta_livre(porta: int) -> bool:
    """Um bind de teste: se outro programa já escuta a porta, o bind falha e nenhum servidor novo sobe."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as teste:
            teste.bind((HOST_LOCAL, porta))
    except OSError:
        return False
    return True


def ler_registro(caminho: str) -> str:
    arquivo = Path(caminho)
    return (
        arquivo.read_text(encoding="utf8", errors="replace")
        if arquivo.is_file()
        else ""
    )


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


def _entradas(manifesto: Manifesto) -> EntradasDoPlano:
    tamanhos = {arquivo.caminho: arquivo.tamanho for arquivo in manifesto.arquivos}
    gguf_do_ze = (
        None if manifesto.modo_ensaio else str(PASTA_DA_DEMO / NOME_DO_GGUF_DO_ZE)
    )
    return EntradasDoPlano(
        executavel=str(next(PASTA_DA_DEMO.joinpath("llama").rglob("llama-server.exe"))),
        gguf_do_ze=gguf_do_ze,
        tamanho_do_gguf_do_ze=tamanhos.get(NOME_DO_GGUF_DO_ZE, 0),
        gguf_base=str(PASTA_DA_DEMO / NOME_DO_GGUF_BASE),
        tamanho_do_gguf_base=tamanhos[NOME_DO_GGUF_BASE],
        pasta_do_jogo=str(PASTA_DA_DEMO / "jogo"),
        memoria_livre=memoria_livre_em_bytes(),
    )


def _pastas_do_windows() -> PastasDoWindows:
    return PastasDoWindows(
        program_files=os.environ.get("ProgramFiles", r"C:\Program Files"),
        program_files_x86=os.environ.get(
            "ProgramFiles(x86)", r"C:\Program Files (x86)"
        ),
        local_app_data=os.environ.get("LOCALAPPDATA", ""),
    )


def _politicas_faltando_no(navegador: str) -> list[str]:
    """Lê o HKCU só para conferir: o lançador nunca grava, quem grava é o scripts/politicas_do_quiosque.py."""
    return politicas_faltando(RegistroDoUsuario(), navegador)


def _abrir_o_jogo(
    job: JobDoWindows, navegador: tuple[str, str]
) -> Resultado["subprocess.Popen[bytes]"]:
    url = f"http://{HOST_LOCAL}:{PORTA_DO_DESTILADO}/"
    argumentos = argumentos_do_navegador(url, str(PASTA_DA_DEMO / "perfil"))
    try:
        # no Job Object, o navegador morre com o lançador mesmo se a janela for fechada pelo X (14º ciclo, 8daad04f)
        processo = iniciar_no_job(job, [navegador[1], *argumentos], None)
    except OSError as erro:
        # navegador apagado ou sem permissão entre a busca e o Popen: erro como valor, o finally encerra tudo
        return Erro("navegador_ausente", f"o navegador não abriu: {erro}")
    # com --user-data-dir próprio o Chrome abre um processo novo e fica vivo; sem ele, delegaria para um
    # Chrome já aberto e sairia logo: esta espera transforma esse caso em erro, em vez de fingir que abriu
    time.sleep(SEGUNDOS_PARA_O_NAVEGADOR_SUBIR)
    if processo.poll() is not None:
        return Erro(
            "navegador_ausente",
            f"o navegador ({navegador[0]}) encerrou logo depois de aberto; o jogo não está na tela",
        )
    return Ok(processo)


def _modelo_da_linha(linha: Sequence[str]) -> str:
    return linha[linha.index("-m") + 1]


def _quem_encerrou(processo: "subprocess.Popen[bytes]") -> Callable[[], bool]:
    return lambda: processo.poll() is not None


def esperado_para(
    servidor: ServidorPlanejado, registro: str, processo: "subprocess.Popen[bytes]"
) -> ServidorEsperado:
    """Pronto = /health ok, /props com o nosso GGUF, dono da porta é o nosso PID e o processo ainda vive."""
    modelo = _modelo_da_linha(servidor.linha)
    return ServidorEsperado(
        servidor.nome,
        servidor.porta,
        registro,
        encerrou=_quem_encerrou(processo),
        confirmar=lambda: (
            modelo_confere(servidor.porta, modelo)
            and porta_e_nossa(
                tabela_tcp_do_windows(), HOST_LOCAL, servidor.porta, processo.pid
            )
        ),
    )


def _subir(
    servidores: Sequence[ServidorPlanejado], job: JobDoWindows
) -> tuple[list["subprocess.Popen[bytes]"], list[ServidorEsperado]]:
    processos, esperados = [], []
    for servidor in servidores:
        registro = PASTA_DA_DEMO / "registros" / f"{servidor.porta}.log"
        print(f"Subindo {servidor.nome} na porta {servidor.porta}...")
        processo = iniciar_no_job(job, list(servidor.linha), registro)
        processos.append(processo)
        esperados.append(esperado_para(servidor, str(registro), processo))
    return processos, esperados


def _primeira_porta_ocupada(servidores: Sequence[ServidorPlanejado]) -> int | None:
    return next(
        (servidor.porta for servidor in servidores if not porta_livre(servidor.porta)),
        None,
    )


def _esperar_e_abrir(
    processos: Sequence["subprocess.Popen[bytes]"],
    esperados: Sequence[ServidorEsperado],
    job: JobDoWindows,
    navegador: tuple[str, str],
) -> Resultado["subprocess.Popen[bytes]"]:
    espera = esperar_servidores(
        esperados, sondar_health, time.monotonic, time.sleep, ler_registro
    )
    if isinstance(espera, Erro):
        return espera
    if any(processo.poll() is not None for processo in processos):
        return Erro(
            "servidor_sem_resposta",
            "um servidor encerrou antes de abrir o jogo; o navegador não foi aberto.",
        )
    return _abrir_o_jogo(job, navegador)


def _supervisionar(
    processos_por_porta: dict[int, "subprocess.Popen[bytes]"],
    navegador: "subprocess.Popen[bytes]",
) -> int:
    """Só a queda do destilado encerra a demo com erro; a do base avisa uma vez e o jogo segue (0d49cd42).

    O navegador fechado pelo operador (pelo X, por exemplo) é o fim normal da demo: sai com 0. Se o servidor
    do Zé cai no mesmo instante, o erro vence, porque ele é a causa que o operador precisa ver.
    """
    avisados: set[int] = set()
    while True:
        supervisao = supervisar(
            {
                porta: processo.poll() is None
                for porta, processo in processos_por_porta.items()
            },
            PORTA_DO_DESTILADO,
            navegador_vivo=navegador.poll() is None,
        )
        for porta in supervisao.opcionais_caidos:
            if porta not in avisados:
                avisados.add(porta)
                print(
                    f"AVISO: o servidor opcional da porta {porta} caiu; "
                    "as respostas livres ficam indisponíveis, o jogo segue."
                )
        if supervisao.servidor_essencial_caiu:
            print(
                "ERRO: o servidor do Zé terminou sozinho; veja demo/registros/.",
                file=sys.stderr,
            )
            return 1
        if supervisao.navegador_fechou:
            print("O navegador foi fechado; a demo encerra os servidores.")
            return 0
        time.sleep(SEGUNDOS_ENTRE_CONFERENCIAS)


def main() -> int:
    configurar_saida_em_utf8()
    manifesto = ler_manifesto()
    if isinstance(manifesto, Erro):
        print(f"ERRO: {manifesto.detalhe}", file=sys.stderr)
        return 1
    plano = planejar_servidores(_entradas(manifesto.valor))
    for aviso in plano.avisos:
        print(f"AVISO: {aviso}")
    # antes de qualquer servidor: sem políticas o quiosque não abre, e nada precisa ser encerrado depois
    navegador_localizado = localizar_navegador(
        lambda caminho: Path(caminho).is_file(), _pastas_do_windows()
    )
    if isinstance(navegador_localizado, Erro):
        print(f"ERRO: {navegador_localizado.detalhe}", file=sys.stderr)
        return 1
    nome_do_navegador = navegador_localizado.valor[0]
    if faltando := _politicas_faltando_no(nome_do_navegador):
        print(
            f"ERRO: faltam as políticas do quiosque no {nome_do_navegador} ({', '.join(faltando)}); "
            f"rode `{COMANDO_DO_SCRIPT_DE_POLITICAS}` antes.",
            file=sys.stderr,
        )
        return 1
    if (ocupada := _primeira_porta_ocupada(plano.servidores)) is not None:
        print(
            f"ERRO: a porta {ocupada} já está em uso por outro programa; feche-o e rode de novo.",
            file=sys.stderr,
        )
        return 1
    job = criar_job_que_encerra_os_filhos()
    processos, esperados = _subir(plano.servidores, job)
    navegador: subprocess.Popen[bytes] | None = None
    try:
        abertura = _esperar_e_abrir(
            processos, esperados, job, navegador_localizado.valor
        )
        if isinstance(abertura, Erro):
            print(f"ERRO: {abertura.detalhe}", file=sys.stderr)
            return 1
        navegador = abertura.valor
        print("Demo no ar. Ctrl+C (ou fechar esta janela) encerra os servidores.")
        portas = [servidor.porta for servidor in plano.servidores]
        return _supervisionar(dict(zip(portas, processos)), navegador)
    except KeyboardInterrupt:
        print("Encerrando...")
        return 0
    finally:
        # o navegador sai em toda saída: sem servidor, a página de quiosque não tem o que mostrar
        encerrar(processos, SEGUNDOS_PARA_ENCERRAR)
        if navegador is not None:
            encerrar([navegador], SEGUNDOS_PARA_ENCERRAR)
        job.fechar()


if __name__ == "__main__":
    sys.exit(main())
