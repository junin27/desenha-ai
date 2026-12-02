// Monta uma folha por tela com as capturas de todas as resoluções (sem Pillow: o próprio Chrome headless
// fotografa uma página HTML local com as imagens em grade). Uso: node montar_folhas.mjs <pastaDasCapturas> <pastaDasFolhas>
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [pastaDeEntrada, pastaDeSaida] = process.argv.slice(2).map((p) => resolve(p));
mkdirSync(pastaDeSaida, { recursive: true });
const ALTURA = 300; // altura de cada miniatura, em px
const LARGURA_DA_FOLHA = 2600;
const arquivos = readdirSync(pastaDeEntrada).filter((a) => a.endsWith(".png"));
const telas = [...new Set(arquivos.map((a) => a.replace(/^\d+x\d+-/, "").replace(/\.png$/, "")))].sort();
const area = (a) => { const [w, h] = a.match(/^(\d+)x(\d+)/).slice(1).map(Number); return w * 10000 + h; };

const NAVEGADOR = ["C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((c) => existsSync(c));
const PORTA = 9800 + Math.floor(Math.random() * 100);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), "folhas-cdp-"));
const nav = spawn(NAVEGADOR, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
  "--allow-file-access-from-files", `--window-size=${LARGURA_DA_FOLHA},1000`, "about:blank"], { stdio: "ignore" });
let url;
for (let i = 0; i < 50 && !url; i++) {
  try { url = (await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl; } catch { /* subindo */ }
  if (!url) await espera(200);
}
const ws = new WebSocket(url);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
await cdp("Page.enable");

for (const tela of telas) {
  const desta = arquivos.filter((a) => a.replace(/^\d+x\d+-/, "").replace(/\.png$/, "") === tela).sort((a, b) => area(a) - area(b));
  const figuras = desta.map((a) => `<figure><img src="${pathToFileURL(join(pastaDeEntrada, a)).href}"><figcaption>${a.match(/^\d+x\d+/)[0]}</figcaption></figure>`).join("");
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:8px;background:#444;font:20px sans-serif;color:#fff}
    h1{margin:4px 0 8px;font-size:26px} .grade{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start}
    figure{margin:0;background:#222;padding:4px} img{height:${ALTURA}px;display:block;border:1px solid #999} figcaption{text-align:center}</style>
    <h1>${tela}</h1><div class="grade">${figuras}</div>`;
  const arquivoHtml = join(pastaDeSaida, `${tela}.html`);
  writeFileSync(arquivoHtml, html);
  await cdp("Page.navigate", { url: pathToFileURL(arquivoHtml).href });
  await espera(1500);
  const { result } = await cdp("Page.getLayoutMetrics");
  const altura = Math.ceil(result.cssContentSize?.height ?? result.contentSize.height);
  await cdp("Emulation.setDeviceMetricsOverride", { width: LARGURA_DA_FOLHA, height: altura, deviceScaleFactor: 1, mobile: false });
  await espera(300);
  const foto = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 60, captureBeyondViewport: true });
  writeFileSync(join(pastaDeSaida, `${tela}.jpg`), Buffer.from(foto.result.data, "base64"));
  console.log("folha", tela, desta.length);
}
ws.close(); nav.kill(); process.exit(0);
