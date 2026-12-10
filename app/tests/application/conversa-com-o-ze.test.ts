import { describe, expect, it } from "vitest";
import { falaDoZe, NarradorFalso, ReservaFalsa } from "./dubles";
import { ConversaComOZe } from "../../src/application/conversa-com-o-ze";
import { contarFalasDaConversa } from "../../src/application/contador-de-falas";
import { MedicoesDaSessao } from "../../src/application/medicoes-da-sessao";
import type { ErroDoNarrador, FalaFinal, NarradorDoJogo, OuvinteDaFala } from "../../src/application/portas";
import { ok, type Resultado } from "../../src/domain/resultado";
import { lerParcial, type LeituraParcial } from "../../src/domain/ze/conversa";

// Spec `pergunte-ao-ze`.
function montar(podeAbrir = true) {
  const narrador = new NarradorFalso();
  const conversa = new ConversaComOZe(narrador, new ReservaFalsa(), () => podeAbrir);
  conversa.abrir();
  return { narrador, conversa };
}

describe("abrir e voltar", () => {
  it("ida e volta: abre a conversa e volta limpando a pergunta anterior", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("Hum", "A CNN olha a imagem."));
    await conversa.perguntar("O que é CNN?");
    conversa.voltar();
    expect(conversa.estado).toMatchObject({ aberta: false, resposta: undefined, erro: undefined });
  });

  it("só abre com a partida na tela de início", () => {
    const { conversa } = montar(false);
    expect(conversa.estado.aberta).toBe(false);
  });
});

/** Narrador cuja fala só termina quando o teste manda: simula o Zé ainda gerando ao sair da tela. */
class NarradorAdiado implements NarradorDoJogo {
  private resolver: ((resposta: Resultado<FalaFinal, ErroDoNarrador>) => void) | undefined;
  private ouvinte: OuvinteDaFala | undefined;
  /** O sinal de cancelamento do último pedido: o teste confere se o voltar() o abortou. */
  sinal: AbortSignal | undefined;

  falar(
    _entrada: string,
    aoLer: OuvinteDaFala,
    sinal?: AbortSignal,
  ): Promise<Resultado<FalaFinal, ErroDoNarrador>> {
    this.ouvinte = aoLer;
    this.sinal = sinal;
    return new Promise((resolver) => {
      this.resolver = resolver;
    });
  }

  lerAoVivo(texto: string): void {
    this.ouvinte?.(lerParcial(texto));
  }

  terminar(texto: string): void {
    this.resolver?.(ok({ texto, tokens: 50, tokensPorSegundo: 10 }));
  }
}

describe("visitante seguinte e resposta atrasada (achado 0bba419b, 13º ciclo)", () => {
  it("test_visitante_seguinte_nao_ve_a_pergunta_nem_a_resposta_anterior", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("Hum", "A CNN olha a imagem."));
    await conversa.perguntar("O que é CNN?");
    conversa.voltar();
    conversa.abrir();
    expect(conversa.estado).toMatchObject({ aberta: true, resposta: undefined, falaAoVivo: undefined });
  });

  it("test_voltar_cancela_o_pedido_ao_ze_em_andamento", async () => {
    const narrador = new NarradorAdiado();
    const conversa = new ConversaComOZe(narrador, new ReservaFalsa(), () => true);
    conversa.abrir();
    const pergunta = conversa.perguntar("O que é CNN?");
    conversa.voltar();
    expect(narrador.sinal?.aborted).toBe(true);
    narrador.terminar(falaDoZe("Hum", "Resposta atrasada."));
    await pergunta;
  });

  it("test_resposta_atrasada_depois_de_sair_e_descartada", async () => {
    const narrador = new NarradorAdiado();
    const conversa = new ConversaComOZe(narrador, new ReservaFalsa(), () => true);
    conversa.abrir();
    const pergunta = conversa.perguntar("O que é CNN?");
    conversa.voltar();
    narrador.terminar(falaDoZe("Hum", "Resposta atrasada."));
    await pergunta;
    expect(conversa.estado).toMatchObject({ aberta: false, resposta: undefined, respondendo: false });
  });

  it("test_fala_ao_vivo_atrasada_nao_aparece_depois_de_sair", async () => {
    const narrador = new NarradorAdiado();
    const conversa = new ConversaComOZe(narrador, new ReservaFalsa(), () => true);
    conversa.abrir();
    const pergunta = conversa.perguntar("O que é CNN?");
    conversa.voltar();
    narrador.lerAoVivo(falaDoZe("Hum, CNN", "Olha a imagem"));
    narrador.terminar(falaDoZe("Hum", "Resposta atrasada."));
    await pergunta;
    expect(conversa.estado.falaAoVivo).toBeUndefined();
  });

  it("test_resposta_atrasada_nao_chega_ao_ouvinte_depois_de_reabrir", async () => {
    const narrador = new NarradorAdiado();
    const conversa = new ConversaComOZe(narrador, new ReservaFalsa(), () => true);
    conversa.abrir();
    const pergunta = conversa.perguntar("O que é CNN?");
    conversa.voltar();
    conversa.abrir();
    narrador.terminar(falaDoZe("Hum", "Resposta da conversa anterior."));
    await pergunta;
    expect(conversa.estado.resposta).toBeUndefined();
  });
});

describe("pergunta válida", () => {
  it.each([
    ["pergunta vazia", "    "],
    ["pergunta longa demais", "a".repeat(201)],
  ])("%s mostra o erro e não chama o Zé", async (_, pergunta) => {
    const { conversa, narrador } = montar();
    await conversa.perguntar(pergunta);
    expect(conversa.estado.erro?.codigo).toBe("pergunta_invalida");
    expect(narrador.entradasRecebidas).toEqual([]);
  });

  it("aceita 200 caracteres", async () => {
    const { conversa, narrador } = montar();
    await conversa.perguntar("a".repeat(200));
    expect(narrador.entradasRecebidas).toHaveLength(1);
  });
});

