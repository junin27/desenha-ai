// Confere o hover real: move o mouse sobre o botão e lê transform e sombra calculados. Uso: node hover.mjs 1366 768
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [W, H] = process.argv.slice(2).map(Number);
const PORTA = 9800 + Math.floor(Math.random() * 100);
const nav = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "hv-"))}`, `--window-size=${W},${H}`, "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let url; for (let i = 0; i < 50 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl; } catch {} await espera(200); }
const ws = new WebSocket(url); await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (x) => (await cdp("Runtime.evaluate", { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true })).result.result.value;
await cdp("Page.enable"); await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp("Page.navigate", { url: "http://localhost:4173/" }); await espera(10000);
const estado = (sel) => js(`const e=document.querySelector(${JSON.stringify(sel)}),s=getComputedStyle(e),r=e.getBoundingClientRect();return {t:s.transform,sombra:s.boxShadow,cls:e.className,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}`);
const resultado = {};
for (const [nome, sel] of [["jogar", "[data-acao=jogar-abertura]"], ["tutorial", "[data-acao=ver-tutorial]"], ["bastidores", "[data-acao=bastidores]"]]) {
  const antes = await estado(sel);
  const [x, y, w, h] = antes.rect;
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + w / 2, y: y + h / 2 }); await espera(500);
  const depois = await estado(sel);
  resultado[nome] = { antes: { t: antes.t, sombra: antes.sombra, rect: antes.rect, cls: antes.cls }, depois: { t: depois.t, sombra: depois.sombra } };
  if (nome === "jogar") { const f = await cdp("Page.captureScreenshot", { format: "png" }); writeFileSync(`docs/capturas/layout-responsivo/telas/${W}x${H}-hover-jogar.png`, Buffer.from(f.result.data, "base64")); }
}
await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
console.log(JSON.stringify(resultado, null, 1)); ws.close(); nav.kill();
