// Mede a geometria real de cada tela do jogo num navegador headless (Chrome ou Edge) e lista o que sai da
// tela na horizontal, o que tem alvo de toque menor que 44 px e a rolagem do documento (spec layout-responsivo).
// O happy-dom do vitest não calcula layout, então esta é a prova de geometria. Precisa do jogo servido em
// http://localhost:4173 (npm --prefix app run build e preview). Uso:
//   node scripts/medir_layout.mjs 375 812 [saida.json]
// NAVEGADOR=caminho/do/exe troca o navegador (padrão: Chrome, depois Edge). Sai com código 1 se algo sair da tela.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [largura, altura, arquivoDeSaida] = process.argv.slice(2);
const W = Number(largura), H = Number(altura);
const CANDIDATOS = [
  process.env.NAVEGADOR,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
];
const NAVEGADOR = CANDIDATOS.find((c) => c && existsSync(c));
if (!NAVEGADOR) throw new Error("Nenhum navegador encontrado; defina NAVEGADOR=caminho");
const PORTA = 9300 + Math.floor(Math.random() * 500);
const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4173/";
const ALVO_MINIMO_DE_TOQUE = 44;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const perfil = mkdtempSync(join(tmpdir(), "layout-cdp-"));
const navegador = spawn(NAVEGADOR, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
  `--window-size=${W},${H}`, "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });

async function alvo() {
  for (let i = 0; i < 50; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
      const pagina = lista.find((t) => t.type === "page");
      if (pagina) return pagina.webSocketDebuggerUrl;
    } catch { /* ainda subindo */ }
    await espera(200);
  }
  throw new Error("O navegador não abriu a porta de depuração");
}

const ws = new WebSocket(await alvo());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pendentes = new Map();
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
});
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; pendentes.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
async function js(expressao) {
  const r = await cdp("Runtime.evaluate", { expression: `(async () => { ${expressao} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}

// Roda dentro da página: retângulos dos controles visíveis fora da faixa [0, largura], alvos pequenos e rolagem.
const MEDIR = `
  const cor = (t) => /^COR #/.test(t);
  const fora = [], pequenos = [];
  document.querySelectorAll('button, input, select, textarea, canvas.quadro, h1, figure, [data-parte=ze-na-abertura], [data-parte=credito]').forEach((e) => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (r.width === 0 || r.height === 0 || s.visibility === 'hidden') return;
    const nome = (e.innerText || e.getAttribute('aria-label') || e.dataset.acao || e.dataset.campo || e.className || e.tagName).toString().replace(/\\s+/g, ' ').slice(0, 24);
    const ret = [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
    if (r.left < -1 || r.right > innerWidth + 1) fora.push({ nome, ret });
    if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(e.tagName) && Math.min(r.width, r.height) < ${ALVO_MINIMO_DE_TOQUE}) pequenos.push({ nome, ret });
  });
  const creditoNoDom = document.querySelector('[data-parte=credito]');
  const centro = creditoNoDom?.getBoundingClientRect();
  // elementFromPoint no centro do crédito: se devolver outra coisa (ex.: o SVG da mancha), ele está coberto.
  const topo = centro ? document.elementFromPoint(centro.left + centro.width / 2, centro.top + centro.height / 2) : null;
  const credito = creditoNoDom ? { opacidade: getComputedStyle(creditoNoDom).opacity, visibilidade: getComputedStyle(creditoNoDom).visibility, coberto: topo !== creditoNoDom } : null;
  const quadro = document.querySelector('canvas.quadro')?.getBoundingClientRect();
  return { rolagemH: document.documentElement.scrollWidth > innerWidth,
    rolagemV: document.documentElement.scrollHeight > innerHeight,
    quadro: quadro && quadro.width > 0 ? [Math.round(quadro.left), Math.round(quadro.top), Math.round(quadro.width), Math.round(quadro.height)] : null,
    credito, fora, pequenos };`;

const telas = {};
// CAPTURAS=pasta: além de medir, salva um PNG de cada tela (prova visual para docs/capturas).
const PASTA_DAS_CAPTURAS = process.env.CAPTURAS;
if (PASTA_DAS_CAPTURAS) mkdirSync(PASTA_DAS_CAPTURAS, { recursive: true });
async function medir(nome) {
  telas[nome] = await js(MEDIR);
  if (!PASTA_DAS_CAPTURAS) return;
  const foto = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(PASTA_DAS_CAPTURAS, `${W}x${H}-${nome}.png`), Buffer.from(foto.result.data, "base64"));
}

await cdp("Page.enable");
await cdp("Runtime.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp("Page.navigate", { url: URL_DO_JOGO });
// 10 s: a última peça da animação de entrada (o crédito Quick, Draw!) aparece em ~3,6 s depois de carregar as redes.
await espera(10000);
await medir("1-abertura");
await js(`document.querySelector('[data-acao=jogar-agora]').click();`);
await espera(2000);
await medir("2-apelido");
await js(`const c=document.querySelector('[data-campo=apelido]'); c.value='Medidor'; c.dispatchEvent(new Event('input'));`);
await js(`document.querySelector('[data-acao=jogar]').click();`);
await espera(4500);
await medir("3-charada");
await js(`document.querySelector('[data-acao=desenhar]').click();`);
await espera(2500);
await js(`const cv=document.querySelector('canvas.quadro'), r=cv.getBoundingClientRect();
  const ev=(ty,x,y)=>cv.dispatchEvent(new PointerEvent(ty,{clientX:r.left+x*r.width,clientY:r.top+y*r.height,pointerId:1,bubbles:true}));
  ev('pointerdown',.2,.5); for (let i=1;i<=10;i++) ev('pointermove',.2+i*.06,.5); ev('pointerup',.8,.5);`);
await medir("4-desenho");
if (PASTA_DAS_CAPTURAS) {
  // Parte de baixo da tela de desenho na faixa estreita (painel de cores e palpites, que ficam abaixo da primeira tela).
  await js(`document.querySelector('[data-tela=desenho]').scrollTop = 99999;`);
  await espera(400);
  const foto = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(PASTA_DAS_CAPTURAS, `${W}x${H}-4b-desenho-rolado.png`), Buffer.from(foto.result.data, "base64"));
  await js(`document.querySelector('[data-tela=desenho]').scrollTop = 0;`);
}
await js(`document.querySelector('[data-acao=pronto]').click();`);
await espera(5000);
await medir("5-veredito");
await cdp("Page.navigate", { url: URL_DO_JOGO });
await espera(6000);
await js(`document.querySelector('[data-acao=jogar-agora]').click();`);
await espera(2000);
await js(`document.querySelector('[data-acao=ver-placar]').click();`);
await espera(2000);
await medir("6-placar");

const resultado = { largura: W, altura: H, telas };
if (arquivoDeSaida) writeFileSync(arquivoDeSaida, JSON.stringify(resultado, null, 2));
console.log(JSON.stringify(resultado));
ws.close();
navegador.kill();
const foraDaTela = Object.values(telas).some((t) => t.fora.length > 0 || t.rolagemH);
const creditoCoberto = telas["1-abertura"].credito?.coberto === true;
process.exit(foraDaTela || creditoCoberto ? 1 : 0);
