/**
 * GENRANK_API_KEY 없이 화면을 볼 때 쓰는 가짜 GenRank 서버.
 * 가게 이름과 답변은 전부 지어낸 것이고, 응답 모양만 https://www.genrank.com/api/v2/docs.md 를 따른다.
 *   npm run dev:mock                 가짜 서버와 next dev를 함께 켠다
 *   node scripts/mock-genrank.mjs    가짜 서버만 켠다 (포트 4545)
 * MOCK_WEEK=2026-12-27  최신 주 바꾸기   MOCK_EMPTY=1  빈 답변   MOCK_SLOW=3000  늦게 답하기(ms)   MOCK_QUOTA=80  하루 한도   MOCK_FAIL=1  항상 503
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mockApi } from "./mock-answers.mjs";

const PORT = Number(process.env.MOCK_PORT ?? 4545);
const api = mockApi({ week: process.env.MOCK_WEEK, quota: Number(process.env.MOCK_QUOTA ?? 1000), fail: !!process.env.MOCK_FAIL, empty: !!process.env.MOCK_EMPTY });
const server = createServer(async (req, res) => {
  if (process.env.MOCK_SLOW) await new Promise((r) => setTimeout(r, Number(process.env.MOCK_SLOW)));
  const [status, data, headers] = api.handle(new URL(req.url, "http://x"));
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(data));
});
server.listen(PORT, () => {
  console.log(`가짜 GenRank 서버: http://localhost:${PORT}/api/v2 (지어낸 가게와 답변)`);
  if (!process.argv.includes("--dev") && !process.argv.includes("--start")) return;
  const env = { ...process.env, GENRANK_BASE_URL: `http://localhost:${PORT}/api/v2`, GENRANK_API_KEY: "mock", PGLITE_DIR: process.env.PGLITE_DIR ?? ".data/mock" };
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", process.argv.includes("--start") ? "start" : "dev", "-p", process.env.PORT ?? "3000"], { stdio: "inherit", env });
  next.on("exit", (code) => process.exit(code ?? 0));
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => next.kill());
});
