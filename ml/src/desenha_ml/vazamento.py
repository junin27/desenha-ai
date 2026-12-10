"""Detecção de vazamento da palavra secreta numa charada (spec vazamento-da-palavra-secreta).

Conservadora de propósito: um falso positivo só troca a charada; um falso negativo entrega a resposta.

Exemplo:
    >>> vaza("vaca", "Quem é a vaquinha do pasto?")
    True
"""

import re
import unicodedata

from desenha_ml.dicionario import Dicionario
from desenha_ml.vazamento_do_dicionario import vaza_pelo_dicionario

TAMANHO_MINIMO_DA_PALAVRA = 3
LETRAS_SOLTAS_MINIMAS = 3
# Pedaço de até duas letras conta para a junção de soletração (D24 do 14º ciclo): "va", "c", "a", "ca".
TAMANHO_MAXIMO_DO_PEDACO = 2
PREPOSICOES_IGNORADAS = frozenset({"de", "da", "do"})
# Plurais irregulares do português que não começam pela raiz do singular (aviões, sóis).
_TERMINACOES = (("oes", "ao"), ("aes", "ao"), ("aos", "ao"), ("ois", "ol"))
# Letras cirílicas e gregas de mesmo desenho que as latinas, por code point (espelha o TypeScript).
# Maiúsculas não precisam de linha própria, porque o minúsculo acontece antes da troca.
_TABELA_DE_LETRAS_PARECIDAS = (
    (0x0430, "a"),
    (0x0441, "c"),
    (0x0435, "e"),
    (0x043E, "o"),
    (0x0440, "p"),
    (0x0445, "x"),
    (0x0443, "y"),
    (0x043A, "k"),
    (0x043C, "m"),
    (0x0442, "t"),
    (0x0432, "b"),
    (0x043D, "h"),
    (0x0456, "i"),
    (0x0458, "j"),
    (0x0455, "s"),
    (0x03B1, "a"),
    (0x03BF, "o"),
    (0x03C1, "p"),
    (0x03BD, "v"),
    (0x03BA, "k"),
    (0x03C4, "t"),
    (0x03B9, "i"),
    (0x03B5, "e"),
)
_LETRAS_PARECIDAS_COM_LATINAS = {chr(codigo): latina for codigo, latina in _TABELA_DE_LETRAS_PARECIDAS}
# Alfabeto fechado da charada (D27, espelha o TypeScript): só o que o português escreve, por código. Qualquer
# outro caractere vaza, porque toda lista de disfarces fica incompleta. Dígito e barra têm regra de
# vizinhança.
_CODIGO_DO_ESPACO = 0x0020
_CODIGO_DA_BARRA = 0x002F
_DIGITOS = frozenset(range(0x0030, 0x0039 + 1))
_LETRAS_ACENTUADAS_DO_PORTUGUES = (
    0x00E1,
    0x00E0,
    0x00E2,
    0x00E3,
    0x00E9,
    0x00EA,
    0x00ED,
    0x00F3,
    0x00F4,
    0x00F5,
    0x00FA,
    0x00FC,
    0x00E7,
    0x00C1,
    0x00C0,
    0x00C2,
    0x00C3,
    0x00C9,
    0x00CA,
    0x00CD,
    0x00D3,
    0x00D4,
    0x00D5,
    0x00DA,
    0x00DC,
    0x00C7,
)
_LETRAS_DO_PORTUGUES = frozenset(
    [*range(0x0041, 0x005A + 1), *range(0x0061, 0x007A + 1), *_LETRAS_ACENTUADAS_DO_PORTUGUES]
)
_PONTUACAO_PERMITIDA = (
    0x002E,
    0x002C,
    0x0021,
    0x003F,
    0x003B,
    0x003A,
    0x002D,
    0x0027,
    0x0022,
    0x0028,
    0x0029,
)
# aspas, travessões e reticências tipográficos (U+201C, U+201D, U+2018, U+2019, U+2013, U+2014, U+2026)
_PONTUACAO_TIPOGRAFICA = (0x201C, 0x201D, 0x2018, 0x2019, 0x2013, 0x2014, 0x2026)
_CARACTERES_DO_ALFABETO = frozenset(
    [*_LETRAS_DO_PORTUGUES, _CODIGO_DO_ESPACO, *_PONTUACAO_PERMITIDA, *_PONTUACAO_TIPOGRAFICA]
)
_PALAVRA = re.compile("[a-z0-9]+")
_LETRAS = re.compile("[a-z]+")


def forma_comparavel(texto: str) -> list[str]:
    """Etapas em ordem fixa (D5 do design): minúsculas, sem acento, palavras, qu/gu, terminações."""
    return [_forma(palavra) for palavra in _palavras(texto)]


def vaza(palavra_secreta: str, texto: str, dicionario: Dicionario | None = None) -> bool:
    # caractere fora do alfabeto do português já é disfarce: a charada vaza sem olhar as palavras
    # (D27, como no TS)
    if not _alfabeto_do_portugues(texto):
        return True
    # com o dicionário, a charada tem de ter só palavras que existem e nenhuma da família da secreta (D28);
    # sem ele, vale a regra antiga, que os testes antigos cobrem
    if dicionario is not None and vaza_pelo_dicionario(palavra_secreta, texto, dicionario):
        return True
    formas = forma_comparavel(texto)
    # palavras seguidas que se juntam na secreta ("gir afa") vazam; a igualdade exata deixa "nova casa" passar
    if _junta_palavras_seguidas(formas, "".join(forma_comparavel(palavra_secreta))):
        return True
    # a soletração ("v a c a") também conta: as letras soltas juntadas entram como mais palavras do texto
    palavras_do_texto = [*formas, *_juntadas_de_letras_soltas(texto)]
    juntadas = _juntadas_de_pedacos_curtos(texto)
    return any(
        palavra == secreta or palavra.startswith(_raiz(secreta))
        for secreta in _palavras_relevantes(palavra_secreta)
        for palavra in palavras_do_texto
    ) or any(secreta in juntada for secreta in _palavras_relevantes(palavra_secreta) for juntada in juntadas)


