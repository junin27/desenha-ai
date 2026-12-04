"""Configuração da demo numa fonte só (spec inicializacao-da-demo, change limpeza-da-revisao-de-codigo D4).

Os scripts da demo, o checklist e o planejamento dos servidores usam estas constantes. O app (TypeScript)
não lê arquivos do projeto em tempo de execução, então tem as próprias constantes, conferidas contra
`contratos/demo.json`, gerado por `gerar_contrato_da_demo`.

Exemplo:
    >>> gerar_contrato_da_demo()["porta_do_destilado"]
    8080
"""

HOST_LOCAL = "127.0.0.1"
PORTA_DO_DESTILADO = 8080
PORTA_DO_BASE = 8081
MAXIMO_DE_TOKENS_POR_FALA = 300
# Medido com o Zé treinado (design D8 da bancada-do-ze): 0,3 erra menos o veredito que 0,7. Sem penalidade de
# repetição (1,0): o raciocínio termina com "o veredito é ERROU", e a penalidade fazia o Zé trocar o rótulo.
TEMPERATURA = 0.3
PENALIDADE_DE_REPETICAO = 1.0
# O narrador desiste do pedido depois disso e usa a reserva; o checklist reprova a charada mais lenta.
SEGUNDOS_MAXIMOS_DA_FALA = 25
PASTA_DOS_MODELOS = "modelos"
CAMINHO_DO_GGUF_BASE = f"{PASTA_DOS_MODELOS}/qwen3-1.7b-base-Q8_0.gguf"  # mesma quantização do Zé (rodada v7)
CAMINHO_DO_GGUF_DO_ZE = (
    f"{PASTA_DOS_MODELOS}/zedorabisco-1.7b.gguf"  # sem a quantização: ela fica no manifesto
)


def gerar_contrato_da_demo() -> dict[str, str | int | float]:
    """O que o app precisa conferir: endereços e parâmetros do pedido ao llama-server."""
    return {
        "host": HOST_LOCAL,
        "porta_do_destilado": PORTA_DO_DESTILADO,
        "porta_do_base": PORTA_DO_BASE,
        "maximo_de_tokens_por_fala": MAXIMO_DE_TOKENS_POR_FALA,
        "temperatura": TEMPERATURA,
        "penalidade_de_repeticao": PENALIDADE_DE_REPETICAO,
        "segundos_maximos_da_fala": SEGUNDOS_MAXIMOS_DA_FALA,
    }
