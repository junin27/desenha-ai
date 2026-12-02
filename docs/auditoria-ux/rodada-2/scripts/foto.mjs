// Auditoria de UX/UI à mão, seguindo o método do ux-ui-audit (uxbyissa, MIT): mede no DOM real, em Chrome headless,
// contraste (WCAG 1.4.3), alvos de toque (2.5.8 / 2.5.5), texto pequeno, nomes acessíveis, estrutura, consistência
// de estilos, regras de estado de interação, foco depois de um Tab real e transbordo; salva uma captura por tela.
// Uso: node auditar_ux.mjs <largura> <altura> <pastaDeSaida>
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const [largura, altura, saida] = process.argv.slice(2);
const URL_JOGO = process.env.URL_JOGO ?? "http://localhost:5173/";
const ATE = Number(process.env.ATE ?? 99); // número da última tela
const DESDE = Number(process.env.DESDE ?? 0);
const W = Number(largura), H = Number(altura);
mkdirSync(saida, { recursive: true });
const NAVEGADOR = ["C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((c) => existsSync(c));
const PORTA = 9300 + Math.floor(Math.random() * 500);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), "auditoria-cdp-"));
const navegador = spawn(NAVEGADOR, ["--headless=new", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
  `--window-size=${W},${H}`, "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });

async function alvo() {
  for (let i = 0; i < 50; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
      const pagina = lista.find((t) => t.type === "page");
      if (pagina) return pagina.webSocketDebuggerUrl;
    } catch { /* subindo */ }
    await espera(200);
  }
  throw new Error("sem porta de depuração");
}
const ws = new WebSocket(await alvo());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pendentes = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendentes.has(m.id)) { pendentes.get(m.id)(m); pendentes.delete(m.id); }
});
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; pendentes.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
async function js(expr) {
  const r = await cdp("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) return { erro: r.result.exceptionDetails.exception?.description ?? "erro" };
  return r.result?.result?.value;
}

// Sonda: roda na página e devolve só a tela visível (a [data-tela] sem hidden).
const SONDA = `
const tela = [...document.querySelectorAll('[data-tela]')].find(t => !t.hidden && getComputedStyle(t).display !== 'none') || document.body;
const visivel = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
  for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false; } return true; };
const lum = (c) => { const m = c.match(/[\\d.]+/g); if (!m) return null; const [r,g,b] = m.slice(0,3).map(Number).map(v => { v/=255; return v <= 0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4; }); return 0.2126*r + 0.7152*g + 0.0722*b; };
const alfa = (c) => { const m = c.match(/[\\d.]+/g); return m && m.length > 3 ? Number(m[3]) : 1; };
const fundoDe = (e) => { for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n);
  if (s.backgroundImage !== 'none' && !s.backgroundImage.startsWith('url(')) return { incerto: 'gradiente' };
  if (alfa(s.backgroundColor) > 0.9) return { cor: s.backgroundColor, de: n.className?.baseVal ?? n.className ?? n.tagName }; }
  return { cor: getComputedStyle(document.body).backgroundColor, de: 'body' }; };
const nomeDe = (e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || '').replace(/\\s+/g,' ').trim();
const rot = (e) => (nomeDe(e) || e.dataset.acao || e.dataset.parte || (e.className?.baseVal ?? e.className) || e.tagName).toString().slice(0, 32);
const ret = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
// textos: elementos com nó de texto próprio
const textos = [...tela.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && visivel(e) && !e.closest('svg'));
const contraste = [], pequenos24 = [], pequenos12 = [], incertos = [];
for (const e of textos) { const s = getComputedStyle(e); const tam = parseFloat(s.fontSize);
  const t = nomeDe(e).slice(0, 30);
  if (tam < 12) pequenos12.push({ t, tam }); else if (tam < 24) pequenos24.push({ t, tam });
  const f = fundoDe(e); if (f.incerto) { incertos.push(t); continue; }
  const a = lum(s.color), b = lum(f.cor); if (a === null || b === null) continue;
  const razao = (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05); const grande = tam >= 24 || (tam >= 18.66 && Number(s.fontWeight) >= 700);
  const minimo = grande ? 3 : 4.5; if (razao < minimo) contraste.push({ t, razao: Math.round(razao*100)/100, minimo, cor: s.color, fundo: f.cor, de: String(f.de).slice(0,30) }); }
const controles = [...tela.querySelectorAll('button, a[href], input, select, textarea, [role=button], [tabindex]')].filter(visivel);
const alvos = { abaixo24: [], entre24e44: [] };
for (const e of controles) { const r = e.getBoundingClientRect(); const m = Math.min(r.width, r.height);
  if (m < 24) alvos.abaixo24.push({ n: rot(e), ret: ret(e) }); else if (m < 44) alvos.entre24e44.push({ n: rot(e), ret: ret(e) }); }
const semNome = controles.filter(e => !nomeDe(e) && !(e.labels && e.labels.length) && !e.getAttribute('aria-labelledby')).map(e => ({ n: rot(e), ret: ret(e) }));
const campos = [...tela.querySelectorAll('input, select, textarea')].filter(visivel).map(e => ({ campo: e.dataset.campo || e.name || e.type, rotulo: !!(e.labels && e.labels.length) || !!e.getAttribute('aria-label') || !!e.getAttribute('aria-labelledby'), soPlaceholder: !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !!e.placeholder, autocomplete: e.getAttribute('autocomplete') }));
const titulos = [...tela.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visivel).map(h => h.tagName + ':' + nomeDe(h).slice(0, 40));
const fora = [...tela.querySelectorAll('*')].filter(e => !e.closest('svg') && visivel(e)).filter(e => { const r = e.getBoundingClientRect(); return (r.left < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2) && getComputedStyle(e).position !== 'fixed' && r.width < innerWidth * 1.5; })
  .filter(e => { const p = e.parentElement; if (!p) return true; const rp = p.getBoundingClientRect(); return !(rp.left < -2 || rp.right > innerWidth + 2 || rp.bottom > innerHeight + 2); })
  .map(e => ({ n: rot(e), ret: ret(e) })).slice(0, 12);
// consistência: valores distintos usados na tela
const usados = { fonte: new Set(), tamanho: new Set(), raio: new Set(), corTexto: new Set() };
for (const e of [...tela.querySelectorAll('*')].filter(visivel).slice(0, 1500)) { const s = getComputedStyle(e);
  usados.fonte.add(s.fontFamily.split(',')[0]); usados.tamanho.add(s.fontSize); usados.raio.add(s.borderTopLeftRadius); usados.corTexto.add(s.color); }
const rolavel = (() => { const s = getComputedStyle(tela); return tela.scrollHeight > tela.clientHeight + 2 && /(auto|scroll)/.test(s.overflowY); })();
return { tela: tela.dataset?.tela, titulo: document.title, lang: document.documentElement.lang,
  rolagemDoc: { h: document.documentElement.scrollWidth > innerWidth, v: document.documentElement.scrollHeight > innerHeight },
  telaRolavel: rolavel, contraste: contraste.slice(0, 15), incertos: incertos.slice(0, 8), texto12: pequenos12.slice(0, 10), textoAbaixo24: pequenos24.slice(0, 15), nTextoAbaixo24: pequenos24.length,
  alvos: { abaixo24: alvos.abaixo24.slice(0, 15), entre24e44: alvos.entre24e44.slice(0, 15) }, semNome, campos, titulos, fora,
  consistencia: Object.fromEntries(Object.entries(usados).map(([k, v]) => [k, v.size])), nControles: controles.length };`;

// Regras de estado de interação nas folhas de estilo (uma vez).
const ESTADOS = `const c = { hover: 0, focusVisible: 0, focus: 0, active: 0, disabled: 0, transicoes: 0, reduzMovimento: 0 }; let bloqueadas = 0;
for (const f of document.styleSheets) { let regras; try { regras = f.cssRules; } catch { bloqueadas++; continue; }
  const visitar = (lista) => { for (const r of lista) { if (r.cssRules && r.media) { if (/prefers-reduced-motion/.test(r.media.mediaText)) c.reduzMovimento++; visitar(r.cssRules); continue; }
    const s = r.selectorText || ''; if (s.includes(':hover')) c.hover++; if (s.includes(':focus-visible')) c.focusVisible++; else if (s.includes(':focus')) c.focus++;
    if (s.includes(':active')) c.active++; if (s.includes(':disabled')) c.disabled++; if (r.style?.transition) c.transicoes++; } };
  visitar(regras); } return { ...c, bloqueadas };`;

// Foco: Tab real e mede o indicador do elemento focado.
async function foco(vezes = 3) {
  const res = [];
  for (let i = 0; i < vezes; i++) {
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await espera(150);
    res.push(await js(`const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect();
      return { n: (e.innerText || e.getAttribute('aria-label') || e.dataset.acao || e.tagName).replace(/\\s+/g,' ').slice(0,30), contorno: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor,
        sombra: s.boxShadow.slice(0, 60), dentroDaTela: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth };`));
  }
  return res;
}

// Sondas oficiais do ux-ui-audit (lidas antes de rodar; só a de rotas faz GET, e não é usada aqui).
const SKILL = join(homedir(), ".claude", "skills", "ux-ui-audit", "scripts");
const fonteDaSonda = (n) => readFileSync(join(SKILL, `probe-${n}.js`), "utf8");
async function sonda(n) {
  const r = await cdp("Runtime.evaluate", { expression: fonteDaSonda(n), awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) return { erro: r.result.exceptionDetails.exception?.description ?? "erro" };
  const v = r.result?.result?.value;
  try { return typeof v === "string" ? JSON.parse(v) : v; } catch { return v; }
}
const relatorio = { largura: W, altura: H, telas: {} };
const SOBREPOSICAO = `
const visivel = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
  for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false; } return true; };
const fixos = [...document.querySelectorAll('.navegacao-vitrine button, .pular-vitrine, .barra-do-estande button')].filter(visivel);
const tela = [...document.querySelectorAll('[data-tela]')].find(t => !t.hidden && getComputedStyle(t).display !== 'none') || document.body;
const conteudo = [...tela.querySelectorAll('*')].filter(e => !e.closest('.navegacao-vitrine, .pular-vitrine, .barra-do-estande, .detalhes-do-fundo, .fundo-video, .por-do-sol, .tinta-despintada, .objeto-do-portal, .material-da-abertura, svg.tinta-abertura')
  && (([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) || /^(BUTTON|INPUT|CANVAS|IMG)$/.test(e.tagName) || e.matches('.desenho-real, .ze-svg, .celula, .hex, .plano, .bits i'))
  && !fixos.includes(e) && visivel(e));
const choques = [];
for (const f of fixos) { const a = f.getBoundingClientRect();
  for (const e of conteudo) { const b = e.getBoundingClientRect(); const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 4 && y > 4) choques.push((f.innerText || f.className).trim().slice(0, 14) + ' x ' + ((e.innerText || e.getAttribute('aria-label') || e.className?.baseVal || e.className || e.tagName) + '').replace(/\s+/g, ' ').trim().slice(0, 30)); } }
for (let i = 0; i < fixos.length; i++) for (let j = i + 1; j < fixos.length; j++) { const a = fixos[i].getBoundingClientRect(), b = fixos[j].getBoundingClientRect();
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (x > 0 && y > 0) choques.push('FIXO ' + fixos[i].innerText.trim().slice(0, 12) + ' x ' + fixos[j].innerText.trim().slice(0, 12)); }
return [...new Set(choques)];`;
async function registrar(nome) { const n = Number(nome.slice(0,2)); if (n < DESDE) return; if (n > ATE) { fim(); }
  relatorio.telas[nome] = { choques: await js(SOBREPOSICAO), sonda: await js(SONDA) };
  const foto = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(saida, `${W}x${H}-${nome}.png`), Buffer.from(foto.result.data, "base64"));
  await rolada(nome); }
function fim() { writeFileSync(join(saida, `${W}x${H}.json`), JSON.stringify(relatorio, null, 2)); console.log(`ok ${W}x${H}`); ws.close(); navegador.kill(); process.exit(0); }
async function rolada(nome) {
  const rolou = await js(`const cand = [...document.querySelectorAll('[data-tela], .cena-vitrine, .painel, .painel-tecnico, [role=dialog]')].filter(e => { const s = getComputedStyle(e); return e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(s.overflowY) && e.getBoundingClientRect().width > 0 && s.visibility !== 'hidden'; });
    if (!cand.length) return null; const e = cand[cand.length - 1]; const antes = e.scrollTop; e.scrollTop = e.scrollHeight; return { de: e.className || e.tagName, altura: e.scrollHeight, janela: e.clientHeight, antes };`);
  if (!rolou) return;
  relatorio.telas[nome].rolagem = rolou;
  await espera(500);
  const foto = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(saida, `${W}x${H}-${nome}-rolada.png`), Buffer.from(foto.result.data, "base64"));
  await js(`[...document.querySelectorAll('[data-tela], .cena-vitrine, .painel, .painel-tecnico, [role=dialog]')].forEach(e => { e.scrollTop = 0; });`);
  await espera(300);
}
const clicar = (sel) => js(`const b = document.querySelector('${sel}'); if (!b) return 'sem ${sel}'; b.click(); return 'ok';`);