def _alfabeto_do_portugues(texto: str) -> bool:
    """NFC antes da conferência (D27): "e" com acento combinante vira "é" e não é disfarce. Não é o NFKC, que
    apagaria a largura total como sinal de disfarce. Quebra de linha fica de fora, porque as charadas são de
    uma
    linha só.
    """
    codigos = [ord(caractere) for caractere in unicodedata.normalize("NFC", texto)]
    return all(_caractere_aceito(codigos, indice) for indice in range(len(codigos)))


def _caractere_aceito(codigos: list[int], indice: int) -> bool:
    codigo = codigos[indice]
    anterior = codigos[indice - 1] if indice > 0 else None
    proximo = codigos[indice + 1] if indice + 1 < len(codigos) else None
    if codigo in _DIGITOS:
        return not _eh_letra(anterior) and not _eh_letra(proximo)
    if codigo == _CODIGO_DA_BARRA:
        return _barra_aceita(anterior, proximo)
    return codigo in _CARACTERES_DO_ALFABETO


def _barra_aceita(anterior: int | None, proximo: int | None) -> bool:
    """Barra entre duas letras ("e/ou") ou entre dois espaços (separador de verso); de um lado só, vaza."""
    entre_letras = _eh_letra(anterior) and _eh_letra(proximo)
    entre_espacos = anterior == _CODIGO_DO_ESPACO and proximo == _CODIGO_DO_ESPACO
    return entre_letras or entre_espacos


def _eh_letra(codigo: int | None) -> bool:
    return codigo is not None and codigo in _LETRAS_DO_PORTUGUES


def _junta_palavras_seguidas(formas: list[str], alvo: str) -> bool:
    """Duas ou mais palavras seguidas, na forma comparável, cuja junção é igual à secreta (exata)."""
    for inicio in range(len(formas)):
        junta = formas[inicio]
        for forma in formas[inicio + 1 :]:
            junta += forma
            if junta == alvo:
                return True
            if len(junta) >= len(alvo):
                break
    return False


def _palavras_relevantes(palavra_secreta: str) -> list[str]:
    return [
        p
        for p in forma_comparavel(palavra_secreta)
        if len(p) >= TAMANHO_MINIMO_DA_PALAVRA and p not in PREPOSICOES_IGNORADAS
    ]


def _sem_acento(texto: str) -> str:
    """NFKC antes de tudo (largura total vira letra comum); depois as letras parecidas viram latinas
    e só então sai a acentuação.

    A ordem é fixa e igual à do TypeScript (app/src/domain/rodada/vazamento.ts): trocar antes do NFD.
    """
    compativel = unicodedata.normalize("NFKC", texto).lower()
    trocada = "".join(_LETRAS_PARECIDAS_COM_LATINAS.get(letra, letra) for letra in compativel)
    return "".join(c for c in unicodedata.normalize("NFD", trocada) if unicodedata.category(c) != "Mn")


def _palavras(texto: str) -> list[str]:
    return _PALAVRA.findall(_sem_acento(texto))


def _forma(palavra: str) -> str:
    return _trocar_terminacao(palavra.replace("qu", "c").replace("gu", "g"))


def _juntadas_de_letras_soltas(texto: str) -> list[str]:
    """Corridas de letras soltas com pelo menos três ("v a c a", "c.a.v.a.l.o") viram uma palavra só.

    Duas letras soltas não contam: "a" e "e" de frase são comuns demais para serem soletração.
    """
    juntadas: list[str] = []
    corrida: list[str] = []
    for palavra in [*_palavras(texto), ""]:
        if len(palavra) == 1 and palavra.isalpha():
            corrida.append(palavra)
            continue
        if len(corrida) >= LETRAS_SOLTAS_MINIMAS:
            juntadas.append("".join(corrida))
        corrida = []
    return [_forma(juntada) for juntada in juntadas]


def _juntadas_de_pedacos_curtos(texto: str) -> list[str]:
    """Corridas de palavras de até duas letras seguidas viram uma palavra só (14º ciclo, 2d632162, D24).

    Qualquer não-letra separa os pedaços ("v_a_c_a", "V.A.C.A"); uma palavra longa encerra a corrida.
    """
    pedacos = _LETRAS.findall(_sem_acento(texto))
    juntadas: list[str] = []
    inicio = 0
    while inicio < len(pedacos):
        if not _pedaco_curto(pedacos, inicio):
            inicio += 1
            continue
        fim = inicio
        while fim < len(pedacos) and _pedaco_curto(pedacos, fim):
            fim += 1
        # a palavra longa de cada lado entra na junção: "v aca" vira "vaca", e a secreta pode começar nela
        esquerda = pedacos[inicio - 1] if inicio > 0 else ""
        direita = pedacos[fim] if fim < len(pedacos) else ""
        juntadas.append(_forma(esquerda + "".join(pedacos[inicio:fim]) + direita))
        inicio = fim
    return juntadas


def _pedaco_curto(pedacos: list[str], indice: int) -> bool:
    return len(pedacos[indice]) <= TAMANHO_MAXIMO_DO_PEDACO


def _raiz(palavra: str) -> str:
    return palavra[: max(TAMANHO_MINIMO_DA_PALAVRA, len(palavra) - 1)]


def _trocar_terminacao(palavra: str) -> str:
    for terminacao, troca in _TERMINACOES:
        if palavra.endswith(terminacao):
            return palavra[: -len(terminacao)] + troca
    return palavra
