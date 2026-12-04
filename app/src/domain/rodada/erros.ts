/**
 * Erros esperados das regras do jogo (espelha os códigos de `desenha_ml.resultado`; `duracao_invalida` é só do
 * app, porque a duração da rodada não existe no Python; `nome_bloqueado` também, porque a lista de bloqueio só existe
 * no app).
 */
export interface ErroDeRegra {
  readonly codigo:
    | "probabilidades_invalidas"
    | "peso_invalido"
    | "k_invalido"
    | "alvo_invalido"
    | "nome_invalido"
    | "nome_bloqueado"
    | "duracao_invalida";
  readonly detalhe: string;
}