await cdp("Page.enable"); await cdp("Runtime.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 900 });
await cdp("Page.navigate", { url: URL_JOGO });
// Abertura em vários instantes: prova se os botões da abertura somem durante/depois da animação (relato do usuário).
const botoes = [];
for (const t of [8000]) {
  await espera(t - (botoes.at(-1)?.t ?? 0));
  botoes.push({ t, estado: await js(`return [...document.querySelectorAll('.acoes-da-abertura > button')].map(b => { const s = getComputedStyle(b); const r = b.getBoundingClientRect();
    const topo = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2); return [b.innerText.trim(), s.visibility, s.opacity, s.transform.slice(0,40), topo === b || b.contains(topo)]; });`) });
}
relatorio.botoesDaAbertura = botoes;
if (process.env.SO_ABERTURA) { relatorio.faixa = await js(`const c = document.querySelector('[data-parte=credito]').getBoundingClientRect(); const b = document.querySelector('.barra-do-estande').getBoundingClientRect(); return { fimDoCredito: Math.round(c.bottom), topoDoRodape: Math.round(b.top), faixa: Math.round(b.top - c.bottom) };`); console.log(JSON.stringify(relatorio.faixa)); const f = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(saida, `${W}x${H}-abertura-final.png`), Buffer.from(f.result.data, 'base64')); console.log(JSON.stringify(botoes.map(b => [b.t, (b.estado || []).map(e => e[0] + ':' + e[1] + (e[4] ? '' : '(coberto)')).join(' ')]))); ws.close(); navegador.kill(); process.exit(0); }

