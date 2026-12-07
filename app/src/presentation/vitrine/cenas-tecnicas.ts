import { formatarPorcentagem } from "../../application/resumo-da-vitrine";
import { criar } from "../dom";
import { PersonagemDoZe, type OpcoesDoPersonagem } from "../ze/personagem";
import {
  criarCartao,
  criarCena,
  criarMarcaDaJanela,
  criarVideoDaRoca,
  type DadosDasCenas,
} from "./cenas-da-historia";
import { CLASSES_DA_VITRINE as CLASSES } from "./classes-da-vitrine";
import { cartaoDoCapitulo } from "./textos-da-vitrine";
import { criarAlvoDoPortal } from "./alvos-dos-portais";

/**
 * Fala de exemplo do Zé no capítulo do SLM, em tokens. É uma fala GRAVADA (marcada como tal na tela): rodar o
 * llama.cpp em loop na vitrine disputaria a CPU com a partida (fora do escopo da change vitrine-viva).
 */
const FALA_GRAVADA = [
  "Ô",
  " trem",
  " bão",
  ",",
  " sô",
  "!",
  " Isso",
  " aí",
  " é",
  " um",
  " desenho",
  " caprichado",
  "!",
];
const HEXAGONOS: readonly (readonly [string, number, number, string?])[] = [
  ["domínio · regras do jogo", 0, 0, "centro"],
  ["redes · ONNX", 0, -1],
  ["Zé · llama.cpp", 0.866, -0.5, "ze"],
  ["mão · MediaPipe", 0.866, 0.5],
  ["telas", 0, 1],
  ["placar", -0.866, 0.5],
  ["aplicação", -0.866, -0.5],
];
export const PESOS_NA_GRADE = 60;
/** Colunas da grade de pesos do QLoRA: o CSS lê de `--colunas-dos-pesos`, e a animação percorre a grade por elas. */
export const COLUNAS_DOS_PESOS = 10;
export const GRADE_DOS_PESOS: [number, number] = [PESOS_NA_GRADE / COLUNAS_DOS_PESOS, COLUNAS_DOS_PESOS];
const GOTAS_DA_CHUVA = 11;
export const BITS_DO_PESO = "0110100110111010";
/** No Q8_0 o peso de 16 bits fica com 8: os 8 primeiros ficam, os outros caem. */
export const BITS_QUE_FICAM = 8;
export const SELETOR_DOS_BITS_QUE_FICAM = `.${CLASSES.bits} i:nth-child(-n+${String(BITS_QUE_FICAM)})`;
export const SELETOR_DOS_BITS_QUE_CAEM = `.${CLASSES.bits} i:nth-child(n+${String(BITS_QUE_FICAM + 1)})`;

export function cenaZe(
  dados: DadosDasCenas,
  opcoesDoZe: OpcoesDoPersonagem,
): {
  cena: HTMLElement;
  ze: PersonagemDoZe;
} {
  const ze = new PersonagemDoZe(opcoesDoZe);
  ze.raiz.classList.add("ze-grande");
  const balao = criar("div", { classe: "balao-tokens", dados: { parte: "tokens" } });
  for (const token of FALA_GRAVADA) balao.append(criar("span", { classe: CLASSES.token, texto: token }));
  balao.append(criar("small", { classe: "gravada", texto: "fala gravada do Zé, em tokens" }));
  const lugar = criar("div", { classe: "lugar-do-ze" }, [ze.raiz, criarAlvoDoPortal("cabeca")]);
  return { cena: criarCena("ze", [lugar, balao, criarCartao(cartaoDoCapitulo("ze", dados.resumo))]), ze };
}

/** Chuva que cai da nuvem do Teacher no pote do aluno: cada gota sabe a sua ordem, para o CSS espalhar. */
function criarChuva(): HTMLElement {
  const chuva = criar("div", { classe: "gotas" });
  for (let ordem = 0; ordem < GOTAS_DA_CHUVA; ordem++) {
    const gota = criar("i");
    gota.style.setProperty("--ordem", String(ordem));
    chuva.append(gota);
  }
  return chuva;
}

export function cenaDestilacao(dados: DadosDasCenas): HTMLElement {
  const professor = criar("div", { classe: CLASSES.professor });
  professor.insertAdjacentHTML(
    "afterbegin",
    '<svg viewBox="0 0 300 170" aria-hidden="true"><path class="nuvem" d="M60 150 C20 150 10 110 40 95 C30 60 70 40 95 55 C105 20 160 10 180 45 C200 25 250 35 250 75 C290 80 295 140 250 150 Z"/><circle cx="125" cy="98" r="7"/><circle cx="175" cy="98" r="7"/><path class="boca" d="M135 118 Q150 130 165 118"/>' +
      '<text class="nome-na-nuvem" x="150" y="80">Teacher</text><text class="modelo-na-nuvem" x="150" y="143">Gemini</text></svg>',
  );
  const jarro = criar("div", { classe: "jarro", dados: { objeto: "jarro" } }, [
    criar("div", { classe: CLASSES.nivel, dados: { parte: "nivel" } }),
    criar("span", { texto: "aluno · Qwen3 1,7B" }),
  ]);
  const gotas = criarChuva();
  const contador =
    dados.resumo.exemplosDoZe === undefined
      ? []
      : [
          criar("p", { classe: "contador", dados: { parte: "contador-de-exemplos" } }, [
            criar("b", { texto: "0", dados: { ate: String(dados.resumo.exemplosDoZe) } }),
            document.createTextNode(" exemplos aprovados"),
          ]),
        ];
  return criarCena("destilacao", [
    professor,
    jarro,
    gotas,
    ...contador,
    criarCartao(cartaoDoCapitulo("destilacao", dados.resumo)),
  ]);
}

