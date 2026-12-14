import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { charadaPassaConferencia } from "../../src/application/charada-da-rodada";
import type { ConsultaDoDicionario } from "../../src/domain/dicionario/consulta";
import { NIVEIS } from "../../src/domain/ze/conversa";
import { lerClassesDoJogo } from "../../src/infrastructure/arquivos/classes-do-jogo";
import { lerBancoDeCharadas } from "../../src/infrastructure/banco/banco-de-arquivo";
import { carregarDicionario } from "../../src/infrastructure/dicionario/dicionario-de-arquivo";
import type { Buscador } from "../../src/infrastructure/narrador-llama-server";

// Requisito "Banco conferido no build" (spec vazamento-da-palavra-secreta, D31). Roda em `npm run test:dist`.
const PASTA_DOS_MODELOS = resolve(import.meta.dirname, "..", "..", "public", "modelos");
const CAMINHO_DO_BANCO = resolve(PASTA_DOS_MODELOS, "charadas_do_ze.json");
const BANCO_PUBLICADO = existsSync(CAMINHO_DO_BANCO);
// O banco é publicado pela tarefa 3.64; até lá estes testes ficam pulados, e o relatório mostra por quê.
const testeDoBanco = BANCO_PUBLICADO ? it : it.skip;

const buscarDoDicionario: Buscador = (endereco) =>
  Promise.resolve(
    new Response(readFileSync(resolve(PASTA_DOS_MODELOS, "dicionario", basename(endereco)), "utf8")),
  );

async function dicionarioReal(): Promise<ConsultaDoDicionario> {
  const carregado = await carregarDicionario(buscarDoDicionario, "modelos/dicionario");
  if (!carregado.ok) throw new Error(carregado.erro.detalhe);
  return carregado.valor;
}

/** Lista as charadas que a conferência reprova, como "categoria/nível: texto". */
function charadasReprovadas(conteudo: unknown, consulta: ConsultaDoDicionario): string[] {
  const lido = lerBancoDeCharadas(conteudo);
  if (!lido.ok) throw new Error(lido.erro.detalhe);
  return Object.entries(lido.valor.charadas).flatMap(([categoria, niveis]) =>
    Object.entries(niveis).flatMap(([nivel, textos]) =>
      textos
        .filter((texto) => !charadaPassaConferencia(categoria, texto, consulta))
        .map((texto) => `${categoria}/${nivel}: ${texto}`),
    ),
  );
}

function lerJsonDoDisco(caminho: string): unknown {
  const conteudo: unknown = JSON.parse(readFileSync(caminho, "utf8"));
  return conteudo;
}

describe("Requisito: Banco conferido no build (D31)", () => {
  testeDoBanco("test_toda_charada_do_banco_publicado_passa_na_conferencia_com_o_dicionario", async () => {
    const reprovadas = charadasReprovadas(lerJsonDoDisco(CAMINHO_DO_BANCO), await dicionarioReal());
    expect(reprovadas).toEqual([]);
  });

  testeDoBanco("test_as_30_categorias_tem_ao_menos_uma_charada_em_cada_nivel", () => {
    const classes = lerClassesDoJogo(lerJsonDoDisco(resolve(PASTA_DOS_MODELOS, "classes.json")));
    if (!classes.ok) throw new Error(classes.erro.detalhe);
    const lido = lerBancoDeCharadas(lerJsonDoDisco(CAMINHO_DO_BANCO));
    if (!lido.ok) throw new Error(lido.erro.detalhe);
    const semCharada = classes.valor.nomesDasCategorias.flatMap((categoria) =>
      NIVEIS.filter((nivel) => (lido.valor.charadas[categoria]?.[nivel] ?? []).length === 0).map(
        (nivel) => `${categoria}/${nivel}`,
      ),
    );
    expect(classes.valor.nomesDasCategorias).toHaveLength(30);
    expect(semCharada).toEqual([]);
  });

  it("test_charada_com_a_palavra_da_vaca_reprova_na_conferencia_do_banco", async () => {
    const fixture = {
      modelo: "destilado",
      gerado_em: "2026-11-20",
      charadas: { vaca: { fácil: ["Quem é a vaca?", "Pasta no curral, quem é?"] } },
    };
    expect(charadasReprovadas(fixture, await dicionarioReal())).toEqual(["vaca/fácil: Quem é a vaca?"]);
  });
});
