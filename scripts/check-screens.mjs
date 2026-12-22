/**
 * 휴대폰부터 PC까지 네 너비로 모든 화면을 열어 가로로 넘치는지, 누르는 곳이 작은지, 글자가 바탕에 묻히는지 잰다.
 *   npm run dev:mock        먼저 켜 두고
 *   npm run check:screens   다른 창에서 실행한다. 다른 주소를 재려면 npm run check:screens -- http://localhost:3100
 * 따로 받는 것 없이 컴퓨터에 깔린 크롬을 쓴다. 크롬을 못 찾으면 CHROME=경로를 적는다.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, ""), WIDTHS = [320, 390, 860, 1280], PORT = 9300 + (process.pid % 500);
const PAGES = ["/", "/area/busan", "/area/seoul-gangnam/korean", "/area/seoul-gangnam/air", "/towns", "/kind/chinese", "/menu", "/menu/jjamppong", "/pick", "/log", "/report", "/about", "/demo", "/login", "/signup", "/reset", "/settings", "/terms"];
const CHROME = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!CHROME) { console.error("크롬을 찾지 못했습니다. CHROME=경로를 적어 다시 실행해 주세요."); process.exit(1); }
if (!(await fetch(BASE).catch(() => null))) { console.error(`${BASE}이 켜져 있지 않습니다. npm run dev:mock을 먼저 실행해 주세요.`); process.exit(1); }

/** 화면 안에서 돌면서 걸린 것을 글로 모은다 */
function measure() {
  const found = new Set(), page = document.documentElement, over = page.scrollWidth - page.clientWidth;
  if (over > 0) found.add(`가로로 ${over}px 넘침`);
  const name = (e) => `“${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 14)}”`;
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest(".sr, svg"); };

  // 누르는 곳은 높이 44px이 넘어야 한다. 너비는 달력과 지도처럼 일고여덟 칸으로 나뉘는 것이 있어 36px까지 둔다.
  // 문장에 섞인 링크는 빼고, ::after로 칸 전체를 덮은 링크는 그 칸의 크기를 잰다
  for (const e of document.querySelectorAll("a[href], button, select, summary, input:not([type=checkbox], [type=radio])")) {
    const cover = getComputedStyle(e, "::after"), all = cover.position === "absolute" && cover.content !== "none" && cover.inset === "0px";
    if (!shown(e) || (e.tagName === "A" && !all && (getComputedStyle(e).display === "inline" || e.closest("small")))) continue;
    const { width, height } = (all ? e.offsetParent : e).getBoundingClientRect();
    if (height < 43.5 || width < 36) found.add(`${name(e)} 누르는 곳이 ${Math.round(width)}×${Math.round(height)}`);
  }

  // 글자와 바탕의 명암비. 큰 글자는 3, 나머지는 4.5를 넘어야 한다
  const rgba = (s) => { const n = s.match(/[\d.]+/g).map(Number); return n.length > 3 ? n : [...n, 1]; }, mix = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const light = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const e of document.querySelectorAll("body *")) {
    if (!shown(e) || e.closest(":disabled") || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const layers = []; for (let p = e; p; p = p.parentElement) { const b = rgba(getComputedStyle(p).backgroundColor); if (b[3]) layers.unshift(b); if (b[3] === 1) break; }
    const back = layers.reduce((under, b) => mix(b, under), [255, 255, 255]), { color, fontSize, fontWeight } = getComputedStyle(e), size = parseFloat(fontSize);
    const [hi, lo] = [light(mix(rgba(color), back)), light(back)].sort((a, b) => b - a), ratio = (hi + 0.05) / (lo + 0.05);
    if (ratio < (size >= 24 || (size >= 18.66 && fontWeight >= 700) ? 3 : 4.5)) found.add(`${name(e)} 명암비 ${ratio.toFixed(2)}`);
  }
  return [...found];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), dir = mkdtempSync(join(tmpdir(), "screens-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, "--hide-scrollbars", "--no-first-run", "--lang=ko-KR", "about:blank"], { stdio: "ignore" });

/** 너비마다 탭을 하나씩 띄워 화면을 차례로 잰다 */
async function check(width) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json(), ws = new WebSocket(webSocketDebuggerUrl), waiting = new Map();
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m.result); };
  let id = 0; const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true }))?.result?.value;
  await send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: width < 860 });
  let bad = 0;
  for (const path of PAGES) {
    await send("Page.navigate", { url: BASE + path });
    for (let i = 0; i < 100 && (await run("location.href + document.readyState")) !== `${BASE}${path}complete`; i++) await sleep(100);
    await sleep(600);
    for (const line of (await run(`(${measure})()`)) ?? ["화면을 열지 못함"]) { bad++; console.log(`${width}px ${path} ${line}`); }
  }
  console.log(`${width}px 화면 ${PAGES.length}개, 걸린 것 ${bad}개`);
  return bad;
}

let total = 1;
try {
  for (let i = 0; i < 60; i++) { if (await fetch(`http://127.0.0.1:${PORT}/json/version`).catch(() => null)) break; await sleep(150); }
  total = (await Promise.all(WIDTHS.map(check))).reduce((a, b) => a + b, 0);
} finally {
  chrome.kill(); await sleep(400);
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* 크롬이 아직 닫는 중이면 임시 폴더를 남긴다 */ }
}
process.exit(total ? 1 : 0);
