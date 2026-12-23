"use client";

/** 소리 파일을 내려받지 않고 그 자리에서 만든다. 점심 방송의 종소리와 밥상 엎는 소리가 여기서 나온다. */
export const NOTES = [523.25, 659.25, 783.99, 1046.5]; // 도 미 솔 도
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 크기가 loud에서 시작해 long초 뒤에 사라지는 소리 하나 */
function ring(out: AudioNode, hz: number, t: number, loud: number, long: number, bend = hz) {
  const ctx = out.context, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(hz, t); if (bend !== hz) o.frequency.exponentialRampToValueAtTime(bend, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + Math.min(0.015, long / 8)); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(out); o.start(t); o.stop(t + long);
}
/** 딩동댕동. 다 울릴 때까지 기다린다 */
export function chime(out: AudioNode, notes = NOTES) {
  const from = out.context.currentTime + 0.06;
  notes.forEach((hz, i) => [[1, 0.2], [2, 0.07], [3, 0.03]].forEach(([k, loud]) => ring(out, hz * k, from + i * 0.48, loud, 1.7 / k)));
  return sleep(notes.length * 480 + 700);
}
/** 똑. 상을 두고 1초씩 센다 */
export const tock = (out: AudioNode, last = false) => { const t = out.context.currentTime + 0.01; ring(out, last ? 1180 : 880, t, last ? 0.16 : 0.09, 0.07); ring(out, last ? 2360 : 1760, t, 0.04, 0.04); };
/** 탁. 상을 내려놓고 그릇이 자리를 잡는다 */
export const thud = (out: AudioNode) => { const t = out.context.currentTime + 0.01; ring(out, 170, t, 0.3, 0.16, 70); [0.03, 0.09].forEach((d, i) => ring(out, 2100 + i * 460, t + d, 0.035, 0.12)); };
/** 와장창. 상이 넘어가고 쇠그릇 여섯이 차례로 떨어진 뒤, 마지막 하나가 빙글빙글 돌다 멎는다 */
export function crash(out: AudioNode) {
  const ctx = out.context, t0 = ctx.currentTime + 0.01, noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate), wave = noise.getChannelData(0);
  for (let i = 0; i < wave.length; i++) wave[i] = (Math.random() * 2 - 1) * (1 - i / wave.length) ** 3;
  const hit = (t: number, loud: number, hz: number) => {
    const n = ctx.createBufferSource(), high = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise; high.type = "highpass"; high.frequency.value = 1900; g.gain.value = loud * 0.5;
    n.connect(high).connect(g).connect(out); n.start(t);
    [1, 2.76, 5.4, 8.93].forEach((k, i) => ring(out, hz * k, t, (loud * 0.17) / (i + 1), 0.55 / (1 + i * 0.7))); // 쇠막대를 때리면 나는 음의 비
  };
  ring(out, 160, t0, 0.42, 0.3, 45);
  [[0, 1, 620], [0.07, 0.8, 840], [0.14, 0.7, 1130], [0.25, 0.55, 760], [0.37, 0.4, 980], [0.52, 0.28, 1320]].forEach(([d, loud, hz]) => hit(t0 + d, loud, hz));
  for (let d = 0.72, gap = 0.13, i = 0; gap > 0.024; d += gap, gap *= 0.86, i++) ring(out, 1480, t0 + d, 0.05 * (1 - i / 14), 0.09);
}

const NICE = /natural|google/i;
/** 한국어 목소리를 듣기 좋은 것부터. 목록이 늦게 오는 브라우저가 있어 조금 기다린다. */
export async function korean(): Promise<SpeechSynthesisVoice[]> {
  for (let i = 0; i < 12 && "speechSynthesis" in window; i++) {
    const all = speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
    if (all.length) return all.sort((a, b) => Number(NICE.test(b.name)) - Number(NICE.test(a.name)));
    await sleep(150);
  }
  return [];
}
/** 다 읽기 전에 브라우저가 치워 버리지 않게 붙잡아 둔다 */
let speaking: SpeechSynthesisUtterance | null = null;
/** 한 줄을 읽는다. 읽기 시작하지 못하면 false */
export const read = (words: string, voice: SpeechSynthesisVoice) => new Promise<boolean>((done) => {
  const u = (speaking = Object.assign(new SpeechSynthesisUtterance(words), { voice, lang: "ko-KR" }));
  const end = (ok: boolean) => { clearTimeout(t); done(ok); };
  let t = setTimeout(end, 2500, false); // 인터넷으로 읽어 주는 목소리는 아무 말 없이 멈추기도 한다
  u.onstart = () => { clearTimeout(t); t = setTimeout(end, 4000 + words.length * 260, true); }; // 다 읽었다고 알려 주지 않는 브라우저도 있다
  u.onend = () => end(true); u.onerror = () => end(false);
  speechSynthesis.speak(u);
});
export const hush = () => window.speechSynthesis?.cancel();

/** 소리가 나가는 길. 아이폰과 아이패드는 누른 바로 그 순간에 열어 둬야 나중에도 소리를 낸다. was를 넘기면 쓰던 길을 끊고 새로 낸다. */
export function openSound(was: GainNode | null = null): GainNode {
  hush(); window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
  const ctx = (was?.context as AudioContext | undefined) ?? new AudioContext();
  was?.disconnect(); void ctx.resume().catch(() => {});
  const out = new GainNode(ctx); out.connect(ctx.destination);
  return out;
}
export const closeSound = (out: GainNode | null) => { hush(); out?.disconnect(); void (out?.context as AudioContext | undefined)?.close().catch(() => {}); };

/** 켜 둔 동안 화면이 꺼지지 않게 한다. 다른 창에 다녀오면 풀리므로 다시 건다. 그만둘 때 부를 것을 돌려준다 */
export function keepAwake() {
  if (!("wakeLock" in navigator)) return () => {};
  let lock: WakeLockSentinel | null = null, off = false;
  const hold = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((l) => { if (off) void l.release(); else lock = l; }, () => {}); };
  hold(); document.addEventListener("visibilitychange", hold);
  return () => { off = true; document.removeEventListener("visibilitychange", hold); void lock?.release(); };
}
