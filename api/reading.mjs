// Vercel 서버리스 함수: POST /api/reading
// 브라우저가 보낸 출생 정보로 서버에서 명식을 다시 계산하고, Claude 풀이를 스트리밍으로 돌려줍니다.
// 프롬프트를 브라우저에서 받지 않으므로, 이 엔드포인트를 범용 AI처럼 악용할 수 없습니다.
import Anthropic from "@anthropic-ai/sdk";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const S = require("../saju.js");
const P = require("../prompt.js");

const client = new Anthropic(); // ANTHROPIC_API_KEY 환경변수 사용
const MODEL = process.env.SAJU_MODEL || "claude-opus-5-5";

// 아주 단순한 IP별 제한 (서버 인스턴스마다 따로 셈). 트래픽이 늘면 Upstash 같은 외부 저장소로 바꾸세요.
const hits = new Map();
const LIMIT = Number(process.env.SAJU_LIMIT_PER_HOUR || 5);
function allowed(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= LIMIT) return false;
  list.push(now); hits.set(ip, list);
  return true;
}

function parse(b) {
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  if (!b || typeof b !== "object") return null;
  const { y, m, d, hh = null, mm = null, male, lon = null, zi = "23", topic = "all" } = b;
  if (!int(y, 1900, 2100) || !int(m, 1, 12) || !int(d, 1, 31)) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null;
  if (hh !== null && !(int(hh, 0, 23) && int(mm, 0, 59))) return null;
  if (lon !== null && !(typeof lon === "number" && lon >= 120 && lon <= 135)) return null;
  if (typeof male !== "boolean" || !["23", "00"].includes(zi) || !P.TOPICS[topic]) return null;
  return { y, m, d, hh, mm: hh === null ? null : mm, male, lon, zi, topic };
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST만 지원합니다." }); return; }
  const o = parse(req.body);
  if (!o) { res.status(400).json({ error: "입력값을 확인해 주세요." }); return; }
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (!allowed(ip)) { res.status(429).json({ error: "잠시 후 다시 시도해 주세요. (시간당 이용 횟수 초과)" }); return; }

  const r = S.calc(o);
  const nowYear = Number(new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 4)); // 한국 시간 기준 연도
  const userText = P.build(S, o, r, o.topic, nowYear);

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // 안전 분류기가 거절하면 서버가 다른 모델로 이어서 답합니다
      output_config: { effort: "medium" },
      system: P.SYSTEM,
      messages: [{ role: "user", content: userText }],
    });
    for await (const ev of stream) {
      if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") res.write(ev.delta.text);
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") res.write("\n\n풀이를 만들지 못했어요. 다른 주제로 다시 시도해 주세요.");
    else if (final.stop_reason === "max_tokens") res.write("\n\n(풀이가 길어 여기서 끊겼어요.)");
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) res.write("\n\n지금 이용자가 많아요. 잠시 후 다시 시도해 주세요.");
    else if (err instanceof Anthropic.AuthenticationError) res.write("\n\n서버 API 키 설정을 확인해 주세요.");
    else if (err instanceof Anthropic.APIError) res.write(`\n\nAI 서버 오류(${err.status ?? "연결"})가 났어요. 잠시 후 다시 시도해 주세요.`);
    else res.write("\n\n풀이 중 문제가 생겼어요.");
    console.error("reading failed", err?.status ?? "", err?.message ?? err); // 출생 정보는 로그에 남기지 않음
  }
  res.end();
}
