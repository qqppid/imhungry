/**
 * 휴대폰부터 PC까지 네 너비로 모든 화면을 열어 가로로 넘치는지, 글이 칸 밖으로 나가는지, 누르는 곳이 작은지, 글자가 바탕에 묻히는지 잰다.
 * 휴대폰에서는 첫 화면도 본다. 월요일부터 금요일까지 다섯 칸의 메뉴와 값이 아래 탭 위에 다 보이는지, 읽는 순서와 보이는 순서가 같은지.
 * 390×664는 아이폰 사파리에서 주소창이 보일 때 남는 크기다.
 *   npm run dev:mock        먼저 켜 두고
 *   npm run check:screens   다른 창에서 실행한다. 다른 주소를 재려면 npm run check:screens -- http://localhost:3100
 * 따로 받는 것 없이 컴퓨터에 깔린 크롬을 쓴다. 크롬을 못 찾으면 CHROME=경로를 적는다.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, ""), SIZES = [[320, 844], [390, 664], [860, 844], [1280, 844]];
const PAGES = ["/", "/area/busan", "/area/seoul-gangnam/korean", "/area/seoul-gangnam/air", "/area/seoul-gangnam/pay", "/pay", "/towns", "/kind/chinese", "/menu", "/menu/jjamppong", "/pick", "/log", "/report", "/about", "/demo", "/login", "/signup", "/reset", "/settings", "/terms"];
const CHROME = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!CHROME) { console.error("크롬을 찾지 못했습니다. CHROME=경로를 적어 다시 실행해 주세요."); process.exit(1); }
if (!(await fetch(BASE).catch(() => null))) { console.error(`${BASE}이 켜져 있지 않습니다. npm run dev:mock을 먼저 실행해 주세요.`); process.exit(1); }

/** 화면 안에서 돌면서 걸린 것을 글로 모은다 */
function measure() {
  const found = new Set(), page = document.documentElement, over = page.scrollWidth - page.clientWidth;
  if (over > 0) found.add(`가로로 ${over}px 넘침`);
  const name = (e) => `“${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 14)}”`;
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest(".sr, svg"); };

  // 첫 화면. 식판이 아래 탭에 가리면 금요일을 보려고 화면을 내려야 하고, 순서가 다르면 화면을 읽어 주는 기계가 엉뚱한 차례로 읽는다
  const lunch = document.querySelector(".lunch"), tabs = document.querySelector(".tabs");
  if (lunch && tabs && shown(tabs)) {
    const hid = Math.max(0, ...[...lunch.querySelectorAll(".well small")].map((e) => e.getBoundingClientRect().bottom - tabs.getBoundingClientRect().top));
    const tops = [...lunch.children].flatMap((e) => (getComputedStyle(e).display === "contents" ? [...e.children] : e)).filter(shown).map((e) => e.getBoundingClientRect().top);
    if (hid > 0) found.add(`첫 화면에서 식판이 ${Math.ceil(hid)}px 가림`);
    if (tops.some((t, i) => t < tops[i - 1])) found.add("읽는 순서와 보이는 순서가 다름");
  }

  // 칸 밖으로 나간 글. 막대 밑에 적는 눈금은 막대보다 넓어도 된다
  for (const e of document.querySelectorAll("header *, main *, footer *")) {
    if (!shown(e) || e.closest(".stacks") || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    let box = e; while (!box.clientWidth && box.parentElement) box = box.parentElement; // 문장에 섞인 글자는 그 글자를 담은 칸을 잰다
    const { overflowX, position } = getComputedStyle(box), wide = box.scrollWidth - box.clientWidth;
    if (wide > 3 && overflowX === "visible" && position !== "absolute") found.add(`${name(e)} 글이 칸보다 ${wide}px 넓음`);
  }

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
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--hide-scrollbars", "--no-first-run", "--lang=ko-KR", "about:blank"], { stdio: "ignore" });

/** 크롬이 고른 포트. 켜지면 임시 폴더에 적어 둔다 */
async function port() {
  for (let i = 0; i < 100; i++) { try { return readFileSync(join(dir, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { await sleep(100); } }
  throw new Error("크롬이 켜지지 않았습니다.");
}

/** 너비마다 탭을 하나씩 띄워 화면을 차례로 잰다 */
async function check([width, height], port) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), ws = new WebSocket(webSocketDebuggerUrl), waiting = new Map();
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m.result); };
  let id = 0; const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true }))?.result?.value;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 860 });
  let bad = 0;
  for (const path of PAGES) {
    await send("Page.navigate", { url: BASE + path });
    for (let i = 0; i < 100 && (await run("location.href + document.readyState")) !== `${BASE}${path}complete`; i++) await sleep(100);
    await sleep(600);
    for (const line of (await run(`(${measure})()`)) ?? ["화면을 열지 못함"]) { bad++; console.log(`${width}×${height} ${path} ${line}`); }
  }
  console.log(`${width}×${height} 화면 ${PAGES.length}개, 걸린 것 ${bad}개`);
  return bad;
}

let total = 1;
try {
  const on = await port();
  total = (await Promise.all(SIZES.map((s) => check(s, on)))).reduce((a, b) => a + b, 0);
} finally {
  chrome.kill(); await sleep(400);
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* 크롬이 아직 닫는 중이면 임시 폴더를 남긴다 */ }
}
process.exit(total ? 1 : 0);
