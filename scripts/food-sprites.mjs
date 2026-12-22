// 음식 그림에 쓰는 그릇과 재료 조각. 위에서 내려다본 시점, 빛은 왼쪽 위.
export function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    let t = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
}
export const f = (n) => +n.toFixed(1);
const circle = (x, y, r, a = "") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${a}/>`;
const ell = (x, y, a, b, s = "") => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" ${s}/>`;
const rect = (x, y, w, h, r, s = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" ${s}/>`;
const line = (d, c, w, s = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${s}/>`;
const fill = (d, c, s = "") => `<path d="${d}" fill="${c}" ${s}/>`;
const wave = (n, len, gap, amp) => Array.from({ length: n }, (_, i) => {
  const y = (i - (n - 1) / 2) * gap;
  return `M${-len / 2} ${f(y)}q${f(len / 4)} ${amp * (i % 2 ? 1 : -1)} ${f(len / 2)} 0t${f(len / 2)} 0`;
}).join("");

/** 조각 = [그림자용 윤곽, 그림]. 중심은 (0,0). */
const B = {
  eggBlob: "M-52-8C-56-38-24-52 4-46 34-54 58-28 52-2 62 26 34 48 6 44-24 56-54 34-52-8Z",
  soft: "M-34-6C-36-26-12-32 4-28 26-32 40-14 34 4 38 22 14 30-4 26-26 30-36 14-34-6Z",
  meat: "M-40-2C-43-14-31-23-20-17-15-27 0-25 6-18 15-27 32-21 33-9 43-6 43 8 33 11 35 21 18 25 11 17 4 27-12 25-16 16-28 21-43 12-40-2Z",
  leaf: "M0-40C16-36 26-16 22 4 20 24 8 36 0 42-8 36-20 24-22 4-26-16-16-36 0-40Z",
  chunk: "M-20-12C-14-24 8-24 18-14 26-4 24 14 12 20-4 24-20 20-24 6-25-2-24-6-20-12Z",
  frill: "M-46 6C-54-8-42-18-40-26-32-40-20-32-12-42 0-50 10-38 22-42 36-42 34-28 44-22 54-12 46 0 50 10 50 26 36 24 28 34 16 44 4 34-8 40-22 44-28 32-38 28-46 24-42 14-46 6Z",
};
export const S = {
  friedEgg: () => [`<path d="${B.eggBlob}"/>`, fill(B.eggBlob, "#fffdf6", 'stroke="#ecca8c" stroke-width="3"') + fill("M-40 14C-30 40 0 34 10 32 34 38 48 20 46 6 40 24 18 26 4 24-18 34-36 26-40 14Z", "#efe6d2") + circle(2, -4, 23, 'fill="url(#yolk)"') + ell(-6, -13, 7, 4.5, 'fill="#fff" opacity=".75" transform="rotate(-30 -6 -13)"')],
  halfEgg: () => [ell(0, 0, 27, 34), ell(0, 0, 27, 34, 'fill="#fffdf7"') + ell(2, 3, 23, 29, 'fill="#f3ead9"') + ell(0, 0, 23, 29, 'fill="#fffdf7"') + circle(0, 4, 15.5, 'fill="url(#yolk)"') + ell(-5, -2, 4, 2.5, 'fill="#fff" opacity=".6"')],
  jidan: () => [rect(-26, -12, 52, 24, 4), Array.from({ length: 6 }, (_, i) => rect(-28 + (i % 2) * 4, -15 + i * 5, 52, 4.6, 2, `fill="${i % 2 ? "#ffd75a" : "#f6bf2f"}" transform="rotate(${(i * 7) % 9 - 4})"`)).join("")],
  tofu: () => [rect(-23, -21, 48, 46, 6), rect(-23, -19, 48, 45, 6, 'fill="#dfcfae"') + rect(-23, -22, 44, 42, 6, 'fill="#fffaf0"') + rect(-18, -18, 20, 5, 2.5, 'fill="#fff"') + `<g fill="#eadcbf">${circle(-6, 4, 1.6)}${circle(8, -4, 1.6)}${circle(4, 11, 1.4)}</g>`],
  softTofu: () => [`<path d="${B.soft}"/>`, fill(B.soft, "#f0e2c8") + fill(B.soft, "#fffaf0", 'transform="translate(-2 -4) scale(.93)"') + line("M-20-12q10-8 20-6", "#fff", 4)],
  scallion: () => [circle(0, 0, 9), circle(0, 0, 8, 'fill="#e3f2bd" stroke="#6ca636" stroke-width="4.500"') + circle(0, 0, 3, 'fill="none" stroke="#a5cc6b" stroke-width="1.500"')],
  chive: () => [circle(0, 0, 5), circle(0, 0, 4, 'fill="#cfe8a0" stroke="#4d8a2c" stroke-width="3"')],
  scallionLong: () => [rect(-22, -6, 44, 12, 6), rect(-22, -6, 44, 12, 6, 'fill="#5e9a34"') + rect(-22, -6, 18, 12, 6, 'fill="#e8f2cf"') + line("M-16-2H16", "#a9d073", 2)],
  chili: (c = "#d9291c") => [ell(0, 0, 12, 9), ell(0, 0, 11, 8, `fill="#fbe3c0" stroke="${c}" stroke-width="4"`) + `<g fill="#f3c65a">${circle(-4, 0, 1.8)}${circle(3, -2, 1.8)}${circle(3, 3, 1.8)}</g>`],
  greenChili: () => S.chili("#4f8f2c"),
  dryChili: () => [ell(0, 0, 24, 6), fill("M-26 0C-14-10 12-9 26 2 10 10-14 9-26 0Z", "#8f1a12") + line("M-18-1q16-5 32 1", "#c9452f", 2.5) + line("M-26 0l-7-3", "#7a5a2a", 3)],
  clam: () => [`<path d="M-34 8C-34-18-14-28 0-28S34-18 34 8C24 22-24 22-34 8Z"/>`, fill("M-34 8C-34-18-14-28 0-28S34-18 34 8C24 22-24 22-34 8Z", "#b9a78f") + line("M0-26V10M-12-24L-17 10M12-24L17 10M-23-16L-28 6M23-16L28 6", "#8d7a62", 2) + fill("M-28 8C-20-4 20-4 28 8 18 20-18 20-28 8Z", "#f6e7cf") + ell(0, 9, 17, 7, 'fill="#f0a55a"') + ell(-5, 7, 6, 2, 'fill="#ffd3a0"')],
  mussel: () => [`<path d="M-36 0C-30-20 14-26 34-6 38 6 20 20-6 18-24 16-38 10-36 0Z"/>`, fill("M-36 0C-30-20 14-26 34-6 38 6 20 20-6 18-24 16-38 10-36 0Z", "#2c2f3d") + fill("M-28 1C-22-13 12-17 27-4 28 5 14 13-6 12-20 11-29 7-28 1Z", "#b9bccb") + fill("M-20 1C-14-9 10-11 21-2 20 6 8 9-6 8-15 8-20 5-20 1Z", "#ee8d34") + line("M-10-3q12-4 22 1", "#ffc27a", 3)],
  shrimp: () => [`<path d="M-28 10C-34-20-4-34 18-24 32-16 34 4 22 14L12 8C18-2 10-12-2-8-12-4-12 8-8 16-14 26-26 22-28 10Z"/>`, fill("M-28 10C-34-20-4-34 18-24 32-16 34 4 22 14L12 8C18-2 10-12-2-8-12-4-12 8-8 16-14 26-26 22-28 10Z", "#f8a07a") + fill("M20 12l16 6-8 6-14-6z", "#e2502f") + fill("M22 12l12 16-12-4-8-8z", "#ee6a44") + line("M-26-4q8 0 13 4M-18-18q6 4 9 10M-2-26q1 7 0 14M14-24q-3 6-6 11M28-8q-6 1-11 3", "#e2683f", 3.2) + line("M-20-10C-14-22 0-26 12-22", "#ffd6bf", 3.5)],
  beef: () => [`<path d="${B.meat}"/>`, fill(B.meat, "#6f3a20") + fill(B.meat, "#96552f", 'transform="translate(-2 -3) scale(.9)"') + line("M-22-6q10-6 20-2t22-4M-16 6q12-4 24 0", "#c98d5e", 3) + line("M-24-9q8-5 16-4", "#e3b78c", 2)],
  redMeat: () => [`<path d="${B.meat}"/>`, fill(B.meat, "#8f2413") + fill(B.meat, "#c23c1e", 'transform="translate(-2 -3) scale(.9)"') + line("M-22-6q10-6 20-2t22-4", "#e8774a", 3) + line("M-14 7q12-4 22 0", "#7c1c0e", 2.5) + line("M-24-10q8-4 16-3", "#ffb48c", 2.5)],
  bulgogi: () => [`<path d="${B.meat}"/>`, fill(B.meat, "#54290f") + fill(B.meat, "#7c431f", 'transform="translate(-2 -3) scale(.9)"') + line("M-24-4q12-8 24-2t22-6M-14 8q12-4 26-2", "#aa6a36", 3.5) + line("M-22-10q8-4 14-3", "#dba168", 2.5)],
  belly: () => [rect(-38, -18, 76, 38, 9), rect(-38, -18, 76, 38, 9, 'fill="#a8653f"') + rect(-36, -17, 71, 32, 8, 'fill="#e9b79a"') + line("M-34-5q18-5 34 0t34-1M-34 7q18-4 36 0t32-1", "#fff1e2", 6) + line("M-34 1q18-4 34 0t34-1", "#cf8a69", 3) + line("M-32-13H28", "#fbe0cc", 2.5)],
  galbi: () => [rect(-44, -26, 88, 54, 14), rect(-52, -9, 104, 20, 9, 'fill="#f3e6cd" stroke="#d9c49e" stroke-width="2"') + rect(-38, -26, 76, 52, 15, 'fill="#6c3b22"') + rect(-36, -26, 70, 44, 14, 'fill="#93573a"') + line("M-24-12q14-7 26 0t24-2M-22 4q16-5 40 0", "#c18a66", 4)],
  boneMeat: () => [`<path d="M-46-10C-40-34-10-30 6-34 34-38 52-14 46 8 40 32 10 30-10 34-38 36-54 14-46-10Z"/>`, fill("M-46-10C-40-34-10-30 6-34 34-38 52-14 46 8 40 32 10 30-10 34-38 36-54 14-46-10Z", "#7a3c1f") + fill("M-40-10C-34-28-8-26 6-29 30-32 44-12 40 5 34 24 8 24-10 27-34 28-46 10-40-10Z", "#a35a30") + circle(8, -2, 14, 'fill="#efdfc0"') + circle(8, -2, 7, 'fill="#c9a87a"') + line("M-30-8q8-10 18-10M-28 10q8 6 18 5M28-14q8 6 6 16", "#cf8c58", 4)],
  spam: () => [rect(-26, -19, 52, 38, 7), rect(-26, -17, 52, 38, 7, 'fill="#c96a63"') + rect(-26, -20, 50, 36, 7, 'fill="#f3a69c"') + `<g fill="#f9c9c0">${circle(-12, -8, 3)}${circle(4, 2, 2.5)}${circle(12, -10, 2)}${circle(-8, 8, 2)}</g>`],
  sausage: () => [ell(0, 0, 19, 16), ell(0, 1, 19, 16, 'fill="#a83a28"') + ell(-1, -1, 17, 14, 'fill="#ee8a6c"') + line("M-8-4L6 6M6-5L-8 6", "#cf5a40", 3)],
  kimchi: () => [`<path d="${B.meat}"/>`, fill(B.meat, "#a32210") + fill(B.meat, "#d8401f", 'transform="translate(-1 -2) scale(.92)"') + fill("M-37-3C-34-14-20-13-8-9 6-7 14-3 24 1 12 6 0 9-10 9-22 12-38 9-37-3Z", "#f6c489") + fill("M-36-3C-32-10-20-9-9-6 0-4 6-2 12 0 4 4-4 5-12 6-22 8-36 6-36-3Z", "#fff0cd") + line("M-33-2Q-14-2 8 0M-12-7Q4-16 20-13M-8 9Q8 15 22 13M22 1L34-2", "#f08a52", 2.2) + `<g fill="#8f1a0e">${circle(-22, 2, 1.7)}${circle(-6, -2, 1.6)}${circle(18, 8, 1.7)}${circle(14, -10, 1.6)}${circle(-16, 13, 1.5)}</g>`],
  mushroom: () => [`<path d="M-28-4C-28-28 28-28 28-4 26 6 12 2 9 6L10 26C6 32-6 32-10 26L-9 6C-12 2-26 6-28-4Z"/>`, fill("M-28-4C-28-28 28-28 28-4 26 6 12 2 9 6L10 26C6 32-6 32-10 26L-9 6C-12 2-26 6-28-4Z", "#c49a6c") + fill("M-22-5C-20-21 20-21 22-5 18 0 10-2 6 4L7 23C4 27-4 27-7 23L-6 4C-10-2-18 0-22-5Z", "#f7e8cd") + line("M-14-7q14-6 28 0", "#d9bb8f", 2.5)],
  enoki: () => [rect(-22, -28, 44, 58, 10), Array.from({ length: 9 }, (_, i) => line(`M${-3 + i} 28Q${-14 + i * 3.5} 4 ${-20 + i * 5} ${-20 - (i % 3) * 5}`, i % 2 ? "#fff8e6" : "#e9d9b4", 4) + circle(-20 + i * 5, -21 - (i % 3) * 5, 4.4, 'fill="#fffaf0" stroke="#dcc79a" stroke-width="1"')).join("")],
  bokchoy: () => [`<path d="M-8 40C-20 20-34-8-24-30-14-44 14-44 24-30 34-8 20 20 8 40Z"/>`, fill("M-8 4C-34 0-38-24-24-36-12-46 12-46 24-36 38-24 34 0 8 4Z", "#3f8a35") + fill("M-2 0C-24-6-26-22-18-30-8-36 0-32 0-20Z", "#6cb04c") + fill("M-9 40C-16 20-8 2-6-20 0-28 6-20 6-20 8 2 16 20 9 40 4 46-4 46-9 40Z", "#eef6d8") + line("M0 36V-24M-8-10L-18-22M8-10L18-22", "#c9e0a0", 2.5)],
  greens: (c = "#3c7a2e", l = "#6da94a") => [ell(0, 0, 38, 24), line("M-34 4q14-18 30-4t32-6M-30-8q18 16 34 2t24 6M-24 14q20-12 48-2M-10-18q-4 18 6 34M14-16q-10 14-4 32", c, 7) + line("M-32 1q14-16 28-4t32-6M-22 11q20-10 44-2M12-14q-8 14-4 26", l, 2.6)],
  fern: () => S.greens("#5a3d22", "#9a7345"),
  carrot: () => [rect(-30, -16, 60, 34, 8), line("M-30-10L26-14M-28-2L30-5M-30 6L28 4M-26 14L26 12", "#d9691a", 7) + line("M-28-11L24-15M-26-3L28-6M-28 5L26 3M-24 13L24 11", "#ff9b3d", 3.4)],
  cucumberStrips: () => [rect(-30, -14, 60, 30, 8), line("M-30-8L28-12M-28 1L30-2M-28 10L28 8", "#5d9b3a", 7.5) + line("M-28-9L26-13M-26 0L28-3M-26 9L26 7", "#d8efb0", 4)],
  sprouts: (t = "#f6d24e") => [ell(0, 0, 36, 20), Array.from({ length: 7 }, (_, i) => line(`M${-32 + i * 6} ${10 - i * 2}q${16} ${i % 2 ? 14 : -16} ${30} ${i % 2 ? -8 : 4}`, i % 2 ? "#fff6da" : "#efe2bd", 4.6) + ell(-32 + i * 6, 10 - i * 2, 5.5, 4, `fill="${t}"`)).join("")],
  beanSprouts: () => S.sprouts("#d7e8a0"),
  cucumber: () => [circle(0, 0, 22), circle(0, 0, 22, 'fill="#4e8f31"') + circle(0, 0, 18.5, 'fill="#d9f0b2"') + circle(0, 0, 11, 'fill="#ecf8d2"') + Array.from({ length: 6 }, (_, i) => ell(0, -7, 1.6, 3.4, `fill="#b7d688" transform="rotate(${i * 60})"`)).join("")],
  carrotCoin: () => [circle(0, 0, 18), circle(1, 1.5, 18, 'fill="#cf5f14"') + circle(0, 0, 17, 'fill="#ff9436"') + circle(0, 0, 8, 'fill="#ffb566"') + line("M-10-8q5-5 10-5", "#ffd6a6", 3)],
  zucchini: () => [`<path d="M-26 8A26 26 0 0 1 26 8Z"/>`, fill("M-27 10A27 27 0 0 1 27 10Z", "#4f8f33") + fill("M-22 9A22 22 0 0 1 22 9Z", "#eef4c4") + `<g fill="#cfd98c">${ell(-9, 0, 2, 3.5)}${ell(0, -4, 2, 3.5)}${ell(9, 0, 2, 3.5)}</g>`],
  nori: () => [rect(-32, -40, 64, 80, 4), rect(-32, -40, 64, 80, 4, 'fill="#1c2f24"') + line("M-24-30H22M-26-16H24M-22-2H26M-26 12H20M-22 26H24", "#33503e", 3, 'stroke-dasharray="7 6 3 8"')],
  gim: () => [rect(-20, -5, 40, 10, 2), `<g fill="#1f3326">${rect(-22, -7, 38, 6, 1.5, 'transform="rotate(-12)"')}${rect(-16, -1, 40, 6, 1.5, 'transform="rotate(14)"')}${rect(-20, 3, 34, 6, 1.5, 'transform="rotate(-28)"')}</g>`],
  potato: () => [`<path d="${B.chunk}"/>`, fill(B.chunk, "#cf9a3b", 'transform="scale(1.2)"') + fill(B.chunk, "#f8d880", 'transform="translate(-2 -3) scale(1.08)"') + line("M-14-12q8-5 18-3", "#fff0bd", 4)],
  carrotChunk: () => [`<path d="${B.chunk}"/>`, fill(B.chunk, "#c65a12") + fill(B.chunk, "#ff9335", 'transform="translate(-2 -3) scale(.9)"') + line("M-13-11q8-5 15-3", "#ffc88a", 3)],
  radish: () => [rect(-22, -18, 44, 38, 7), rect(-22, -17, 44, 38, 7, 'fill="#d9d2b4"') + rect(-22, -20, 41, 35, 7, 'fill="#fbf8e6"')],
  pickle: () => [rect(-12, -12, 24, 24, 4), rect(-12, -11, 24, 24, 4, 'fill="#dcd8bf"') + rect(-12, -13, 22, 22, 4, 'fill="#fffef4"')],
  onion: () => [ell(0, 0, 28, 14), line("M-26 6C-20-14 20-14 26 6M-18 10C-12-4 14-4 18 10", "#e6d5b6", 7) + line("M-26 5C-20-15 20-15 26 5M-18 9C-12-5 14-5 18 9", "#fffaf0", 4)],
  lemon: (c = "#ffd23c", l = "#fff0a4") => [circle(0, 0, 25), circle(0, 0, 25, `fill="${c}"`) + circle(0, 0, 21, 'fill="#fffbe6"') + Array.from({ length: 8 }, (_, i) => fill("M0-3L6-17Q0-21-6-17Z", l, `transform="rotate(${i * 45})" stroke="${c}" stroke-width="1.200"`)).join("")],
  lime: () => S.lemon("#6fae35", "#cfe88a"),
  basil: () => [ell(0, 0, 26, 18), fill("M-30 2C-20-18-4-14 2 0-6 14-22 14-30 2Z", "#2f7d32") + fill("M30-6C20-22 4-14 0 0 10 12 26 8 30-6Z", "#43983f") + line("M-26 2H0L26-5", "#9ccc7a", 2)],
  cilantro: () => [ell(0, -4, 20, 22), line("M0 26L0-6M0 8L-14-6M0 4L14-10", "#4e8f36", 3) + [[0, -16], [-16, -10], [16, -14], [-8, -22], [9, -25]].map(([x, y]) => circle(x, y, 7.5, 'fill="#58a13c"') + circle(x - 2, y - 2, 3.5, 'fill="#86c45e"')).join("")],
  tomato: () => [circle(0, 0, 30), circle(0, 0, 30, 'fill="#c92a1a"') + circle(-1, -1, 27, 'fill="#ee4b34"') + Array.from({ length: 5 }, (_, i) => fill("M0-6C-9-9-9-21 0-23S9-9 0-6Z", "#ffb27a", `transform="rotate(${i * 72})"`) + circle(0, 0, 0)).join("") + circle(0, 0, 5, 'fill="#ffd0a8"')],
  cherry: () => [circle(0, 0, 17), circle(0, 0, 17, 'fill="#c9261a"') + circle(-1, -2, 14.5, 'fill="#f0452f"') + ell(-6, -8, 5, 3, 'fill="#fff" opacity=".7" transform="rotate(-35 -6 -8)"') + fill("M4 2l3-6 2 6 6 1-5 4 1 6-6-4-5 3 2-6-5-3z", "#4d8f34", 'transform="translate(0 -4) scale(.6)"')],
  avocado: () => [`<path d="M-40-20C-20-34 30-30 42-6 46 18 10 34-16 30-40 24-54-6-40-20Z"/>`, Array.from({ length: 6 }, (_, i) => fill("M-34 0C-26-15 24-17 36 0 24 7-24 7-34 0Z", "#3f7a2c", `transform="translate(0 ${-20 + i * 8.5}) rotate(-6)"`) + fill("M-31 0C-24-11 22-13 33 0 22 4-22 4-31 0Z", i % 2 ? "#dcec8e" : "#e9f3ab", `transform="translate(0 ${-19 + i * 8.5}) rotate(-6)"`)).join("")],
  salmon: () => [`<path d="M-42-16C-20-28 24-24 42-12 44 4 40 16 24 20-4 24-34 20-42 10Z"/>`, fill("M-42-16C-20-28 24-24 42-12 44 4 40 16 24 20-4 24-34 20-42 10Z", "#e2602f") + fill("M-40-16C-18-27 24-23 40-12 41 2 36 11 22 15-6 18-32 14-40 6Z", "#ff8b57") + line("M-28-20C-34-8-30 4-24 14M-10-23C-16-8-12 6-6 16M10-22C4-8 8 6 13 16M28-17C22-6 25 4 29 11", "#ffd9c2", 3.6)],
  salmonCube: (c = "#ff8b57", d = "#d95b2c", l = "#ffd0b5") => [rect(-15, -14, 31, 30, 6), rect(-15, -13, 31, 30, 6, `fill="${d}"`) + rect(-15, -16, 29, 28, 6, `fill="${c}"`) + line("M-10-6L4-14M-10 4L10-9", l, 3)],
  tunaCube: () => S.salmonCube("#d9364a", "#9c1c30", "#f28a96"),
  cutlet: () => [rect(-92, -52, 184, 106, 44), Array.from({ length: 6 }, (_, i) => `<g transform="translate(${-76 + i * 30.5} 0)">${rect(-14, -48 + Math.abs(i - 2.5) * 6, 28.5, 98 - Math.abs(i - 2.5) * 12, 9, 'fill="#8e4a14"')}${rect(-14, -50 + Math.abs(i - 2.5) * 6, 26, 94 - Math.abs(i - 2.5) * 12, 9, 'fill="#d98a30"')}<g fill="#f2b75c">${Array.from({ length: 9 }, (_, k) => circle(-8 + (k * 11) % 18, -34 + k * 8.4, 2 + (k % 3))).join("")}</g><g fill="#a95d18">${Array.from({ length: 6 }, (_, k) => circle(-9 + (k * 7) % 17, -29 + k * 11, 1.8)).join("")}</g></g>`).join("")],
  breast: () => [rect(-74, -36, 148, 74, 30), Array.from({ length: 6 }, (_, i) => `<g transform="translate(${-60 + i * 24} ${Math.abs(i - 2.5) * 2}) rotate(8)">${ell(2, 2, 15, 34 - Math.abs(i - 2.5) * 3, 'fill="#b36f30"')}${ell(0, 0, 14, 32 - Math.abs(i - 2.5) * 3, 'fill="#f3cd97"')}${ell(-3, 0, 8, 25 - Math.abs(i - 2.5) * 3, 'fill="#fff0d6"')}${line(`M10-${18 - i}q5 ${18} 0 ${34}`, "#9a5520", 3.4)}</g>`).join("")],
  broccoli: () => [circle(0, -4, 25), rect(-7, 4, 14, 24, 6, 'fill="#a9cf74"') + [[-14, -4, 13], [14, -4, 13], [0, -14, 15], [-7, 6, 11], [9, 6, 11]].map(([x, y, r]) => circle(x, y, r, 'fill="#357a2c"') + circle(x - 3, y - 3, r * .6, 'fill="#5ba545"')).join("") + `<g fill="#8fce6b">${circle(-15, -9, 2)}${circle(-2, -21, 2)}${circle(10, -9, 2)}${circle(-6, 1, 2)}</g>`],
  corn: () => [ell(0, 0, 24, 18), [[-14, -6], [-3, -11], [9, -8], [-18, 5], [-6, 1], [6, 3], [17, 1], [-10, 12], [3, 13], [13, 11]].map(([x, y], i) => rect(x - 5.5, y - 5, 11, 10, 4, `fill="${i % 3 ? "#ffcb2e" : "#f2ae12"}"`) + circle(x - 1.5, y - 2, 1.8, 'fill="#fff3b8"')).join("")],
  peas: (c = "#6fb33a", l = "#b6e07a") => [ell(0, 0, 24, 18), [[-14, -5], [0, -10], [13, -5], [-7, 5], [7, 6], [19, 7], [-18, 9]].map(([x, y]) => circle(x, y, 7.4, `fill="${c}"`) + circle(x - 2, y - 2.5, 2.6, `fill="${l}"`)).join("")],
  beans: () => S.peas("#2f2027", "#7c6470"),
  shred: (c = "#8a3a86", l = "#c78bc4") => [ell(0, 0, 38, 24), line("M-34 6q16-22 34-8t32-4M-30-8q20 20 38 4t20 4M-24 16q22-14 46-2M-12-20q6 18 24 30", c, 6) + line("M-32 4q16-20 32-8t30-4M-22 14q22-12 42-2", l, 2.6)],
  cabbage: () => S.shred("#cfdc9a", "#f7fbe2"),
  pepperoni: () => [circle(0, 0, 21), circle(0, 0, 21, 'fill="#9c2314"') + circle(-1, -1, 18.5, 'fill="#d2432b"') + `<g fill="#f08a62">${circle(-7, -6, 3)}${circle(6, -3, 2.4)}${circle(-2, 7, 2.6)}${circle(9, 8, 2)}</g>`],
  olive: () => [circle(0, 0, 9), circle(0, 0, 7, 'fill="#f1dfa8" stroke="#332c2a" stroke-width="5.500"')],
  tteokOval: () => [ell(0, 0, 25, 16), ell(1, 2.5, 25, 16, 'fill="#dcd2bd"') + ell(0, 0, 24, 15, 'fill="#fffdf7"') + ell(-6, -5, 9, 3, 'fill="#fff"')],
  tteok: () => [rect(-36, -12, 72, 25, 12), rect(-36, -11, 72, 25, 12, 'fill="#a51f0c"') + rect(-36, -13, 70, 23, 11.5, 'fill="#e2492a"') + line("M-26-6H18", "#ffa98a", 4.5) + ell(-33, -1, 5, 9, 'fill="#ffe7d2"')],
  fishcake: () => [`<path d="M-32 20L0-30 32 20Z"/>`, `<path d="M-32 20L0-30 32 20Z" fill="#b9702a" stroke="#b9702a" stroke-width="9" stroke-linejoin="round"/><path d="M-28 16L0-27 28 16Z" fill="#e6a552" stroke="#e6a552" stroke-width="5" stroke-linejoin="round"/>` + line("M-12 6L2-12M2 10L10-2", "#f6cd8c", 3.5)],
  dumpling: () => [`<path d="M-42 14C-44-16-18-32 0-32S44-16 42 14C24 26-24 26-42 14Z"/>`, fill("M-42 14C-44-16-18-32 0-32S44-16 42 14C24 26-24 26-42 14Z", "#d9bd8a") + fill("M-39 10C-40-16-17-29 0-29S40-16 39 10C22 20-22 20-39 10Z", "#fff3d9") + line("M-30-8Q-24-2-26 8M-18-19Q-12-8-14 4M-4-25Q0-12-1 0M12-24Q14-12 11 2M26-15Q26-4 22 8", "#dcc193", 3.4) + line("M-26-14Q-14-24 0-25", "#fff", 4)],
  gimbap: () => [circle(0, 0, 38), circle(1, 2, 38, 'fill="#12201a"') + circle(0, 0, 37, 'fill="#21362b"') + circle(0, 0, 32, 'fill="#fffdf6"') + `<g fill="#ece2cd">${[[-22, -12], [20, -16], [-24, 8], [24, 8], [-10, -25], [8, 26], [-14, 23]].map(([x, y]) => circle(x, y, 2.6)).join("")}</g>` + rect(-14, -14, 14, 14, 3, 'fill="#ffc62f"') + rect(2, -16, 14, 13, 3, 'fill="#f08a75"') + rect(-15, 2, 13, 13, 3, 'fill="#ffe14d"') + circle(8, 9, 8, 'fill="#3f8130"') + rect(0, 0, 9, 9, 3, 'fill="#ff8c2e"')],
  nigiri: (c = "#ff8b57", d = "#d95b2c", l = "#ffd9c2") => [rect(-22, -44, 44, 90, 18), rect(-20, -40, 41, 84, 17, 'fill="#eee3cc"') + rect(-20, -42, 39, 82, 17, 'fill="#fffdf6"') + rect(-23, -36, 47, 74, 15, `fill="${d}"`) + rect(-23, -38, 45, 71, 15, `fill="${c}"`) + line("M-19-20L18-30M-20-4L19-14M-20 12L19 2M-16 26L18 18", l, 4)],
  nigiriTuna: () => S.nigiri("#d9364a", "#9c1c30", "#f28a96"),
  nigiriEgg: () => [rect(-22, -44, 44, 90, 14), rect(-20, -42, 40, 84, 15, 'fill="#fffdf6"') + rect(-23, -36, 47, 74, 9, 'fill="#e09b1c"') + rect(-23, -38, 45, 71, 9, 'fill="#ffd042"') + rect(-24, -8, 48, 13, 2, 'fill="#1f3326"') + line("M-16-30H12", "#fff0a8", 4)],
  nigiriWhite: () => S.nigiri("#fff1e8", "#e3c3b4", "#f7b9a8"),
  nigiriShrimp: () => S.nigiri("#ffb08e", "#e06a40", "#fff0e4"),
  naruto: () => [circle(0, 0, 21), circle(0, 0, 21, 'fill="#fffdf8" stroke="#e8dcc6" stroke-width="2"') + line("M-10 2C-10-12 10-12 10 1 10 11-3 11-3 3-3-2 4-3 4 1", "#f0708a", 4.5)],
  chashu: () => [circle(0, 0, 40), circle(1, 2, 40, 'fill="#6b3416"') + circle(0, 0, 38, 'fill="#c07a4c"') + circle(0, 0, 33, 'fill="#e6ab84"') + line("M-24 6C-26-22 22-28 25 0 24 22-10 24-12 4-12-8 8-10 9 1", "#fff0de", 7) + line("M-18-18q10-9 22-8", "#fbe0c8", 3)],
  perilla: () => [`<path d="${B.leaf}"/>`, fill(B.leaf, "#2f6b2c", 'transform="scale(1.25)"') + fill(B.leaf, "#4c9240", 'transform="translate(-1 -2) scale(1.12)"') + line("M0 44V-38M0-18L-15-28M0-18L15-28M0 2L-20-8M0 2L20-8M0 20L-16 12M0 20L16 12", "#a5cf80", 2.4)],
  lettuce: () => [`<path d="${B.frill}"/>`, fill(B.frill, "#5d9f35") + fill(B.frill, "#9bcf56", 'transform="translate(-1 -2) scale(.86)"') + line("M-2 30C-4 8 0-10 4-30M-2 10L-22-6M0 0L22-14M-2 20L20 10", "#e1f2b2", 3.4)],
  abalone: () => [ell(0, 0, 25, 16), ell(1, 2, 25, 16, 'fill="#59503f"') + ell(0, 0, 23, 13.5, 'fill="#f2dcae"') + line("M-14-3q14-7 28 0M-12 4q12-4 24 0", "#d3b273", 2.4)],
  squid: () => [`<path d="${B.chunk}"/>`, circle(0, 0, 18, 'fill="none" stroke="#a8240f" stroke-width="13"') + circle(0, -1, 18, 'fill="none" stroke="#f0805c" stroke-width="9"') + `<path d="M-14-13A19 19 0 0 1 8-17" fill="none" stroke="#ffd3bd" stroke-width="3.500" stroke-linecap="round"/>`],
  squidWhite: () => [`<path d="${B.chunk}"/>`, circle(0, 0, 18, 'fill="none" stroke="#dcb9a4" stroke-width="13"') + circle(0, -1, 18, 'fill="none" stroke="#fff4ec" stroke-width="9"')],
  jujube: () => [ell(0, 0, 14, 11), ell(1, 1.5, 14, 11, 'fill="#5e150c"') + ell(0, 0, 13, 10, 'fill="#a62d1c"') + line("M-7-3q6-4 12-1M-5 4q5 2 10 0", "#d8674a", 2.2)],
  ginseng: () => [rect(-6, -34, 14, 66, 7), line("M0-32C-4-12 4 6-2 30M2 4L18 26M-1 10L-14 28", "#c9a468", 10) + line("M0-32C-4-12 4 6-2 30M2 4L18 26M-1 10L-14 28", "#f3deb0", 6)],
  friedChicken: () => [`<path d="M-42-8C-46-34-14-42 4-38 32-42 50-22 44 0 50 24 24 38 2 34-26 42-46 20-42-8Z"/>`, fill("M-42-8C-46-34-14-42 4-38 32-42 50-22 44 0 50 24 24 38 2 34-26 42-46 20-42-8Z", "#8f4a10") + fill("M-38-10C-40-31-12-37 4-34 28-37 44-20 39-1 44 18 20 30 1 27-24 34-42 15-38-10Z", "#d98628") + [[-24, -14, 10], [-4, -24, 9], [18, -18, 11], [28, 2, 9], [8, 0, 11], [-14, 6, 11], [2, 18, 8], [-28, 6, 6], [20, 16, 7]].map(([x, y, r]) => circle(x, y, r, 'fill="#efa945"') + circle(x - 2, y - 3, r * .45, 'fill="#ffd488"')).join("") + `<g fill="#a85c14">${circle(-10, -8, 2.5)}${circle(12, -10, 2)}${circle(18, 6, 2.5)}${circle(-6, 14, 2)}</g>`],
  drumstick: () => [`<path d="M-30-26C-6-46 30-30 32-4 34 14 22 22 26 34L52 52 40 62 16 42C0 44-30 40-38 14-42 0-40-16-30-26Z"/>`, line("M18 30L46 56", "#efe0c2", 14) + circle(52, 54, 9, 'fill="#fbf1da"') + circle(44, 62, 9, 'fill="#fbf1da"') + fill("M-30-26C-6-46 30-30 32-4 34 14 28 28 18 36 2 44-30 38-38 14-42 0-40-16-30-26Z", "#8f4a10") + fill("M-27-23C-6-40 25-27 27-5 28 10 22 22 14 29 0 35-26 30-33 11-36-1-35-15-27-23Z", "#d98628") + [[-16, -14, 10], [4, -20, 9], [14, -4, 10], [-4, 2, 11], [-20, 8, 8], [6, 18, 8]].map(([x, y, r]) => circle(x, y, r, 'fill="#efa945"') + circle(x - 2, y - 3, r * .45, 'fill="#ffd488"')).join("")],
  sweetPork: () => [`<path d="M-34-4C-36-22-12-26 2-24 24-28 38-14 34 2 38 18 18 24 2 21-20 28-36 14-34-4Z"/>`, fill("M-34-4C-36-22-12-26 2-24 24-28 38-14 34 2 38 18 18 24 2 21-20 28-36 14-34-4Z", "#a65a14") + fill("M-31-6C-32-20-11-23 2-21 21-24 33-13 30 0 33 13 16 18 2 16-18 22-33 11-31-6Z", "#eda942") + line("M-22-10q10-8 22-7M8-12q10 0 14 8", "#ffe09a", 4.5) + `<g fill="#c97a1f">${circle(-8, 4, 3)}${circle(10, 6, 3)}${circle(-18, 2, 2)}</g>`],
  tempuraShrimp: () => [rect(-66, -17, 116, 36, 17), fill("M44-6L68-20 64-2 70 14 44 6Z", "#e2502f") + rect(-66, -16, 116, 36, 17, 'fill="#b5711c"') + rect(-66, -18, 113, 33, 16, 'fill="#f0b448"') + Array.from({ length: 13 }, (_, i) => circle(-56 + i * 8, -8 + (i * 13) % 19, 5.5, 'fill="#ffd67c"') + circle(-54 + i * 8, -6 + (i * 13) % 19, 2, 'fill="#d28d2a"')).join("")],
  mackerel: () => [`<path d="M-128 6C-96-44 40-56 104-10L142-34 134 4 144 40 104 14C40 54-92 50-128 6Z"/>`, fill("M98-8L142-34 134 4 144 40 98 12Z", "#3d5563") + fill("M-128 6C-96-44 40-56 108-2 40 54-92 50-128 6Z", "#c9a25c") + fill("M-128 4C-96-46 40-58 108-4 60-8-50-6-128 4Z", "#35505f") + fill("M-116 14C-60 2 40 2 100 4 40 46-84 44-116 14Z", "#f0d08c") + line("M-84-24q10 8 6 18M-60-32q10 10 5 24M-36-36q10 12 5 28M-12-38q10 12 5 30M12-37q10 12 5 29M36-32q9 11 5 24M60-24q7 8 4 17", "#1e323d", 5) + line("M-70 26L-52 8M-36 34L-18 8M0 36L18 8M34 30L50 8", "#a9641f", 5) + circle(-108, 0, 5, 'fill="#fff"') + circle(-108, 0, 2.6, 'fill="#1a1a1a"') + line("M-92-14q-6 14 0 32", "#24404e", 3)],
  steak: () => [`<path d="M-92-6C-92-56-30-70 24-60 82-52 104-14 84 26 66 62 10 60-28 54-70 50-92 32-92-6Z"/>`, fill("M-92-6C-92-56-30-70 24-60 82-52 104-14 84 26 66 62 10 60-28 54-70 50-92 32-92-6Z", "#3d1c0f") + fill("M-88-9C-87-53-30-66 23-56 76-49 97-15 78 20 62 52 10 50-28 45-66 41-88 27-88-9Z", "#7b3a1e") + line("M-62-40L-20 40M-30-56L16 46M4-58L50 44M40-52L76 20", "#4a2010", 9) + line("M-78-14C-74-42-34-54 0-52", "#b8703f", 5) + line("M-88 2C-84 34-40 44-10 47", "#e8c491", 6)],
  sweetPotatoNoodle: () => [ell(0, 0, 40, 24), line(wave(6, 76, 7, 12), "#8f7a55", 6) + line(wave(6, 76, 7, 12), "#d9c9a3", 3)],
  roll: () => [rect(-58, -22, 116, 46, 21), rect(-58, -21, 116, 46, 21, 'fill="#d8d3c0"') + rect(-58, -23, 114, 44, 21, 'fill="#f6f4ea"') + rect(-46, -14, 92, 10, 5, 'fill="#ff9d4a" opacity=".85"') + rect(-46, -3, 92, 9, 4, 'fill="#7fbf4e" opacity=".85"') + rect(-46, 7, 92, 8, 4, 'fill="#a04c9b" opacity=".75"') + [-28, 2, 32].map((x) => `<path d="M${x - 12}-6a13 13 0 0 1 24 0" fill="none" stroke="#ff8662" stroke-width="7" stroke-linecap="round"/>`).join("") + rect(-48, -19, 80, 6, 3, 'fill="#fff" opacity=".7"')],
  pineapple: () => [`<path d="M-18 14L-10-18H12L20 14Z"/>`, `<path d="M-18 14L-10-18H12L20 14Z" fill="#e0a010" stroke="#e0a010" stroke-width="6" stroke-linejoin="round"/><path d="M-16 11L-9-17H10L16 11Z" fill="#ffdc4a" stroke="#ffdc4a" stroke-width="3" stroke-linejoin="round"/>` + line("M-6-10L-10 6M4-10V6M10-8L14 6", "#f2b81f", 2.5)],
  paprika: (c = "#ffc02e") => [rect(-30, -12, 60, 26, 8), line("M-28-6Q0-16 28-6M-28 4Q0-6 28 4M-26 13Q0 4 26 13", c, 7) + line("M-24-9Q0-17 22-9M-24 1Q0-8 22 1", "#fff", 1.8, 'opacity=".6"')],
  redPaprika: () => S.paprika("#e8392a"),
  bacon: () => [rect(-34, -12, 68, 26, 7), fill("M-34-8q17-8 34 0t34 0V9q-17 8-34 0t-34 0Z", "#a93622") + line("M-32-2q16-7 32 0t32 0", "#ffd2b4", 6) + line("M-32 7q16-6 32 0t32 0", "#d9654a", 3)],
  wasabi: () => [circle(0, 0, 13), fill("M-14 6C-16-8-4-16 4-13 16-12 16 6 8 11-2 15-12 13-14 6Z", "#7da63f") + fill("M-10 2C-10-8-2-12 4-9 11-7 9 3 4 6-3 9-10 7-10 2Z", "#b7d66c")],
  eel: () => [rect(-74, -25, 150, 52, 20), rect(-74, -23, 150, 52, 19, 'fill="#3f1c0b"') + rect(-74, -26, 148, 49, 19, 'fill="#8a4318"') + rect(-68, -21, 136, 17, 8, 'fill="#b8662a"') + line("M-56-24L-62 21M-34-25L-39 22M-11-25L-16 22M12-25L8 22M35-25L31 22M57-24L53 20", "#5d2a0e", 4) + line("M-60-14H58", "#e9a65c", 4, 'opacity=".8"') + line("M-50 6H44", "#d98f45", 3, 'opacity=".55"')],
  seaweed: () => [ell(0, 0, 40, 26), fill("M-40 4C-34-18-16-8-8-20 4-32 14-10 26-16 42-20 42 0 32 8 22 16 24 26 8 22-6 18-10 30-24 22-36 18-44 14-40 4Z", "#1c3a26") + fill("M-34 2C-28-12-14-4-6-14 4-24 12-6 24-11 36-13 34 0 26 5 16 11 18 20 6 16-6 12-12 23-22 16-32 12-37 9-34 2Z", "#2f5e3c") + line("M-26 2q12-10 24-6t22-6M-18 12q12-6 26-2", "#5f8f63", 3)],
  sundae: () => [ell(0, 0, 27, 25), ell(1, 2, 27, 25, 'fill="#1f1210"') + ell(0, 0, 26, 24, 'fill="#4a2a26"') + ell(0, 0, 21, 19, 'fill="#5c3833"') + `<g fill="#e9dfd0">${[[-9, -7], [4, -11], [11, 1], [-3, 2], [-12, 5], [5, 10], [-2, -3]].map(([x, y], i) => rect(x - 4, y - 1.6, 8, 3.2, 1.6, `transform="rotate(${i * 50} ${x} ${y})"`)).join("")}</g>` + line("M-14-15q12-6 24-1", "#8d625a", 2.5)],
  porkSlice: () => [ell(0, 0, 34, 24), ell(1, 2, 34, 24, 'fill="#c7a48e"') + ell(0, 0, 33, 23, 'fill="#fbeee2"') + fill("M-27 1C-26-14-6-18 8-15 22-14 28-5 25 4 20 15 2 17-10 15-22 13-28 9-27 1Z", "#d9a78d") + line("M-18-4q14-7 30-1M-14 6q14-5 28 1", "#f7e2d3", 4)],
  garlicChive: () => [ell(0, 0, 34, 16), line("M-34 6Q-8-12 32-8M-30-6Q0 8 34 4M-26 12Q4-4 28-14M-32 0Q0-4 30 12", "#2f6b2a", 5) + line("M-32 5Q-8-12 30-8M-28-6Q0 7 32 3", "#78b04c", 2)],
  crab: () => {
    const leg = (x, y, a, l) => `<g transform="translate(${x} ${y}) rotate(${a})">${line(`M0 0Q${l * .5}-12 ${l} 4`, "#8f2f10", 13)}${line(`M0-1Q${l * .5}-13 ${l} 2`, "#dd6428", 8)}</g>`;
    const claw = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${fill("M-10 12C-22-10-14-44 8-52 4-38 12-32 20-46 34-28 26 6 10 18 2 22-6 20-10 12Z", "#8f2f10")}${fill("M-7 9C-17-10-11-38 6-46 3-34 12-27 20-38 28-24 21 3 8 13 2 17-4 15-7 9Z", "#e87632")}${line("M-4-22q3-10 7-13", "#ffc79a", 4)}</g>`;
    const legs = [[52, -16, -22, 62], [58, 6, 2, 66], [54, 28, 26, 60], [42, 44, 52, 48]];
    const side = legs.map((l) => leg(...l)).join("");
    return [ell(0, 6, 104, 60), side + `<g transform="scale(-1 1)">${side}</g>` + claw(-66, -42, -34) + `<g transform="scale(-1 1)">${claw(-66, -42, -34)}</g>` + fill("M-72 0C-70-40-34-56 0-56S70-40 72 0C68 40 34 56 0 56S-68 40-72 0Z", "#8f2f10") + fill("M-68-2C-66-38-32-52 0-52S66-38 68-2C64 34 32 48 0 48S-64 34-68-2Z", "#d9612a") + fill("M-52-14C-44-38-20-44 0-44S44-38 52-14C34-24 18-26 0-26S-34-24-52-14Z", "#f09a5c") + line("M-24 4q24 14 48 0M-34 22q34 18 68 0", "#a83f14", 5) + circle(-16, -50, 6, 'fill="#231a12"') + circle(16, -50, 6, 'fill="#231a12"')];
  },
  hairtail: () => [rect(-46, -28, 92, 58, 14), rect(-46, -26, 92, 58, 13, 'fill="#7d8a94"') + rect(-46, -29, 91, 54, 13, 'fill="#dfe6ea"') + rect(-41, -25, 81, 16, 8, 'fill="#fff" opacity=".85"') + line("M-34-2H34M-34 8H34", "#b9c5cc", 3) + line("M-18-28L-24 24M10-28L4 24", "#a3b1ba", 3) + fill("M-46 10H45V14Q45 25 32 25H-33Q-46 25-46 14Z", "#b3260f", 'opacity=".45"')],
  patty: (c = "#5a2c14", l = "#8d4a24") => [ell(0, 0, 84, 62), ell(0, 5, 84, 62, 'fill="#2f1509"') + ell(0, 0, 82, 59, `fill="${c}"`) + ell(-8, -8, 64, 42, `fill="${l}"`) + line("M-54-16q26-20 60-18M-60 6q36-20 84-18M-44 28q34-12 76-12", "#6b3518", 6) + ell(-26, -28, 20, 7, 'fill="#fff" opacity=".28" transform="rotate(-18 -26 -28)"')],
  ribs: () => [rect(-60, -30, 120, 62, 16), rect(-74, -8, 148, 18, 8, 'fill="#efe2c8" stroke="#cbb48a" stroke-width="2"') + rect(-54, -30, 108, 62, 16, 'fill="#5a2410"') + rect(-54, -33, 106, 57, 16, 'fill="#9c4a20"') + line("M-38-32L-46 22M-16-33L-22 23M8-33L2 23M32-32L27 22", "#5a2410", 5) + line("M-42-22H34", "#e59a52", 5, 'opacity=".85"') + line("M-34-4H28", "#c97336", 4, 'opacity=".7"')],
  toast: () => [rect(-50, -48, 100, 98, 20), fill("M-50-22C-62-52-34-58 0-56S62-52 50-22V38Q50 50 38 50H-38Q-50 50-50 38Z", "#a9661f") + fill("M-44-22C-54-46-30-52 0-50S54-46 44-22V34Q44 44 34 44H-34Q-44 44-44 34Z", "#f3cd86") + fill("M-32-24C-36-38-20-40 0-39S36-38 32-24V24Q32 32 24 32H-24Q-32 32-32 24Z", "#e3a950") + `<g fill="#fbe3ac">${[[-16, -18], [10, -22], [20, 2], [-10, 6], [4, 22], [-22, 20]].map(([x, y]) => circle(x, y, 3)).join("")}</g>`],
  butter: () => [rect(-16, -13, 33, 28, 5), rect(-16, -11, 32, 26, 5, 'fill="#e0b02c"') + rect(-16, -14, 30, 24, 5, 'fill="#ffe680"')],
  slab: () => [rect(-84, -66, 170, 136, 14), rect(-84, -62, 170, 136, 14, 'fill="#8f2410"') + rect(-84, -70, 168, 134, 14, 'fill="#ffd36b"') + fill("M-84-20C-60-34-44-6-20-14S24-34 48-20 74-6 84-16V50Q84 64 70 64H-70Q-84 64-84 50Z", "#f3a62e", 'opacity=".55"') + [[-46, -34, 24], [22, -40, 18], [52, 6, 24], [-22, 14, 26], [22, 38, 18], [-58, 36, 16]].map(([x, y, r]) => ell(x, y, r, r * .7, 'fill="#c9632a" opacity=".55"')).join("") + line("M-70-56H56", "#fff3c4", 6, 'opacity=".7"')],
  harGow: () => [`<path d="M-40 16C-44-14-20-30 0-30S44-14 40 16C24 28-24 28-40 16Z"/>`, fill("M-40 16C-44-14-20-30 0-30S44-14 40 16C24 28-24 28-40 16Z", "#dfc7ae") + fill("M-37 12C-39-14-18-27 0-27S39-14 37 12C22 22-22 22-37 12Z", "#fff6ec") + ell(0, 4, 22, 12, 'fill="#ffb596" opacity=".75"') + line("M-27-10Q-20-2-22 10M-12-20Q-8-8-10 2M4-24Q4-10 4 0M18-18Q14-8 16 4M29-8Q22 0 24 10", "#e0c4a8", 3)],
  siuMai: () => [circle(0, 0, 30), circle(1, 2, 30, 'fill="#b98a2a"') + circle(0, 0, 29, 'fill="#ffd976"') + `<g stroke="#d9a93a" stroke-width="3" fill="none">${Array.from({ length: 10 }, (_, i) => `<path d="M0-28V-19" transform="rotate(${i * 36})"/>`).join("")}</g>` + circle(0, 0, 19, 'fill="#e9a68c"') + ell(-6, 4, 6, 4, 'fill="#f7cdb9"') + ell(6, -6, 5, 3, 'fill="#f7cdb9"') + circle(2, 1, 6.5, 'fill="#ff8a2e"') + circle(0, -1, 2.5, 'fill="#ffc08a"')],
  whiteFish: () => { const c = "#fff4ee", d = "#e7c7bb", l = "#f7b9a8"; return [`<path d="M-42-16C-20-28 24-24 42-12 44 4 40 16 24 20-4 24-34 20-42 10Z"/>`, fill("M-42-16C-20-28 24-24 42-12 44 4 40 16 24 20-4 24-34 20-42 10Z", d) + fill("M-40-17C-18-28 24-24 40-13 41 1 36 10 22 14-6 17-32 13-40 5Z", c) + line("M-26-16q8 14 0 26M-6-20q8 16 0 30M14-19q8 14 0 28", l, 3.5)]; },
  redFish: () => { const c = "#dc3a4c", d = "#9c1c30", l = "#f4919b"; return [`<path d="M-42-16C-20-28 24-24 42-12 44 4 40 16 24 20-4 24-34 20-42 10Z"/>`, fill("M-42-16C-20-28 24-24 42-12 44 4 40 16 24 20-4 24-34 20-42 10Z", d) + fill("M-40-17C-18-28 24-24 40-13 41 1 36 10 22 14-6 17-32 13-40 5Z", c) + line("M-26-16q8 14 0 26M-6-20q8 16 0 30M14-19q8 14 0 28", l, 3)]; },
  roe: () => [ell(0, 0, 22, 16), [[-12, -5], [-2, -9], [8, -6], [-15, 3], [-5, 0], [5, 1], [14, 1], [-9, 8], [1, 9], [10, 8]].map(([x, y]) => circle(x, y, 5.6, 'fill="#ee5a1c"') + circle(x - 1.6, y - 1.8, 2, 'fill="#ffc48a"')).join("")],
  pear: () => [rect(-30, -13, 60, 28, 8), line("M-28-8L26-13M-30 0L28-4M-28 8L28 5M-24 14L24 13", "#e0d6ae", 7) + line("M-27-9L25-14M-29-1L27-5M-27 7L27 4", "#fffdf0", 4)],
  rareBeef: () => [rect(-20, -44, 42, 90, 12), rect(-20, -42, 42, 90, 12, 'fill="#a9661f"') + rect(-20, -45, 40, 88, 12, 'fill="#dc9a45"') + rect(-13, -38, 27, 74, 9, 'fill="#8f3a2c"') + rect(-9, -33, 19, 64, 8, 'fill="#d9535a"') + line("M-4-24L2 24M5-26L8 14", "#f0969a", 2.5)],
  garlic: () => [ell(0, 0, 12, 9), ell(0, 1, 12, 9, 'fill="#c98f3a"') + ell(-1, 0, 10.5, 7.5, 'fill="#fbe3a4"') + line("M-6-2q6-3 11 0", "#fff7dc", 2)],
  mozz: () => [`<path d="${B.soft}"/>`, fill(B.soft, "#ffe9ad") + fill(B.soft, "#fff8e2", 'transform="translate(-1 -2) scale(.82)"') + `<g fill="#e5a84a">${circle(12, 8, 4)}${circle(-14, 10, 3)}</g>`],
};

/** 여러 메뉴가 함께 쓰는 색 정의 */
export const DEFS = `<radialGradient id="yolk" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffd04a"/><stop offset=".7" stop-color="#fba51c"/><stop offset="1" stop-color="#e88407"/></radialGradient><radialGradient id="sh"><stop offset=".62" stop-color="#3a2200" stop-opacity=".34"/><stop offset="1" stop-color="#3a2200" stop-opacity="0"/></radialGradient><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient><linearGradient id="in" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient><radialGradient id="so" cx=".45" cy=".42" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></radialGradient>`;

const shadow = (r = 190) => ell(205, 212, r - 3, r - 3, 'fill="url(#sh)"');
/** 그릇. { out: 밑그림, r: 음식이 담기는 반지름 } */
export const V = {
  bowl: (c = "#fffaf0", ring) => ({ r: 140, out: shadow() + circle(200, 200, 176, `fill="${c}"`) + circle(200, 200, 176, 'fill="url(#gl)"') + (ring ? circle(200, 200, 168, `fill="none" stroke="${ring}" stroke-width="6"`) : "") + circle(200, 200, 157, `fill="${c}"`) + circle(200, 200, 157, 'fill="url(#in)"') }),
  stone: () => ({ r: 142, out: shadow() + ell(200, 200, 194, 40, 'fill="#241b17"') + ell(196, 196, 186, 30, 'fill="#54443b"') + circle(200, 200, 176, 'fill="#3b302a"') + circle(200, 200, 176, 'fill="url(#gl)"') + circle(200, 200, 157, 'fill="#211814"') + circle(200, 200, 157, 'fill="none" stroke="#6d5a4e" stroke-width="2.500"') }),
  pot: () => ({ r: 146, out: shadow() + rect(4, 172, 392, 56, 22, 'fill="#c08a16"') + rect(4, 170, 390, 50, 22, 'fill="#f0c03c"') + circle(200, 200, 176, 'fill="#eebb35"') + circle(200, 200, 176, 'fill="url(#gl)"') + circle(200, 200, 160, 'fill="#c99420"') + circle(200, 200, 160, 'fill="url(#in)"') }),
  pan: () => ({ r: 152, out: shadow() + rect(2, 178, 396, 46, 20, 'fill="#17120f"') + circle(200, 200, 178, 'fill="#2f2825"') + circle(200, 200, 178, 'fill="url(#gl)" opacity=".6"') + circle(200, 200, 162, 'fill="#1c1613"') }),
  plate: (c = "#fffaf0", ring) => ({ r: 176, out: shadow() + circle(200, 200, 184, `fill="${c}"`) + circle(200, 200, 184, 'fill="url(#gl)" opacity=".7"') + (ring ? circle(200, 200, 174, `fill="none" stroke="${ring}" stroke-width="5"`) : "") + circle(200, 200, 140, 'fill="#000" opacity=".08"') + circle(202, 203, 137, `fill="${c}"`) }),
  board: () => ({ r: 172, out: shadow() + circle(202, 206, 184, 'fill="#8a5526"') + circle(200, 200, 184, 'fill="#c98b4a"') + `<g fill="none" stroke="#b0733a" stroke-width="3">${[-120, -70, -20, 30, 80, 130].map((y, i) => `<path d="M${200 - Math.sqrt(180 ** 2 - y ** 2) + 6} ${200 + y}q80 ${i % 2 ? 9 : -9} 160 0t${f(2 * Math.sqrt(180 ** 2 - y ** 2) - 172)} 0"/>`).join("")}</g>` }),
  bamboo: () => ({ r: 140, out: shadow() + circle(200, 203, 180, 'fill="#8c5a22"') + circle(200, 200, 180, 'fill="#d49a4a"') + circle(200, 200, 180, 'fill="url(#gl)"') + circle(200, 200, 158, 'fill="#9c6728"') + `<clipPath id="bb">${circle(200, 200, 156)}</clipPath><g clip-path="url(#bb)"><rect x="40" y="40" width="320" height="320" fill="#e9c27c"/>${Array.from({ length: 20 }, (_, i) => `<path d="M40 ${50 + i * 16}H360" stroke="#c9974a" stroke-width="3"/>`).join("")}<path d="M120 40V360M200 40V360M280 40V360" stroke="#b98238" stroke-width="4"/></g>` }),
};

export const soup = (c, r, R, oil = "#fff", n = 16) => circle(200, 200, r, `fill="${c}"`) + circle(200, 200, r, 'fill="url(#so)"') + Array.from({ length: n }, () => {
  const a = R() * 6.28, d = Math.sqrt(R()) * (r - 14);
  return circle(200 + Math.cos(a) * d, 200 + Math.sin(a) * d, 2.5 + R() * 6, `fill="${oil}" opacity=".28"`);
}).join("");

export const rice = (x, y, r, R, c = "#fffdf6", d = "#e6dac0") => {
  const grain = (n, col) => {
    let p = "";
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, q = Math.sqrt(R()) * (r - 7), t = R() * 6.28;
      p += `M${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}l${f(Math.cos(t) * 5)} ${f(Math.sin(t) * 5)}`;
    }
    return line(p, col, 3.6);
  };
  const k = Math.round(r * r / 90);
  return circle(x + 4, y + 6, r, 'fill="#3a1d08" opacity=".18"') + circle(x, y, r, `fill="${c}"`) + circle(x, y, r, 'fill="url(#so)" opacity=".5"') + grain(k, d) + grain(k, "#fff");
};

export const noodles = (r, R, c, d, w = 7, cx = 200, cy = 200, swirls = 4) => {
  let out = circle(cx, cy, r, `fill="${d}"`);
  const strand = (p) => { out += line(p, d, w + 2.6) + line(p, c, w); };
  for (let i = 0; i < Math.round(r / 5); i++) {
    const a = R() * 6.28, b = a + 1.6 + R() * 2, q = r * (.93 - R() * .25), k = R() * r * .7 - r * .35;
    strand(`M${f(cx + Math.cos(a) * q)} ${f(cy + Math.sin(a) * q)}Q${f(cx + k)} ${f(cy - k)} ${f(cx + Math.cos(b) * q)} ${f(cy + Math.sin(b) * q)}`);
  }
  for (let s = 0; s < swirls; s++) {
    const a = (s / swirls) * 6.28 + R(), q = swirls > 1 ? r * .5 : 0, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q;
    for (let k = r * (swirls > 1 ? .4 : .85); k > 5; k -= w + 2.4) {
      const t = a + k * .05, u = t + 4.4 + R();
      strand(`M${f(x + Math.cos(t) * k)} ${f(y + Math.sin(t) * k)}A${f(k)} ${f(k)} 0 1 1 ${f(x + Math.cos(u) * k)} ${f(y + Math.sin(u) * k)}`);
    }
  }
  return out;
};

/** 조각 놓기: 그림자 방향은 회전과 상관없이 항상 오른쪽 아래 */
export const put = (name, x, y, s = 1, rot = 0) => {
  const [sil, body] = typeof name === "string" ? S[name]() : name;
  const t = `rotate(${f(rot)}) scale(${+s.toFixed(2)})`;
  return `<g transform="translate(${f(x + 4)} ${f(y + 6)}) ${t}" fill="#3a1d08" opacity=".24">${sil}</g><g transform="translate(${f(x)} ${f(y)}) ${t}">${body}</g>`;
};
/** 겹치지 않게 흩뿌리기 */
export const scatter = (names, n, r, R, s = 1, gap = 34, inner = 0, avoid = []) => {
  let out = ""; const pts = [...avoid];
  for (let i = 0, tries = 0; i < n && tries < 600; tries++) {
    const a = R() * 6.28, d = inner + Math.sqrt(R()) * (r - inner), x = 200 + Math.cos(a) * d, y = 200 + Math.sin(a) * d;
    if (pts.some(([p, q, g = gap]) => Math.hypot(p - x, q - y) < g)) continue;
    pts.push([x, y]); out += put(names[i % names.length], x, y, s * (.92 + R() * .16), R() * 360); i++;
  }
  return out;
};
export const dots = (c, n, r, R, size = 2.4, cx = 200, cy = 200) => `<g fill="${c}">${Array.from({ length: n }, () => {
  const a = R() * 6.28, d = Math.sqrt(R()) * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
  return ell(x, y, size * 1.5, size, `transform="rotate(${Math.round(R() * 180)} ${f(x)} ${f(y)})"`);
}).join("")}</g>`;
export const drizzle = (c, x, y, w, h, n = 5, sw = 6) => line(`M${f(x - w / 2)} ${f(y + h / 2)}` + Array.from({ length: n * 2 }, (_, i) => {
  const step = w / (n * 2), up = i % 2 === 0, x0 = x - w / 2 + step * i, y1 = up ? y - h / 2 : y + h / 2;
  return `C${f(x0 + step * .7)} ${f(up ? y + h / 2 : y - h / 2)} ${f(x0 + step * .3)} ${f(y1)} ${f(x0 + step)} ${f(y1)}`;
}).join(""), c, sw);
export { circle, ell, rect, line, fill };