await registrar("01-abertura");
// capítulos da história pelos botões "Ver tutorial" e "Próximo ›"
await clicar("[data-acao=ver-tutorial]"); await espera(8000);
await registrar("02-cap-jogo");
const caps = ["03-cap-desenho", "04-cap-cnn", "05-cap-lstm", "06-cap-ze", "07-cap-destilacao", "08-cap-qlora", "09-cap-quantizacao", "10-cap-engenharia", "11-cap-convite"];
for (const nome of caps) { await clicar("[data-acao=proximo-capitulo]"); await espera(5500); await registrar(nome);  }
// partida inteira: 3 rodadas até o placar final
await clicar("[data-acao=jogar-convite]"); await espera(3000);
await registrar("12-apelido");
await js(`const c = document.querySelector('[data-campo=apelido]'); c.value = 'Auditoria'; c.dispatchEvent(new Event('input', { bubbles: true }));`);
await clicar("[data-acao=jogar]"); await espera(5000);
for (let rodada = 1; rodada <= 3; rodada++) {
  if (rodada === 1) { await registrar("13-charada"); }
  await clicar("[data-acao=desenhar]"); await espera(2500);
  await js(`const cv = document.querySelector('canvas.quadro'), r = cv.getBoundingClientRect();
    const ev = (ty, x, y) => cv.dispatchEvent(new PointerEvent(ty, { clientX: r.left + x*r.width, clientY: r.top + y*r.height, pointerId: 1, bubbles: true }));
    ev('pointerdown', .2, .5); for (let i = 1; i <= 10; i++) ev('pointermove', .2 + i*.06, .5); ev('pointerup', .8, .5);`);
  await espera(800);
  if (rodada === 1) { await registrar("14-desenho"); }
  await clicar("[data-acao=pronto]"); await espera(6000);
  if (rodada === 1) { await registrar("15-veredito"); }
  await clicar("[data-acao=proxima]"); await espera(5000);
}
await registrar("16-fim-placar");
await cdp("Page.navigate", { url: URL_JOGO }); await espera(8000);
await clicar("[data-acao=jogar-abertura]"); await espera(3000);
await clicar("[data-acao=ver-placar]"); await espera(2500);
await registrar("17-placar");
await clicar("[data-acao=bastidores]"); await espera(1500);
await registrar("18-bastidores");
// leitura: texto visível de cada tela já está nas capturas; o console guarda erros
writeFileSync(join(saida, `${W}x${H}.json`), JSON.stringify(relatorio, null, 2));
console.log(`ok ${W}x${H}`);
ws.close(); navegador.kill();
process.exit(0);
