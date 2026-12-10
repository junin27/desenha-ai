/**
 * Perguntas que o visitante pode mandar ao Zé tocando num botão (spec pergunte-ao-ze, 13º ciclo do Mantis, D22).
 * O visitante não digita: a lista de bloqueio não zera os disfarces, então o texto livre sai do painel.
 *
 * As perguntas são as do dataset do SLM (contratos/conversa.json e o treino), para o Zé destilado ter visto
 * perguntas assim e saber responder. Não reescreva uma pergunta sem conferir o dataset.
 */
export const PERGUNTAS_PRONTAS: readonly string[] = [
  "Por que a máquina adivinha antes de eu terminar o desenho, explicando em uma frase?",
  "Por que o computador às vezes confunde vaca com cavalo?",
  "O que é uma rede neural, explicando com um exemplo da roça?",
  "Isso aí de duas redes neurais adivinharem meu desenho na hora não é mágica não, né?",
  "Você está conectado na internet?",
  "Quem fez esse projeto?",
  "Quantos parâmetros tem a CNN e quantos tem a LSTM que rodam no navegador?",
  "O que é um Small Language Model?",
];
