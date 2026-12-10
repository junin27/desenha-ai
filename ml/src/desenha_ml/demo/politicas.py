"""Políticas do Chrome e do Edge para o quiosque (spec inicializacao-da-demo, 0cebfcf8, D23).

O navegador do quiosque não pode abrir ferramentas do desenvolvedor, sair do jogo,
baixar arquivos nem imprimir.
As políticas ficam em HKCU (sem administrador), e a casca em scripts/politicas_do_quiosque.py faz a gravação.
Este módulo só decide quais valores gravar e confere se estão lá.

Exemplo:
    >>> [gravacao.politica for gravacao in gravacoes_do_quiosque()][:2]
    ['DeveloperToolsAvailability', 'IncognitoModeAvailability']
"""

import ntpath
from dataclasses import dataclass
from typing import Protocol

from desenha_ml.demo.configuracao import HOST_LOCAL, PORTA_DO_DESTILADO

NAVEGADORES = (
    ("Chrome", r"Software\Policies\Google\Chrome"),
    ("Edge", r"Software\Policies\Microsoft\Edge"),
)
# DeveloperToolsAvailability: 0 = bloqueia só em extensões instaladas por política, 1 = permite, 2 = bloqueia
# em tudo (F12 e "Inspecionar" não abrem o painel com o placar)
FERRAMENTAS_DO_DESENVOLVEDOR_BLOQUEADAS = 2
# 1 = janela anônima desligada: uma janela sem histórico escaparia da tela cheia do quiosque
ANONIMO_DESLIGADO = 1
# 0 = não cria perfis novos: o visitante não troca de conta no meio da demo
ADICIONAR_PERFIL_DESLIGADO = 0
# 3 = bloqueia todos os downloads: nada entra no computador pelo quiosque
DOWNLOADS_BLOQUEADOS = 3
IMPRESSAO_DESLIGADA = 0
# o bloqueio geral vale para qualquer endereço; a permissão abaixo libera só o jogo local
BLOQUEAR_TODOS_OS_ENDERECOS = "*"
ENDERECO_DO_JOGO = f"http://{HOST_LOCAL}:{PORTA_DO_DESTILADO}/*"
ENDERECO_DO_JOGO_POR_NOME = f"http://localhost:{PORTA_DO_DESTILADO}/*"


@dataclass(frozen=True)
class PoliticaDeValor:
    """Valor único: REG_DWORD se for int, REG_SZ se for texto."""

    nome: str
    valor: int | str


@dataclass(frozen=True)
class PoliticaDeLista:
    """Lista: subchave com os itens nos valores "1", "2", ..."""

    nome: str
    itens: tuple[str, ...]


POLITICAS_DE_VALOR = (
    PoliticaDeValor("DeveloperToolsAvailability", FERRAMENTAS_DO_DESENVOLVEDOR_BLOQUEADAS),
    PoliticaDeValor("IncognitoModeAvailability", ANONIMO_DESLIGADO),
    PoliticaDeValor("BrowserAddPersonEnabled", ADICIONAR_PERFIL_DESLIGADO),
    PoliticaDeValor("DownloadRestrictions", DOWNLOADS_BLOQUEADOS),
    PoliticaDeValor("PrintingEnabled", IMPRESSAO_DESLIGADA),
)
POLITICAS_DE_LISTA = (
    PoliticaDeLista("URLBlocklist", (BLOQUEAR_TODOS_OS_ENDERECOS,)),
    PoliticaDeLista("URLAllowlist", (ENDERECO_DO_JOGO, ENDERECO_DO_JOGO_POR_NOME)),
)


@dataclass(frozen=True)
class Gravacao:
    navegador: str
    politica: str
    chave: str  # caminho sob HKCU; nas listas, a subchave da política
    nome: str  # nome do valor: o da política, ou "1", "2"... nas listas
    valor: int | str


class RegistroDePoliticas(Protocol):
    def gravar(self, chave: str, nome: str, valor: int | str) -> None: ...

    def ler(self, chave: str, nome: str) -> int | str | None: ...

    def apagar(self, chave: str, nome: str) -> None: ...

    def nomes_de_valores(self, chave: str) -> list[str]: ...

    def apagar_chave(self, chave: str) -> None: ...


def gravacoes_do_quiosque() -> tuple[Gravacao, ...]:
    gravacoes = []
    for navegador, raiz in NAVEGADORES:
        for politica in POLITICAS_DE_VALOR:
            gravacoes.append(Gravacao(navegador, politica.nome, raiz, politica.nome, politica.valor))
        for lista in POLITICAS_DE_LISTA:
            chave = ntpath.join(raiz, lista.nome)
            for indice, item in enumerate(lista.itens, start=1):
                gravacoes.append(Gravacao(navegador, lista.nome, chave, str(indice), item))
    return tuple(gravacoes)


def aplicar_politicas(registro: RegistroDePoliticas) -> None:
    for gravacao in gravacoes_do_quiosque():
        registro.gravar(gravacao.chave, gravacao.nome, gravacao.valor)


def remover_politicas(registro: RegistroDePoliticas) -> None:
    """Apaga só o gravado pelo quiosque; a subchave de lista sai só se ficar vazia (itens alheios ficam)."""
    gravacoes = gravacoes_do_quiosque()
    for gravacao in gravacoes:
        registro.apagar(gravacao.chave, gravacao.nome)
    for chave in {gravacao.chave for gravacao in gravacoes if _e_subchave_de_lista(gravacao)}:
        if not registro.nomes_de_valores(chave):
            registro.apagar_chave(chave)


def _e_subchave_de_lista(gravacao: Gravacao) -> bool:
    """Nas listas o nome do valor ("1", "2") não é o da política; nas políticas de valor é o mesmo."""
    return gravacao.nome != gravacao.politica


def politicas_faltando(registro: RegistroDePoliticas, navegador: str | None = None) -> list[str]:
    """Uma linha "navegador: política" por política com algum valor ausente ou diferente do esperado.

    Com `navegador` ("Chrome" ou "Edge"), confere só as políticas dele: o lançador abre um navegador só.
    """
    faltando = {
        f"{gravacao.navegador}: {gravacao.politica}"
        for gravacao in gravacoes_do_quiosque()
        if (navegador is None or gravacao.navegador == navegador)
        and registro.ler(gravacao.chave, gravacao.nome) != gravacao.valor
    }
    return sorted(faltando)
