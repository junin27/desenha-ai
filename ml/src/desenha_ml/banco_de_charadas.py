"""Banco de charadas do Zé (D31): regras puras para as charadas que o Zé gera antes do evento.

Núcleo puro: monta o corpo do pedido ao llama-server, lê a candidata, remove repetidas e monta o banco
publicado. Sem rede e sem arquivo: a casca (`scripts/gerar_banco_de_charadas.py`) faz essas partes.

Exemplo:
    >>> montar_banco([], "2026-11-20").valor["modelo"]
    'destilado'
"""

import json
from collections.abc import Sequence
from dataclasses import asdict, dataclass
from typing import Final, TypedDict

from desenha_ml.conversa import entrada_charada, ler_charada, ler_fala
from desenha_ml.dicionario import Dicionario
from desenha_ml.prompt_qwen import PARADA, prompt_de_inferencia
from desenha_ml.resultado import Erro, Ok, Resultado
from desenha_ml.texto import normalizar_espacos
from desenha_ml.vazamento import vaza
from desenha_ml.vazamento_normalizacao import sem_acento

TOKENS_DA_CHARADA: Final = 300
# 0,6 e não os 0,3 do jogo: a temperatura do jogo repete demais para um banco com 720 candidatas (D31).
TEMPERATURA_DO_BANCO: Final = 0.6
PENALIDADE_DE_REPETICAO: Final = 1.0
MAXIMO_POR_NIVEL: Final = 5
MODELO_PADRAO: Final = "destilado"
REVISAO_APROVADA: Final = "aprovada"
PREFIXO_DE_RECUSA: Final = "recusada:"
CAMPOS_DE_TEXTO: Final = ("categoria", "nivel", "charada", "pensamento")


class PedidoDoLlama(TypedDict):
    prompt: str
    n_predict: int
    stop: list[str]
    temperature: float
    repeat_penalty: float
    seed: int
    stream: bool
    cache_prompt: bool


class BancoDeCharadas(TypedDict):
    modelo: str
    gerado_em: str
    charadas: dict[str, dict[str, list[str]]]
    na_reserva: list[list[str]]


@dataclass(frozen=True)
class Candidata:
    categoria: str
    nivel: str
    charada: str
    pensamento: str
    semente: int
    revisao: str | None


def corpo_do_pedido(categoria: str, nivel: str, semente: int) -> Resultado[PedidoDoLlama]:
    entrada = entrada_charada(categoria, nivel)
    if isinstance(entrada, Erro):
        return entrada
    return Ok(
        PedidoDoLlama(
            prompt=prompt_de_inferencia(entrada.valor),
            n_predict=TOKENS_DA_CHARADA,
            stop=[PARADA],
            temperature=TEMPERATURA_DO_BANCO,
            repeat_penalty=PENALIDADE_DE_REPETICAO,
            seed=semente,
            stream=False,
            cache_prompt=True,
        )
    )


def ler_candidata(
    categoria: str,
    nivel: str,
    semente: int,
    texto_do_modelo: str,
    dicionario: Dicionario | None,
) -> Resultado[Candidata]:
    """Descarta o que sai do formato ou vaza; sem `dicionario` (None), vale a regra sem o dicionário."""
    entrada = entrada_charada(categoria, nivel)
    if isinstance(entrada, Erro):
        return entrada
    fala = ler_fala(texto_do_modelo)
    if isinstance(fala, Erro):
        return fala
    charada = ler_charada(fala.valor.resposta)
    if isinstance(charada, Erro):
        return charada
    if vaza(categoria, charada.valor, dicionario):
        return Erro("charada_vazou", f"charada {charada.valor!r} entrega a palavra {categoria!r}")
    return Ok(Candidata(categoria, nivel, charada.valor, fala.valor.pensamento, semente, None))