export function cenaQlora(dados: DadosDasCenas): HTMLElement {
  const pesos = criar("div", { classe: CLASSES.pesos });
  pesos.style.setProperty("--colunas-dos-pesos", String(COLUNAS_DOS_PESOS));
  for (let i = 0; i < PESOS_NA_GRADE; i++) pesos.append(criar("div", { classe: CLASSES.peso }));
  pesos.children[24]?.setAttribute("data-objeto", "peso");
  const { lora, formato } = dados.resumo;
  const legenda =
    lora === undefined
      ? []
      : [
          criar("p", {
            classe: "legenda-pesos",
            texto: `■ congelados em 4 bits · ■ ${lora.percentualTreinavel.toFixed(1).replace(".", ",")}% treináveis (rank ${lora.rank})`,
          }),
        ];
  const antesDepois =
    formato === undefined
      ? []
      : [
          criar("p", { classe: "antes-depois" }, [
            criar("span", { texto: `formato certo: ${formatarPorcentagem(formato.base)} →` }),
            criar("b", { texto: formatarPorcentagem(formato.destilado) }),
          ]),
        ];
  return criarCena("qlora", [
    pesos,
    criar("div", { classe: `${CLASSES.adaptador} a`, texto: "A" }),
    criar("div", { classe: `${CLASSES.adaptador} b`, texto: "B" }),
    ...legenda,
    ...antesDepois,
    criarCartao(cartaoDoCapitulo("qlora", dados.resumo)),
  ]);
}

export function cenaQuantizacao(dados: DadosDasCenas): HTMLElement {
  const bits = criar("div", { classe: CLASSES.bits });
  for (const bit of BITS_DO_PESO) bits.append(criar("i", { texto: bit }));
  const q = dados.resumo.quantizacao;
  const tamanho = q === undefined ? [] : [criar("b", { classe: "tamanho", texto: gb(q.gb8Bits) })];
  const arquivo = criar("div", { classe: "arquivo", dados: { objeto: "arquivo" } }, [
    criar("span", { classe: "icone", texto: "📄" }),
    criar("b", { texto: "zedorabisco-1.7b-Q8_0.gguf" }),
    ...tamanho,
    criarAlvoDoPortal("miolo-do-arquivo"),
  ]);
  return criarCena("quantizacao", [
    bits,
    arquivo,
    criar("p", { classe: "cpu", texto: "CPU · llama.cpp · sem placa de vídeo" }),
    criarCartao(cartaoDoCapitulo("quantizacao", dados.resumo)),
  ]);
}

export function cenaEngenharia(dados: DadosDasCenas): HTMLElement {
  const mapa = criar("div", { classe: "hexagonos" });
  for (const [texto, dx, dy, papel] of HEXAGONOS) {
    const hex = criar("div", { classe: `hex ${papel ?? ""}`.trim() }, [criar("span", { texto })]);
    hex.style.setProperty("--dx", String(dx));
    hex.style.setProperty("--dy", String(dy));
    if (papel === "ze") hex.append(criarAlvoDoPortal("miolo-do-hex"));
    mapa.append(hex);
  }
  const t = dados.resumo.testes;
  const contagem =
    t === undefined
      ? []
      : [criar("span", { texto: `${t.python} testes em Python · ${t.typescript} em TypeScript` })];
  const selos = criar("div", { classe: CLASSES.selos }, [
    ...contagem,
    criar("span", { texto: "OpenSpec: spec antes do código" }),
    criar("span", { texto: "Contratos Python ↔ navegador" }),
    criar("span", { texto: "100% offline" }),
  ]);
  return criarCena("engenharia", [mapa, selos, criarCartao(cartaoDoCapitulo("engenharia", dados.resumo))]);
}

export function cenaConvite(
  opcoesDoZe: OpcoesDoPersonagem,
  aoJogar: (botao: HTMLElement) => void,
): { cena: HTMLElement; ze: PersonagemDoZe; video: HTMLVideoElement; jogar: HTMLButtonElement } {
  const ze = new PersonagemDoZe(opcoesDoZe);
  ze.raiz.classList.add(CLASSES.zeDoConvite);
  ze.mudarHumor("comemorando");
  const video = criarVideoDaRoca();
  const jogar = criar("button", {
    classe: CLASSES.jogarVitrine,
    texto: "Jogar!",
    dados: { acao: "jogar-convite" },
  });
  jogar.type = "button";
  jogar.addEventListener("click", () => {
    aoJogar(jogar);
  });
  const titulo = criar("h2", { classe: "titulo-vitrine convite", texto: "Sua vez, " }, [
    criar("span", { classe: "destaque", texto: "sô!" }),
  ]);
  const cena = criarCena("convite", [
    video,
    criar("div", { classe: "por-do-sol" }),
    criarMarcaDaJanela(),
    ze.raiz,
    titulo,
    jogar,
  ]);
  return { cena, ze, video, jogar };
}

function gb(valor: number): string {
  return `${valor.toFixed(2).replace(".", ",")} GB`;
}
