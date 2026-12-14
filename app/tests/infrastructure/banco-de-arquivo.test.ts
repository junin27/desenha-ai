import { describe, expect, it } from "vitest";
import { SorteadorFixo } from "../application/dubles";
import {
  BancoDeArquivo,
  bancoVazio,
  carregarBancoDeCharadas,
  lerBancoDeCharadas,
} from "../../src/infrastructure/banco/banco-de-arquivo";
import type { Buscador } from "../../src/infrastructure/narrador-llama-server";

// Requisito "Charada da rodada vem do banco revisado" (D31): o adaptador lê o banco publicado e recusa o que
// está fora do formato, com o recebido e o esperado na mensagem.
const BANCO_VALIDO = {
  modelo: "destilado",
  gerado_em: "2026-11-20",
  charadas: { vaca: { fácil: ["Malhada e mansa, quem é?", "Dá leite e muge, quem é?"] } },
};

function buscarComResposta(resposta: () => Response): Buscador {
  return () => Promise.resolve(resposta());
}

describe("Requisito: Charada da rodada vem do banco revisado — adaptador de arquivo", () => {
  it("test_le_o_banco_publicado_no_formato_do_gerador", () => {
    expect(lerBancoDeCharadas(BANCO_VALIDO).ok).toBe(true);
  });

  it("test_sorteia_as_charadas_do_nivel_com_o_modelo_do_banco", () => {
    const lido = lerBancoDeCharadas(BANCO_VALIDO);
    if (!lido.ok) throw new Error(lido.erro.detalhe);
    const banco = new BancoDeArquivo(lido.valor, new SorteadorFixo([1, 0]));
    expect(banco.charadas("vaca", "fácil")).toEqual([
      { texto: "Dá leite e muge, quem é?", modelo: "destilado" },
      { texto: "Malhada e mansa, quem é?", modelo: "destilado" },
    ]);
  });

  it("test_categoria_ou_nivel_sem_charada_devolve_lista_vazia", () => {
    const lido = lerBancoDeCharadas(BANCO_VALIDO);
    if (!lido.ok) throw new Error(lido.erro.detalhe);
    const banco = new BancoDeArquivo(lido.valor, new SorteadorFixo());
    expect(banco.charadas("gato", "fácil")).toEqual([]);
    expect(banco.charadas("vaca", "difícil")).toEqual([]);
  });

  it("test_banco_vazio_nao_tem_charada_nenhuma", () => {
    expect(bancoVazio(new SorteadorFixo()).charadas("vaca", "fácil")).toEqual([]);
  });

  it.each([
    ["modelo fora de destilado e base", { ...BANCO_VALIDO, modelo: "gpt" }, "gpt"],
    ["charadas que não são objeto", { ...BANCO_VALIDO, charadas: ["Malhada"] }, "lista"],
    ["nível que não existe", { ...BANCO_VALIDO, charadas: { vaca: { facil: ["x"] } } }, "facil"],
    [
      "nível com texto em vez de lista",
      { ...BANCO_VALIDO, charadas: { vaca: { fácil: "Malhada" } } },
      "string",
    ],
    ["charada que não é texto", { ...BANCO_VALIDO, charadas: { vaca: { fácil: ["Malhada", 3] } } }, "lista"],
    ["lista na raiz", ["Malhada"], "lista"],
  ])("test_banco_fora_do_formato_e_recusado_com_o_recebido_e_o_esperado (%s)", (_, conteudo, recebido) => {
    const lido = lerBancoDeCharadas(conteudo);
    expect(lido.ok).toBe(false);
    if (lido.ok) return;
    expect(lido.erro.detalhe).toContain(recebido);
    expect(lido.erro.detalhe).toContain("esperado");
  });

  it("test_arquivo_ausente_vira_falha_que_nomeia_o_endereco", async () => {
    const ausente = buscarComResposta(() => new Response("", { status: 404 }));
    const carregado = await carregarBancoDeCharadas(
      ausente,
      "modelos/charadas_do_ze.json",
      new SorteadorFixo(),
    );
    expect(carregado.ok).toBe(false);
    if (carregado.ok) return;
    expect(carregado.erro.detalhe).toContain("charadas_do_ze.json");
  });

  it("test_arquivo_que_nao_e_json_vira_falha", async () => {
    const naoEJson = buscarComResposta(() => new Response("{ não é json", { status: 200 }));
    const carregado = await carregarBancoDeCharadas(
      naoEJson,
      "modelos/charadas_do_ze.json",
      new SorteadorFixo(),
    );
    expect(carregado.ok).toBe(false);
  });

  it("test_arquivo_valido_vira_banco_que_sorteia", async () => {
    const valido = buscarComResposta(() => new Response(JSON.stringify(BANCO_VALIDO), { status: 200 }));
    const carregado = await carregarBancoDeCharadas(
      valido,
      "modelos/charadas_do_ze.json",
      new SorteadorFixo([0]),
    );
    expect(carregado.ok && carregado.valor.charadas("vaca", "fácil")[0]?.texto).toBe(
      "Malhada e mansa, quem é?",
    );
  });
});
