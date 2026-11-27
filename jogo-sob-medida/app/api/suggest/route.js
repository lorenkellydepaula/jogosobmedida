import { NextResponse } from "next/server";
import { askJSON, rateLimit, clean } from "@/lib/claude";
import { searchCatalog } from "@/lib/catalog";

export const maxDuration = 60;

const SYSTEM = `Você é um especialista em jogos de tabuleiro, de cartas, de festa e brincadeiras populares, com foco no mercado brasileiro.
O usuário descreve uma ideia de jogo. Sugira de 3 a 5 JOGOS REAIS E CONHECIDOS que se pareçam com a ideia (mecânica, clima ou objetivo).
Regras:
- Só cite jogos que você tem certeza que existem. Nunca invente nomes. Se houver poucos, devolva menos.
- Inclua também brincadeiras tradicionais gratuitas quando fizerem sentido (ex.: mímica), marcando type="brincadeira".
- NÃO invente links nem preços.
- Em "where_to_buy" diga em texto onde esse tipo de jogo costuma ser encontrado (ex.: lojas de brinquedos, lojas especializadas em board games, marketplaces, editora/fabricante se souber, ou "não se aplica, é uma brincadeira tradicional").
- "summary": 2 a 3 frases dizendo como o jogo funciona. "match": 1 frase de como ele se parece com a ideia E no que difere.
Responda SOMENTE com JSON válido neste formato:
{"games":[{"name":"","type":"jogo|brincadeira","publisher":"editora ou vazio","players":"ex. 3-8","summary":"","match":"","where_to_buy":""}]}`;

export async function POST(req) {
  if (!rateLimit(req)) {
    return NextResponse.json({ error: "Muitas tentativas. Tente de novo mais tarde." }, { status: 429 });
  }
  try {
    const { idea } = await req.json();
    const text = clean(idea, 1200);
    if (text.length < 8) {
      return NextResponse.json({ error: "Descreva sua ideia com um pouco mais de detalhes." }, { status: 400 });
    }
    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ games: searchCatalog(text), ai: false });
    }
    const data = await askJSON({
      system: SYSTEM,
      user: `Ideia do usuário:\n"""${text}"""`,
      maxTokens: 2000,
    });
    const games = (data.games || []).slice(0, 5).map((g) => ({
      name: clean(g.name, 80),
      type: g.type === "brincadeira" ? "brincadeira" : "jogo",
      publisher: clean(g.publisher, 80),
      players: clean(g.players, 20),
      summary: clean(g.summary, 500),
      match: clean(g.match, 300),
      where_to_buy: clean(g.where_to_buy, 300),
    })).filter((g) => g.name);
    return NextResponse.json({ games, ai: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e.status === 500 ? e.message : "Não consegui buscar agora. Tente de novo." }, { status: 500 });
  }
}
