/**
 * Erros esperados das regras do jogo (espelha os códigos de `desenha_ml.resultado`; `duracao_invalida` é só do
 * app, porque a duração da rodada não existe no Python).
 */
export interface ErroDeRegra {
  readonly codigo:
    | "probabilidades_invalidas"
    | "peso_invalido"
    | "k_invalido"
    | "alvo_invalido"
    | "nome_invalido"
    | "duracao_invalida";
  readonly detalhe: string;
}