def sem_repetidas(candidatas: Sequence[Candidata]) -> list[Candidata]:
    """Mantém a primeira de cada charada repetida na mesma categoria e nível."""
    vistas: set[tuple[str, str, str]] = set()
    restantes: list[Candidata] = []
    for candidata in candidatas:
        chave = (candidata.categoria, candidata.nivel, _forma_comparavel(candidata.charada))
        if chave not in vistas:
            vistas.add(chave)
            restantes.append(candidata)
    return restantes


def _forma_comparavel(charada: str) -> str:
    return sem_acento(normalizar_espacos(charada))


def montar_banco(
    candidatas: Sequence[Candidata],
    gerado_em: str,
    maximo_por_nivel: int = MAXIMO_POR_NIVEL,
    modelo: str = MODELO_PADRAO,
    na_reserva: Sequence[tuple[str, str]] = (),
) -> Resultado[BancoDeCharadas]:
    """`na_reserva` lista as células sem aprovada: a rodada delas usa a reserva (D31)."""
    for candidata in candidatas:
        conferida = conferir_a_revisao(candidata.revisao)
        if isinstance(conferida, Erro):
            return conferida
    charadas = _charadas_aprovadas(candidatas, maximo_por_nivel)
    celulas = [[categoria, nivel] for categoria, nivel in na_reserva]
    return Ok(BancoDeCharadas(modelo=modelo, gerado_em=gerado_em, charadas=charadas, na_reserva=celulas))


def _charadas_aprovadas(
    candidatas: Sequence[Candidata], maximo_por_nivel: int
) -> dict[str, dict[str, list[str]]]:
    charadas: dict[str, dict[str, list[str]]] = {}
    for candidata in candidatas:
        if candidata.revisao == REVISAO_APROVADA:
            lista = charadas.setdefault(candidata.categoria, {}).setdefault(candidata.nivel, [])
            if len(lista) < maximo_por_nivel:
                lista.append(candidata.charada)
    return charadas


def conferir_a_revisao(revisao: str | None) -> Resultado[None]:
    if revisao is None or revisao == REVISAO_APROVADA:
        return Ok(None)
    if revisao.startswith(PREFIXO_DE_RECUSA) and normalizar_espacos(revisao[len(PREFIXO_DE_RECUSA) :]):
        return Ok(None)
    detalhe = f"revisão {revisao!r} inválida; esperado 'aprovada', 'recusada: <motivo>' ou nenhuma"
    return Erro("revisao_invalida", detalhe)


def candidatas_para_texto(candidatas: Sequence[Candidata]) -> str:
    return json.dumps([asdict(candidata) for candidata in candidatas], ensure_ascii=False, indent=2) + "\n"


def candidatas_de_texto(texto: str) -> Resultado[list[Candidata]]:
    try:
        dados: object = json.loads(texto)
    except json.JSONDecodeError as erro:
        return Erro("formato_invalido", f"JSON das candidatas inválido: {erro}")
    if not isinstance(dados, list):
        return Erro("formato_invalido", f"esperada uma lista de candidatas; veio {type(dados).__name__}")
    lidas = [_candidata_de_registro(registro) for registro in dados]
    if any(candidata is None for candidata in lidas):
        return Erro("formato_invalido", "candidata com campos faltando ou de tipo errado")
    return Ok([candidata for candidata in lidas if candidata is not None])


def _candidata_de_registro(registro: object) -> Candidata | None:
    if not isinstance(registro, dict):
        return None
    categoria, nivel, charada, pensamento = (registro.get(campo) for campo in CAMPOS_DE_TEXTO)
    semente, revisao = registro.get("semente"), registro.get("revisao")
    if not (
        isinstance(categoria, str)
        and isinstance(nivel, str)
        and isinstance(charada, str)
        and isinstance(pensamento, str)
        and isinstance(semente, int)
        and (revisao is None or isinstance(revisao, str))
    ):
        return None
    return Candidata(categoria, nivel, charada, pensamento, semente, revisao)
