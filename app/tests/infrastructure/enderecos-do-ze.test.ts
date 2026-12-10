import { describe, expect, it } from "vitest";
import { enderecosDoZe } from "../../src/infrastructure/enderecos-do-ze";

// Spec `comparacao-base-destilado`, requisito "Dois endereços do Zé".
describe("endereços do Zé", () => {
  it("sem parâmetros: destilado em 8080 e base em 8081", () => {
    expect(enderecosDoZe("")).toEqual({ destilado: "http://127.0.0.1:8080", base: "http://127.0.0.1:8081" });
  });

  it("endereço do base pela URL: ?zebase= troca só o base", () => {
    expect(enderecosDoZe("?zebase=http://127.0.0.1:9090")).toEqual({
      destilado: "http://127.0.0.1:8080",
      base: "http://127.0.0.1:9090",
    });
  });

  it("?ze= troca o destilado e tira a barra do fim", () => {
    expect(enderecosDoZe("?ze=http://localhost:7000/").destilado).toBe("http://localhost:7000");
  });

  // Achado e383a77f (14º ciclo do Mantis, D23): o endereço do Zé na URL só pode ser o próprio computador.
  it("test_ze_com_endereco_externo_e_ignorado_e_usa_o_padrao", () => {
    expect(enderecosDoZe("?ze=https://exemplo.com").destilado).toBe("http://127.0.0.1:8080");
  });

  it("test_zebase_com_endereco_externo_e_ignorado_e_usa_o_padrao", () => {
    expect(enderecosDoZe("?zebase=http://192.168.0.10:9090").base).toBe("http://127.0.0.1:8081");
  });

  it("test_endereco_que_so_imita_o_local_e_ignorado", () => {
    expect(enderecosDoZe("?ze=http://127.0.0.1.exemplo.com:8080").destilado).toBe("http://127.0.0.1:8080");
  });

  it("test_endereco_local_com_caminho_e_ignorado", () => {
    expect(enderecosDoZe("?ze=http://127.0.0.1:9000/caminho").destilado).toBe("http://127.0.0.1:8080");
  });

  it("test_endereco_local_127_0_0_1_e_aceito", () => {
    expect(enderecosDoZe("?ze=http://127.0.0.1:9000").destilado).toBe("http://127.0.0.1:9000");
  });

  // Spec inicializacao-da-demo, "Endereço do Zé só local" (14º ciclo, e383a77f, D24): porta entre 1 e 65535.
  it.each(["0", "65536", "99999"])("test_porta_%s_fora_da_faixa_usa_o_padrao", (porta) => {
    expect(enderecosDoZe(`?ze=http://127.0.0.1:${porta}`).destilado).toBe("http://127.0.0.1:8080");
  });

  it("test_porta_1_e_65535_sao_aceitas", () => {
    expect(enderecosDoZe("?ze=http://localhost:1").destilado).toBe("http://localhost:1");
    expect(enderecosDoZe("?zebase=http://localhost:65535").base).toBe("http://localhost:65535");
  });
});
