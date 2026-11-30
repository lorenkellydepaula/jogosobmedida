// Função serverless do Vercel: recebe { prompt } e devolve { text } gerado pelo Gemini.
// A chave fica na variável de ambiente GEMINI_API_KEY (nunca no código).

const hits = new Map(); // limite simples por IP (memória da função)
function limited(ip, max = 10, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "O servidor ainda não tem a chave do Gemini configurada." });

  const ip = String(req.headers["x-forwarded-for"] || "anon").split(",")[0].trim();
  if (limited(ip)) return res.status(429).json({ error: "Muitas gerações seguidas. Tente de novo em um pouco." });

  const prompt = String((req.body && req.body.prompt) || "");
  if (prompt.length < 40) return res.status(400).json({ error: "Pedido vazio." });
  if (prompt.length > 40000) return res.status(400).json({ error: "O texto enviado é grande demais." });

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.8, maxOutputTokens: 8192 },
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("Gemini erro", r.status, JSON.stringify(data).slice(0, 500));
      if (r.status === 429) return res.status(429).json({ error: "O limite gratuito do Gemini foi atingido. Tente em alguns minutos." });
      if (r.status === 400 || r.status === 403 || r.status === 404) return res.status(502).json({ error: "O Gemini recusou o pedido. Confira a chave e o nome do modelo (GEMINI_MODEL)." });
      return res.status(502).json({ error: "O Gemini não respondeu agora. Tente de novo." });
    }
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map((p) => p.text || "").join("");
    if (!text) return res.status(502).json({ error: "A IA devolveu uma resposta vazia. Tente de novo." });
    return res.status(200).json({ text });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "Falha de conexão com a IA. Tente de novo." });
  }
};
