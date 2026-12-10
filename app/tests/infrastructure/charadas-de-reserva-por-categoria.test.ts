import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { textoBloqueado } from "../../src/domain/ze/bloqueio";
import { vaza } from "../../src/domain/rodada/vazamento";
import { montarConsultaDoDicionario, type ConsultaDoDicionario } from "../../src/domain/dicionario/consulta";

// Spec `julgamento-do-desenho`, "Charada de reserva também passa pela lista" (14º ciclo do Mantis, a8e358e8, d39a88e6).
const CLASSES = new URL("../../public/modelos/classes.json", import.meta.url);
const RESERVA = new URL("../../public/modelos/charadas_reserva.json", import.meta.url);
const DICIONARIO = new URL("../../public/modelos/dicionario/", import.meta.url);

/** A consulta real do jogo: a reserva é conferida com o mesmo dicionário que confere a charada ao vivo (D28). */
function consultaDoDicionario(): ConsultaDoDicionario {
  const ler = (arquivo: string): string => readFileSync(new URL(arquivo, DICIONARIO), "utf8");
  return montarConsultaDoDicionario({
    aff: ler("pt_BR.aff"),
    dic: ler("pt_BR.dic"),
    regionais: ler("regionais.txt"),
  });
}

const CONSULTA = consultaDoDicionario();

interface Categoria {
  readonly pt: string;
}

function categoriasDoJogo(): string[] {
  const conteudo = JSON.parse(readFileSync(CLASSES, "utf8")) as { categorias: Categoria[] };
  return conteudo.categorias.map((categoria) => categoria.pt);
}

function charadasDaReserva(): Record<string, string[]> {
  return JSON.parse(readFileSync(RESERVA, "utf8")) as Record<string, string[]>;
}

describe("Requisito: Charada de reserva também passa pela lista (spec julgamento-do-desenho)", () => {
  it("test_toda_categoria_tem_charada_de_reserva_que_nao_vaza_e_nao_e_bloqueada", () => {
    const reserva = charadasDaReserva();
    const semCharadaLimpa = categoriasDoJogo().filter(
      (categoria) =>
        !(reserva[categoria] ?? []).some(
          (charada) => !textoBloqueado(charada) && !vaza(categoria, charada, CONSULTA),
        ),
    );
    expect(semCharadaLimpa).toEqual([]);
  });

  // Achado do re-ataque (rodada 6, 2d632162, D28): "sem tertear" é erro de digitação de "sem tear" na charada da aranha.
  it("test_charada_da_aranha_sem_erro_de_digitacao_no_dicionario", () => {
    const aranha = charadasDaReserva()["aranha"] ?? [];
    expect(aranha.some((charada) => charada.includes("tertear"))).toBe(false);
  });

  it("test_cavalo_tem_cinco_charadas_de_reserva_no_estilo_do_arquivo", () => {
    const cavalo = charadasDaReserva()["cavalo"] ?? [];
    expect(cavalo).toHaveLength(5);
    for (const charada of cavalo) expect(charada.toLowerCase()).not.toContain("cavalo");
  });
});