describe("resposta ao vivo", () => {
  it("resposta do Zé: envia a entrada PERGUNTA e mostra a <resposta> com origem ze", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("Pergunta de rede", "A CNN olha a imagem inteira, sô."));
    await conversa.perguntar("  O que é   CNN? ");
    expect(narrador.entradasRecebidas).toEqual(["TAREFA: PERGUNTA\nVisitante: O que é CNN?"]);
    expect(conversa.estado.resposta).toMatchObject({
      texto: "A CNN olha a imagem inteira, sô.",
      origem: "ze",
    });
  });

  it("mostra o raciocínio ao vivo e limpa ao terminar", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("Pensando na CNN", "Resposta."));
    const leituras: LeituraParcial[] = [];
    conversa.aoMudar((estado) => {
      if (estado.falaAoVivo !== undefined) leituras.push(estado.falaAoVivo);
    });
    await conversa.perguntar("O que é CNN?");
    expect(leituras.some((l) => l.etapa === "pensando")).toBe(true);
    expect(conversa.estado.falaAoVivo).toBeUndefined();
  });

  it("uma pergunta por vez: enquanto o Zé responde, outra pergunta é ignorada", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("a", "Primeira.")).programarFala(falaDoZe("b", "Segunda."));
    const respondendo: boolean[] = [];
    conversa.aoMudar((estado) => respondendo.push(estado.respondendo));
    const primeira = conversa.perguntar("Primeira?");
    await conversa.perguntar("Segunda?");
    await primeira;
    expect(narrador.entradasRecebidas).toHaveLength(1);
    expect(respondendo[0]).toBe(true);
    expect(conversa.estado.respondendo).toBe(false);
  });
});

describe("resposta de reserva e bloqueio", () => {
  it("Zé desligado: mostra a resposta-modelo com origem reserva", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFalha("narrador_indisponivel");
    await conversa.perguntar("O que é CNN?");
    expect(conversa.estado.resposta).toMatchObject({ texto: "Resposta de reserva", origem: "reserva" });
  });

  it("fala fora do formato também usa a reserva", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala("resposta sem marcas");
    await conversa.perguntar("O que é CNN?");
    expect(conversa.estado.resposta?.origem).toBe("reserva");
  });

  it("palavra bloqueada com acento e maiúscula: resposta de bloqueio e o Zé não recebe pedido", async () => {
    const { conversa, narrador } = montar();
    await conversa.perguntar("Qual é a PÓRRA do jogo?");
    expect(conversa.estado.resposta).toMatchObject({ texto: "Resposta de bloqueio", origem: "reserva" });
    expect(narrador.entradasRecebidas).toEqual([]);
  });

  // spec pergunte-ao-ze, "Pergunta conferida depois da limpeza" (change correcoes-da-passada-2-do-mantis, F-4)
  it("test_marcador_escondendo_o_palavrao_e_bloqueado_e_o_ze_nao_recebe_pedido", async () => {
    const { conversa, narrador } = montar();
    await conversa.perguntar("p<think></think>orra");
    expect(conversa.estado.resposta).toMatchObject({ texto: "Resposta de bloqueio", origem: "reserva" });
    expect(narrador.entradasRecebidas).toEqual([]);
  });

  // spec pergunte-ao-ze, "Resposta ofensiva não chega ao público" (change correcoes-da-revisao-de-codigo, D2)
  it("test_resposta_final_ofensiva_vira_a_resposta_de_bloqueio", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("ok", "Que PÓRRA de pergunta"));
    await conversa.perguntar("O que é CNN?");
    expect(conversa.estado.resposta).toMatchObject({ texto: "Resposta de bloqueio", origem: "reserva" });
  });

  it("test_resposta_inocente_passa_com_origem_ze", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("ok", "Cuscuz é bão demais, sô!"));
    await conversa.perguntar("Cuscuz é de Goiás?");
    expect(conversa.estado.resposta).toMatchObject({ texto: "Cuscuz é bão demais, sô!", origem: "ze" });
  });

  it("test_fala_ao_vivo_ofensiva_some_da_tela_ate_o_fim", async () => {
    const { conversa, narrador } = montar();
    narrador.programarFala(falaDoZe("vou responder", "isso é uma merda de pergunta, viu, sô, sem dúvida"));
    const aoVivo: (LeituraParcial | undefined)[] = [];
    conversa.aoMudar((estado) => aoVivo.push(estado.falaAoVivo));
    await conversa.perguntar("O que é CNN?");
    const publicadas = aoVivo.filter((fala) => fala !== undefined);
    expect(publicadas.some((fala) => fala.resposta.includes("merd"))).toBe(false);
    const primeiraOcultada = aoVivo.findIndex((fala, i) => i > 0 && fala === undefined);
    expect(aoVivo.slice(primeiraOcultada).every((fala) => fala === undefined)).toBe(true);
  });

  it("o painel conta a resposta da conversa no modelo do pedido", async () => {
    const { conversa, narrador } = montar();
    const medicoes = new MedicoesDaSessao();
    contarFalasDaConversa(conversa, medicoes);
    narrador.programarFala(falaDoZe("a", "Resposta."));
    medicoes.registrarPedido("destilado");
    await conversa.perguntar("O que é CNN?");
    expect(medicoes.retrato.porModelo.destilado.falasDoZe).toBe(1);
  });
});
