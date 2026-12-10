"""Requisito "Lançador só abre o quiosque no próprio servidor" (spec inicializacao-da-demo, D20 do 13º ciclo).

A tabela TCP chega como bytes da API GetExtendedTcpTable (TCP_TABLE_OWNER_PID_LISTENER); o teste
monta esses bytes na mão, no layout do Windows, para provar a leitura sem tocar no sistema.
"""

import ipaddress
import struct

from desenha_ml.demo.dono_da_porta import (
    ESTADO_ESCUTANDO,
    dono_confere,
    dono_e_o_llama_da_demo,
    ler_tabela_tcp,
    pid_dono_da_porta,
    porta_e_nossa,
)

LOCAL = "127.0.0.1"
ESTADO_ESTABELECIDO = 5  # MIB_TCP_STATE_ESTAB: conexão aceita, não é listener
PORTA = 8080


def _porta_de_rede(porta: int) -> int:
    """O Windows guarda a porta em ordem de rede nos 2 bytes baixos do DWORD."""
    return ((porta & 0xFF) << 8) | (porta >> 8)


def _tabela(linhas: list[tuple[int, str, int, int]]) -> bytes:
    """Monta a tabela: (estado, endereço, porta, pid) por linha, no layout MIB_TCPROW_OWNER_PID."""
    corpo = b"".join(
        struct.pack(
            "<6I",
            estado,
            int.from_bytes(ipaddress.IPv4Address(endereco).packed, "little"),
            _porta_de_rede(porta),
            0,
            0,
            pid,
        )
        for estado, endereco, porta, pid in linhas
    )
    return struct.pack("<I", len(linhas)) + corpo


def test_ler_tabela_devolve_endereco_porta_e_pid_de_cada_linha() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 4321)])

    assert ler_tabela_tcp(dados)[0].endereco == LOCAL
    assert ler_tabela_tcp(dados)[0].porta == PORTA
    assert ler_tabela_tcp(dados)[0].pid == 4321


def test_pid_dono_da_porta_e_o_que_escuta_em_127_0_0_1() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 4321)])

    assert pid_dono_da_porta(dados, LOCAL, PORTA) == 4321


def test_conexao_aceita_na_porta_nao_conta_como_dono() -> None:
    dados = _tabela([(ESTADO_ESTABELECIDO, LOCAL, PORTA, 4321)])

    assert pid_dono_da_porta(dados, LOCAL, PORTA) is None


def test_listener_de_outro_endereco_ou_outra_porta_nao_conta() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, "10.0.0.7", PORTA, 4321), (ESTADO_ESCUTANDO, LOCAL, 8081, 999)])

    assert pid_dono_da_porta(dados, LOCAL, PORTA) is None


def test_listener_em_todos_os_enderecos_tambem_e_dono_da_porta() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, "0.0.0.0", PORTA, 4321)])

    assert pid_dono_da_porta(dados, LOCAL, PORTA) == 4321


def test_dois_donos_na_mesma_porta_falham_fechado() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 1), (ESTADO_ESCUTANDO, "0.0.0.0", PORTA, 2)])

    assert pid_dono_da_porta(dados, LOCAL, PORTA) is None


def test_sem_tabela_nao_ha_dono_conhecido() -> None:
    assert pid_dono_da_porta(None, LOCAL, PORTA) is None


def test_tabela_truncada_nao_quebra_e_ignora_a_linha_incompleta() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 4321)])

    assert pid_dono_da_porta(dados[:-3], LOCAL, PORTA) is None
    assert pid_dono_da_porta(b"\x01\x00", LOCAL, PORTA) is None


def test_dono_confere_so_com_o_pid_do_llama_que_o_lancador_iniciou() -> None:
    assert dono_confere(4321, 4321) is True
    assert dono_confere(4321, 555) is False


def test_dono_desconhecido_nao_confere_mesmo_com_o_pid_do_llama() -> None:
    assert dono_confere(None, 555) is False


def test_ocupante_que_imita_props_e_recusado_pelo_pid() -> None:
    """Requisito a1bd5767: quem copia /props continua sendo outro programa, pelo PID dono da porta."""
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 777)])

    assert porta_e_nossa(dados, LOCAL, PORTA, pid_do_llama=555) is False


def test_nosso_llama_vivo_mas_porta_de_outro_e_recusado() -> None:
    """Requisito a1bd5767: o llama do lançador perdeu o bind e outro processo ficou com a porta."""
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 777)])

    assert porta_e_nossa(dados, LOCAL, PORTA, pid_do_llama=555) is False


def test_nosso_llama_dono_da_porta_e_aceito() -> None:
    dados = _tabela([(ESTADO_ESCUTANDO, LOCAL, PORTA, 555)])

    assert porta_e_nossa(dados, LOCAL, PORTA, pid_do_llama=555) is True


DEMO_LLAMA = r"C:\demo\llama\llama-server.exe"


def test_llama_server_de_outra_pasta_nao_e_o_da_demo() -> None:
    """Requisito "Conferência da demo confere o dono da porta" (14º ciclo, 58459efb): caminho inteiro."""
    assert dono_e_o_llama_da_demo(r"C:\Users\visitante\Downloads\llama-server.exe", DEMO_LLAMA) is False
    assert dono_e_o_llama_da_demo(r"C:\Python\python.exe", DEMO_LLAMA) is False


def test_llama_server_da_pasta_da_demo_e_aceito() -> None:
    assert dono_e_o_llama_da_demo(DEMO_LLAMA, DEMO_LLAMA) is True


def test_caminho_da_demo_confere_sem_diferenca_de_maiusculas() -> None:
    """Requisito "Conferência da demo confere o dono da porta": o Windows não diferencia maiúsculas."""
    assert dono_e_o_llama_da_demo(r"C:\DEMO\LLAMA\LLAMA-SERVER.EXE", DEMO_LLAMA) is True


def test_executavel_desconhecido_nao_e_o_llama_da_demo() -> None:
    """Falha fechada: sem o caminho do processo (API indisponível), não confere."""
    assert dono_e_o_llama_da_demo(None, DEMO_LLAMA) is False
