import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

let client;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    const e = new Error("Servidor sem ANTHROPIC_API_KEY configurada.");
    e.status = 500;
    throw e;
  }
  client ||= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

// Limitador simples em memória (por IP). Protege seu custo de API contra abuso.
const hits = new Map();
export function rateLimit(req, max = 12, windowMs = 60 * 60 * 1000) {
  const ip = (req.headers.get("x-forwarded-for") || "anon").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) return false;
  list.push(now);
  hits.set(ip, list);
  return true;
}

export async function askJSON({ system, user, maxTokens = 4000 }) {
  const msg = await getClient().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  });
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("Resposta inválida da IA.");
  return JSON.parse(text.slice(start, end + 1));
}

export function clean(s, max) {
  return String(s || "").replace(/\s+/g, " ").trim().slice(0, max);
}
