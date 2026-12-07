// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  DURACAO_DO_PORTAL_DO_APELIDO_MS as DURACAO,
  FAIXA_LISA,
  fasesDoPortalDoApelido,
  PortalDoApelido,
} from "../../../src/presentation/vitrine/portal-do-apelido";

// Pedido do usuário (02/12): "Jogar" e "‹ Voltar à história" com a mesma transição do tutorial — a câmera
// mergulha no botão até a cor dele cobrir a tela e os elementos nascem; a volta faz o caminho inverso.
function cena(): { fora: HTMLElement; dentro: HTMLElement; origem: HTMLElement } {
  const fora = document.createElement("section");
  const dentro = document.createElement("section");
  dentro.append(document.createElement("div"), document.createElement("div"));
  const origem = document.createElement("button");
  origem.style.backgroundColor = "rgb(181, 64, 31)";
  fora.append(origem);
  document.body.replaceChildren(fora, dentro);
  return { fora, dentro, origem };
}

function portalComRelogio() {
  const quadros: ((agora: number) => void)[] = [];
  const portal = new PortalDoApelido(
    () => true,
    (passo) => quadros.push(passo),
  );
  const ate = (milissegundos: number): void => {
    quadros.shift()?.(milissegundos);
  };
  return { portal, ate };
}

const veu = (): HTMLElement | null => document.querySelector<HTMLElement>(".veu-do-portal");

beforeEach(() => {
  document.body.replaceChildren();
});

describe("Requisito: Portal do Jogar igual ao do tutorial (spec vitrine-da-abertura)", () => {
  it("test_primeiro_mergulho_ate_a_cor_cobrir_depois_os_elementos_nascem", () => {
    expect(fasesDoPortalDoApelido(0)).toEqual({ mergulho: 0, veu: 0, nascimento: 0 });
    expect(fasesDoPortalDoApelido(0.65)).toEqual({ mergulho: 1, veu: 1, nascimento: 0 });
    expect(fasesDoPortalDoApelido(1)).toEqual({ mergulho: 1, veu: 0, nascimento: 1 });
    expect(DURACAO).toBeLessThanOrEqual(2200);
  });

  it("test_a_tela_fica_toda_da_cor_do_botao_e_o_apelido_so_aparece_depois", async () => {
    const { fora, dentro, origem } = cena();
    const { portal, ate } = portalComRelogio();
    const fim = portal.abrir(fora, dentro, origem);
    ate(1000);
    ate(1000 + DURACAO * 0.4);
    expect(dentro.style.opacity).toBe("0");
    expect(fora.style.transform).toContain("matrix");
    ate(1000 + DURACAO * 0.65);
    expect(veu()?.style.opacity).toBe("1");
    expect(veu()?.style.backgroundColor).toBe("rgb(181, 64, 31)");
    ate(1000 + DURACAO);
    await fim;
    expect(veu()).toBeNull();
    expect(fora.style.transform).toBe("");
    for (const filho of dentro.children) expect((filho as HTMLElement).style.opacity).toBe("");
  });

  it("test_voltar_faz_o_caminho_inverso_e_nao_aparece_do_nada", async () => {
    const { fora, dentro, origem } = cena();
    const { portal, ate } = portalComRelogio();
    const ida = portal.abrir(fora, dentro, origem);
    ate(0);
    ate(DURACAO);
    await ida;
    const volta = portal.voltar();
    ate(5000);
    ate(5000 + DURACAO * 0.35);
    expect(veu()?.style.opacity).toBe("1");
    ate(5000 + DURACAO * 0.6);
    expect(dentro.style.opacity).toBe("0");
    expect(fora.style.transform).toContain("matrix");
    ate(5000 + DURACAO);
    await volta;
    expect(veu()).toBeNull();
    expect(fora.style.transform).toBe("");
  });

  it("test_o_portal_nao_puxa_a_animacao_pesada_para_o_carregamento_inicial", () => {
    const fonte = readFileSync(
      resolve(__dirname, "../../../src/presentation/vitrine/portal-do-apelido.ts"),
      "utf8",
    );
    expect(fonte).not.toContain("./animacao-da-vitrine");
  });

  it("test_sem_animacao_corte_direto_sem_veu", async () => {
    const { fora, dentro, origem } = cena();
    await new PortalDoApelido(() => false).abrir(fora, dentro, origem);
    expect(veu()).toBeNull();
    expect(dentro.style.opacity).toBe("");
  });

  it("test_a_camera_entra_na_margem_esquerda_lisa_do_botao_sem_borda_nem_letra", () => {
    // Visto nos quadros: mirando a faixa de cima, a câmera entrava na borda escura do botão.
    expect(FAIXA_LISA.x).toBeGreaterThanOrEqual(0.02);
    expect(FAIXA_LISA.x + FAIXA_LISA.largura).toBeLessThanOrEqual(0.1);
    expect(FAIXA_LISA.y).toBeGreaterThanOrEqual(0.25);
    expect(FAIXA_LISA.y + FAIXA_LISA.altura).toBeLessThanOrEqual(0.75);
  });

  it("test_apelido_durante_o_portal_tem_fundo_de_papel_e_o_veu_cobre_a_tela", () => {
    const css = readFileSync(resolve(__dirname, "../../../src/presentation/vitrine/vitrine.css"), "utf8");
    // o fundo fica num ::before fixo, para a tela de apelido não sair do lugar (D10 de limpeza-da-revisao-de-codigo)
    expect(css).toMatch(/\.em-portal::before \{[^}]*background: var\(--papel\);/);
    expect(css).toMatch(/\.veu-do-portal \{[^}]*position: fixed;/);
  });
});
